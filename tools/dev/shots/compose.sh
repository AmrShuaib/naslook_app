#!/usr/bin/env bash
# يركّب مشاهد clips.mjs داخل إطار جوال (1080×1920) ويُخرج لكل مشهد ملف mp4، ونسخة بلا إطار (880×1912)، ومقطعاً يجمعها.
# الاستخدام: tools/dev/shots/compose.sh [مجلد المشاهد=clips] [مجلد الإخراج=deliver]   (كلاهما داخل مجلد العمل)
set -euo pipefail
REPO=$(cd "$(dirname "$0")/../../.." && pwd)
S="${NASLIFE_SCRATCH:-$REPO/.scratch}/shots"
IN="$S/${1:-clips}"; OUT="$S/${2:-deliver}"
mkdir -p "$OUT/raw"
[ -f "$S/frame.png" ] || node "$REPO/tools/dev/shots/frame.mjs" "$S/frame.png"
: > "$OUT/list.txt"
for d in "$IN"/[0-9][0-9]-*/; do
  s=$(basename "$d"); [ "$s" = 00-test ] && continue
  # الشاشة 828×1799 عند (126,60) تحت الإطار الذي في وسطه فتحة شفافة بزوايا مدوّرة
  ffmpeg -nostdin -loglevel error -y -framerate 30 -i "$d/%05d.jpg" -i "$S/frame.png" \
    -filter_complex "[0:v]scale=828:1799:flags=lanczos,pad=1080:1920:126:60:color=0x0E1726[v];[v][1:v]overlay=0:0,format=yuv420p[o]" \
    -map "[o]" -c:v libx264 -preset slow -crf 17 -r 30 -movflags +faststart "$OUT/naslife-app-$s.mp4"
  ffmpeg -nostdin -loglevel error -y -framerate 30 -i "$d/%05d.jpg" -vf format=yuv420p \
    -c:v libx264 -preset slow -crf 17 -r 30 -movflags +faststart "$OUT/raw/naslife-app-$s-raw.mp4"
  echo "file '$OUT/naslife-app-$s.mp4'" >> "$OUT/list.txt"
  echo "ok $s"
done
ffmpeg -nostdin -loglevel error -y -f concat -safe 0 -i "$OUT/list.txt" -c copy -movflags +faststart "$OUT/naslife-app-all.mp4"
rm -f "$OUT/list.txt"
ls -la "$OUT"/*.mp4 | awk '{printf "%.1f MB  %s\n", $5/1048576, $9}'
