#!/usr/bin/env bash
# GitHub Pages용 정적 사이트를 만들어 저장소 루트의 marketmate/ 폴더에 넣습니다.
#   npm run build:pages
# main 브랜치에 반영되면 https://hostbank7.github.io/donghaeng-match/marketmate/ 에서 열립니다.
# (Supabase 환경변수를 넣고 빌드하면 공개 사이트도 Supabase를 씁니다. 비우면 브라우저 저장)
set -euo pipefail
cd "$(dirname "$0")/.."
BASE_PATH="${NEXT_PUBLIC_BASE_PATH:-/donghaeng-match/marketmate}"
TARGET="../marketmate"

STATIC_EXPORT=1 NEXT_PUBLIC_BASE_PATH="$BASE_PATH" npx next build
test -f out/index.html
mkdir -p "$TARGET"
find "$TARGET" -mindepth 1 -delete
cp -R out/. "$TARGET/"
echo "완료: $TARGET (주소 경로 $BASE_PATH/)"
