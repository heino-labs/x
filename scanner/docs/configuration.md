# Scanner configuration

## Overview

This document describes all configuration items for the HT PLUS Scanner. It covers the basic configuration, the analyzer configuration, the policy configuration, and the operations configuration.

## Configuration file locations

- **Development**: `server/skillhub-app/src/main/resources/application-local.yml`
- **Test**: `server/skillhub-app/src/main/resources/application-test.yml`
- **Production**: `server/skillhub-app/src/main/resources/application.yml`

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
        behavioral: ${SKILLHUB_SCANNER_USE_BEHAVIORAL:false}
        llm: ${SKILLHUB_SCANNER_USE_LLM:false}
        llm-provider: ${SKILLHUB_SCANNER_LLM_PROVIDER:anthropic}
        llm-consensus-runs: ${SKILLHUB_SCANNER_LLM_CONSENSUS_RUNS:3}
        meta: ${SKILLHUB_SCANNER_USE_META:true}
        ai-defense: ${SKILLHUB_SCANNER_USE_AI_DEFENSE:false}
        ai-defense-api-key: ${SKILLHUB_SCANNER_AI_DEFENSE_API_KEY:}
        virus-total: ${SKILLHUB_SCANNER_USE_VIRUS_TOTAL:false}
        trigger: ${SKILLHUB_SCANNER_USE_TRIGGER:false}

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

When the Scanner times out or is temporarily unavailable, including 429 and 5xx, the version does not enter `SCAN_FAILED`. The task stays pending, the version stays `SCANNING`, and the scan continues automatically after the Scanner recovers. Deterministic 4xx package validation errors still use a limited number of retries and can finally enter `SCAN_FAILED`. If a package reliably causes an internal Scanner 500, the version stays `SCANNING` until the Scanner is fixed. The system does not mark the package itself as invalid.

---

### 2. Analyzer configuration

#### `analyzers.behavioral`

- **Type**: Boolean
- **Default**: `false`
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
- **Dependency**: Requires `llm-provider`.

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
- **Default**: `3`
- **Range**: `1-10`
- **Environment variable**: `SKILLHUB_SCANNER_LLM_CONSENSUS_RUNS`
- **Purpose**: Number of LLM consensus runs. The engine runs several times and takes the consensus result to improve accuracy.
- **Performance effect**: A larger value increases scan time and accuracy.

---

#### `analyzers.meta`

- **Type**: Boolean
- **Default**: `true`
- **Environment variable**: `SKILLHUB_SCANNER_USE_META`
- **Purpose**: Enable or disable the metadata analysis engine.
- **Function**: Checks metadata such as package.json, dependency versions, and licenses.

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
- **Environment variable**: `SKILLHUB_SCANNER_USE_VIRUS_TOTAL`
- **Purpose**: Enable or disable the VirusTotal engine.
- **Function**: Uses the VirusTotal API to detect known malicious files.

---

#### `analyzers.trigger`

- **Type**: Boolean
- **Default**: `false`
- **Environment variable**: `SKILLHUB_SCANNER_USE_TRIGGER`
- **Purpose**: Enable or disable the trigger analysis engine.
- **Function**: Detects suspicious trigger patterns, such as scheduled tasks and event listeners.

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
- **Purpose**: Path to a custom policy file. It overrides the preset.
- **Format**: YAML file

**Example**:

```yaml
# Use a custom policy.
custom-policy-path: /etc/skillhub/scanner-policy.yaml
```

---

#### `policy.fail-on-severity`

- **Type**: String (Enum)
- **Values**: `critical` | `high` | `medium` | `low`
- **Default**: `high`
- **Environment variable**: `SKILLHUB_SCANNER_FAIL_ON_SEVERITY`
- **Purpose**: Severity threshold that makes a scan fail.
  - `critical`: Marks the package unsafe only for critical findings.
  - `high`: Marks the package unsafe for high or critical findings.
  - `medium`: Marks the package unsafe for medium, high, or critical findings.
  - `low`: Marks the package unsafe for any finding.

**Example**:

```yaml
# Production: mark high and above as unsafe.
fail-on-severity: high

# Test: mark only critical as unsafe.
fail-on-severity: critical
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
      - SKILLHUB_SCANNER_USE_BEHAVIORAL=false
      - SKILLHUB_SCANNER_USE_LLM=false
      - SKILLHUB_SCANNER_USE_META=true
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
        meta: true  # Enable metadata analysis only.
      policy:
        preset: permissive  # Use the permissive policy.
        fail-on-severity: critical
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
        meta: true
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
        llm: true  # Enable LLM analysis for higher accuracy.
        llm-provider: anthropic
        llm-consensus-runs: 3
        meta: true
        ai-defense: true  # Enable advanced threat detection.
        virus-total: true
        trigger: true
      policy:
        preset: strict  # Use the strict policy.
        fail-on-severity: high
```

---

## Performance tuning

### Scan speed compared with accuracy

| Configuration | Scan time | Accuracy | Use case |
|-----|---------|-------|---------|
| meta only | ~5 seconds | Low | Development |
| meta + behavioral | ~15 seconds | Medium | Test |
| meta + behavioral + llm | ~60 seconds | High | Production |
| All enabled | ~120 seconds | Highest | High security requirements |

### Recommended configuration

```yaml
# Fast scan (development)
analyzers:
  meta: true

# Standard scan (test)
analyzers:
  behavioral: true
  meta: true

# Deep scan (production)
analyzers:
  behavioral: true
  llm: true
  meta: true
  ai-defense: true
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

```yaml
# Lower the severity threshold.
policy:
  fail-on-severity: critical  # From high to critical

# Or use the permissive policy.
policy:
  preset: permissive  # From strict to permissive
```

---

## Related documents

- [Failure impact analysis](./failure-impact-analysis.md)
- [Operations and monitoring guide](./monitoring-guide.md)
- [Improvement recommendations](./improvement-recommendations.md)
- [Scanner service documentation](../README.md)
