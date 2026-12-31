#!/usr/bin/env bash
set -Eeuo pipefail

# Configure these in /etc/rahiq/backup.env; never commit database credentials.
: "${MYSQL_DATABASE:?Set MYSQL_DATABASE in /etc/rahiq/backup.env}"
MYSQL_DEFAULTS_FILE=${MYSQL_DEFAULTS_FILE:-/etc/rahiq/mysql-backup.cnf}
BACKUP_DIR=${BACKUP_DIR:-/var/backups/rahiq}
RETENTION_DAYS=${RETENTION_DAYS:-14}
BACKUP_FILES_DIR=${BACKUP_FILES_DIR:-}

[[ -r "$MYSQL_DEFAULTS_FILE" ]] || { echo "Cannot read $MYSQL_DEFAULTS_FILE" >&2; exit 2; }
install -d -m 700 "$BACKUP_DIR"
chmod 600 "$MYSQL_DEFAULTS_FILE"
STAMP=$(date -u +%Y-%m-%dT%H-%M-%SZ)
TMP="$BACKUP_DIR/.mysql-$STAMP.sql.gz.tmp"
OUT="$BACKUP_DIR/mysql-$STAMP.sql.gz"

mysqldump --defaults-extra-file="$MYSQL_DEFAULTS_FILE" \
  --single-transaction --routines --events --hex-blob --databases "$MYSQL_DATABASE" \
  | gzip -9 > "$TMP"
chmod 600 "$TMP"
mv "$TMP" "$OUT"

if [[ -n "$BACKUP_FILES_DIR" ]]; then
  [[ -d "$BACKUP_FILES_DIR" ]] || { echo "BACKUP_FILES_DIR not found" >&2; exit 2; }
  tar -czf "$BACKUP_DIR/files-$STAMP.tar.gz" -C "$(dirname "$BACKUP_FILES_DIR")" "$(basename "$BACKUP_FILES_DIR")"
  chmod 600 "$BACKUP_DIR/files-$STAMP.tar.gz"
fi

find "$BACKUP_DIR" -type f \( -name 'mysql-*.sql.gz' -o -name 'files-*.tar.gz' \) \
  -mtime "+$RETENTION_DAYS" -delete

echo "Local MySQL backup completed: $OUT"
echo "WARNING: this is a local backup only; configure an encrypted off-site copy and test restore before relying on it."
