# Scanner interface failure impact analysis

## Overview

This document analyzes the impact on the HT PLUS system when the Cisco skill-scanner API interface fails. It also describes the current error handling.

## Failure scenarios

### Scenario A: The Scanner service is completely unavailable

**Symptoms**:
- HTTP connection timeout
- Service down
- Network unreachable

**Impact**:
- The skill package publication flow stops.
- The skill version stays in `SCANNING`.
- Users cannot publish new versions.

### Scenario B: The Scanner service responds slowly

**Symptoms**:
- Scan timeout (read timeout, configured, default 15 minutes)

**Impact**:
- The publication flow is slower.
- Redis Stream messages pile up.
- The retry mechanism may start.

### Scenario C: The Scanner returns an error response

**Symptoms**:
- HTTP 4xx/5xx errors

**Impact**:
- The scan task fails.
- The flow degrades to manual review.

## Error handling (current implementation)

### Flow

```
Publish skill package
    ↓
triggerScan() → create SecurityAudit + send Redis message
    ↓
Version status → SCANNING
    ↓
ScanTaskConsumer consumes the message
    ↓
Call securityScanner.scan()
    ↓
┌─────────────────────────────────────┐
│ If the Scanner interface fails:     │
│                                     │
│ 1. Throw SecurityScanException      │
│ 2. AbstractStreamConsumer catches it │
│ 3. Call markFailed()                │
│ 4. Version status → SCAN_FAILED     │
│ 5. Create ReviewTask automatically  │
│ 6. Clean up temporary files         │
│ 7. Retry (at most 3 times)           │
└─────────────────────────────────────┘
```

### Key code locations

**Error handling logic**:
- `ScanTaskConsumer.markFailed()` - `server/skillhub-app/src/main/java/com/iflytek/skillhub/stream/ScanTaskConsumer.java:104-119`

```java
@Override
protected void markFailed(ScanTaskPayload payload, String error) {
    try {
        skillVersionRepository.findById(payload.versionId)
                .filter(version -> version.getStatus() == SkillVersionStatus.SCANNING)
                .ifPresent(version -> {
                    version.setStatus(SkillVersionStatus.SCAN_FAILED);  // Mark as failed.
                    skillVersionRepository.save(version);
                    skillRepository.findById(version.getSkillId())
                            .ifPresent(skill -> reviewTaskRepository.save(
                                    new ReviewTask(payload.versionId, skill.getNamespaceId(), version.getCreatedBy())  // Fall back to manual review.
                            ));
                });
    } finally {
        cleanupTempPath(payload.skillPath);  // Clean up temporary files.
    }
}
```

## Impact summary

| Failure type | User experience | System behavior | Data consistency | Recovery |
|---------|---------|---------|-----------|---------|
| **Scanner down** | Publication fails and shows a scan failure | Falls back to manual review | Version status is updated correctly | Automatic |
| **Network timeout** | Fails after the wait | Retries 3 times, then falls back | Status is consistent | Automatic retry |
| **Scanner returns 5xx** | Scan fails | Falls back to manual review | Status is consistent | Automatic |
| **Scanner returns 4xx** | Scan fails | Falls back to manual review | Status is consistent | Requires a request fix |
| **Redis Stream failure** | Messages are lost | Version stays in SCANNING | Requires manual repair | Requires operations intervention |

## Potential problems and risks

### High-risk problems

#### 1. Stuck version status

**Scenario**: The Redis Stream consumer is not running, or a message is lost.

**Impact**: The version stays in `SCANNING` forever.

**Consequence**: Users cannot publish again. Operations must repair the database manually.

**How to diagnose**:
```sql
-- Find versions stuck in SCANNING for more than 10 minutes.
SELECT id, skill_id, version, status, created_at
FROM skill_versions
WHERE status = 'SCANNING'
  AND created_at < NOW() - INTERVAL 10 MINUTE;
```

#### 2. Temporary file leak

**Scenario**: `markFailed()` or `markCompleted()` does not run.

**Impact**: The `/tmp/skillhub-scans/` directory keeps growing.

**Consequence**: Disk space runs out.

**How to diagnose**:
```bash
# Check the size of the temporary directory.
du -sh /tmp/skillhub-scans/

# Find temporary files older than 1 hour.
find /tmp/skillhub-scans/ -type f -mmin +60
```

### Medium-risk problems

#### 3. Retry storm

**Scenario**: The Scanner keeps returning 5xx errors.

**Impact**: Many retry requests saturate the Scanner service.

**Consequence**: The Scanner collapses and affects scanning of other skill packages.

#### 4. Review queue backlog

**Scenario**: The Scanner is unavailable for a long time, so every scan fails.

**Impact**: Every skill package falls back to manual review.

**Consequence**: The reviewer workload grows sharply.

## Strengths and gaps of the current implementation

### Strengths

- Basic error handling and a fallback mechanism.
- A failed scan automatically creates a manual review task.
- A retry mechanism (at most 3 times).
- Temporary files are cleaned up.

### Gaps

- No circuit breaker, which can cause a collapse.
- No timeout monitoring, so a version can get stuck.
- No health check endpoint.
- No detailed error logs or metrics.

## Related documents

- [Operations and monitoring guide](./monitoring-guide.md)
- [Improvement recommendations](./improvement-recommendations.md)
- [Configuration](./configuration.md)
