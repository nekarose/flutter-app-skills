#!/bin/bash
# 규격 검사: 기대 크기와 알파 없음. 어긋난 파일만 찍는다.
# 사용: check_specs.sh <가로> <세로> <png ...>
W=$1; H=$2; shift 2; bad=0
for f in "$@"; do
  r=$(sips -g pixelWidth -g pixelHeight -g hasAlpha "$f" | tail -3 | awk '{print $2}' | tr '\n' ' ')
  set -- $r
  if [ "$1" != "$W" ] || [ "$2" != "$H" ] || [ "$3" != "no" ]; then echo "어긋남 $f: $r"; bad=1; fi
done
[ $bad = 0 ] && echo "모두 ${W}x${H}, 알파 없음"
