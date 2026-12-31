#!/usr/bin/env bash
set -Eeuo pipefail

ARCHIVE=${1:?usage: deploy-on-server.sh ARCHIVE APP_ROOT SERVICE APP_USER PORT RELEASE_ID}
APP_ROOT=${2:?missing app root}
SERVICE=${3:?missing systemd service}
APP_USER=${4:?missing app user}
PORT=${5:?missing app port}
RELEASE_ID=${6:?missing release id}

[[ "$APP_ROOT" == /* ]] || { echo "APP_ROOT must be absolute" >&2; exit 2; }
[[ "$SERVICE" =~ ^[A-Za-z0-9_.@-]+$ ]] || { echo "Invalid service name" >&2; exit 2; }
[[ "$APP_USER" =~ ^[A-Za-z0-9_.-]+$ ]] || { echo "Invalid app user" >&2; exit 2; }
[[ "$PORT" =~ ^[0-9]+$ ]] || { echo "Invalid port" >&2; exit 2; }
[[ "$RELEASE_ID" =~ ^[a-f0-9]{7,40}$ ]] || { echo "Invalid release id" >&2; exit 2; }
[[ -f "$ARCHIVE" ]] || { echo "Release archive not found: $ARCHIVE" >&2; exit 2; }

RELEASE="$APP_ROOT/releases/$RELEASE_ID"
CURRENT="$APP_ROOT/current"
PREVIOUS=""
if [[ -L "$CURRENT" || -d "$CURRENT" ]]; then
  PREVIOUS=$(readlink -f "$CURRENT" || true)
fi

install -d -o "$APP_USER" -g "$APP_USER" "$APP_ROOT/releases" "$RELEASE"
tar -xzf "$ARCHIVE" -C "$RELEASE"
chown -R "$APP_USER:$APP_USER" "$RELEASE"
su -s /bin/bash -c "cd '$RELEASE' && corepack pnpm install --prod --frozen-lockfile" "$APP_USER"
ln -sfn "$RELEASE" "$CURRENT"
systemctl restart "$SERVICE"

if ! curl --fail --silent --show-error --retry 15 --retry-connrefused --retry-delay 2 \
  "http://127.0.0.1:$PORT/api/health" >/dev/null; then
  echo "Health check failed for $RELEASE_ID; restoring previous release" >&2
  if [[ -n "$PREVIOUS" && -d "$PREVIOUS" ]]; then
    ln -sfn "$PREVIOUS" "$CURRENT"
    systemctl restart "$SERVICE" || true
  else
    rm -f "$CURRENT"
    systemctl stop "$SERVICE" || true
  fi
  exit 1
fi

echo "Release $RELEASE_ID deployed and health check passed"
