# Observability Developer Integration Guide

This document explains how HT PLUS code joins the unified log correlation and trace standards.
Developers do not need to operate MDC, the OpenTelemetry SDK or the SkyWalking API directly.

## 1. Unified Standard

| Information | Source | Log field | Propagation |
|---|---|---|---|
| Request correlation ID | `RequestIdFilter` / `RequestIdAccessor` | `request.id` | `X-Request-Id` |
| Distributed Trace ID | Micrometer Tracing | `trace.id` | W3C `traceparent` |
| Span ID | Micrometer Tracing | `span.id` | Current Trace Scope |

`request.id` is the request/audit correlation identifier of HT PLUS. It is not the same as `trace.id`.
Keep `request.id` when a request has no tracing.

## 2. Run Modes

Select one mode with `SKILLHUB_TRACING_MODE`. Restart the application after a change:

- `none`: Default Trace mode. There is no in-application Trace SDK and no Trace OTLP export. Only `request.id` is kept. The independent business Logs switch is not limited by this mode.
- `otel-sdk`: Uses Micrometer Tracing + OTel Bridge. It exports to the Collector only after you configure
  `MANAGEMENT_OTLP_TRACING_ENDPOINT`.
- `external-agent`: The in-application Tracer is NOOP. The deployment environment provides the single external Agent.
  HT PLUS can validate only its own configuration and cannot identify an arbitrary JVM Agent. The single Agent is a deployment check item.

Do not configure a TRACE OTLP endpoint in `none`/`external-agent` mode. Do not combine `otel-sdk` with an external Tracing Agent
in the same process.

Business analytics uses a separate LoggerProvider that is off by default. It does not bridge application logs or change Trace sampling.
Production points add only domain snapshots, which enter the queue after commit. Events and fields must pass the unified mapper whitelist.
For the development/deployment contract, see [business event Logs](./business-event-logs.md). Do not reconnect audit or reliable notification to lossy telemetry.

## 3. Developer Integration Methods

### 3.1 Normal HTTP Requests

You do not need to add code. `RequestIdFilter` generates or validates `X-Request-Id` and clears the
thread context at the end of the request. In `otel-sdk` mode, Micrometer Tracing creates the HTTP Observation and Trace.

Business code must not:

- write request correlation fields with `MDC.put` / `MDC.remove`;
- parse or assemble `traceparent` manually;
- output the full MDC Map in logs.

### 3.2 Spring Async Tasks

Prefer the existing `skillhubEventExecutor`:

```java
@Async("skillhubEventExecutor")
public void handleEvent(SkillPublishedEvent event) {
    // Just log. request.id/trace.id/span.id are restored from the context at submit time.
}
```

When you add a Spring-managed thread pool, inject the unified
`ContextPropagatingTaskDecorator`. Do not copy MDC yourself:

```java
@Bean
ThreadPoolTaskExecutor myExecutor(
        ContextPropagatingTaskDecorator contextDecorator
) {
    ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
    executor.setTaskDecorator(contextDecorator);
    executor.initialize();
    return executor;
}
```

This decorator captures, restores and clears `RequestIdAccessor` and the OTel Observation Scope.

### 3.3 Internal HTTP Services

Internal service calls must use the Spring-managed `WebClient.Builder`. In `otel-sdk` mode, it then
propagates the W3C Trace Context automatically:

```java
@Bean
HttpClient scannerClient(
        WebClient.Builder builder
) {
    return new WebClientHttpClient(builder.build());
}
```

Scanner is the internal client that is currently integrated. When you add an internal client, add a test that asserts the request contains a valid
`traceparent`.

### 3.4 External HTTP Services

For external services that users configure, such as GitLab and third-party APIs, do not reuse the internal observation Builder.
Do not delete headers manually. Use a client that explicitly does not integrate HT PLUS Observation, and add a test that asserts the request does not contain
`traceparent`.

### 3.5 Redis Stream and Scheduled Tasks

Redis Stream is integrated with generic message propagation through `MessageObservationSupport`:

- The Producer writes `traceparent`, `tracestate` and the controlled `skillhub.request_id` to the Stream
  transport metadata. It does not change business objects such as `ScanTask`;
- `AbstractStreamConsumer` extracts the context for each message and creates a `CONSUMER` Observation. It restores the original thread state in
  `finally`;
- When the Consumer calls Scanner, the Spring-managed `WebClient` creates a child Span of the same Trace automatically;
- Retry publication occurs in the current Consumer Scope, and the new message carries the correlation context. When the Reclaimer processes the original message,
  it extracts the context again from the message and does not inherit the context of the Reclaimer thread;
- `none` and `external-agent` modes still propagate the Request ID. The mode in which the application guarantees a full W3C Trace is
  `otel-sdk`. The cross-Stream Trace capability of an external Agent depends on the Agent plugin.

A new Redis Stream Consumer must extend `AbstractStreamConsumer`. A new Producer must call
`MessageObservationSupport.observePublish`. Other message middleware implements only the `MessageCarrierAdapter` for its own carrier.
The propagation core does not depend on Redis, Redisson or `Map`. Do not copy context in business DTOs, MDC
or log code.

A regular `@Scheduled` task has no upstream message carrier and stays an independent background boundary. For long-term task correlation, use a
stable task ID. Do not keep an arbitrary historical HTTP Span as a very long parent Span.

## 4. Extension Points

| Extension need | Extend here | Do not change |
|---|---|---|
| New request correlation source | `RequestIdFilter` / `RequestIdAccessor` | Business Controller, DTO |
| New thread context | `RequestIdThreadLocalAccessor` / `ContextRegistry` | The `MDC` code of each task |
| New Tracing backend | Micrometer Bridge / Collector configuration | Business services |
| New log field | `SkillHubEcsEncoder` whitelist | "Output all MDC" |
| New internal HTTP client | Spring `WebClient.Builder` + propagation test | Delete headers with a URL regex |
| New external HTTP client | Separate client build entry + no-propagation test | Depend on global default behavior |
| New message queue boundary | `MessageObservationSupport` + `MessageCarrierAdapter` | Business DTOs, manual MDC/OTel API |

## 5. Integration Acceptance Checklist

When you add an execution boundary or client, add at least:

1. The business result does not change in `none` mode;
2. The `traceparent` of an internal call is valid in `otel-sdk` mode;
3. An external call does not carry `traceparent`;
4. After thread reuse, the context is cleared and does not mix between requests;
5. The logs contain only whitelisted fields such as `request.id`, `trace.id` and `span.id`;
6. An unavailable Collector does not affect the business result.
7. The message Producer/Consumer use the same Trace, the Request ID does not mix, and retry and Reclaimer do not lose the correlation.

Run backend verification with:

```bash
make test-backend-app
```

For integration chain changes, also run the related local build and tests:

```bash
make build
make test
```
