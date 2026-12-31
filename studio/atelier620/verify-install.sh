#!/bin/bash
# Isolated staging test. Never writes to Applications.
set -eu
mode="${1:-}"; source="${2:-}"
case "$mode" in --dry-run|--drill) ;; *) echo 'Use --dry-run or --drill with a mounted app path';exit 2;; esac
codesign --verify --deep --strict "$source"
test "$(plutil -extract CFBundleShortVersionString raw "$source/Contents/Info.plist")" = 6.2.1
[ "$mode" = --drill ] || exit 0
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
mkdir "$dir/Applications"
printf '%s' 'previous fixture' >"$dir/Applications/previous"
mv "$dir/Applications" "$dir/backup"
ditto "$source" "$dir/Applications/Alma HUD Community.app"
codesign --verify --deep --strict "$dir/Applications/Alma HUD Community.app"
python3 - "$source" "$dir/Applications/Alma HUD Community.app" <<'PYTHON'
from pathlib import Path
import os,sys,filecmp
a,b=map(Path,sys.argv[1:])
def tree(d):
 return {p.relative_to(d):os.readlink(p) if p.is_symlink() else p.is_dir() for p in d.rglob('*')}
x=tree(a)
assert x==tree(b)
for k,v in x.items():
 if v is False:assert filecmp.cmp(a/k,b/k,shallow=False),k
PYTHON

mv "$dir/Applications" "$dir/new"
mv "$dir/backup" "$dir/Applications"
printf '%s' 'previous fixture' | cmp - "$dir/Applications/previous"
echo 'Verified isolated copy and rollback'
