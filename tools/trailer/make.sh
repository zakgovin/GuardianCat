#!/usr/bin/env bash
# Сборка вертикального трейлера 1080x1920: ./tools/trailer/make.sh [ru|en ...]
# Нужны: node + playwright (Chromium), python3 + numpy, ffmpeg.
set -euo pipefail
cd "$(dirname "$0")/../.."
TMP=$(mktemp -d)
mkdir -p media
for L in "${@:-ru en}"; do
  for lang in $L; do
    echo "== $lang: кадры"
    node tools/trailer/record.js "$lang" "$TMP/v-$lang.mp4" "$TMP/ev-$lang.json"
    echo "== $lang: звук"
    python3 tools/trailer/audio.py "$TMP/ev-$lang.json" "$TMP/a-$lang.wav"
    ffmpeg -y -loglevel error -i "$TMP/v-$lang.mp4" -i "$TMP/a-$lang.wav" \
      -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "media/trailer-$lang.mp4"
    echo "== media/trailer-$lang.mp4"
  done
done
rm -rf "$TMP"
