#!/bin/bash
# 한 작업: 프롬프트 파일 하나 → 출력 폴더 하나.
# 사용: gen.sh <프롬프트 파일> <출력 폴더> [참고그림 ...]
# 로그는 출력 폴더 옆 <폴더이름>.log, 끝나면 "부모/폴더: N장" 한 줄.
CX="${CODEX:-codex}"   # codex CLI 경로(PATH 에 없으면 CODEX=/경로/codex)
P="$1"; O="$2"; shift 2
mkdir -p "$O"
REFS=(); for r in "$@"; do REFS+=(-i "$r"); done
# 프롬프트는 반드시 stdin 으로 — 인자로 주면 -i 가 삼켜 "No prompt provided" 가 난다.
cat "$P" | "$CX" exec --skip-git-repo-check -C "$O" -s workspace-write "${REFS[@]}" \
  > "$O/../$(basename "$O").log" 2>&1
echo "$(basename "$(dirname "$O")")/$(basename "$O"): $(ls "$O"/*.png 2>/dev/null | wc -l | tr -d ' ')장"
