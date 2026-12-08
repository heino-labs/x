#!/usr/bin/env bash
# Proves that a backup can be restored, without touching the running stack:
# checks the checksums, restores the dump into a throwaway PostgreSQL container,
# counts the main tables and lists the storage archive.
# Usage: scripts/docker-backup-verify.sh [STAMP]   (default: newest backup)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIR="${BACKUP_DIR:-$ROOT/backups}"
STAMP="${1:-$(ls "$DIR"/postgres-*.dump 2>/dev/null | sed 's#.*/postgres-\(.*\)\.dump#\1#' | sort | tail -1)}"
[[ -n "$STAMP" ]] || { echo "No backup found in $DIR" >&2; exit 1; }

echo "Verifying backup $STAMP"
(cd "$DIR" && sed 's#/backup/##' "sha256-$STAMP.txt" | sha256sum -c -)

NAME="htplus-restore-check-$$"
trap 'docker rm -f "$NAME" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$NAME" -e POSTGRES_PASSWORD=verify -e POSTGRES_DB=skillhub \
  -v "$DIR":/backup:ro,z docker.io/library/postgres:16-alpine >/dev/null
until docker exec "$NAME" pg_isready -U postgres -d skillhub >/dev/null 2>&1; do sleep 1; done
sleep 2
docker exec "$NAME" pg_restore -U postgres -d skillhub --no-owner --exit-on-error "/backup/postgres-$STAMP.dump"
docker exec "$NAME" psql -U postgres -d skillhub -tA -c \
  "select 'users=' || (select count(*) from user_account) || ' skills=' || (select count(*) from skill) || ' versions=' || (select count(*) from skill_version) || ' flyway=' || (select max(version::int) from flyway_schema_history where version ~ '^[0-9]+$')"
echo "storage files=$(tar tzf "$DIR/storage-$STAMP.tar.gz" | grep -vc '/$')"
echo "Backup $STAMP restores cleanly."
