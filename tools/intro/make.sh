#!/usr/bin/env bash
# Сборка вступительного мультфильма 1080x1080: ./tools/intro/make.sh [ru] [en]
# Нужны: node + playwright (Chromium), python3 + numpy, ffmpeg.
set -euo pipefail
cd "$(dirname "$0")/../.."
TMP=$(mktemp -d)
mkdir -p media
LANGS=${*:-ru en}
for lang in $LANGS; do
  echo "== $lang: кадры"
  node tools/intro/record.js "$lang" "$TMP/v-$lang.mp4" "$TMP/c-$lang.json"
  echo "== $lang: звук"
  python3 tools/intro/audio.py "$TMP/c-$lang.json" "$TMP/a-$lang.wav"
  ffmpeg -y -loglevel error -i "$TMP/v-$lang.mp4" -i "$TMP/a-$lang.wav" \
    -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "media/intro-$lang.mp4"
  echo "== media/intro-$lang.mp4"
done
rm -rf "$TMP"
