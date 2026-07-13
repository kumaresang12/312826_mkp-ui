#!/bin/sh
# startup.sh — fetches branding config.json from CDN (S3-backed) before
# the env-var replacement pass and server start.

set -e

CONFIG_DEST="./build/config.json"

# CONFIG_JSON_URL can be set explicitly; falls back to <CDN_URL>/config.json
if [ -n "${CONFIG_JSON_URL}" ]; then
  FETCH_URL="${CONFIG_JSON_URL}"
elif [ -n "${CDN_URL}" ]; then
  # Strip any trailing slash before appending the path
  FETCH_URL="${CDN_URL%/}/config.json"
else
  echo "WARNING: Neither CONFIG_JSON_URL nor CDN_URL is set. Skipping config.json fetch."
  FETCH_URL=""
fi

if [ -n "${FETCH_URL}" ]; then
  echo "Fetching config.json from: ${FETCH_URL}"

  # --fail: treat HTTP 4xx/5xx as error
  # --silent --show-error: suppress progress but show errors
  # --max-time 15: hard timeout per attempt
  # --retry 3 / --retry-delay 3: retry on transient failures
  if curl --fail \
          --silent \
          --show-error \
          --max-time 15 \
          --retry 3 \
          --retry-delay 3 \
          --output "${CONFIG_DEST}" \
          "${FETCH_URL}"; then
    echo "config.json fetched successfully."
  else
    echo "WARNING: Failed to fetch config.json from CDN. Falling back to bundled default."
  fi
else
  echo "No CDN URL configured — using bundled config.json."
fi

# Hand off to the existing env-var replacement script which also starts the server.
exec /neumpuiuser/replaceenv.sh
