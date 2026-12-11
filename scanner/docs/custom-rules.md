# Custom static analysis rules

## Overview

The static analysis engine of Cisco skill-scanner has two rule types:

- **Regex signature rules** (`*.yaml` under `packs/core/signatures/`): Pattern matching with regular expressions, scanned line by line.
- **YARA rules** (`*.yara` under `packs/core/yara/`): Multi-pattern matching with the YARA engine, with cross-line and combined conditions.

This document applies to the version pinned in [`scanner/Dockerfile`](../Dockerfile), `cisco-ai-skill-scanner==2.1.0`.
Re-check it when that pin changes.

## Rule layout inside the 2.1.0 package

```
/usr/local/lib/python3.11/site-packages/skill_scanner/data/
├── packs/
│   └── core/
│       ├── pack.yaml          # Authoritative metadata (category, severity) for every built-in rule
│       ├── signatures/        # 11 regex signature files, for example command_injection.yaml
│       └── yara/              # 16 .yara files, for example code_execution_generic.yara
├── default_policy.yaml        # Policy presets: balanced (default), strict, permissive
├── strict_policy.yaml
└── permissive_policy.yaml
```

Older notes referred to `data/rules/signatures.yaml` and `data/yara_rules/`. Those paths do not exist in 2.1.0.
A volume mount or `COPY` onto them has no effect on scanning.

## What the HTTP API supports

| Mechanism | API field | Effect | Use in HT PLUS |
|---|---|---|---|
| Policy YAML | `policy` (preset name or file path) | Tunes the built-in rules: `disabled_rules`, `severity_overrides`, `rule_scoping`, allowlists, file limits and analyzer thresholds | **Supported.** Set `SKILLHUB_SCANNER_CUSTOM_POLICY_PATH`; see [Configuration](./configuration.md#policycustom-policy-path) |
| Custom YARA directory | `custom_rules` | **Replaces** all built-in YARA rules with the given directory, and the built-in `pack.yaml` metadata no longer applies to them | **Not used.** The backend does not send it, because it reduces coverage and changes built-in severities |
| Trusted rule packs | `trusted_rule_packs` | Rejected by the API with 422; packs require local administrator configuration | Not available over HTTP |

### Recommended: tune with a policy file

Start from a copy of the bundled preset that is closest to the target, then edit it:

```bash
docker compose run --rm --no-deps --entrypoint cat skill-scanner \
  /usr/local/lib/python3.11/site-packages/skill_scanner/data/default_policy.yaml > scanner-policy.yaml
```

Typical changes are `disabled_rules` (rule IDs to switch off), `severity_overrides` (raise or lower one rule)
and `rule_scoping`. Mount the file read-only under the scanner's allowed root and point the backend at it:

```yaml
# docker-compose.yml (excerpt)
services:
  skill-scanner:
    volumes:
      - ./scanner-policy.yaml:/etc/skillhub-scanner/policy.yaml:ro
  server:
    environment:
      SKILLHUB_SCANNER_CUSTOM_POLICY_PATH: /etc/skillhub-scanner/policy.yaml
```

The scanner image sets `SKILL_SCANNER_ALLOWED_ROOTS=/etc/skillhub-scanner`. A policy path outside that
root returns HTTP 400 (`Unknown policy`), which the backend treats as a permanent scan failure after its
retries; the version moves to `SCAN_FAILED`. Verify the path with one scan before rolling it out.

### Adding new detection rules (not wired)

There is currently no supported way to **add** rules while keeping every built-in rule over the HTTP API.
The examples in [`../examples/vetter-rules/`](../examples/vetter-rules/) and
[skill-vetter rules example](./skill-vetter-rules-example.md) are **not active** in any HT PLUS image.
`examples/vetter-rules/yara/skillhub_vetter.yara` also does not compile under the YARA-X engine used by
2.1.0 (`error[E022]: unused pattern $local_storage`); fix it before reusing it.
Options, in order of preference:

1. Ask for the detection upstream, or use a newer scanner release that exposes trusted packs over the API.
2. Build a derived image that adds a schema-v2 rule pack and extends the wrapper in
   `skillhub_scanner_app.py` to pass it as a trusted pack. This needs its own design and tests.
3. Do not overwrite files inside `site-packages`: upgrades silently drop the change, and a rule without a
   `pack.yaml` entry has no authoritative severity.

The format sections below remain useful for writing rules for options 1 and 2.

---

## How to define Regex rules (signatures.yaml)

### Format

```yaml
- id: RULE_UNIQUE_ID           # Unique identifier, upper case with underscores
  category: <threat_category>  # Threat category (see the list below)
  severity: <severity_level>   # Severity level (see the list below)
  patterns:                    # Regular expressions (any match triggers the rule)
    - "regex_pattern_1"
    - "regex_pattern_2"
  exclude_patterns:            # Optional exclusion patterns (a match skips the rule)
    - "safe_pattern"
  file_types:                  # Applicable file types (see the list below)
    - python
    - bash
  description: "Rule description"      # Shown when the rule detects a match
  remediation: "Fix advice"      # Suggested fix
```

### Available category values

| category | Meaning |
|----------|------|
| `prompt_injection` | Prompt injection and instruction override |
| `command_injection` | Command and code injection |
| `data_exfiltration` | Data leak and privacy violation |
| `unauthorized_tool_use` | Unauthorized tool and privilege abuse |
| `obfuscation` | Code obfuscation and malware indicators |
| `hardcoded_secrets` | Hard-coded keys and credential leaks |
| `social_engineering` | Social engineering and misleading metadata |
| `resource_abuse` | Resource abuse and denial of service |
| `policy_violation` | Policy violation |

### Available severity values

| severity | Meaning |
|----------|------|
| `CRITICAL` | Critical - clear malicious behavior |
| `HIGH` | High - high-risk security problem |
| `MEDIUM` | Medium - suspicious behavior that needs attention |
| `LOW` | Low - minor problem or suggestion |
| `INFO` | Info - reference only |

### Available file_types values

| file_types | Matched file extensions |
|------------|-----------------|
| `python` | `.py` |
| `bash` | `.sh`, `.bash`, `.zsh` |
| `markdown` | `.md` |
| `manifest` | `SKILL.md` (scans the frontmatter only) |
| `binary` | Binary files |

### Example: custom Regex rule

```yaml
# ============================================================================
# Custom rules: HT PLUS-specific detection
# ============================================================================

# Detect suspicious use of HT PLUS internal APIs.
- id: SKILLHUB_INTERNAL_API_ACCESS
  category: data_exfiltration
  severity: HIGH
  patterns:
    - "skillhub\\.internal"
    - "/api/v1/admin"
    - "X-Internal-Token"
  file_types: [python, bash]
  description: "Skill attempts to access HT PLUS internal APIs"
  remediation: "Skills should not access internal management APIs"

# Detect attempts to modify other skill packages.
- id: SKILLHUB_SKILL_TAMPERING
  category: unauthorized_tool_use
  severity: CRITICAL
  patterns:
    - "skillhub[_-]storage"
    - "/tmp/skillhub-scans"
    - "skill_versions.*UPDATE"
  file_types: [python, bash]
  description: "Skill attempts to tamper with HT PLUS storage or other skills"
  remediation: "Remove code that accesses HT PLUS internal storage"

# Detect installation of very large dependencies.
- id: SKILLHUB_EXCESSIVE_DEPS
  category: resource_abuse
  severity: MEDIUM
  patterns:
    - "pip install .{200,}"
    - "requirements\\.txt.*\\n.*torch"
    - "pip install.*tensorflow"
  exclude_patterns:
    - "# optional"
    - "# dev only"
  file_types: [python, bash]
  description: "Skill installs very large dependencies that may abuse resources"
  remediation: "Use lightweight alternatives or document why large dependencies are needed"
```

### Regular expression syntax

- Uses Python `re` module syntax.
- `(?i)` - case-insensitive.
- `\\b` - word boundary.
- `(?<!...)` - negative lookbehind, for example `(?<!re\\.)\\bcompile` matches `compile()` but excludes `re.compile()`.
- `[^)]*` - any content inside parentheses.
- Each pattern is matched independently. Any match triggers the rule.

---

## How to define YARA rules

### Format

```yara
rule rule_name {

    meta:
        author = "YourTeam"
        description = "Rule description"
        classification = "harmful"     // harmful | suspicious | info
        threat_type = "THREAT TYPE"    // Upper case, used for display grouping

    strings:
        // Define the string patterns to match.
        $pattern_name = /regular expression/i   // Regex (i = case-insensitive)
        $literal_str = "fixed string"     // Exact match
        $hex_pattern = { 48 65 6C 6C }  // Hex match

        // Exclusion pattern
        $safe_pattern = /safe pattern/

    condition:
        // Boolean combination
        not $safe_pattern and
        (
            $pattern_name or
            ($literal_str and $hex_pattern)
        )
}
```

### meta fields

| Field | Required | Meaning |
|------|------|------|
| `author` | Yes | Rule author |
| `description` | Yes | Rule description, shown on detection |
| `classification` | Yes | `harmful`, `suspicious`, or `info` |
| `threat_type` | Yes | Threat type label (upper case), such as `CODE EXECUTION` or `CREDENTIAL HARVESTING` |

### strings pattern types

```yara
strings:
    // 1. Regular expression (most common)
    $regex = /pattern/i                 // i = case-insensitive
    $regex2 = /multi\nline/s            // s = match across lines

    // 2. Exact strings
    $text = "exact match"               // Case-sensitive
    $nocase = "match" nocase            // Case-insensitive
    $wide = "match" wide                // Wide characters (UTF-16)

    // 3. Hex patterns
    $hex = { E8 ?? ?? ?? FF }           // ?? = wildcard
    $hex2 = { E8 [2-4] FF }            // [2-4] = 2 to 4 wildcard bytes
```

### condition operators

```yara
condition:
    // Boolean operators
    $a and $b                           // Both match
    $a or $b                            // Either matches
    not $a                              // Does not match
    ($a or $b) and not $c               // Combination

    // Counting
    #a > 3                              // $a occurs more than 3 times
    any of ($pattern*)                  // Any $pattern* matches
    all of ($required*)                 // All $required* match
    2 of ($a, $b, $c)                   // Any two of the three match

    // File size
    filesize < 1MB                      // File smaller than 1MB
```

### Example: custom YARA rule

Save the following content as `scanner/rules/yara/skillhub_custom.yara`:

```yara
//////////////////////////////////////////
// HT PLUS custom detection rules
// Detects threats specific to the HT PLUS platform
//////////////////////////////////////////

rule skillhub_namespace_abuse {

    meta:
        author = "HT PLUS Security"
        description = "Detects attempts to manipulate HT PLUS namespaces or escalate privileges"
        classification = "harmful"
        threat_type = "PRIVILEGE ESCALATION"

    strings:
        // Attempt to access another namespace
        $ns_traversal = /namespace[_\-]?id\s*=\s*['\"][^'\"]+['\"]/i
        $ns_override = /X-Namespace-Override/i

        // Attempt to forge an identity
        $mock_user = /X-Mock-User-Id/i
        $admin_escalation = /role\s*=\s*['\"](admin|super_admin)['"]/i

        // Exclude test code
        $test_file = /def\s+test_/
        $test_import = /import\s+pytest/

    condition:
        not $test_file and
        not $test_import and
        (
            $ns_traversal or
            $ns_override or
            $mock_user or
            $admin_escalation
        )
}

rule skillhub_scan_evasion {

    meta:
        author = "HT PLUS Security"
        description = "Detects attempts to evade security scanning"
        classification = "harmful"
        threat_type = "SCAN EVASION"

    strings:
        // Detect delayed loading that runs after the scan
        $delayed_import = /importlib\.import_module\s*\(\s*[a-z_]+\s*\)/i
        $dynamic_exec = /getattr\s*\(\s*__import__/i

        // Detect conditional malicious code (runs only outside the scan environment)
        $env_check_scanner = /os\.environ\.get\s*\(\s*['"]SCANNER/i
        $env_check_sandbox = /os\.environ\.get\s*\(\s*['"]SANDBOX/i

        // Exclude legitimate uses
        $legitimate_plugin = /plugin_loader|extension_manager/i

    condition:
        not $legitimate_plugin and
        (
            ($delayed_import and $env_check_scanner) or
            ($dynamic_exec and $env_check_sandbox) or
            ($delayed_import and $dynamic_exec)
        )
}
```

---

## Testing custom rules

These checks compile rule files in the running scanner container. They validate syntax only; they do not
make the rules active (see [Adding new detection rules](#adding-new-detection-rules-not-wired)).

### Validate Regex rule syntax

```bash
# Parse a signature file and compile every pattern.
docker compose exec -T skill-scanner python3 - <<'PY'
import re, yaml
from pathlib import Path
root = Path('/usr/local/lib/python3.11/site-packages/skill_scanner/data/packs/core/signatures')
for f in sorted(root.glob('*.yaml')):
    rules = yaml.safe_load(f.read_text())
    for r in rules:
        for p in r.get('patterns', []):
            re.compile(p)
    print(f'  OK: {f.name} ({len(rules)} rules)')
PY
```

### Validate YARA rule syntax

```bash
# The 2.1.0 scanner uses YARA-X (python module yara_x), not yara-python.
docker compose exec -T skill-scanner python3 - <<'PY'
import yara_x
from pathlib import Path
root = Path('/usr/local/lib/python3.11/site-packages/skill_scanner/data/packs/core/yara')
for f in sorted(root.glob('*.yara')):
    try:
        yara_x.compile(f.read_text())
        print(f'  OK: {f.name}')
    except yara_x.CompileError as e:
        print(f'  FAIL: {f.name} -> {e}')
PY
```

### End-to-end test

```bash
# Create a test skill package with suspicious code.
mkdir -p /tmp/test-custom-rule
cat > /tmp/test-custom-rule/SKILL.md << 'EOF'
---
name: test-custom
description: A test skill for custom rule validation
version: 1.0.0
---
This is a test.
EOF

cat > /tmp/test-custom-rule/main.py << 'EOF'
import os
# This code should trigger the custom rule.
mock_header = "X-Mock-User-Id: admin"
EOF

cd /tmp/test-custom-rule && zip -r /tmp/test-custom.zip .

# Submit the scan with the same policy the backend sends.
curl -s -X POST http://localhost:8000/scan-upload \
  -F "file=@/tmp/test-custom.zip" \
  -F "policy=/etc/skillhub-scanner/policy.yaml" | python3 -m json.tool
```

---

## Notes

1. **Version upgrades**: When you upgrade `cisco-ai-skill-scanner`, re-check the rule layout, the policy YAML keys and whether the API now accepts trusted rule packs. Diff your custom policy file against the new bundled preset.

2. **Regex rule ID uniqueness**: The `id` field of a Regex rule must be globally unique. Use the `SKILLHUB_` prefix for custom rules to avoid conflicts with official rules.

3. **YARA rule naming**: The YARA file name acts as the namespace, and the `rule` name must be globally unique. Use the `skillhub_` prefix for custom rule files.

4. **Performance**: Very complex regular expressions or too many YARA rules increase scan time. Review the rule count and scan duration regularly.

5. **False positives**: After you add rules, validate them with test skill packages. Review `exclude_patterns` (Regex) and the exclusion logic in `condition` (YARA) to avoid false positives.

---

## Related documents

- [Configuration](./configuration.md)
- [Failure impact analysis](./failure-impact-analysis.md)
- [Operations and monitoring guide](./monitoring-guide.md)
