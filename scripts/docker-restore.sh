#!/usr/bin/env bash
# Restores a backup into the running Docker stack. This REPLACES the current database and storage.
# Run scripts/docker-backup-verify.sh STAMP first, and take a fresh backup with make docker-backup.
# Usage: scripts/docker-restore.sh STAMP
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE=(docker compose -f "$ROOT/docker-compose.yml")
DIR="${BACKUP_DIR:-$ROOT/backups}"
STAMP="${1:?Usage: $0 STAMP (for example 20261208-043226)}"

(cd "$DIR" && sed 's#/backup/##' "sha256-$STAMP.txt" | sha256sum -c -)

read -r -p "Replace the current database and storage with backup $STAMP? Type RESTORE: " answer
[[ "$answer" == "RESTORE" ]] || { echo "Cancelled"; exit 1; }

STORAGE_VOLUME="$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/var/lib/skillhub/storage"}}{{.Name}}{{end}}{{end}}' "$("${COMPOSE[@]}" ps -aq backend)")"
[[ -n "$STORAGE_VOLUME" ]] || { echo "Storage volume not found on backend container" >&2; exit 1; }

"${COMPOSE[@]}" stop web backend backup
"${COMPOSE[@]}" exec -T postgres psql -U skillhub -d postgres -v ON_ERROR_STOP=1 \
  -c "drop database if exists skillhub with (force)" -c "create database skillhub owner skillhub"
"${COMPOSE[@]}" exec -T postgres pg_restore -U skillhub -d skillhub --no-owner --exit-on-error < "$DIR/postgres-$STAMP.dump"
docker run --rm -v "$STORAGE_VOLUME":/data -v "$DIR":/backup:ro,z docker.io/library/alpine \
  sh -c "find /data -mindepth 1 -delete && tar xzf /backup/storage-$STAMP.tar.gz -C /data"
"${COMPOSE[@]}" start backend web backup
echo "Restored $STAMP. Check the web UI, then the backend log."
