#!/bin/bash
# bash run.sh <out-dir> [all|bg|cairn|nour]   (Git Bash, Store build of Blender 4.5 with MPFB installed)
HERE=$(cygpath -m "$(dirname "$(realpath "$0")")")
OUT=$(cygpath -m "$1"); mkdir -p "$1"; LOG="$OUT/log.txt"; rm -f "$LOG"
cat > "$1/wrap.py" <<PY
import sys, runpy, traceback, os
f = open(r'$LOG', 'w', encoding='utf-8', buffering=1)
sys.stdout = sys.stderr = f
try:
    sys.argv = ['render.py', r'$OUT', '${2:-all}']
    runpy.run_path(r'$HERE/render.py', run_name='__main__')
    print('##DONE OK')
except BaseException:
    traceback.print_exc(); print('##DONE FAIL')
f.close()
os._exit(0)
PY
powershell -NoProfile -Command "Start-Process -FilePath \"\$env:LOCALAPPDATA\Microsoft\WindowsApps\blender-launcher.exe\" -ArgumentList '-b','--python','\"$OUT/wrap.py\"'"
for i in $(seq 1 900); do grep -q '##DONE' "$LOG" 2>/dev/null && break; sleep 1; done
grep -v "^Fra:" "$LOG" | tail -25
