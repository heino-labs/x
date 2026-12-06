#!/bin/sh
# Source-tree trial only; local host backend and pinned demo config.
set -eu
ROOT=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
STATE_DIR=${BUSINESS_LOGS_DEMO_STATE_DIR:-$ROOT/.dev/business-logs}
COMMAND=${1:-status}
[ "$#" -eq 0 ] || shift

if [ "$COMMAND" = run-host ]; then
  if [ -f "$STATE_DIR/host-port" ]; then
    SKILLHUB_BUSINESS_LOGS_ENABLED=true
    SKILLHUB_BUSINESS_LOGS_ENDPOINT="http://127.0.0.1:$(cat "$STATE_DIR/host-port")/v1/logs"
    export SKILLHUB_BUSINESS_LOGS_ENABLED SKILLHUB_BUSINESS_LOGS_ENDPOINT
  fi
  exec "$@"
fi

export SKILLHUB_BUSINESS_LOGS_NETWORK=${SKILLHUB_BUSINESS_LOGS_NETWORK:-skillhub-business-logs-demo}
export SKILLHUB_BUSINESS_LOGS_DEMO_PORT=${SKILLHUB_BUSINESS_LOGS_DEMO_PORT:-4318}
export SKILLHUB_BUSINESS_LOGS_DEMO_PROJECT=${SKILLHUB_BUSINESS_LOGS_DEMO_PROJECT:-skillhub-business-logs-demo}
compose() {
  docker compose -p "$SKILLHUB_BUSINESS_LOGS_DEMO_PROJECT" -f "$ROOT/docs/examples/business-event-logs/compose.yaml" "$@"
}
case "$COMMAND" in
  up)
    docker network inspect "$SKILLHUB_BUSINESS_LOGS_NETWORK" >/dev/null 2>&1 || docker network create "$SKILLHUB_BUSINESS_LOGS_NETWORK" >/dev/null
    compose up -d --force-recreate
    mkdir -p "$STATE_DIR"
    printf '%s\n' "$SKILLHUB_BUSINESS_LOGS_DEMO_PORT" >"$STATE_DIR/host-port"
    echo 'Collector ready. Start/restart the host backend with make dev-server.'
    ;;
  status) compose ps ;;
  records|verify)
    command -v jq >/dev/null || { echo 'Install jq to query demo records' >&2; exit 1; }
    scratch=$(mktemp -d "${TMPDIR:-/tmp}/skillhub-business-logs.XXXXXX")
    trap 'rm -rf "$scratch"' EXIT HUP INT TERM
    compose cp business-logs-collector:/data/business-logs.json "$scratch/records.jsonl" >/dev/null
    if [ "$COMMAND" = records ]; then
      cat "$scratch/records.jsonl"
    else
      jq -e -s --arg event "${BUSINESS_LOGS_EXPECT_EVENT:-skill.download.prepared}" \
        'any(.[].resourceLogs[].scopeLogs[].logRecords[].attributes[]; .key == "skillhub.event.name" and .value.stringValue == $event)' \
        "$scratch/records.jsonl" >/dev/null
      printf 'Verified event.name=%s in actual Collector records\n' "${BUSINESS_LOGS_EXPECT_EVENT:-skill.download.prepared}"
    fi
    ;;
  down)
    rm -f "$STATE_DIR/host-port"
    compose stop
    echo 'Collector stopped; container records and external network retained. Restart a running host backend to disable collection.'
    ;;
  *) echo 'Usage: business-logs-demo.sh up|status|records|verify|down|run-host command...' >&2; exit 1 ;;
esac
