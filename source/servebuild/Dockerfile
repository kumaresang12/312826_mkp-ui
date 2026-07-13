ARG WOLFI_TAG=latest
FROM cgr.dev/chainguard/wolfi-base:"${WOLFI_TAG}"
RUN apk add nodejs npm curl aws-cli
ARG user=neumpuiuser
ARG group=neumpuiuser
ARG uid=7080
ARG gid=7080
RUN apk update
RUN apk --no-cache add git
WORKDIR /neumpuiuser
RUN addgroup -g ${gid} ${group} \
    && adduser -h /neumpuiuser -u ${uid} -G ${group} -s /bin/bash -D ${user}
COPY ./build build
COPY ./replaceenv.sh replaceenv.sh
COPY ./startup.sh startup.sh
COPY ./server.js server.js
COPY ./package.json package.json
COPY ./package-lock.json package-lock.json
RUN chown -R neumpuiuser:neumpuiuser /neumpuiuser
RUN chmod +x replaceenv.sh startup.sh
RUN npm install
USER neumpuiuser
EXPOSE 5001
ENTRYPOINT /neumpuiuser/startup.sh