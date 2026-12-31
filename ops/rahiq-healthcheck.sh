#!/usr/bin/env bash
set -Eeuo pipefail

HEALTHCHECK_URL=${HEALTHCHECK_URL:-http://127.0.0.1:3000/api/health}
CURL_BIN=${CURL_BIN:-/usr/bin/curl}
LOGGER_BIN=${LOGGER_BIN:-/usr/bin/logger}

if ! response=$("$CURL_BIN" --fail --silent --show-error --max-time 10 "$HEALTHCHECK_URL" 2>&1); then
  message="Health check request failed for ${HEALTHCHECK_URL}: ${response}"
  "$LOGGER_BIN" -p daemon.err -t rahiq-healthcheck -- "$message" || true
  printf '%s\n' "$message" >&2
  exit 1
fi

if [[ "$response" != *'"ok":true'* ]]; then
  message="Health check returned an unexpected response for ${HEALTHCHECK_URL}"
  "$LOGGER_BIN" -p daemon.err -t rahiq-healthcheck -- "$message" || true
  printf '%s\n' "$message" >&2
  exit 1
fi
