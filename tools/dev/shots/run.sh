#!/usr/bin/env bash
# لقطات أهم شاشات التطبيق: نسخة ويب محلية فوق الخادم الوهمي (tools/dev/mockapi.mjs) ببيانات منسّقة، بمتصفح بحجم هاتف.
# الاستخدام: tools/dev/shots/run.sh [مجلد الإخراج=out] [dpr=2] [أجزاء من أسماء المشاهد...]
#   REBUILD=1 يعيد بناء نسخة الويب (مطلوب بعد أي تغيير في lib/)؛ FLUTTER=<مسار flutter> إن لم يكن في PATH.
# المخرجات في ${NASLIFE_SCRATCH:-<المستودع>/.scratch}/shots/<مجلد الإخراج>. المنفذان 8090 و8091 يجب أن يكونا حرّين.
set -euo pipefail
REPO=$(cd "$(dirname "$0")/../../.." && pwd)
S="${NASLIFE_SCRATCH:-$REPO/.scratch}/shots"
mkdir -p "$S/run"
if [ ! -f "$S/web-mock/main.dart.js" ] || [ -n "${REBUILD:-}" ]; then
  (cd "$REPO" && "${FLUTTER:-flutter}" build web --release --pwa-strategy=none --dart-define=NASLIFE_API_BASE=http://127.0.0.1:8090 -o "$S/web-mock")
fi
# تغذية الكاميرا: صورة طولية بدل نمط الاختبار الأخضر في المتصفح
[ -f "$S/cam.y4m" ] || ffmpeg -nostdin -loglevel error -y -loop 1 -i "$REPO/tools/dev/shots/media/lagoon.jpg" -t 1 -r 5 \
  -vf "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280" -pix_fmt yuv420p "$S/cam.y4m"
(cd "$S/run" && exec node "$REPO/tools/dev/mockapi.mjs" > "$S/mockapi.log" 2>&1) & API_PID=$!
(cd "$S/web-mock" && exec python3 -m http.server 8091 --bind 127.0.0.1 > "$S/http.log" 2>&1) & WEB_PID=$!
trap 'kill $API_PID $WEB_PID 2>/dev/null || true' EXIT
for _ in $(seq 1 60); do
  curl -sf -o /dev/null http://127.0.0.1:8090/settings/public && curl -sf -o /dev/null http://127.0.0.1:8091/flutter_bootstrap.js && break
  python3 -c "import time; time.sleep(0.25)"
done
# SHOTS_SCRIPT=clips.mjs يسجّل لقطات الفيديو بدل الصور: run.sh [مجلد الإخراج=clips] [أجزاء من أسماء المشاهد...]
if [ "${SHOTS_SCRIPT:-shots.mjs}" = clips.mjs ]; then
  SHOTS_WORK="$S" node "$REPO/tools/dev/shots/clips.mjs" "${1:-clips}" "${@:2}"
else
  SHOTS_WORK="$S" node "$REPO/tools/dev/shots/shots.mjs" "${1:-out}" "${2:-2}" "${@:3}"
fi
