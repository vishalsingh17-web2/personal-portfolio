#!/bin/bash
# Turns rendered scene frames into AVIF, flattened on the page's green: about a quarter of the size of the WebP ones.
# Usage: scripts/frames-to-avif.sh <folder with WebP frames> <folder for AVIF frames>   (needs ffmpeg with SVT-AV1)
set -euo pipefail
from=$1
to=$2
mkdir -p "$to"
for frame in "$from"/*.webp; do
  target="$to/$(basename "$frame" .webp).avif"
  ffmpeg -nostdin -y -v error -f lavfi -i color=c=0x164334:s=1040x832,format=rgb24 -i "$frame" \
    -filter_complex '[0][1]overlay=shortest=1:format=gbrp,format=yuv420p' \
    -frames:v 1 -c:v libsvtav1 -preset 4 -crf "${CRF:-24}" "$target" 2>/dev/null
  test -s "$target"
done
