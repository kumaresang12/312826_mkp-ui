#!/bin/sh
# startup.sh — fetches branding config.json from S3 before
# the env-var replacement pass and server start.

set -e

CONFIG_DEST="./build/config.json"
IMDS="http://169.254.169.254"

# ---------------------------------------------------------------------------
# Fetch AWS credentials from instance metadata (supports IMDSv2 and IMDSv1)
# ---------------------------------------------------------------------------
fetch_s3_config() {
  S3_URI="$1"

  echo "Attempting to fetch credentials from IMDS..."

  # Try IMDSv2 first (PUT to get token)
  IMDS_TOKEN=$(curl -s -f -X PUT "${IMDS}/latest/api/token" \
    -H "X-aws-ec2-metadata-token-ttl-seconds: 21600" 2>/dev/null || echo "")

  if [ -n "${IMDS_TOKEN}" ]; then
    echo "IMDSv2 token obtained."
    AUTH_HEADER="-H X-aws-ec2-metadata-token:${IMDS_TOKEN}"
    ROLE_NAME=$(curl -s -f ${AUTH_HEADER} \
      "${IMDS}/latest/meta-data/iam/security-credentials/" 2>/dev/null || echo "")
  else
    echo "IMDSv2 unavailable, trying IMDSv1..."
    ROLE_NAME=$(curl -s -f \
      "${IMDS}/latest/meta-data/iam/security-credentials/" 2>/dev/null || echo "")
  fi

  if [ -z "${ROLE_NAME}" ]; then
    echo "WARNING: No IAM role found on this node. Cannot fetch from S3."
    return 1
  fi

  echo "Node IAM role: ${ROLE_NAME}"

  # Get temporary credentials
  if [ -n "${IMDS_TOKEN}" ]; then
    CREDS=$(curl -s -f ${AUTH_HEADER} \
      "${IMDS}/latest/meta-data/iam/security-credentials/${ROLE_NAME}" 2>/dev/null)
  else
    CREDS=$(curl -s -f \
      "${IMDS}/latest/meta-data/iam/security-credentials/${ROLE_NAME}" 2>/dev/null)
  fi

  if [ -z "${CREDS}" ]; then
    echo "WARNING: Failed to retrieve credentials for role ${ROLE_NAME}."
    return 1
  fi

  # Export credentials as env vars so aws CLI picks them up directly
  export AWS_ACCESS_KEY_ID=$(echo "${CREDS}" | grep -o '"AccessKeyId":"[^"]*"' | cut -d'"' -f4)
  export AWS_SECRET_ACCESS_KEY=$(echo "${CREDS}" | grep -o '"SecretAccessKey":"[^"]*"' | cut -d'"' -f4)
  export AWS_SESSION_TOKEN=$(echo "${CREDS}" | grep -o '"Token":"[^"]*"' | cut -d'"' -f4)
  export AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION:-ca-central-1}"

  echo "Fetching config.json from S3: ${S3_URI}"
  if aws s3 cp "${S3_URI}" "${CONFIG_DEST}"; then
    echo "config.json fetched successfully from S3."
    return 0
  else
    echo "WARNING: aws s3 cp failed. Falling back to bundled default."
    return 1
  fi
}

# ---------------------------------------------------------------------------
# Main — resolve fetch method based on available env vars
# ---------------------------------------------------------------------------
if [ -n "${CONFIG_JSON_S3_URI}" ]; then
  fetch_s3_config "${CONFIG_JSON_S3_URI}" || true

elif [ -n "${CONFIG_JSON_URL}" ]; then
  echo "Fetching config.json from URL: ${CONFIG_JSON_URL}"
  curl --fail --silent --show-error --max-time 15 --retry 3 --retry-delay 3 \
    --output "${CONFIG_DEST}" "${CONFIG_JSON_URL}" \
    && echo "config.json fetched successfully." \
    || echo "WARNING: curl fetch failed. Falling back to bundled default."

elif [ -n "${CDN_URL}" ]; then
  FETCH_URL="${CDN_URL%/}/config.json"
  echo "Fetching config.json from CDN_URL: ${FETCH_URL}"
  curl --fail --silent --show-error --max-time 15 --retry 3 --retry-delay 3 \
    --output "${CONFIG_DEST}" "${FETCH_URL}" \
    && echo "config.json fetched successfully." \
    || echo "WARNING: curl fetch failed. Falling back to bundled default."

else
  echo "WARNING: No CONFIG_JSON_S3_URI, CONFIG_JSON_URL, or CDN_URL set. Using bundled default."
fi

# Hand off to the existing env-var replacement script which also starts the server.
exec /neumpuiuser/replaceenv.sh
