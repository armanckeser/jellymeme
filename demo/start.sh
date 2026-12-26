#!/bin/sh
# Runs the baked Jellyfin and Jellymeme side by side. Only Jellymeme's port is published; Jellyfin stays
# inside the container for Jellymeme alone.
set -eu
/usr/bin/jellyfin \
  --datadir /demo/jellyfin/data --configdir /demo/jellyfin/config \
  --cachedir /tmp/jellyfin/cache --logdir /tmp/jellyfin/log \
  --webdir /usr/share/jellyfin/web --ffmpeg /usr/lib/jellyfin-ffmpeg/ffmpeg >/tmp/jellyfin.out 2>&1 &

until curl -fs http://127.0.0.1:8096/System/Info/Public | grep -q StartupWizardCompleted; do sleep 1; done

JELLYFIN_API_KEY=$(cat /demo/jellyfin/api-key)
export JELLYFIN_API_KEY
exec node server.js
