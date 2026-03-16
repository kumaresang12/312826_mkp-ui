#!/bin/sh

set -e

# Replacing environment variables globally in build folder
find ./build -type f -exec sed -i 's|###APP_URL###|'${APP_URL}'|gI' {} \;
find ./build -type f -exec sed -i 's|###API_URL###|'${API_URL}'|gI' {} \;
find ./build -type f -exec sed -i 's|###MYWD_IV###|'${MYWD_IV}'|gI' {} \;
find ./build -type f -exec sed -i 's|###MYWD_KEY###|'${MYWD_KEY}'|gI' {} \;
find ./build -type f -exec sed -i 's|###WEBSOCKET_URL###|'${WEBSOCKET_URL}'|gI' {} \;
find ./build -type f -exec sed -i 's|###CDN_URL###|'${CDN_URL}'|gI' {} \;
find ./build -type f -exec sed -i 's|###IMGDIRPATH###|'${IMGDIRPATH}'|gI' {} \;
find ./build -type f -exec sed -i 's|###VIDEODIRPATH###|'${VIDEODIRPATH}'|gI' {} \;
find ./build -type f -exec sed -i 's|###GRAPHQL_API_URL###|'${GRAPHQL_API_URL}'|gI' {} \;

#Starting the server

echo "Starting The application"

node server.js