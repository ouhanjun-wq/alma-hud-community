#!/bin/bash
# A source build for a new profile. Do not use sudo.
set -euo pipefail
umask 077
cd "$(dirname "$0")"
if [[ $(uname -sm) != 'Darwin arm64' ]];then echo '需要 Apple Silicon Mac。' >&2;exit 1;fi
if [[ $(id -u) = 0 ]]; then echo '请用普通用户运行。' >&2;exit 1;fi
if ! xcode-select -p >/dev/null 2>&1;then echo '请先运行 xcode-select --install，完成后再试。';exit 1;fi
if command -v brew >/dev/null && [[ -x "$(brew --prefix node@22)/bin/node" ]];then
    export PATH="$(brew --prefix node@22)/bin:$PATH"
fi
for tool in git go node python3 xcrun;do
    command -v "$tool" >/dev/null || { echo "缺少 $tool，请检查 README 的安装步骤。"; exit 1; }
done
test "$(node -p 'process.versions.node.split(".")[0]')" = 22 || { echo '请使用 Apple Silicon 版 Node.js 22。'; exit 1; }
dir=${1:-"$HOME/Applications/Alma HUD Community"}
[[ $# -le 1 ]] || { echo 'Usage: bash install.sh [new-directory]';exit 1; }
echo "将在新目录构建，保留原来的 Alma 安装。目标为 $dir"
python3 -IB prepare.py "$dir"
bash scripts/build-mac.sh "$dir"
bash scripts/smoke-mac.sh "$dir"
printf '安装及启动自检通过。打开应用请运行\nopen %q\n' "$dir/Alma.app"
