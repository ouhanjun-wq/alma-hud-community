#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 tools/build.py
tmp=$(mktemp -d);trap 'rm -rf "$tmp"' EXIT
mkdir -p downloads
cp Alma-Studio.html "$tmp"
if [[ $(uname) == Darwin ]];then
 app="$tmp/Alma Studio.app/Contents"
 mkdir -p "$app"/{Resources,MacOS}
 cp native/Info.plist "$app/"
 cp Alma-Studio.html "$app/Resources/"
 swiftc -O -target arm64-apple-macosx14.0 native/Studio.swift -o "$app/MacOS/Studio"
 swift native/Icon.swift "$tmp/Studio.iconset"
 iconutil -c icns "$tmp/Studio.iconset" -o "$app/Resources/Studio.icns"
 codesign --force --sign - "$tmp/Alma Studio.app"
 codesign --verify --strict --deep "$tmp/Alma Studio.app"
 (cd "$tmp" && /usr/bin/zip -q -X -r mac.zip 'Alma Studio.app')
 cp "$tmp/mac.zip" downloads/Alma-Studio-2-macOS-arm64.zip
fi
cp native/launch.go "$tmp"
(cd "$tmp" && CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -trimpath -ldflags='-s -w -H windowsgui' -o Alma-Studio.exe launch.go && zip -q -X windows.zip Alma-Studio.exe Alma-Studio.html)
cp "$tmp/windows.zip" downloads/Alma-Studio-2-Windows-x64.zip
(cd downloads && shasum -a 256 *.zip >SHA256SUMS)
