#!/bin/sh
# Downloads the demo films and their English subtitles from Wikimedia Commons into $1, one folder per film,
# with the subtitles beside the video as <name>.en.srt so Jellyfin picks them up as an English track.
set -eu
out=$1
ua='jellymeme-demo-build/1.0 (https://github.com/armanckeser/jellymeme)'
grep -v '^#' "$(dirname "$0")/films.tsv" | while IFS="$(printf '\t')" read -r folder video subs _licence _credit; do
  mkdir -p "$out/$folder"
  curl -fsSL -A "$ua" -o "$out/$folder/$folder.webm" "$video"
  curl -fsSL -A "$ua" -o "$out/$folder/$folder.en.srt" \
    "https://commons.wikimedia.org/w/index.php?title=$subs&action=raw"
  grep -q -- '-->' "$out/$folder/$folder.en.srt" || { echo "no cues in subtitles for $folder" >&2; exit 1; }
done
