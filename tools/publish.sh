#!/bin/bash
# dist/ in den Branch gh-pages legen (vorher: npm run build)
set -e; D=$(mktemp -d); U=$(git remote get-url origin); git clone -q -b gh-pages --depth 1 "$U" "$D"; rm -rf "$D"/assets "$D"/tex "$D"/index.html; cp -r dist/. "$D"/; cd "$D"
git config user.name krix; git config user.email 169311+krix@users.noreply.github.com; git add -A; git commit -q -m "${1:-Seite aktualisieren}" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"; git push -q origin gh-pages; rm -rf "$D"
