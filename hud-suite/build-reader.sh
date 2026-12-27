#!/bin/sh
# Build a self-contained native mini reader beside its Python bridge.
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd -P)
bridge="$root/bridge"
vendor="$bridge/vendor_hudchat"
ui="$bridge/reader-ui"
dest="$bridge/HUDReader.app"
[ -f "$bridge/hudchat_full.py" ] || { echo 'Missing bridge/hudchat_full.py' >&2; exit 1; }
stage=$(mktemp -d "$bridge/.reader-build.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
trap 'exit 1' HUP INT TERM
bundle="$stage/HUDReader.app"
contents="$bundle/Contents"
res="$contents/Resources"
mkdir -p "$contents/MacOS" "$res/Discussion"
cp "$ui/Info.plist" "$contents/Info.plist"
for file in index.html chat.js mini.js mini.css; do
    cp "$ui/$file" "$res/$file"
done
for file in icons.js marked.js marked-license.md lucide-license.txt typography.js dashboard.js groups.js style.css family.css groups.css feedback.py tasknotes.py read.py tasks.py mini.py usage.py live_tasks.py handover.py desktop_files.py room_index.py Discussion/board.py Discussion/threadkit.py Discussion/packet_store.py; do
    cp "$vendor/$file" "$res/$file"
done
native="$vendor/native"
arch=$(uname -m)
xcrun swiftc -parse-as-library -swift-version 5 -target "${arch}-apple-macos14.0" \
    -module-cache-path "$stage/module-cache" "$native/Panel.swift" "$native/Palette.swift" \
    "$native/LiveUpdates.swift" "$native/NoteBridge.swift" -o "$contents/MacOS/HUDInbox"
/usr/bin/plutil -lint "$contents/Info.plist"
/usr/bin/codesign --force --sign - "$bundle"
/usr/bin/codesign --verify --strict "$bundle"
# The same-volume rename swaps complete bundles atomically on a rebuild.
if [ -e "$dest" ]; then
    /usr/bin/python3 -IB - "$bundle" "$dest" <<'PY'
import ctypes, os, sys
old, new = map(os.fsencode, sys.argv[1:])
if os.path.islink(new) or not os.path.isfile(os.path.join(new, b'Contents/MacOS/HUDInbox')):
    raise SystemExit('Unexpected existing output at bridge/HUDReader.app')
lib = ctypes.CDLL(None, use_errno=True)
if lib.renamex_np(old, new, 2):  # RENAME_SWAP on Darwin
    raise OSError(ctypes.get_errno(), 'could not replace reader bundle')
PY
else
    mv "$bundle" "$dest"
fi
echo "$dest"
xcrun swiftc -O "$bridge/IndexWindow.swift" -o "$bridge/IndexWindow"
codesign --force --sign - "$bridge/IndexWindow"
