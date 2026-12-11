# Skill Scanner

This directory contains the local Docker build context for the Cisco skill-scanner. The `make dev-all` development flow uses it.

The development flow builds `cisco-ai-skill-scanner` into a local container. The container exposes the service at `http://localhost:8000`.

## Quick start

### Environment variables

The Scanner service accepts these optional environment variables:

- `SKILL_SCANNER_LLM_API_KEY` - LLM API key.
- `SKILL_SCANNER_LLM_BASE_URL` - LLM API base URL.
- `SKILL_SCANNER_LLM_MODEL` - LLM model name.

The image sets `SKILL_SCANNER_ALLOWED_ROOTS=/etc/skillhub-scanner`. Mount a custom policy YAML read-only into
that directory and point the backend's `SKILLHUB_SCANNER_CUSTOM_POLICY_PATH` at it. Analyzer switches such as
`SKILLHUB_SCANNER_USE_OSV` (on by default) are backend settings; see [Configuration](./docs/configuration.md).

### Start the service

```bash
# Start all services, including the Scanner.
make dev-all

# Check the Scanner service status.
curl http://localhost:8000/health
```

## Documentation

- **[Configuration](./docs/configuration.md)** - Configuration items and best practices.
- **[Custom rules](./docs/custom-rules.md)** - What the 2.1.0 API allows for rule tuning, and what is not wired.
- **[Failure impact analysis](./docs/failure-impact-analysis.md)** - Impact when the Scanner interface fails.
- **[Operations and monitoring guide](./docs/monitoring-guide.md)** - Metrics, alert rules, and troubleshooting.
- **[Improvement recommendations](./docs/improvement-recommendations.md)** - System improvements. Not implemented.

## Architecture

The Scanner service integrates with HT PLUS as follows:

```
HT PLUS Backend
    ↓
SecurityScanService.triggerScan()
    ↓
Redis Stream (skillhub:scan:requests)
    ↓
ScanTaskConsumer
    ↓
SkillScannerAdapter
    ↓
SkillScannerService (HTTP Client)
    ↓
Cisco skill-scanner API
```

## Related configuration

The Scanner configuration for the HT PLUS backend is in:

- `server/skillhub-app/src/main/resources/application.yml`

See [Configuration](./docs/configuration.md).
