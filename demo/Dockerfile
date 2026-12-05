# The public demo: Jellymeme plus a private Jellyfin holding four Blender open movies, already indexed.
# Build from the repo root: docker build -f demo/Dockerfile -t jellymeme-demo .
ARG JELLYMEME_IMAGE=ghcr.io/armanckeser/jellymeme:latest
FROM ${JELLYMEME_IMAGE}

USER root
RUN apt-get update \
 && apt-get install -y --no-install-recommends curl gnupg \
 && mkdir -p /etc/apt/keyrings \
 && curl -fsSL https://repo.jellyfin.org/jellyfin_team.gpg.key | gpg --dearmor -o /etc/apt/keyrings/jellyfin.gpg \
 && echo "deb [signed-by=/etc/apt/keyrings/jellyfin.gpg] https://repo.jellyfin.org/debian bookworm main" \
      > /etc/apt/sources.list.d/jellyfin.list \
 && apt-get update \
 && apt-get install -y --no-install-recommends jellyfin-server jellyfin-web jellyfin-ffmpeg7 \
 && rm -rf /var/lib/apt/lists/*

COPY demo/films.tsv demo/fetch-films.sh /demo/
RUN sh /demo/fetch-films.sh /demo/films

COPY demo/seed.mjs demo/start.sh /demo/
RUN mkdir -p /demo/jellyfin && chown -R node:node /demo /data
USER node
RUN node /demo/seed.mjs

# Hugging Face Spaces publish port 7860.
ENV DEMO_MODE=1 \
    JELLYMEME_FFMPEG_JOBS=2 \
    JELLYFIN_URL=http://127.0.0.1:8096 \
    PORT=7860
EXPOSE 7860
CMD ["sh", "/demo/start.sh"]
