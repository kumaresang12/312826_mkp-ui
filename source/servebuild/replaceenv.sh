#!/bin/sh

set -e

# Replacing environment variables globally in build folder
find ./build -type f -exec sed -i 's|###APP_URL###|'${APP_URL}'|gI' {} \;
find ./build -type f -exec sed -i 's|###API_URL###|'${API_URL}'|gI' {} \;
find ./build -type f -exec sed -i 's|###MYWD_IV###|'${MYWD_IV}'|gI' {} \;
find ./build -type f -exec sed -i 's|###MYWD_KEY###|'${MYWD_KEY}'|gI' {} \;
find ./build -type f -exec sed -i 's|###WEBSOCKET_URL###|'${WEBSOCKET_URL}'|gI' {} \;
find ./build -type f -exec sed -i 's|###CDN_URL###|'${CDN_URL}'|gI' {} \;
find ./build -type f -exec sed -i 's|###CONFIG_COMPANY_NAME###|'${CONFIG_COMPANY_NAME}'|gI' {} \;
find ./build -type f -exec sed -i 's|###AUTH_BASE_PATH###|'${AUTH_BASE_PATH}'|gI' {} \;
find ./build -type f -exec sed -i 's|###KEYCLOAK_URL###|'${KEYCLOAK_URL}'|gI' {} \;
find ./build -type f -exec sed -i 's|###KEYCLOAK_REALM###|'${KEYCLOAK_REALM}'|gI' {} \;
find ./build -type f -exec sed -i 's|###KEYCLOAK_CLIENT_ID###|'${KEYCLOAK_CLIENT_ID}'|gI' {} \;
find ./build -type f -exec sed -i 's|###KEYCLOAK_AUDIENCE_CLIENT_ID###|'${KEYCLOAK_AUDIENCE_CLIENT_ID}'|gI' {} \;
find ./build -type f -exec sed -i 's|###KEYCLOAK_IP_ALIAS###|'${KEYCLOAK_IP_ALIAS}'|gI' {} \;
find ./build -type f -exec sed -i 's|###RUN_AGENT_ENDPOINT###|'${RUN_AGENT_ENDPOINT}'|gI' {} \;
find ./build -type f -exec sed -i 's|###CORS_ORIGINS###|'${CORS_ORIGINS}'|gI' {} \;

#Starting the server

echo "Starting The application"

node server.js