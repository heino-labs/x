# Scanner configuration

## Overview

This document describes all configuration items for the HT PLUS Scanner. It covers the basic configuration, the analyzer configuration, the policy configuration, and the operations configuration.

## Configuration file locations

- **Defaults for every profile**: `server/skillhub-app/src/main/resources/application.yml`
- **Local profile overrides**: `server/skillhub-app/src/main/resources/application-local.yml` (sets `mode: upload`)
- **Scanner container**: `scanner/Dockerfile` and the `skill-scanner` service in `docker-compose.yml`

The example below mirrors `application.yml`. When the two differ, `application.yml` wins.

## Complete configuration example

```yaml
skillhub:
  security:
    scanner:
      # Basic configuration
      enabled: ${SKILLHUB_SECURITY_SCANNER_ENABLED:true}
      base-url: ${SKILLHUB_SECURITY_SCANNER_URL:http://localhost:8000}
      mode: ${SKILLHUB_SECURITY_SCANNER_MODE:local}
      read-timeout-ms: ${SKILLHUB_SECURITY_SCANNER_READ_TIMEOUT:900000}

      # Analyzer configuration
      analyzers:
        behavioral: ${SKILLHUB_SCANNER_USE_BEHAVIORAL:true}
        llm: ${SKILLHUB_SCANNER_USE_LLM:false}
        llm-provider: ${SKILLHUB_SCANNER_LLM_PROVIDER:anthropic}
        llm-consensus-runs: ${SKILLHUB_SCANNER_LLM_CONSENSUS_RUNS:1}
        meta: ${SKILLHUB_SCANNER_USE_META:false}
        ai-defense: ${SKILLHUB_SCANNER_USE_AI_DEFENSE:false}
        ai-defense-api-key: ${SKILLHUB_SCANNER_AI_DEFENSE_API_KEY:}
        virus-total: ${SKILLHUB_SCANNER_USE_VIRUSTOTAL:false}
        trigger: ${SKILLHUB_SCANNER_USE_TRIGGER:false}
        osv: ${SKILLHUB_SCANNER_USE_OSV:true}

      # Policy configuration
      policy:
        preset: ${SKILLHUB_SCANNER_POLICY_PRESET:balanced}
        custom-policy-path: ${SKILLHUB_SCANNER_CUSTOM_POLICY_PATH:}
        fail-on-severity: ${SKILLHUB_SCANNER_FAIL_ON_SEVERITY:high}

    stream:
      # Keep this greater than scanner.read-timeout-ms.
      reclaim-min-idle: ${SKILLHUB_SCAN_STREAM_RECLAIM_MIN_IDLE:PT16M}
```

## Configuration item details

### 1. Basic configuration

#### `enabled`

- **Type**: Boolean
- **Default**: `true`
- **Environment variable**: `SKILLHUB_SECURITY_SCANNER_ENABLED`
- **Purpose**: Enable or disable security scanning.
- **Effect**:
  - `true`: A skill package publication starts a security scan.
  - `false`: Only `PRIVATE` skills can skip the scan. A `PUBLIC` or `NAMESPACE_ONLY` publication fails and reports that the Scanner must be enabled.

**Example**:

```yaml
# Local debugging of a private skill only: disable the scan.
enabled: false

# Public or namespace-visible publication: enable the scan.
enabled: true
```

---

#### `base-url`

- **Type**: String (URL)
- **Default**: `http://localhost:8000`
- **Environment variable**: `SKILLHUB_SECURITY_SCANNER_URL`
- **Purpose**: Base URL of the Scanner service.
- **Format**: `http(s)://host:port`

**Example**:

```yaml
# Local development
base-url: http://localhost:8000

# Service inside Compose
base-url: http://skill-scanner:8000

# External service
base-url: https://scanner.example.com
```

---

#### `mode`

- **Type**: String (Enum)
- **Values**: `local` | `upload`
- **Default**: `local`
- **Environment variable**: `SKILLHUB_SECURITY_SCANNER_MODE`
- **Purpose**: Scan mode.
  - `local`: The Scanner reads the local file system directly. Use this when the Scanner and HT PLUS run on the same host.
  - `upload`: The Scanner receives a ZIP file over HTTP. Use this when the Scanner and HT PLUS are deployed separately.

**Example**:

```yaml
# Docker Compose: the Scanner is a separate container with no shared publication directory.
mode: upload
```

#### Scan timeout and concurrency

- `SKILLHUB_SECURITY_SCANNER_READ_TIMEOUT`: Milliseconds that the server waits for one scan. The default is 15 minutes.
- `SKILLHUB_SCAN_STREAM_RECLAIM_MIN_IDLE`: Wait time before an unacknowledged task can be reclaimed. It must be greater than the scan timeout. The default is 16 minutes.
- `SKILLHUB_SCANNER_MAX_CONCURRENT_SCANS`: Maximum number of concurrent scans in the Scanner container. The default is `1`. Extra requests return HTTP 503, and the pending message retries later.
- `SKILLHUB_SCANNER_HARD_TIMEOUT_SECONDS`: Hard limit for one Scanner job. The default is 930 seconds. After the limit, the process exits with status code `124`, and Compose restarts it. The default relation is: server wait 900 seconds < Scanner hard limit 930 seconds < Redis reclaim wait 960 seconds. A process exit makes other scans in the same container retry later. Keep the default concurrency of `1`.

When the Scanner times out or is temporarily unavailable, including connection failures, 429 and 5xx, the task stays pending and the version stays `SCANNING`. The task is redelivered after `SKILLHUB_SCAN_STREAM_RECLAIM_MIN_IDLE`. Once the task is older than `SKILLHUB_SECURITY_STREAM_MAX_UNAVAILABLE_AGE` (default `PT1H`, counted from the original task time), the next failure moves the version to `SCAN_FAILED` with a "scanner did not recover" reason. Deterministic 4xx errors, such as an invalid package or an invalid policy path, use the limited retry count and then enter `SCAN_FAILED`.

**Known limitation (kept on purpose):** the backend cannot tell "the Scanner is down" from "this package makes the Scanner exceed its time limit". A package that always exceeds the 15-minute limit is retried as unavailable until the 1-hour window ends: about three attempts, each occupying the only scan slot for up to 15 minutes, so other scans queue behind it. Watch for repeated `Security scan exceeded the ... hard timeout` critical logs with the same task. Changing this needs a lifecycle decision about when a timeout becomes `SCAN_FAILED`.

---

### 2. Analyzer configuration

#### `analyzers.behavioral`

- **Type**: Boolean
- **Default**: `true`
- **Environment variable**: `SKILLHUB_SCANNER_USE_BEHAVIORAL`
- **Purpose**: Enable or disable the behavior analysis engine.
- **Function**: Detects suspicious runtime behavior, such as file system access and network requests.

---

#### `analyzers.llm`

- **Type**: Boolean
- **Default**: `false`
- **Environment variable**: `SKILLHUB_SCANNER_USE_LLM`
- **Purpose**: Enable or disable the LLM analysis engine.
- **Function**: Uses a large language model for code semantic analysis.
- **Dependency**: Requires `llm-provider` and a Scanner-side `SKILL_SCANNER_LLM_API_KEY` (optionally `SKILL_SCANNER_LLM_BASE_URL` and `SKILL_SCANNER_LLM_MODEL`).
- **Cost and data**: Sends skill content to the configured provider and is billed per scan. Confirm data scope and terms before you enable it.

---

#### `analyzers.llm-provider`

- **Type**: String (Enum)
- **Values**: `anthropic` | `openai` | `azure`
- **Default**: `anthropic`
- **Environment variable**: `SKILLHUB_SCANNER_LLM_PROVIDER`
- **Purpose**: LLM provider.
- **Dependency**: The Scanner service must have the matching API key.

**Example**:

```yaml
# Use Anthropic Claude
llm-provider: anthropic

# Use OpenAI GPT
llm-provider: openai

# Use Azure OpenAI
llm-provider: azure
```

---

#### `analyzers.llm-consensus-runs`

- **Type**: Integer
- **Default**: `1`
- **Range**: at least `1`
- **Environment variable**: `SKILLHUB_SCANNER_LLM_CONSENSUS_RUNS`
- **Purpose**: Number of LLM consensus runs. The engine runs several times and takes the consensus result to improve accuracy.
- **Performance effect**: A larger value increases scan time and accuracy.

---

#### `analyzers.meta`

- **Type**: Boolean
- **Default**: `false`
- **Environment variable**: `SKILLHUB_SCANNER_USE_META`
- **Purpose**: Enable or disable meta-analysis.
- **Function**: An LLM pass over the findings that filters false positives. It runs only when a scan has findings.
- **Dependency**: Needs an LLM key on the Scanner side (`SKILL_SCANNER_META_LLM_API_KEY`, or `SKILL_SCANNER_LLM_API_KEY` as fallback). Enable it together with `analyzers.llm`.

---

#### `analyzers.ai-defense`

- **Type**: Boolean
- **Default**: `false`
- **Environment variable**: `SKILLHUB_SCANNER_USE_AI_DEFENSE`
- **Purpose**: Enable or disable the AI Defense engine.
- **Function**: Uses the AI Defense API for advanced threat detection.
- **Dependency**: Requires `ai-defense-api-key`.

---

#### `analyzers.ai-defense-api-key`

- **Type**: String (Secret)
- **Default**: Empty string
- **Environment variable**: `SKILLHUB_SCANNER_AI_DEFENSE_API_KEY`
- **Purpose**: AI Defense API key.
- **Security**: Inject it from a deployment secret or an environment variable. Do not hard-code it.

---

#### `analyzers.virus-total`

- **Type**: Boolean
- **Default**: `false`
- **Environment variable**: `SKILLHUB_SCANNER_USE_VIRUSTOTAL`
- **Purpose**: Enable or disable the VirusTotal engine.
- **Function**: Uses the VirusTotal API to detect known malicious files.
- **Dependency**: The backend does not send a VirusTotal key. Set `VIRUSTOTAL_API_KEY` on the Scanner container; the `skill-scanner` service in `docker-compose.yml` does not pass it through today.

---

#### `analyzers.trigger`

- **Type**: Boolean
- **Default**: `false`
- **Environment variable**: `SKILLHUB_SCANNER_USE_TRIGGER`
- **Purpose**: Enable or disable the trigger analysis engine.
- **Function**: Detects suspicious trigger patterns, such as scheduled tasks and event listeners.

---

#### `analyzers.osv`

- **Type**: Boolean
- **Default**: `true`
- **Environment variable**: `SKILLHUB_SCANNER_USE_OSV`
- **Purpose**: Enable or disable the OSV.dev dependency vulnerability lookup.
- **Function**: Looks up pinned dependencies (for example `requests==2.19.0` in `requirements.txt`) in OSV.dev and reports known vulnerabilities as `SUPPLY_CHAIN_KNOWN_VULNERABILITY`, usually `HIGH`.
- **Network**: The Scanner container needs outbound HTTPS to `api.osv.dev`. When OSV is unreachable, the Scanner logs `OSV query failed, skipping vulnerability analysis` and returns the scan without OSV findings (fail open). Alert on that log line, because a silent skip can let a vulnerable dependency pass as `SAFE`.
- **Effect on publication**: A `HIGH` OSV finding makes the verdict `DANGEROUS`, so team automatic publication falls back to manual review.

---

### 3. Policy configuration

#### `policy.preset`

- **Type**: String (Enum)
- **Values**: `strict` | `balanced` | `permissive`
- **Default**: `balanced`
- **Environment variable**: `SKILLHUB_SCANNER_POLICY_PRESET`
- **Purpose**: Security policy preset.
  - `strict`: Marks any suspicious behavior as unsafe.
  - `balanced`: Marks only high-risk behavior.
  - `permissive`: Marks only clear malicious behavior.

**Example**:

```yaml
# Production: use the strict policy.
preset: strict

# Development: use the permissive policy.
preset: permissive
```

---

#### `policy.custom-policy-path`

- **Type**: String (File Path)
- **Default**: Empty string
- **Environment variable**: `SKILLHUB_SCANNER_CUSTOM_POLICY_PATH`
- **Purpose**: Path to a custom policy file **inside the Scanner container**. When set, it is sent as the scan `policy` instead of the preset.
- **Format**: Absolute path ending in `.yaml` or `.yml`. The backend refuses to start with any other value.
- **Allowed location**: The Scanner reads only paths under `SKILL_SCANNER_ALLOWED_ROOTS`, which the image sets to `/etc/skillhub-scanner`. Any other path returns HTTP 400 and the scan ends in `SCAN_FAILED`.
- **Content**: Start from a bundled preset and adjust `disabled_rules`, `severity_overrides`, `rule_scoping` and limits. See [Custom rules](./custom-rules.md#recommended-tune-with-a-policy-file).

**Example**:

```yaml
# docker-compose.yml: mount the file read-only into the Scanner
#   skill-scanner.volumes: ["./scanner-policy.yaml:/etc/skillhub-scanner/policy.yaml:ro"]
custom-policy-path: /etc/skillhub-scanner/policy.yaml
```

---

#### `policy.fail-on-severity`

- **Type**: String (Enum)
- **Values**: `critical` | `high` | `medium` | `low` (case-insensitive; blank means `high`; anything else stops backend startup)
- **Default**: `high`
- **Environment variable**: `SKILLHUB_SCANNER_FAIL_ON_SEVERITY`
- **Purpose**: The lowest finding severity that makes the verdict not `SAFE`. The backend applies it to the scan's `max_severity` in `SkillScannerAdapter`.
  - `critical`: Only a `CRITICAL` finding makes the package unsafe. **`HIGH` findings become `SAFE`** and can complete team automatic publication; the backend logs a warning at startup.
  - `high`: `HIGH` or `CRITICAL` makes it unsafe. This equals the Scanner's own `is_safe`, so the default keeps the previous behavior.
  - `medium`: `MEDIUM` or higher makes it unsafe (verdict `SUSPICIOUS` for a `MEDIUM` maximum).
  - `low`: `LOW` or higher makes it unsafe. `INFO` findings never do.
- **Not a scan failure**: The threshold changes the verdict only. It does not move a version to `SCAN_FAILED`.

**Example**:

```yaml
# Production: mark high and above as unsafe.
fail-on-severity: high

# Stricter review gate: also hold back MEDIUM findings from automatic publication.
fail-on-severity: medium
```

---

## Environment variable configuration

### Docker Compose

```yaml
# docker-compose.yml
services:
  skillhub-backend:
    environment:
      - SKILLHUB_SECURITY_SCANNER_ENABLED=true
      - SKILLHUB_SECURITY_SCANNER_URL=http://skill-scanner:8000
      - SKILLHUB_SECURITY_SCANNER_MODE=upload
      - SKILLHUB_SCANNER_USE_BEHAVIORAL=true
      - SKILLHUB_SCANNER_USE_OSV=true
      - SKILLHUB_SCANNER_USE_LLM=false
      - SKILLHUB_SCANNER_USE_META=false
      - SKILLHUB_SCANNER_POLICY_PRESET=balanced
      - SKILLHUB_SCANNER_FAIL_ON_SEVERITY=high
```

---

## Configuration best practices

### 1. Development configuration

```yaml
skillhub:
  security:
    scanner:
      enabled: true  # Enabled by default. PUBLIC/NAMESPACE_ONLY publication depends on the scan.
      base-url: http://localhost:8000
      mode: upload
      analyzers:
        behavioral: true
        osv: false  # Optional offline: skip OSV.dev lookups.
      policy:
        preset: permissive  # Use the permissive policy.
        fail-on-severity: high
```

### 2. Test configuration

```yaml
skillhub:
  security:
    scanner:
      enabled: true  # Enable the scan in the test environment.
      base-url: http://skill-scanner:8000
      mode: upload
      analyzers:
        behavioral: true
        osv: true
        llm: false  # LLM analysis is slower. It is optional in the test environment.
      policy:
        preset: balanced
        fail-on-severity: high
```

### 3. Production configuration

```yaml
skillhub:
  security:
    scanner:
      enabled: true  # Production must enable the scan.
      base-url: http://skill-scanner:8000
      mode: upload  # Upload mode is safer.
      analyzers:
        behavioral: true
        osv: true      # Needs outbound HTTPS to api.osv.dev; alert on "OSV query failed".
        # Opt in when an LLM key, budget and data approval exist:
        llm: false
        meta: false    # Filters false positives; enable together with llm.
        # Need their own Scanner-side credentials before enabling:
        ai-defense: false
        virus-total: false
      policy:
        preset: balanced
        custom-policy-path: ""   # Or /etc/skillhub-scanner/policy.yaml for tuned rules.
        fail-on-severity: high
```

---

## Performance tuning

### Scan speed compared with accuracy

| Configuration | Scan time | Detection | Use case |
|-----|---------|-------|---------|
| static + behavioral | about 1 second for a small skill | Known patterns and code flow | Development |
| static + behavioral + osv | about 1 second plus one OSV request | Adds known dependency CVEs | Default, production |
| + llm + meta | tens of seconds, billed per scan | Adds intent analysis and false-positive filtering | Higher assurance |

Times for the first two rows were measured on 2026-12-11 with a two-file sample skill on the 2.1.0 image. LLM timing depends on the provider and is not measured here.

### Recommended configuration

```yaml
# Default scan (development, test, production)
analyzers:
  behavioral: true
  osv: true

# Deep scan (when an LLM key and budget are approved)
analyzers:
  behavioral: true
  osv: true
  llm: true
  meta: true
```

---

## Troubleshooting

### Problem 1: The Scanner connection fails

**Check the configuration**:

```bash
# Check that base-url is correct.
curl -f $SKILLHUB_SECURITY_SCANNER_URL/health

# Check network connectivity.
ping skill-scanner
```

### Problem 2: The scan times out

**Adjust the configuration**:

```yaml
# Reduce the number of LLM consensus runs.
analyzers:
  llm-consensus-runs: 1  # From 3 to 1

# Or disable LLM analysis.
analyzers:
  llm: false
```

### Problem 3: The scan failure rate is high

**Adjust the policy**:

A high `SCAN_FAILED` rate means scans did not complete; it is not caused by findings. Check, in order:

1. Scanner reachability and restarts: `docker compose logs skill-scanner` for `hard timeout` or OOM.
2. A custom policy path outside `/etc/skillhub-scanner` (HTTP 400 `Unknown policy`).
3. Packages over `SKILLHUB_SCANNER_MAX_UPLOAD_SIZE_BYTES` (HTTP 413).

Many non-`SAFE` verdicts are a separate question. Tune individual rules with a custom policy file (`disabled_rules`, `severity_overrides`) rather than raising `fail-on-severity`, which hides every finding below the new threshold.

---

## Related documents

- [Failure impact analysis](./failure-impact-analysis.md)
- [Operations and monitoring guide](./monitoring-guide.md)
- [Improvement recommendations](./improvement-recommendations.md)
- [Scanner service documentation](../README.md)
