#!/usr/bin/env bash
set -euo pipefail

# EVOX Kıymetli Madenler — Günlük Doğrulanmış Delil Kasası Yedekleme Betiği
# İzole dizinler: /var/www/evox/vps-data -> /var/backups/evox-db/
# Belgin dizinlerine ve yedeklerine ASLA dokunmaz.

DATA_DIR="${EVOX_DATA_DIR:-/var/www/evox/vps-data}"
BACKUP_DIR="${EVOX_BACKUP_DIR:-/var/backups/evox-db}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
ARCHIVE="${BACKUP_DIR}/evox-data-${STAMP}.tar.gz"
SHA_FILE="${ARCHIVE}.sha256"

mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"

if [ ! -d "${DATA_DIR}" ]; then
  echo "ERROR: DATA_DIR not found: ${DATA_DIR}" >&2
  exit 1
fi

tar -czf "${ARCHIVE}" -C "$(dirname "${DATA_DIR}")" "$(basename "${DATA_DIR}")"
chmod 600 "${ARCHIVE}"
sha256sum "${ARCHIVE}" > "${SHA_FILE}"
chmod 600 "${SHA_FILE}"

# Restore verification test into isolated temp directory
TEST_DIR="$(mktemp -d)"
trap 'rm -rf "${TEST_DIR}"' EXIT
sha256sum -c "${SHA_FILE}" >/dev/null
tar -xzf "${ARCHIVE}" -C "${TEST_DIR}"
test -d "${TEST_DIR}/$(basename "${DATA_DIR}")"

# Rotate backups older than 30 days
find "${BACKUP_DIR}" -name 'evox-data-*.tar.gz*' -mtime +30 -delete

echo "OK: backup=${ARCHIVE} sha256=$(awk '{print $1}' "${SHA_FILE}") restore_verified=true"
