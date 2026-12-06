# Scanner operations and monitoring guide

## Overview

This document is the operations and monitoring guide for the Scanner service. It covers key metrics, alert rules, and troubleshooting methods.

## Key monitoring metrics

### 1. Version status monitoring

#### Number of versions in SCANNING state

```sql
-- Count the versions currently in SCANNING state.
SELECT COUNT(*) as scanning_count
FROM skill_versions
WHERE status = 'SCANNING';
```

**Alert thresholds**:
- WARNING: more than 10 versions
- CRITICAL: more than 50 versions

#### Number of versions in SCAN_FAILED state

```sql
-- Count the versions that failed scanning in the last hour.
SELECT COUNT(*) as failed_count
FROM skill_versions
WHERE status = 'SCAN_FAILED'
  AND updated_at > NOW() - INTERVAL 1 HOUR;
```

**Alert thresholds**:
- WARNING: more than 5 versions per hour
- CRITICAL: more than 20 versions per hour

#### Stuck scan tasks

```sql
-- Find versions stuck in SCANNING for more than 10 minutes.
SELECT id, skill_id, version, status, created_at, updated_at
FROM skill_versions
WHERE status = 'SCANNING'
  AND updated_at < NOW() - INTERVAL 10 MINUTE
ORDER BY updated_at ASC;
```

**Alert threshold**:
- CRITICAL: any SCANNING state longer than 10 minutes

### 2. Redis Stream monitoring

#### Message backlog

```bash
# Show the backlog of the scan queue.
redis-cli XPENDING skillhub:scan:requests skillhub-scanners

# Show the queue length.
redis-cli XLEN skillhub:scan:requests
```

**Alert thresholds**:
- WARNING: queue length more than 100
- CRITICAL: queue length more than 500

#### Consumer status

```bash
# Show consumer group information.
redis-cli XINFO GROUPS skillhub:scan:requests

# Show consumer information.
redis-cli XINFO CONSUMERS skillhub:scan:requests skillhub-scanners
```

**Checks**:
- Is the consumer online?
- Are there messages that stayed unacknowledged for a long time?
