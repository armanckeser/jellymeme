# syntax=docker/dockerfile:1

# ---- dependencies ----------------------------------------------------------
# This stage and the next run on the building machine's own architecture, because emulating the other one takes
# half an hour. The JavaScript is the same for both; the few native files are swapped at the end of the build stage.
FROM --platform=$BUILDPLATFORM node:22-bookworm-slim AS deps
WORKDIR /app

# better-sqlite3 builds a native addon; python3 and a toolchain are needed only here.
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 make g++ ca-certificates \
 && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
# better-sqlite3 ships an arm64 prebuild linked against GLIBC 2.38, newer than
# bookworm's 2.36. It loads fine on x86 but dies here with
# "version `GLIBC_2.38' not found", which takes down every route that touches
# the database. Two traps make the obvious fixes silent no-ops:
#
#   1. binding.gyp collapses to a stamp-only target whenever a prebuild file
#      merely *exists* - it never checks that the thing can actually load - so
#      `npm rebuild --build-from-source` compiles nothing at all.
#   2. lib/binding.js prefers prebuilds/ over build/Release unconditionally,
#      so even a correctly compiled addon would still be ignored.
#
# So: force the build past trap 1, then overwrite the bad prebuild with the
# result to get past trap 2. getPrebuildPath() names the file for whatever
# platform this is, so it stays correct if the image is built for another arch.
RUN npm ci \
 && cd node_modules/better-sqlite3 \
 && npm run build-release \
 && node -e "const fs=require('fs'); const p=require('./lib/binding.js').getPrebuildPath(); if (p) fs.copyFileSync('build/Release/better_sqlite3.node', p)"

# ---- build -----------------------------------------------------------------
FROM deps AS build
ARG BUILDARCH TARGETARCH
WORKDIR /app
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# Leave out what a CPU-only Linux container never loads: the CUDA provider, ONNX Runtime for other systems, the
# musl and WebAssembly builds of sharp, and ffmpeg-static's binary (Debian's ffmpeg is used, see below).
RUN set -eu; cd .next/standalone; arch=$(echo "$TARGETARCH" | sed s/amd64/x64/); \
    find node_modules -path '*/onnxruntime-node/bin/napi-v*/*/*' -prune -type d ! -path "*/linux/$arch" -exec rm -rf {} +; \
    find node_modules -name 'libonnxruntime_providers_*' -delete; \
    rm -rf node_modules/@img/*musl* node_modules/@img/*wasm* node_modules/ffmpeg-static/ffmpeg

# Building for the other architecture: replace the packages that hold native code, and compile better-sqlite3 for it.
RUN set -eu; [ "$TARGETARCH" != "$BUILDARCH" ] || exit 0; \
    case "$TARGETARCH" in \
      arm64) arch=arm64 cpu=aarch64 gcc=g++-aarch64-linux-gnu ;; \
      amd64) arch=x64 cpu=x86_64 gcc=g++-x86-64-linux-gnu ;; \
    esac; \
    apt-get update; apt-get install -y --no-install-recommends "$gcc"; \
    modules=/app/.next/standalone/node_modules; \
    mkdir /target; cp package.json package-lock.json /target/; cd /target; \
    npm ci --ignore-scripts --os=linux --cpu="$arch" --libc=glibc; \
    rm -rf "$modules"/@img/sharp-* "$modules"/sqlite-vec-linux-* "$modules"/better-sqlite3/build; \
    cp -r node_modules/@img/sharp-*linux-"$arch" "$modules/@img/"; \
    cp -r "node_modules/sqlite-vec-linux-$arch" "$modules/"; \
    cd /app/node_modules/better-sqlite3; \
    CC="$cpu-linux-gnu-gcc" CXX="$cpu-linux-gnu-g++" npm run build-release -- --arch="$arch"; \
    cp build/Release/better_sqlite3.node "$modules/better-sqlite3/prebuilds/linux-$arch.node"

# ---- runtime ---------------------------------------------------------------
FROM node:22-bookworm-slim AS runtime
WORKDIR /app

# fonts-dejavu is required by libass to burn captions.
#
# ffmpeg is installed rather than taken from node_modules, even though
# ffmpeg-static already puts a binary there. That build is statically linked
# against glibc, and a static glibc cannot load the NSS modules getaddrinfo
# needs, so it segfaults on *every* hostname — localhost included — before
# writing a line of stderr. Reading a clip from
# http://host.docker.internal:8096/... is exactly that case, which silently took
# out previews, filmstrips and exports while indexing (Node's own resolver) kept
# working. Debian's ffmpeg is dynamically linked and carries the libass and
# libx264 this needs.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      ffmpeg fonts-dejavu-core fontconfig ca-certificates \
 && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    JELLYMEME_DATA=/data \
    JELLYMEME_RENDERS=/data/renders \
    JELLYMEME_FFMPEG=/usr/bin/ffmpeg \
    HOSTNAME=0.0.0.0 \
    PORT=8080

# The server and only the packages it uses (next.config.ts). Copied by name, because .next/standalone also holds
# most of the repository, and without the static files, which Next leaves out of it.
COPY --from=build --chown=node:node /app/.next/standalone/server.js /app/.next/standalone/package.json ./
COPY --from=build --chown=node:node /app/.next/standalone/node_modules ./node_modules
# Fail the build, not the user's server, when a native file is missing or for the wrong architecture.
RUN node --input-type=module -e "import Database from 'better-sqlite3'; import * as vec from 'sqlite-vec'; import 'sharp'; import 'onnxruntime-node'; vec.load(new Database(':memory:'))"
COPY --from=build --chown=node:node /app/.next/standalone/.next ./.next
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
# Read at runtime to create the database.
COPY --from=build --chown=node:node /app/src/lib/db/schema.sql ./src/lib/db/schema.sql
# Forked at runtime, so it is not part of the Next build graph and has to be
# copied by hand. Without it, embedding fails in the image but not in dev.
COPY --from=build --chown=node:node /app/scripts/embed-worker.mjs ./scripts/embed-worker.mjs

# --chown on each COPY, not a chown -R afterwards: that would copy all of node_modules into a second layer.
RUN mkdir -p /data/renders && chown -R node:node /data && chown node:node /app
USER node

VOLUME ["/data"]
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]

LABEL org.opencontainers.image.title="Jellymeme"       org.opencontainers.image.licenses="AGPL-3.0-only"
