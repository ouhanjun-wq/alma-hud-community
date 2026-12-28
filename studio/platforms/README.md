# 3.1.4 平台增量

本目录记录 3.1.3 社区构建上的改动，不是完整上游运行时。工作台使用 [共用前端](../reading/web/app.js) 和 [五项内置技能](../skills/)。

- 从 3.1.3 已打包的 plugins/hud-suite 出发，在插件目录应用对应平台的 mac.patch 或 windows.patch，再覆盖 web/app.js。demo.mjs 是两端复用的受限演练处理片段，已包含在补丁中。只接受本地授权请求，固定执行 demo.py，不接受用户传入的命令或文件名。
- 将五个技能目录放在 alma-server/electron/skills/bundled 及 resources/bundled-skills。macOS 的后者使用已有符号链接。技能从安装包发现，不改用户原有的技能目录。
- Windows 在社区原生工程根使用 community_windows.go，在 internal/hud 加入 process_windows.go 并应用 process.patch。以 Go 的 windows/amd64 目标、CGO_ENABLED=0 构建，使用暮景 alma.ico 作为 Windows 资源。保留同级 Alma.exe、plugins、python、team_templates.py、alma-server。Windows 不分发 Mac 的独立阅读器和索引程序。
- Windows 包含 Node 22.24.0、Python 3.12.10 嵌入版、Windows 的 SQLite、终端、图像、语音及推理依赖。MyGo 使用系统 WebView2。AppleScript、Mac 专属权限与桌面模型接力不保证在 Windows 可用。假如某个渠道没有运行，不把它记作已派发。
- smoke.py 仅供隔离的 Windows 测试机使用。在干净环境中解压，先运行 Alma.exe --self-test，再从解压目录运行该脚本。测试机不放个人资料。不要在正在使用的个人资料目录中运行。

[Windows Server 2022 验证记录](https://github.com/ouhanjun-wq/alma-hud-community/actions/runs/52406573007)覆盖 x64 发行 ZIP、25 个分工用例、内置服务、工作台接口、10 步离线演练与窗口响应。未在日常使用的 Windows 机器上检查全部交互，未实测桌面模型接力和付费调用。
