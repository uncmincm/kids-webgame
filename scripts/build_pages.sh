#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST_DIR="${ROOT_DIR}/dist"

echo "[build_pages] Cleaning ${DIST_DIR}..."
rm -rf "${DIST_DIR}"
mkdir -p "${DIST_DIR}/games"

echo "[build_pages] Copying portal root files..."
cp "${ROOT_DIR}/index.html" "${DIST_DIR}/index.html"
cp "${ROOT_DIR}/index.css" "${DIST_DIR}/index.css"

# 포털 dist/에서는 bulldozer가 dist/games/bulldozer/index.html로 배포되므로 링크 경로 정규화
sed -i.bak 's|games/bulldozer/dist/index.html|games/bulldozer/index.html|g' "${DIST_DIR}/index.html"
rm -f "${DIST_DIR}/index.html.bak"

echo "[build_pages] Copying static games..."
for game in math-blocks math-multiplication math-cannon; do
  mkdir -p "${DIST_DIR}/games/${game}"
  cp -R "${ROOT_DIR}/games/${game}/." "${DIST_DIR}/games/${game}/"
done

echo "[build_pages] Copying monster-truck runtime files..."
mkdir -p "${DIST_DIR}/games/monster-truck/src"
cp "${ROOT_DIR}/games/monster-truck/index.html" "${DIST_DIR}/games/monster-truck/index.html"
cp "${ROOT_DIR}/games/monster-truck/style.css" "${DIST_DIR}/games/monster-truck/style.css"
cp -R "${ROOT_DIR}/games/monster-truck/src/." "${DIST_DIR}/games/monster-truck/src/"

echo "[build_pages] Copying bulldozer built assets..."
if [[ ! -d "${ROOT_DIR}/games/bulldozer/dist" ]]; then
  echo "[build_pages] bulldozer/dist not found; running build..."
  (cd "${ROOT_DIR}/games/bulldozer" && npm run build)
fi
mkdir -p "${DIST_DIR}/games/bulldozer"
cp -R "${ROOT_DIR}/games/bulldozer/dist/." "${DIST_DIR}/games/bulldozer/"

# 불필요한 숨김 파일/임시 파일 제거
find "${DIST_DIR}" -name ".DS_Store" -delete

echo "[build_pages] Done. Top-level contents of dist/:"
find "${DIST_DIR}" -maxdepth 3 -type f | sort | sed "s|^${ROOT_DIR}/||"
