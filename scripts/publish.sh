#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
repo=https://github.com/t2wayvv/learntone.git
node --test test/session.test.js test/site.test.js test/learning.test.js test/flow.test.js
if [[ ! -d .git ]]; then
  git init -b main
fi
if [[ "$(git branch --show-current)" != main ]]; then
  echo 'Expected the main branch. Stopping.'
  exit 1
fi
if ! git remote get-url origin >/dev/null 2>&1; then
  git remote add origin "$repo"
fi
if [[ "$(git remote get-url --push origin)" != "$repo" || "$(git remote get-url origin)" != "$repo" ]]; then
  echo "Expected origin to point to $repo. Stopping."
  exit 1
fi
branches=$(git ls-remote --heads origin)
if [[ -n "$branches" ]]; then
  git fetch origin main
  base=$(git rev-parse FETCH_HEAD)
  if ! git rev-parse --verify HEAD >/dev/null 2>&1; then
    # Adopt GitHub's initial commit without checking out its README over ours.
    if [[ -n "$(git ls-files)" || "$(git ls-tree -r --name-only "$base")" != README.md ]] ||
       ! git show "$base:README.md" | grep -iqx '# learntone' ||
       [[ $(git show "$base:README.md" | grep -c '[^[:space:]]') != 1 ]]; then
      echo 'Remote contains more than a starter README or local files are staged. Stopping.'
      exit 1
    fi
    git reset --mixed "$base"
  elif ! git merge-base --is-ancestor "$base" HEAD; then
    echo 'Remote main has changes. Integrate them before publishing.'
    exit 1
  fi
fi
files=(.gitignore README.md ROADMAP.md package.json render.yaml public/{app.js,voice.js,speech.js,listening.js,learning.js,theory.js,progressions.js,piano.jpg,index.html,style.css,player.js,session.js,sw.js,manifest.webmanifest,icon-192.png,icon-512.png} scripts/{publish.sh,server.js,serve.js,tls.js} test/{flow,learning,session,site,phone}.test.js)
git add -- "${files[@]}"
if ! git diff --cached --quiet -- "${files[@]}"; then
  git commit --only -m "Add chord levels, spelling tests and hands-free listening routines" -- "${files[@]}"
fi
git push -u origin main
