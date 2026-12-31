set -eu
cd "$(dirname "$0")"
export MACOSX_DEPLOYMENT_TARGET=15.0
src="$1/Contents/Resources/plugins/hud-suite"
app="$2/Contents"
dest="$app/Resources/plugins/hud-suite"
test "$src" != "$dest"
test "$(plutil -extract CFBundleShortVersionString raw "$1/Contents/Info.plist")" = 5.3.0
cp "$3" "$app/MacOS/Alma"
cp web/* "$dest/web/"
cp vendor/*.js "$dest/bridge/vendor_hudchat/"
cp recall.py semantic.swift "$dest/bridge/"
swiftc -target arm64-apple-macosx15.0 -O semantic.swift -o "$dest/bridge/semantic"
node bundle.cjs "$dest" "$src"
python3 status.py "$dest/bridge/../main.mjs"
node --check "$dest/main.mjs"
node --check "$dest/web/app.js"
python3 - "$dest" <<'PY'
import sys,json,pathlib
p=pathlib.Path(sys.argv[1])/'manifest.json'
v=json.loads(p.read_text());v.update(version='6.2.2',description='Alma × HUD 6.2 · 聊天切换、七天归档与本机语义预填')
p.write_text(json.dumps(v,ensure_ascii=False,indent=2))
PY
for key in CFBundleShortVersionString CommunityVersion; do plutil -replace "$key" -string 6.2.2 "$app/Info.plist"; done
plutil -replace CFBundleVersion -string 6220 "$app/Info.plist"
plutil -replace F521Build -string Community-6.2.2 "$app/Info.plist"
plutil -replace CFBundleDisplayName -string 'Alma HUD Community' "$app/Info.plist"
codesign --force -s - --timestamp=none "$dest/bridge/semantic"
codesign --force -s - --timestamp=none "$2"
codesign --verify --deep --strict "$2"
