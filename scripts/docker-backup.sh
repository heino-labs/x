#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE=(docker compose -f "$ROOT/docker-compose.full.yml")
OUT="${1:-$ROOT/backups}"
STAMP="$(date +%Y%m%d-%H%M%S)"

mkdir -p "$OUT"
chmod 700 "$OUT"

"${COMPOSE[@]}" exec -T postgres pg_dump -U skillhub -d skillhub -Fc > "$OUT/postgres-$STAMP.dump"

BACKEND_ID="$("${COMPOSE[@]}" ps -q backend)"
if [[ -z "$BACKEND_ID" ]]; then
  echo "Backend container is not running" >&2
  exit 1
fi
STORAGE_VOLUME="$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/var/lib/skillhub/storage"}}{{.Name}}{{end}}{{end}}' "$BACKEND_ID")"
if [[ -z "$STORAGE_VOLUME" ]]; then
  echo "Storage volume not found on backend container" >&2
  exit 1
fi

docker run --rm \
  -v "$STORAGE_VOLUME":/data:ro \
  -v "$OUT":/backup \
  alpine sh -c "tar czf /backup/storage-$STAMP.tar.gz -C /data ."

sha256sum "$OUT/postgres-$STAMP.dump" "$OUT/storage-$STAMP.tar.gz" > "$OUT/sha256-$STAMP.txt" 2>/dev/null || \
  shasum -a 256 "$OUT/postgres-$STAMP.dump" "$OUT/storage-$STAMP.tar.gz" > "$OUT/sha256-$STAMP.txt"

echo "Backup written to $OUT"
echo "  postgres-$STAMP.dump"
echo "  storage-$STAMP.tar.gz"
echo "  sha256-$STAMP.txt"
