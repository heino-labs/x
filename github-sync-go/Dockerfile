# syntax=docker/dockerfile:1

FROM docker.io/library/golang:1.27-alpine AS build
WORKDIR /src
COPY go.mod go.sum* ./
RUN --mount=type=cache,target=/go/pkg/mod go mod download
COPY . .
RUN --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/github-sync ./cmd/github-sync

FROM docker.io/library/alpine:3.22
RUN apk add --no-cache git ca-certificates tini && \
    addgroup -S -g 10001 app && adduser -S -u 10001 -G app app && \
    mkdir -p /var/lib/skillhub-github-sync && \
    chown app:app /var/lib/skillhub-github-sync && chmod 0700 /var/lib/skillhub-github-sync
COPY --from=build /out/github-sync /usr/local/bin/github-sync

ENV SKILLHUB_GITHUB_SYNC_TEMP_ROOT=/var/lib/skillhub-github-sync \
    SKILLHUB_GITHUB_SYNC_HEALTH_ADDR=:8090 \
    HOME=/tmp
USER app
EXPOSE 8090
HEALTHCHECK --interval=15s --timeout=3s --start-period=20s --retries=4 \
  CMD wget -qO- http://127.0.0.1:8090/health/live >/dev/null || exit 1
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["/usr/local/bin/github-sync"]
