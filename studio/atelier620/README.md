# Alma × HUD 6.2.2 · Mac 构建

[下载与使用说明](../../docs/releases/6.2.2.md)

本目录提供桌面补丁、工作台资源、历史检索源码及打包脚本。构建基准为社区 6.1.2 桌面源码和 5.3.0 完整 Mac 宿主。保留宿主内置的服务版本、社区配置目录和启动隔离。使用 Apple 芯片 Mac、Xcode 命令行工具、与 go.mod 匹配的 Go、Python 3.9+、Node.js 22 和 esbuild。

1. 按 [6.1.2 说明](../atelier612/README.md) 准备好干净的桌面源码树，放在仓库旁的 alma-612。下载 [5.3.0 Mac 宿主](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v5.3.0/Alma-HUD-Community-5.3.0-macOS-arm64.dmg)，校验 SHA-256 为 b1f0b4f4741192c857ceef32b1ecca4f03de5231c5958c25c6c2481602e823b2。只读挂载，设置 BASE 为挂载卷内应用的绝对路径。
2. 在本目录执行以下命令。目标必须是新目录。打包器将更新宿主实际加载的 main.mjs，保留旧版插件中已有的桥接功能。不要把脚本指向正在使用的应用。

~~~sh
set -eu
root="$PWD"
tree="$root/../../../alma-612"
git -C "$tree" apply --check "$root/native.patch"
git -C "$tree" apply "$root/native.patch"
export MACOSX_DEPLOYMENT_TARGET=15.0
export CGO_CFLAGS="-O2 -g -mmacosx-version-min=15.0"
export CGO_LDFLAGS="$CGO_CFLAGS"
mkdir image shots
export SHOTS="$root/shots"
(cd "$tree/desktop-native" && go build -trimpath -o "$root/Alma" . && go test . ./internal/app -run 'TestCommunity|TestAtelier|TestOlio|TestMaterial')
python3 -IB verify.py
node verify.cjs
app="$root/image/Alma HUD Community.app"
ditto "$BASE" "$app"
chmod -R u+w "$app/Contents/Resources/plugins/hud-suite"
bash stage.sh "$BASE" "$app" "$root/Alma"
bash verify-install.sh --dry-run "$app"
bash verify-install.sh --drill "$app"
ln -s /Applications image/Applications
hdiutil create -fs APFS -volname "Alma HUD 6.2.2" -srcfolder image -format UDZO community.dmg
hdiutil verify community.dmg
~~~

**测试范围**　verify.py 在临时目录生成数据，覆盖语义匹配、编辑删除、隐身与回收站。verify.cjs 使用模拟模型核对本地优先和授权边界。安装演练仅在临时目录复制、比对并恢复占位文件，不会安装到日用目录。构建产物使用临时签名，未公证。

**数据与模型**　每次预填检查变动，索引含可读文字和向量。检索以系统 NaturalLanguage 词向量、句向量重排和 SQLite FTS5 为主，缺少系统模型时可用关键词与同义词回退。最多选三个来源，在草稿中显示至多两条引用。若确需云端补写，用户本人可在社区配置 profile/.config/alma 下自行新建 history-prefill.json，并配置工具模型为 deepseek:deepseek-flash。文件内容如下。

~~~json
{"automatic":true,"model":"deepseek:deepseek-flash","fullMatchedMessages":true}
~~~

启用后，本机资料不足时任务主题和符合条件的相关消息全文可能自动发送至 DeepSeek 并扣费。删除该文件可关闭此项。安装包不含该配置。只在自己有权提供原文时开启。语义相似不代表旧内容仍然有效，发送草稿前请核对。

## Windows x64 · 6.2.3

按上文准备一个全新的 6.1.2 源码树。在 Windows 构建中将两条 git apply 命令里的 native.patch 都替换为 windows-native.patch。桌面补丁只应用一次。server-go 沿用 prepare.py 固定的上游提交 6cfdd3ed5e8d4f9bdc3d8f66b63d8a2ac68d1265。

从 GitHub 的 v5.3.0 下载 Windows ZIP，核对 SHA-256 为 5b17dbf505789f6c49bd55ac9aaf82f519f54ecf9b166ba7c59a6d0498365b25，解压至 old，复制 AlmaHUD 到 staged/AlmaHUD。使用上面准备并打过本版补丁的桌面源码，在本目录定义同样的 root 与 tree，然后执行下列命令。

~~~sh
(cd "$tree/desktop-native" && GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags '-s -w -H=windowsgui' -o "$root/desktop.exe" .)
(cd "$tree/desktop-native" && go run "$root/version.go" "$root/desktop.exe" "$root/staged/AlmaHUD/Alma.exe")
mkdir -p "$root/staged/AlmaHUD/alma-server/go"
(cd "$tree/server-go" && GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags '-s -w' -o "$root/staged/AlmaHUD/alma-server/go/alma-server.exe" ./cmd/alma-server)
python3 windows.py old/AlmaHUD staged/AlmaHUD
node test-status.cjs staged/AlmaHUD/plugins/hud-suite/main.mjs
(cd staged && zip -qr ../windows-x64.zip AlmaHUD)
~~~

Windows 的历史索引使用 SQLite FTS5 和同义词匹配，无需 Apple 框架。社区配置位于 %LOCALAPPDATA%\AlmaHUDCommunity\profile。
