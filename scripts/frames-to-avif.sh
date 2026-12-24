#!/bin/bash
# Turns rendered pictures into AVIF, at a fraction of the size of the WebP ones.
# Usage: scripts/frames-to-avif.sh <folder with WebP pictures> <folder for AVIF pictures> [clear]
# They are flattened on the page's green (needs ffmpeg with SVT-AV1). With "clear", see-through parts stay
# see-through; that uses the encoder in macOS and gives larger files.
set -euo pipefail
from=$1
to=$2
mkdir -p "$to"
for picture in "$from"/*.webp; do
  target="$to/$(basename "$picture" .webp).avif"
  if [ "${3:-}" = clear ]; then
    sips -s format avif -s formatOptions "${QUALITY:-45}" "$picture" --out "$target" >/dev/null
  else
    ffmpeg -nostdin -y -v error -f lavfi -i color=c=0x164334:s=16x16,format=rgb24 -i "$picture" \
      -filter_complex '[0][1]scale2ref[green][picture];[green][picture]overlay=shortest=1:format=gbrp,format=yuv420p' \
      -frames:v 1 -c:v libsvtav1 -preset 4 -crf "${CRF:-24}" "$target" 2>/dev/null
  fi
  test -s "$target"
done
