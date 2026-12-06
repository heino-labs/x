# Custom static analysis rules

## Overview

The static analysis engine of Cisco skill-scanner has two rule types:

- **Regex rules** (`signatures.yaml`): Pattern matching with regular expressions, scanned line by line.
- **YARA rules** (`*.yara`): Multi-pattern matching with the YARA engine, with cross-line and combined conditions.

Both rule types are packaged inside the `cisco-ai-skill-scanner` Python package. **The Scanner HTTP API does not provide an interface to load external rules at runtime.** To inject custom rules, override the package files during the Docker build or at startup.

## Rule paths inside the package

```
/usr/local/lib/python3.11/site-packages/skill_scanner/
├── data/
│   ├── rules/
│   │   └── signatures.yaml          # Regex rule definitions
│   └── yara_rules/
│       ├── code_execution_generic.yara
│       ├── command_injection_generic.yara
│       ├── credential_harvesting_generic.yara
│       ├── prompt_injection_generic.yara
│       ├── ... (13 .yara files in total)
│       └── tool_chaining_abuse_generic.yara
└── core/
    └── rules/
        ├── patterns.py               # RuleLoader - loads signatures.yaml
        └── yara_scanner.py           # YaraScanner - loads *.yara files
```

**Loading logic**:
- `RuleLoader` reads `data/rules/signatures.yaml` and compiles each regular expression.
- `YaraScanner` reads every `.yara` file in `data/yara_rules/` and compiles them into a YARA rule set.

Both loaders accept a custom path through their constructor, but the HTTP API layer does not expose this parameter.

---

## Ways to inject custom rules

### Option A: Docker volume mount (recommended for development)

Mount a local rule directory into the container in `docker-compose.yml` to override the package files:

```yaml
# docker-compose.yml
services:
  skill-scanner:
    build: ./scanner
    ports:
      - "8000:8000"
    volumes:
      # Append custom Regex rules (overrides the original signatures.yaml).
      - ./scanner/rules/signatures.yaml:/usr/local/lib/python3.11/site-packages/skill_scanner/data/rules/signatures.yaml:ro
      # Append custom YARA rules (overrides the whole yara_rules directory).
      - ./scanner/rules/yara/:/usr/local/lib/python3.11/site-packages/skill_scanner/data/yara_rules/:ro
```

**Advantage**: Restart the container after a rule change. No image rebuild is needed.

**Disadvantage**: On a scanner upgrade, new official rules are not included automatically. You must merge them by hand.

### Option B: Dockerfile COPY (recommended for production)

Copy the custom rules into the image during the Docker build:

```dockerfile
FROM python:3.11-alpine

WORKDIR /app

RUN apk add --no-cache --virtual .build-deps gcc musl-dev libffi-dev && \
    pip install --no-cache-dir cisco-ai-skill-scanner && \
    apk del .build-deps && \
    addgroup -S app && \
    adduser -S app -G app && \
    mkdir -p /tmp/skillhub-scans && \
    chown app:app /tmp/skillhub-scans

# Override Regex rules.
COPY rules/signatures.yaml /usr/local/lib/python3.11/site-packages/skill_scanner/data/rules/signatures.yaml

# Override the YARA rule directory.
COPY rules/yara/ /usr/local/lib/python3.11/site-packages/skill_scanner/data/yara_rules/

USER app

EXPOSE 8000

CMD ["skill-scanner-api", "--host", "0.0.0.0", "--port", "8000"]
```

**Advantage**: Rules are versioned with the image and can be traced and rolled back.

**Disadvantage**: Every rule change needs an image rebuild.

### Option C: Append instead of override (keep official rules and add extensions)

To keep the official rules and add custom rules:

**Regex rules**: Copy the official `signatures.yaml` content, append the custom rules at the end, and override the file with the result.

**YARA rules**: Each official `.yara` file is independent. Put the custom `.yara` file in the same directory. The YARA loader scans every `.yara` file in the directory automatically.

Recommended directory structure:

```
scanner/
├── Dockerfile
├── rules/
│   ├── signatures.yaml          # Complete Regex rules (official + custom)
│   └── yara/
│       ├── code_execution_generic.yara          # Official rule (kept)
│       ├── command_injection_generic.yara        # Official rule (kept)
│       ├── credential_harvesting_generic.yara    # Official rule (kept)
│       ├── ...                                   # Other official rules
│       └── skillhub_custom.yara                  # Custom YARA rules
└── README.md
```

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

### Validate Regex rule syntax

```bash
# Check that signatures.yaml parses correctly inside the container.
docker exec skillhub-skill-scanner-1 python3 -c "
import yaml
with open('/usr/local/lib/python3.11/site-packages/skill_scanner/data/rules/signatures.yaml') as f:
    rules = yaml.safe_load(f)
print(f'Loaded {len(rules)} rules')
for r in rules:
    print(f\"  {r['id']} [{r['severity']}] {r['category']}\")
"
```

### Validate YARA rule syntax

```bash
# Check that every .yara file compiles inside the container.
docker exec skillhub-skill-scanner-1 python3 -c "
import yara
from pathlib import Path
rules_dir = Path('/usr/local/lib/python3.11/site-packages/skill_scanner/data/yara_rules')
for f in sorted(rules_dir.glob('*.yara')):
    try:
        yara.compile(filepath=str(f))
        print(f'  OK: {f.name}')
    except yara.SyntaxError as e:
        print(f'  FAIL: {f.name} -> {e}')
"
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

# Submit the scan.
curl -s -X POST http://localhost:8000/scan-upload \
  -F "file=@/tmp/test-custom.zip" | python3 -m json.tool
```

---

## Notes

1. **Version upgrades**: When you upgrade `cisco-ai-skill-scanner`, the official rules are overwritten. With Option A (volume mount), merge the new rules by hand. With Option B (Dockerfile COPY), copy them again in the Dockerfile.

2. **Regex rule ID uniqueness**: The `id` field of a Regex rule must be globally unique. Use the `SKILLHUB_` prefix for custom rules to avoid conflicts with official rules.

3. **YARA rule naming**: The YARA file name acts as the namespace, and the `rule` name must be globally unique. Use the `skillhub_` prefix for custom rule files.

4. **Performance**: Very complex regular expressions or too many YARA rules increase scan time. Review the rule count and scan duration regularly.

5. **False positives**: After you add rules, validate them with test skill packages. Review `exclude_patterns` (Regex) and the exclusion logic in `condition` (YARA) to avoid false positives.

---

## Related documents

- [Configuration](./configuration.md)
- [Failure impact analysis](./failure-impact-analysis.md)
- [Operations and monitoring guide](./monitoring-guide.md)
