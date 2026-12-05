#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
OUT_DIR="${ROOT_DIR}/packages/site/public/data"

if [[ -f "${ROOT_DIR}/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "${ROOT_DIR}/.env"
  set +a
fi

echo "[sync] 1/2 Exporting 256 static shards from ClickHouse..."
python3 "${ROOT_DIR}/packages/pipeline/export_shards.py" --out "${OUT_DIR}"

if [[ -n "${R2_REMOTE:-}" ]] && command -v rclone >/dev/null 2>&1; then
  echo "[sync] 2/2 Syncing static shards to Cloudflare R2 (${R2_REMOTE})..."
  rclone sync "${OUT_DIR}" "${R2_REMOTE}" \
    --transfers 16 \
    --checkers 16 \
    --header-upload "Cache-Control: public, max-age=1800"
  echo "[sync] Done."
else
  echo "[sync] 2/2 Skipped R2 upload (set R2_REMOTE in .env and install rclone to enable)."
fi
