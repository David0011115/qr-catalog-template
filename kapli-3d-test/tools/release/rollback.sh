#!/bin/bash
# Return the main game (kapli-3d) to a tag made before a release. The folder goes back as a new commit, history stays.
# Mark:  bash rollback.sh mark 2.8.0          -> branch claude/before-2.8.0 at origin/main (tags are refused from cloud sessions)
# Back:  bash rollback.sh back 2.8.0          -> the commit is made on main and pushed
# The database is not touched: SQL that was run stays. Run only after the owner's word.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
do=${1:?mark или back}; name="claude/before-${2:?номер версии}"; tag="origin/$name"
git fetch -q origin "+refs/heads/*:refs/remotes/origin/*"
if [ "$do" = mark ]; then git push -q origin "origin/main:refs/heads/$name"; git fetch -q origin "+refs/heads/$name:refs/remotes/$tag"; echo "Метка $name: $(git rev-parse --short "$tag")"; exit; fi
[ "$do" = back ] || { echo "mark или back"; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "Есть несохранённые правки"; exit 1; }
git rev-parse -q --verify "refs/remotes/$tag" >/dev/null || { echo "Нет метки $tag"; exit 1; }
git checkout -q main; git merge -q --ff-only origin/main
now=$(grep -oE 'kapli3d-v[0-9]+' kapli-3d/sw.js | head -1 | grep -oE '[0-9]+$')
git restore --source="$tag" --staged --worktree kapli-3d
# the cache number only grows, so every phone takes the old files again
sed -i -E "s/kapli3d-v[0-9]+/kapli3d-v$((now + 1))/" kapli-3d/sw.js
git add -A kapli-3d; git commit -qm "kapli-3d: rollback to $tag"; git push -q origin main
echo "Основная игра возвращена к $tag, кэш v$((now + 1))"
