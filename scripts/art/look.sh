#!/bin/bash
# Quick look: render the named pieces small and lay them side by side on the app's background.
# usage: scripts/art/look.sh <out.jpg> <piece> [piece...]
out="$1"; shift
dir=$(mktemp -d); here="$(cd "$(dirname "$0")" && pwd)"; i=0; ins=(); 
for p in "$@"; do
  blender -b -P "$here/lesson_art.py" -- "$p" "$dir/$i.png" "${LOOK_RES:-360}" "${LOOK_SAMPLES:-40}" 2>&1 | grep -i "Traceback\|Error\|unknown piece" 
  ins+=(-i "$dir/$i.png"); i=$((i+1))
done
R=${LOOK_RES:-360}; f=""; l=""
for k in $(seq 0 $((i-1))); do f="$f[$k]scale=$R:$R:force_original_aspect_ratio=decrease,pad=$R:$R:(ow-iw)/2:(oh-ih)/2:color=0x00000000[p$k];"; l="$l[p$k]"; done
ffmpeg -v error -y "${ins[@]}" -filter_complex "$f${l}hstack=inputs=$i[a];color=c=0x111111:s=$((i*R))x$R[b];[b][a]overlay=shortest=1" -frames:v 1 "$out"
rm -rf "$dir"
