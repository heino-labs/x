# Scanner system improvement recommendations

## Overview

This document records improvement recommendations for the Scanner system. Their goal is to improve reliability, observability, and fault tolerance.

**Note**: These recommendations are not implemented yet. They are a reference for future work.

## Improvement priority

### P0 - High priority (prevent data inconsistency)

#### 1. Add timeout monitoring to prevent stuck versions

**Problem**: A version can stay in `SCANNING` forever.

**Solution**:

```java
// Add a scheduled job that handles stuck scan tasks automatically.
@Scheduled(fixedRate = 300000) // Run every 5 minutes.
public void checkStuckScans() {
    List<SkillVersion> stuckVersions = skillVersionRepository
        .findByStatusAndUpdatedAtBefore(
            SkillVersionStatus.SCANNING,
            LocalDateTime.now().minusMinutes(10)
        );

    stuckVersions.forEach(version -> {
        log.warn("Scan stuck for versionId={}, auto-failing", version.getId());
        version.setStatus(SkillVersionStatus.SCAN_FAILED);
        skillVersionRepository.save(version);

        // Create a manual review task.
        skillRepository.findById(version.getSkillId())
            .ifPresent(skill -> reviewTaskRepository.save(
                new ReviewTask(version.getId(), skill.getNamespaceId(), version.getCreatedBy())
            ));
    });
}
```

**Configuration**:

```yaml
skillhub:
  security:
    scanner:
      stuck-scan-timeout-minutes: 10  # Mark as failed after 10 minutes.
```

**Expected effect**:
- A version can no longer get stuck forever.
- The flow falls back to manual review automatically.
- The user experience improves.

---

### P1 - Medium priority (prevent service collapse)

#### 2. Add a circuit breaker to prevent a collapse

**Problem**: When the Scanner keeps failing, many retry requests can cause a collapse.

**Solution**:

Use Resilience4j to implement a circuit breaker:

```xml
<!-- pom.xml -->
<dependency>
    <groupId>io.github.resilience4j</groupId>
    <artifactId>resilience4j-spring-boot3</artifactId>
    <version>2.1.0</version>
</dependency>
```

```java
// SkillScannerService.java
@CircuitBreaker(name = "scanner", fallbackMethod = "scanFallback")
public SecurityScanResponse scan(SecurityScanRequest request) {
    return httpClient.post(scanUrl, request);
}
```

**Expected effect**:
- Fail fast instead of waiting for a long time.
- Protect the Scanner service from overload.
- Automatic recovery.

---

#### 3. Optimize the retry policy

**Problem**: The current retry mechanism can cause a request storm.

**Solution**:

```java
@Retry(name = "scanner", fallbackMethod = "scanFallback")
@CircuitBreaker(name = "scanner", fallbackMethod = "scanFallback")
public SecurityScanResponse scan(SecurityScanRequest request) {
    return httpClient.post(scanUrl, request);
}
```

**Configuration**:

```yaml
resilience4j:
  retry:
    instances:
      scanner:
        max-attempts: 3  # At most 3 retries.
        wait-duration: 5s  # Wait 5 seconds between retries.
        exponential-backoff-multiplier: 2  # Exponential backoff multiplier.
        retry-exceptions:
          - java.net.ConnectException
          - java.net.SocketTimeoutException
```

**Expected effect**:
- Exponential backoff avoids a request storm.
- Only specific exceptions are retried.
- A smarter retry policy.

---

### P2 - Low priority (improve observability)

#### 4. Add a health check endpoint

**Problem**: There is no quick way to tell whether the Scanner service is available.

**Solution**:

```java
@RestController
@RequestMapping("/actuator/health")
public class ScannerHealthIndicator {

    private final SkillScannerService scannerService;

    @GetMapping("/scanner")
    public ResponseEntity<Map<String, Object>> scannerHealth() {
        try {
            boolean healthy = scannerService.isHealthy();
            Map<String, Object> health = Map.of(
                "status", healthy ? "UP" : "DOWN",
                "timestamp", System.currentTimeMillis()
            );
            return healthy
                ? ResponseEntity.ok(health)
                : ResponseEntity.status(503).body(health);
        } catch (Exception e) {
            return ResponseEntity.status(503).body(Map.of(
                "status", "DOWN",
                "error", e.getMessage(),
                "timestamp", System.currentTimeMillis()
            ));
        }
    }
}
```

```java
// SkillScannerService.java
public boolean isHealthy() {
    try {
        HttpResponse<String> response = httpClient.get(baseUrl + "/health");
        return response.statusCode() == 200;
    } catch (Exception e) {
        log.warn("Scanner health check failed", e);
        return false;
    }
}
```

**Expected effect**:
- Quick status check of the Scanner service.
- Integration with the monitoring system.
- Support for automated health checks.

---

#### 5. Add detailed metrics and logs

**Problem**: There are no detailed monitoring metrics.

**Solution**:

```java
// Add Micrometer metrics.
@Component
public class ScannerMetrics {

    private final MeterRegistry registry;
    private final Counter scanSuccessCounter;
    private final Counter scanFailureCounter;
    private final Timer scanDurationTimer;

    public ScannerMetrics(MeterRegistry registry) {
        this.registry = registry;
        this.scanSuccessCounter = Counter.builder("scanner.scans.success")
            .description("Number of successful scans")
            .register(registry);
        this.scanFailureCounter = Counter.builder("scanner.scans.failure")
            .description("Number of failed scans")
            .register(registry);
        this.scanDurationTimer = Timer.builder("scanner.scan.duration")
            .description("Scan duration")
            .register(registry);
    }

    public void recordSuccess() {
        scanSuccessCounter.increment();
    }

    public void recordFailure() {
        scanFailureCounter.increment();
    }

    public Timer.Sample startTimer() {
        return Timer.start(registry);
    }
}
```

**Expected effect**:
- Detailed performance metrics.
- Prometheus monitoring support.
- Easier troubleshooting.

---

#### 6. Add a temporary file cleanup job

**Problem**: Temporary files can leak.

**Solution**:

```java
@Scheduled(cron = "0 0 2 * * ?") // Run every day at 02:00.
public void cleanupOrphanedTempFiles() {
    Path tempDir = Paths.get("/tmp/skillhub-scans");
    if (!Files.exists(tempDir)) {
        return;
    }

    try (Stream<Path> files = Files.walk(tempDir)) {
        long cutoffTime = System.currentTimeMillis() - TimeUnit.HOURS.toMillis(1);

        files.filter(Files::isRegularFile)
             .filter(path -> {
                 try {
                     return Files.getLastModifiedTime(path).toMillis() < cutoffTime;
                 } catch (IOException e) {
                     return false;
                 }
             })
             .forEach(path -> {
                 try {
                     Files.delete(path);
                     log.info("Cleaned up orphaned temp file: {}", path);
                 } catch (IOException e) {
                     log.warn("Failed to delete orphaned temp file: {}", path, e);
                 }
             });
    } catch (IOException e) {
        log.error("Failed to cleanup orphaned temp files", e);
    }
}
```

**Configuration**:

```yaml
skillhub:
  security:
    scanner:
      temp-file-cleanup:
        enabled: true
        cron: "0 0 2 * * ?"  # Every day at 02:00.
        retention-hours: 1  # Keep files from the last hour.
```

**Expected effect**:
- Orphaned files are removed automatically.
- Disk space is not exhausted.
- Regular maintenance.

---

## Implementation plan

### Phase 1: Urgent fixes (1-2 days)

1. Implement timeout monitoring (P0).
2. Add a basic health check endpoint (P2).

### Phase 2: Stability improvements (1 week)

1. Implement the circuit breaker (P1).
2. Optimize the retry policy (P1).
3. Add detailed metrics and logs (P2).

### Phase 3: Operations improvements (2 weeks)

1. Add the temporary file cleanup job (P2).
2. Complete the monitoring and alert rules.
3. Write the operations manual.

---

## Technical dependencies

### New dependencies

```xml
<!-- Resilience4j circuit breaker and retry -->
<dependency>
    <groupId>io.github.resilience4j</groupId>
    <artifactId>resilience4j-spring-boot3</artifactId>
    <version>2.1.0</version>
</dependency>

<!-- Micrometer metrics (already included in Spring Boot) -->
<dependency>
    <groupId>io.micrometer</groupId>
    <artifactId>micrometer-registry-prometheus</artifactId>
</dependency>
```

### Configuration changes

Add the following to `application.yml`:
- Resilience4j circuit breaker configuration
- Resilience4j retry configuration
- Scanner timeout monitoring configuration
- Temporary file cleanup configuration

---

## Test plan

### Unit tests

- [ ] Timeout monitoring logic
- [ ] Circuit breaker trip and recovery
- [ ] Retry policy
- [ ] Health check endpoint
- [ ] Temporary file cleanup

### Integration tests

- [ ] Scanner service down
- [ ] Scanner service slow
- [ ] Scanner service returns an error
- [ ] Circuit breaker behavior under high load

### Performance tests

- [ ] Circuit breaker performance impact
- [ ] Retry policy performance impact
- [ ] Monitoring metrics performance impact

---

## Related documents

- [Failure impact analysis](./failure-impact-analysis.md)
- [Operations and monitoring guide](./monitoring-guide.md)
- [Configuration](./configuration.md)
