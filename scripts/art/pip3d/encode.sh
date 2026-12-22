#!/bin/bash
# Turns rendered frames into what the app plays: encode.sh <folder of frames>. One webm, one mp4 (Safari), a still, a thumbnail.
set -e
out="$(cd "$(dirname "$0")/../../.." && pwd)/public/pip/clips"; mkdir -p "$out"
for clip in basics strings_lists branching for_loops functions str_methods while_loops files dictionaries classes exceptions; do
  f="$1/$clip-%04d.png"; [ -e "$1/$clip-0000.png" ] || { echo "no frames: $clip"; continue; }
  id="${clip//_/-}"
  case $clip in basics) still=20;; strings_lists) still=62;; branching) still=52;; for_loops) still=20;; functions) still=24;; str_methods) still=52;; while_loops) still=10;; files) still=80;; dictionaries) still=26;; classes) still=60;; exceptions) still=8;; esac
  still=$(printf %04d $still)
  # short loops are played twice, so a browser's hiccup at the seam comes half as often
  loop=0; n=$(ls "$1/$clip"-*.png | wc -l); [ "$n" -lt 100 ] && loop=1
  ffmpeg -loglevel error -y -stream_loop $loop -framerate 30 -i "$f" -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart -an "$out/$id.mp4"
  ffmpeg -loglevel error -y -stream_loop $loop -framerate 30 -i "$f" -c:v libvpx-vp9 -crf 34 -b:v 0 -row-mt 1 -pix_fmt yuv420p -an "$out/$id.webm"
  cwebp -quiet -q 82 "$1/$clip-$still.png" -o "$out/$id.webp"
  cwebp -quiet -q 80 -resize 240 180 "$1/$clip-$still.png" -o "$out/$id-s.webp"
done
du -sh "$out"; ls -la "$out" | awk '{print $5, $9}'
