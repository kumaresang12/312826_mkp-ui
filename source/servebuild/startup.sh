#!/bin/sh
# startup.sh — fetches branding config.json from S3 (or CDN) before
# the env-var replacement pass and server start.

set -e

CONFIG_DEST="./build/config.json"

# Force AWS CLI to use IMDSv2 (required on EKS clusters with IMDSv2 enforced).
export AWS_EC2_METADATA_SERVICE_ENDPOINT_MODE=IPv4

# CONFIG_JSON_S3_URI  : s3://bucket/path/config.json  — uses aws s3 cp (signed, node IAM role)
# CONFIG_JSON_URL     : https://...                    — uses curl (public CDN URLs only)
# CDN_URL             : fallback, appends /config.json and uses curl

if [ -n "${CONFIG_JSON_S3_URI}" ]; then
  echo "Fetching config.json from S3: ${CONFIG_JSON_S3_URI}"
  if aws s3 cp "${CONFIG_JSON_S3_URI}" "${CONFIG_DEST}"; then
    echo "config.json fetched successfully from S3."
  else
    echo "WARNING: aws s3 cp failed. Falling back to bundled default."
  fi

elif [ -n "${CONFIG_JSON_URL}" ]; then
  echo "Fetching config.json from URL: ${CONFIG_JSON_URL}"
  if curl --fail --silent --show-error --max-time 15 --retry 3 --retry-delay 3 \
          --output "${CONFIG_DEST}" "${CONFIG_JSON_URL}"; then
    echo "config.json fetched successfully."
  else
    echo "WARNING: curl fetch failed. Falling back to bundled default."
  fi

elif [ -n "${CDN_URL}" ]; then
  FETCH_URL="${CDN_URL%/}/config.json"
  echo "Fetching config.json from CDN_URL: ${FETCH_URL}"
  if curl --fail --silent --show-error --max-time 15 --retry 3 --retry-delay 3 \
          --output "${CONFIG_DEST}" "${FETCH_URL}"; then
    echo "config.json fetched successfully."
  else
    echo "WARNING: curl fetch failed. Falling back to bundled default."
  fi

else
  echo "WARNING: No CONFIG_JSON_S3_URI, CONFIG_JSON_URL, or CDN_URL set. Using bundled default."
fi

# Hand off to the existing env-var replacement script which also starts the server.
exec /neumpuiuser/replaceenv.sh
