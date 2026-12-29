#!/bin/bash
# Build the bundled macOS host and local relay from audited upstream source.
set -euo pipefail
umask 077
here=$(cd "$(dirname "$0")" && pwd -P)
out=$1
[[ "$out" = /* && ! -e "$out" ]] || exit 2
pin=ada216359dddb160f7ad6e4fafa702e198bb78e3
if [[ -z ${EDGE_PREPARED:-} ]]; then
  tmp=$(mktemp -d)
  trap 'rm -rf "$tmp"' EXIT
  git clone -q --depth 1 --branch v0.7.21 https://github.com/jazzenchen/agent-hud-open.git "$tmp/src"
  cd "$tmp/src"
  [[ $(git rev-parse HEAD) = "$pin" ]]
  git apply "$here/community.patch"
  if [[ -n ${EDGE_NODE_BIN:-} ]];then export PATH="$EDGE_NODE_BIN:$PATH"
  elif command -v brew >/dev/null;then export PATH="$(brew --prefix)/bin:$PATH";fi
  for tool in cargo bun pnpm node;do command -v "$tool" >/dev/null || { echo "Desktop HUD requires $tool" >&2;exit 1; };done
  pnpm install --frozen-lockfile
  pnpm --dir src/apps/desktop run build
  export CARGO_BUILD_JOBS=${CARGO_BUILD_JOBS:-4}
  CARGO_PROFILE_RELEASE_OPT_LEVEL=2 node src/tooling/package-resources.mjs
  cargo build --locked --release -p agent-hud --features tauri/custom-protocol
  profile=release
else
  cd "$EDGE_PREPARED"
  [[ $(git rev-parse HEAD) = "$pin" ]]
  profile=${EDGE_PROFILE:-release}
fi
app="$out/Alma HUD.app/Contents"
mkdir -p "$app/MacOS" "$app/Resources"
cp "target/$profile/agent-hud" "$app/MacOS/Alma HUD"
for bin in agent-hud-engine agent-hud-acp agent-hud-mcp; do
  cp "src/apps/desktop/src-tauri/resources/$bin" "$app/Resources/"
  codesign --force --sign - "$app/Resources/$bin"
done
cp src/apps/desktop/src-tauri/icons/icon.icns "$app/Resources/"
cp "$here/presentation.json" "$out/"
cp LICENSE "$out/"
cp "$here/NOTICE" "$out/"
cp "$here/relay" "$out/"; chmod 700 "$out/relay"
/usr/bin/python3 -IB - "$app" <<'PY'
import plistlib,sys
from pathlib import Path
(Path(sys.argv[1])/'Info.plist').write_bytes(plistlib.dumps(dict(CFBundleIdentifier='org.alma.community.edge',CFBundleExecutable='Alma HUD',CFBundleName='Alma HUD',CFBundleVersion='1',CFBundleShortVersionString='0.7.21',CFBundlePackageType='APPL',LSUIElement=True,CFBundleIconFile='icon.icns',NSHighResolutionCapable=True,LSMinimumSystemVersion='14.0')))
PY
codesign --force --sign - "$out/Alma HUD.app"
codesign --verify --strict "$out/Alma HUD.app"
