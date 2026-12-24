#!/bin/bash
# A trial of rollback.sh on a copy: a temporary repository gets a made-up release and then goes back. The real repository is only read.
set -euo pipefail
root=$(git rev-parse --show-toplevel); here="$root/kapli-3d-test/tools/release"; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
rev=${1:-origin/main}; mkdir "$tmp/w"; git -C "$root" archive "$rev" kapli-3d | tar x -C "$tmp/w"
git init -q --bare -b main "$tmp/bare.git"; cd "$tmp/w"; git init -q -b main; git config user.name trial; git config user.email trial@example.invalid; git remote add origin "$tmp/bare.git"
[ "$(git remote get-url origin)" = "$tmp/bare.git" ] || { echo "НЕ ВЫШЛО: копия не отделена"; exit 1; }
git add -A; git commit -qm now; git push -q origin main; was=$(git rev-parse HEAD); n=$(grep -oE 'kapli3d-v[0-9]+' kapli-3d/sw.js | head -1 | grep -oE '[0-9]+$')
bash "$here/rollback.sh" mark 9.9.9 >/dev/null
sed -i -E "s/APP_LABEL = '[^']+'/APP_LABEL = '9.9.9'/" kapli-3d/js/app.js; sed -i -E "s/kapli3d-v[0-9]+/kapli3d-v$((n + 1))/" kapli-3d/sw.js; echo new > kapli-3d/new-file.js; rm kapli-3d/manifest.json
git add -A; git commit -qm release; git push -q origin main; bash "$here/rollback.sh" back 9.9.9 >/dev/null
[ "$(git diff --name-only "$was" HEAD)" = kapli-3d/sw.js ] || { echo "НЕ СОШЛОСЬ: $(git diff --name-only "$was" HEAD | head -3 | tr '\n' ' ')"; exit 1; }
grep -q "kapli3d-v$((n + 2))\"" kapli-3d/sw.js || { echo "НЕ СОШЛОСЬ: номер сборки не вырос"; exit 1; }
[ "$(git -C "$tmp/bare.git" rev-parse main)" = "$(git rev-parse HEAD)" ] || { echo "НЕ СОШЛОСЬ: откат не залит"; exit 1; }
echo "OK: файлы вернулись, номер сборки вырос с $((n + 1)) до $((n + 2))"
