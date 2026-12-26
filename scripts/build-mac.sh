#!/bin/bash
# Install a prepared tree in place. Keep this directory at its final location.
set -euo pipefail
umask 077
fail() { echo "build-mac: $*" >&2; exit 1; }
[[ $# = 1 || ( $# = 3 && $2 = --offline ) ]] || fail 'usage: build-mac.sh PREPARED_DIR [--offline /path/to/node_modules]'
[[ $(uname -sm) = 'Darwin arm64' ]] || fail 'Use a native Apple Silicon macOS shell.'
project=$(cd "$(dirname "$0")/.." && pwd -P)
root=$(cd "$1" && pwd -P)
src="$root/alma"
hud="$root/hud-suite"
for dir in "$src" "$hud"; do
    [[ -d "$dir" && ! -L "$dir" ]] || fail "Expected a prepared directory: $dir"
done
[[ -f "$src/pnpm-lock.yaml" && -f "$hud/build-reader.sh" ]] || fail 'Run prepare.py first.'
case "$root" in *:*|*$'\n'*) fail 'Choose a path without colons or newlines.' ;; esac
for name in agent-hud Alma.app profile plugins bin alma/node_modules; do
    [[ ! -e "$root/$name" && ! -L "$root/$name" ]] || fail "Refusing to overwrite $name. Prepare a fresh destination."
done
lock="$root/.build-mac.lock"
mkdir "$lock" || fail 'Another build is active or interrupted. Use a fresh prepared directory.'
stage=$(mktemp -d "$root/.build-mac.XXXXXX")
trap 'rm -rf "$stage"; rmdir "$lock"' EXIT
python3 -IB "$project/tools/meter.py" "$stage/agent-hud" ${AGENT_HUD_ARCHIVE:+"$AGENT_HUD_ARCHIVE"}
app="$stage/Alma.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources" "$stage/bin" "$stage/plugins" "$stage/profile/.config/alma"
for tool in go xcrun codesign python3; do command -v "$tool" >/dev/null || fail "Missing $tool"; done
xcrun --find swiftc >/dev/null || fail 'Install the Xcode command line tools.'
node_bin=${NODE22_BIN:-}
if [[ -z "$node_bin" ]] && command -v node >/dev/null && [[ $(node -p 'process.versions.node.split(".")[0]') = 22 ]]; then
    node_bin=$(command -v node)
elif [[ -z "$node_bin" ]] && command -v brew >/dev/null; then
    node_bin="$(brew --prefix node@22)/bin/node"
fi
[[ "$node_bin" = /* && -x "$node_bin" ]] || fail 'Install Node 22 with headers, or set NODE22_BIN to its absolute executable path.'
node_dir=$(dirname "$node_bin")
export PATH="$node_dir:$PATH"
[[ $(node -p 'process.versions.node.split(".")[0]+"/"+process.arch') = 22/arm64 ]] || fail 'An arm64 Node 22 installation is required.'
cd "$src"
if [[ $# = 3 ]]; then
    [[ "$3" = /* && -d "$3" ]] || fail 'The offline node_modules directory must be an absolute path.'
    # APFS clones save disk space while preserving independent writes.
    cp -cR "$3/." "$src/node_modules" || fail 'Could not copy the supplied dependencies. Use a local APFS source or run the normal build.'
    export GOPROXY=off GOTOOLCHAIN=local
else
    # Corepack resolves the exact pnpm release in the upstream packageManager field.
    if command -v corepack >/dev/null; then
        HUSKY=0 COREPACK_ENABLE_DOWNLOAD_PROMPT=0 corepack pnpm install --frozen-lockfile
    else
        pinned=$(node -p 'require("./package.json").packageManager')
        [[ "pnpm@$(pnpm --version)" = "$pinned" ]] || fail "Install $pinned or Corepack."
        HUSKY=0 pnpm install --frozen-lockfile
    fi
    npm rebuild better-sqlite3 node-pty
fi
node -e "const db = new (require('better-sqlite3'))(':memory:'); if(db.prepare('select 1 as x').get().x !== 1) process.exit(1); db.close(); require('node-pty')"
node --import tsx scripts/build-server.ts
node --check bin/server.mjs
for worker in messageScan embedding whisper jpegEncoder presentationCompiler presentationRenderer presentationMaterialExtractor; do
    node --check "bin/$worker.worker.js"
done
node --import tsx scripts/build-computer-use-mcp.ts
# Build only arm64. Apple Silicon CLT installations may omit the Intel Swift runtime.
build_helper() {
    local folder=$1 bundle=$2 compiler=$3
    shift 3
    local contents="$folder/$bundle.app/Contents"
    local exe
    exe=$(/usr/libexec/PlistBuddy -c 'Print CFBundleExecutable' "$folder/Info.plist")
    mkdir -p "$contents/MacOS"
    cp "$folder/Info.plist" "$contents/Info.plist"
    xcrun "$compiler" "$@" -target arm64-apple-macos14.0 -o "$contents/MacOS/$exe"
    codesign --force --sign - "$contents/.."
    codesign --verify --strict "$contents/.."
}
build_helper caltool CalTool swiftc -O caltool/src/*.swift -framework EventKit
build_helper haptictool HapticTool swiftc -O haptictool/src/*.swift -framework AppKit
build_helper simtool SimTool clang -O2 -fobjc-arc -Wno-deprecated-declarations -Wno-arc-performSelector-leaks \
    simtool/src/main.m -framework Foundation -framework AppKit -framework IOSurface -framework CoreImage -framework ImageIO -framework CoreGraphics
frameworks=()
for framework in AppKit ApplicationServices AVFoundation Carbon IOKit CoreGraphics CoreMedia CoreServices CoreVideo ImageIO Network ScreenCaptureKit Security Vision; do
    frameworks+=(-framework "$framework")
done
build_helper computer-use "Alma Computer Use" swiftc -O computer-use/src/*.swift "${frameworks[@]}"
bash native/macos-window/build.sh
(cd server-go && GOWORK=off go build -trimpath -mod=readonly -o "$src/bin/alma-server" ./cmd/alma-server)
codesign --force --sign - "$src/bin/alma-server"
(cd "$hud" && bash ./build-reader.sh)
reader="$hud/bridge/HUDReader.app"
[[ -x "$reader/Contents/MacOS/HUDInbox" ]] || fail 'Reader executable missing.'
codesign --force --sign - "$reader"
codesign --verify --strict "$reader"
(cd desktop-native && GOWORK=off go build -trimpath -mod=readonly -o "$app/Contents/MacOS/Alma" .)
cp "${ALMA_ICON_ICNS:-$src/public/AppIcons/alma.icns}" "$app/Contents/Resources/AppIcon.icns"

# A single command name avoids the native host's whitespace splitting of ALMA_SERVER_CMD.
# Both the app and terminal CLI use the same private profile and dedicated port.
python3 -IB - "$root" "$stage" "$node_bin" <<'PY'
import json, os, plistlib, shlex, socket, sys
from pathlib import Path
root, stage, node = map(Path, sys.argv[1:])
with socket.socket() as listener:
    listener.bind(("127.0.0.1", 0))
    port = listener.getsockname()[1]
version = json.loads((root / "alma/package.json").read_text())["version"]
profile = root / "profile"
env = dict(HOME=str(profile), HUD_RESOURCES_DIR=str(root / 'plugins/hud-suite/bridge/vendor_hudchat'), ALMA_DATA_DIR=str(profile / "Library/Application Support/alma"),
           ALMA_PLUGINS_DIR=str(root / "plugins"), ALMA_APP_PATH=str(root / "alma"),
           ALMA_PORT=str(port), ALMA_API_URL=f"http://127.0.0.1:{port}",
           ALMA_SERVER_CMD="alma-f521-server",
           PATH=os.pathsep.join(dict.fromkeys(map(str, [root / "bin", node.parent, "/opt/homebrew/bin",
                                                        "/usr/local/bin", "/usr/bin", "/bin", "/usr/sbin", "/sbin"]))))
plist = dict(CFBundleExecutable="Alma", CFBundleDisplayName="Alma", CFBundleName="Alma", CFBundleIconFile="AppIcon",
             CFBundleIdentifier="org.alma-community.f521", CFBundlePackageType="APPL", CFBundleShortVersionString=version,
             CFBundleVersion=version, F521Build="F521", LSMinimumSystemVersion="14.0", NSHighResolutionCapable=True,
             NSMicrophoneUsageDescription="Alma uses the microphone for speech transcription.", LSEnvironment=env)
(stage / "Alma.app/Contents/Info.plist").write_bytes(plistlib.dumps(plist))
for name, entry in [("alma", "alma"), ("alma-f521-server", "server.mjs")]:
    command = stage / "bin" / name
    exports = "".join(f"export {k}={shlex.quote(v)}\n" for k, v in env.items())
    if name == "alma-f521-server":
        # Preserve a port/data override supplied by this native host (including its
        # isolated self-test). A terminal launch defaults to the installed profile.
        exports = ('if [ "${ALMA_APP_PATH:-}" != ' + shlex.quote(env["ALMA_APP_PATH"])
                   + ' ] || [ "${ALMA_SERVER_CMD:-}" != alma-f521-server ]; then\n' + exports + 'fi\n')
    command.write_text("#!/bin/sh\n" + exports + "exec "
                       + shlex.join([str(node), str(root / "alma/bin" / entry)]) + ' "$@"\n')
    command.chmod(0o700)
PY
# The plugin scanner accepts real directory entries. Precompile the verified TypeScript
# entry so a clean install can activate HUD without a globally installed Bun.
cp -R "$hud" "$stage/plugins/hud-suite"
"$src/node_modules/.bin/esbuild" "$hud/main.ts" --bundle --platform=node --target=node22 --format=esm \
    --outfile="$stage/plugins/hud-suite/main.mjs"
python3 -IB - "$stage/plugins/hud-suite/manifest.json" <<'PLUGIN'
import json, sys
from pathlib import Path
path = Path(sys.argv[1])
manifest = json.loads(path.read_text())
manifest["main"] = "main.mjs"
path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
PLUGIN
ln -s ../../../plugins "$stage/profile/.config/alma/plugins"
python3 -IB "$project/tools/team_templates.py" "$root" "$stage/profile"
codesign --force --sign - "$app"
codesign --verify --deep --strict "$app"
# Publish without replacement, even if another process creates a target during the build.
python3 -IB - "$stage" "$root" <<'PUBLISH'
import ctypes, os, sys
from pathlib import Path
stage, root = map(Path, sys.argv[1:])
rename = ctypes.CDLL(None, use_errno=True).renamex_np
def move(src, dst):
    if rename(os.fsencode(src), os.fsencode(dst), 4):  # Darwin RENAME_EXCL
        raise OSError(ctypes.get_errno(), "could not publish without replacement", str(dst))
published = []
try:
    for name in ("agent-hud", "profile", "plugins", "bin", "Alma.app"):
        move(stage / name, root / name)
        published.append(name)
except OSError:
    for name in reversed(published):
        move(root / name, stage / name)
    raise
PUBLISH
"$root/bin/alma-f521-server" --version
echo "Built and signed: $root/Alma.app"
echo "CLI: $root/bin/alma"
echo "Private profile: $root/profile"
