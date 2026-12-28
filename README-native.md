# 安装 Alma × HUD Community 2.1.2

[下载安装器 · Apple 芯片 Mac](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-HUD-2.1.2-macOS-arm64.zip)　·　[校验值](studio/downloads/Alma-HUD-2.1.2-macOS-arm64.zip.sha256)　·　[实测记录](studio/roundtable/verification.md)

## 第一次安装

1. 在运行 macOS 15 或更高版本的 Apple 芯片 Mac 上下载安装器。ZIP 约 27 MiB，建议预留 2 GiB 可用空间。
2. 解压，打开 **Install Alma HUD**，点「开始安装」。保持网络连接。安装器只从本项目的 GitHub 发布地址获取约 298 MiB 的 2.1.1 基础镜像，在本机组装 2.1.2。
3. 核对成功后点「在访达中显示」，打开 **Alma HUD Community**。默认位置为 `~/Applications/Alma HUD Community.app`。已有同名文件时，请选一个新位置，安装器不会覆盖它。
4. 在侧栏打开 **HUD 工作台 → 思维流 → 时间回溯 → 试用示例**。没有模型账号也可以在这里看一组内置的派发记录。

**系统提示**　客户端和安装器均使用本地临时签名，没有 Apple Developer ID 公证。macOS 可能拦截首次打开。下载来源和校验不明时请停止，参考 [Apple 关于打开第三方应用的说明](https://support.apple.com/zh-cn/102445)。无须关闭系统安全保护。

### 校验下载

在终端进入下载目录后运行以下命令，结果应与下方一行相同。

```sh
shasum -a 256 Alma-HUD-2.1.2-macOS-arm64.zip
```

```text
10fff46d4182367a8661eda29234e2499e938eb4f57ba0ffce11761bf0b700fd
```

安装器会核对原镜像的 SHA-256、每一项变更的输入与输出，以及最终客户端的代码签名。发布底包、网络或系统工具不可用时会停止安装。可核对[安装逻辑](studio/roundtable/installer/Installer.swift)和[文件清单](studio/roundtable/installer/files.json)。完整客户端约 837 MiB，内置 Node、Python、Go 后台和工作台资源。无需预装开发环境。

## 外观和升级

新用户默认使用米纸浅色主题、简洁侧栏与舒适间距。界面字号为 14，书页正文使用 Charter，英文正文在常规窗口为 17、窄窗为 16，代码使用 Menlo。中文按 macOS 字体回退。显示结果会随系统字体、窗口实际宽度和屏幕缩放变化。

从 2.1.0 或 2.1.1 升级前，先正常退出旧版，备份应用和资料文件夹，再运行新安装器。打开 **HUD 工作台 → 右上角设置 → 一键应用作者同款**，正常退出并重开客户端。要撤销时，在同一处点「恢复之前外观」后重开。首次应用时保存之前的外观，连续应用不会覆盖那份备份。

![外观设置中的应用和撤销入口](studio/images/212/appearance.png)

社区版的资料在 `~/Library/Application Support/Alma HUD Community 2.1/`。2.1.x 版本共用此资料目录，不能把并排放置的旧客户端当作资料备份。请勿同时启动两版。它不会自动导入其他 Alma 实例的私聊或账号。

如需退回 2.1.1，请先退出应用，另存升级后新增的内容，再使用升级前保留的客户端和资料副本。需要重新下载旧程序时可用 [2.1.1 安装盘](https://github.com/ouhanjun-wq/alma-hud-community/releases/tag/v2.1.1)。

## 第一次开会

本地时间回溯、示例群和[离线决策页](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-HUD-Decision-Demo.zip)不需要账号。模型对话和多人会议需要各自授权。

1. 在 Alma 模型设置中配置要用的服务。当前自动分工的通道为 DeepSeek Flash、Codex ACP，设计与工程任务可依角色使用已配置的 Antigravity 通道。启用某个模型名称本身不等于完成登录或获得订阅。
2. 在 HUD 插件设置中启用 `hudSuite.meetings` 对应的多人协作选项。开启前确认你愿意共享当前议题与成员公开回稿，也愿意承担模型使用费用。社区版默认关闭该项。
3. 在本机 Alma 原生聊天里输入「开会，帮我比较两种阅读侧栏，保留没达成一致的地方」。进入 HUD 会话，选择任务群，点击「一起讨论」查看进度。要继续就回到同一聊天说「继续会谈，重点检查小窗口」。
4. 选择题会出现在原生会话输入框上方，也可以在讨论里选。不能把「采纳整理建议」当作已选择 A 或 B。

如果提示成员不可用，请先检查本机对应服务、客户端登录和额度。社区版不会附带作者的个人后台、登录态、原始群聊或其他桌面应用控制权。桌面补收需要本机另有可验证的接力工具与授权。当前安装器没有为新用户注册这两款桌面应用。

## 版本号怎么读

社区客户端为 2.1.2，内含基于 [Alma 0.4.3155](https://github.com/yetone/alma/commit/33f2be8e8e49b757c16cc49e7852f2dab109e00c) 的应用。访达可能显示底层版本。当前下载入口是仓库自带的安装器。GitHub Releases 中的 2.1.1 是安装器所用底包。

---

# 历史资料 · 1.0.3 及开发构建
以下安装包、旧版资料路径及旧版测试结论只适用于其标明的版本。

# Alma HUD Community

![三路并行、交叉复核与汇总。Alma HUD Community 工作台](docs/screens/cover.png)

**[直接下载 DMG · 268.10 MiB](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v1.0.3/Alma-HUD-Community-1.0.3-macOS-arm64.dmg)**　·　[发布页](https://github.com/ouhanjun-wq/alma-hud-community/releases/tag/v1.0.3)　·　[六个页面截图](#工作台截图)　·　[源码安装](#从一台新-mac-开始)　·　[验收说明](docs/verification.md)

> **首次打开可能被拦截。** 1.0.3 是本地临时签名版本，尚未通过 Apple 公证。请先核对下方校验值和来源。只有确认信任这个应用时，才考虑 Apple 提供的单个应用放行方式。请勿关闭系统安全保护。

## 从一个群看到多路工作流

在「HUD 会话」建群，把围绕同一任务的会话关联进来。切到「思维流」，查看谁在并行处理、哪些意见进入复核、最后在哪里汇总。首图取自真实工作台，使用虚构项目演示。模型服务与自动派发需要单独配置。

- **计量**　内置 [Agent HUD 0.7.21](https://github.com/jazzenchen/agent-hud-open/tree/v0.7.21) 引擎与 MCP。打开「用量统计」，指向 Token 总数可看精确值。只统计社区版记录的模型用量，手写群消息不会产生 Token。缺少定价时显示提示。
- **外观**　新建资料默认启用 Claude Warm 浅色和深色、Charter 与书页排版。可在外观设置里切换到 ChatGPT Style Light 或 Dark。升级保留原来的主题选择。配色由社区提供，与模型账号无关。

## 1.0.3 工作台使用指南

1. **按项目找群**　在 HUD 会话展开侧栏，点「任务群聊 → 按项目」。点群名下方的项目名可以移动到现有项目，或输入新项目名。也可以切回「按日期」。移动只调整目录，不合并任务或改动原始会话。
2. **待我确认**　点消息旁的「待确认」加标记，折叠项目也能看到数量。侧栏还汇集受阻和待核对的记录。点条目回到原群，勾选可移除手动标记，不会向模型发消息或授权操作。自定义目录和标记保存在当前工作台的本机浏览器存储，清除站点数据或更换地址后可能需要重新设置。
3. **双向定位**　点消息旁的「思维流 ↗」。有原始节点时定位到对应节点，本地群或未匹配到节点时展示附近的消息记录。只有明确的引用关系才连线。点节点详情中的 HUD 会话按钮返回原消息。
4. **大群阅读**　长群先显示最近 32 条。纯本地群向上滚动每批补 96 条。关联会话和旧任务群按需读取完整历史，搜索、文件等操作可能需要等待。首次整理外部记录仍取决于本机文件量。

## 拖放安装 · 1.0.3

<details>
<summary>核对下载的文件</summary>

在终端运行以下命令。请确认结果与下方值逐字一致。

```sh
shasum -a 256 "$HOME/Downloads/Alma-HUD-Community-1.0.3-macOS-arm64.dmg"
```

`b86fdc25c2c947cfc0d42b77dce6822a090dd6ba0d53f601cec4b03777da7ca6`

</details>

适用 **Apple Silicon，macOS 15 或更新版本**。到 Releases 的 Assets 里找 `.dmg` 文件。Source code ZIP 是源码包，不能直接当成应用打开。

1. 下载并核对发布页上的 SHA-256。打开 DMG，把 **Alma HUD Community.app** 拖入 **Applications**。
2. 推出磁盘映像，从「应用程序」打开 Alma HUD Community。它将为当前用户创建独立的资料目录。
3. 在左侧 **HUD 工作台 → HUD 会话** 选择「新建群聊」。可以先离线写一条消息，再关联已有的 Alma 模型会话。

**签名提示**　此版本为社区构建，只有本地临时签名，未使用 Apple Developer ID 签名或公证。macOS 可能阻止首次打开。请核对来源并参考 [Apple 官方说明](https://support.apple.com/zh-cn/102445)。无需关闭系统安全保护。

![下载安装与创建任务群的三步说明](docs/screens/guide.png)

安装包内含 Node.js、Python、SQLite、群聊和迷你阅读器、Bun、uv、文件检索与解压工具、Mac 辅助组件。使用工作台和本地群聊无需安装 Homebrew、Xcode、Git、Go、Node.js 或 Python。独立数据存放在 `~/Library/Application Support/Alma HUD Community/profile`。请勿将自己的资料目录公开。

云端模型、手机配对和各供应商桌面应用需要自己的服务或授权。未捆绑任何已登录账号。第三方运行时说明见 [DMG 组件清单](docs/macos.md)。

## 工作台截图

以下为打包版工作台的网页视图，采用虚构的「城市影像展」项目演示。会话、流程和用量使用示例数据，军团展示内置模板。数字仅供说明界面。

### 一个任务里的不同意见

![HUD 会话与群聊目录](docs/screens/rooms.png)

### 分工和回看

| 思维流 · 从分工到汇总 | 时间树 · 顺序回看和定位 |
|---|---|
| ![思维流](docs/screens/flow.png) | ![时间树](docs/screens/tree.png) |

### 团队与目标

| 军团 · 四支队伍和十六个角色 | 目标工作簿 · 分解目标和保留项 |
|---|---|
| ![军团](docs/screens/legion.png) | ![目标](docs/screens/goals.png) |

### 会话计量

![用量统计，演示数字](docs/screens/stats.png)

## 源码版 F521 Community 1.0.0

基于 [Alma v0.4.3045](https://github.com/yetone/alma/tree/35083d67fe34d9ebcef2f5e641c583896340c670) 的非官方社区版本。以下为自行编译的可选步骤。DMG 用户可以跳过开发工具安装。

## 从一台新 Mac 开始

支持 macOS 14 及以上的 Apple Silicon Mac。首次构建需要联网、磁盘空间、Apple Command Line Tools、Git、Python 3.9+、Node.js 22 和 Go 1.27.3 或兼容的更新工具链。无需先安装 Alma、Agent HUD 或 HUD 会话。项目从指定版本下载上游源码并应用本仓库中的改动，安装器会运行依赖包的构建脚本。建议先查看 [安装脚本](install.sh) 和 [构建脚本](scripts/build-mac.sh)。

**1. 准备工具。** 在“终端”运行下方命令。已有命令行工具可以跳过。若出现安装提示，先等安装完成。

```sh
xcode-select --install
```

如果已安装 [Homebrew](https://brew.sh/)，可用它安装 Node 和 Go。没有 Homebrew 时也可以从 [Node.js](https://nodejs.org/en/download) 选择 22 版、从 [Go](https://go.dev/dl/) 选择 macOS ARM64 安装包。请使用带 Corepack 的 Node 22 或另行安装 pnpm 10.14.0。

```sh
brew install node@22 go
```

**2. 下载并安装。** 请用普通用户执行，不用 sudo。下载完整 ZIP 后也可进入解压目录，直接执行最后一行。

```sh
git clone https://github.com/ouhanjun-wq/alma-hud-community.git
cd alma-hud-community
bash install.sh
```

等到看到安装及启动自检通过，再打开程序。

```sh
open "$HOME/Applications/Alma HUD Community/Alma.app"
```

默认安装到用户的 Applications 文件夹下的独立目录，保留原有 Alma。路径有空格也可以。安装器拒绝覆盖既有目录。请保留整套目录，不能单独拖走其中的 Alma.app。构建时会在本机签名，系统录屏、辅助功能和模型授权按需由你确认。无需为了看群聊授予远程控制权限。

## 第一次使用群聊

1. 进入左侧 **HUD 工作台 → HUD 会话**。没有旧记录时会出现“群聊演示”。若目录已收起，点左上角切换侧栏。
2. 点 **新建群聊**，输入任务名。通过 **写消息** 记录本地进度。关掉再打开，记录仍在。
3. 要让不同 AI 参与，在 Alma 里配置自己的模型并创建普通对话。回到新建的任务群，点 **关联 Alma 会话**，按会话名或模型选择。可以关联多条会话，查看按时间合并的用户与助手消息、作者和文件。可以解除关联，原聊天仍保留。
4. 同一任务的追问、修改和验收可以接在原群。无关任务另建群。使用搜索、群聊与文件切换、来源定位或迷你会话查看历史。

**写本地消息不会向模型发请求，也没有预置的 AI 答案。** 本地任务群是会话汇总和协作记录。要实际调用模型，请在已配置的 Alma 对话中提问，或在工作台使用可用的派单功能并确认费用。云端推理、其他电脑的历史、第三方登录和实时账号额度不会随仓库提供。

## 工作台包含什么

| 入口 | 功能 |
| --- | --- |
| HUD 会话 | 新建本地群、关联与解除、自动任务归组、消息搜索、长文折叠、文件、历史分批加载 |
| 思维流 | 精读与画布、分支、回放、缩放和撤回、跳转时间树 |
| 时间树 | 历史分页、筛选、展开与折叠、定位回原任务 |
| 用量统计 | 会话计量、速率、用量趋势和模型筛选。外部额度取决于已配置的数据源 |
| 军团 | 四支队伍、十六个通用角色模板、任务书与人工确认。实际派单需要自己的模型 |
| 目标工作簿 | 主目标、子目标、保留项、追加指令、权重和版本历史 |

另含原生书页阅读、输入栏用量、协作侧栏、边缘入口、Swift 迷你阅读器以及手机远程桌面相关的宿主改动。远控需要兼容的手机端、配对与本机权限。外部桌面接力工具和供应商软件另行安装并按需接入；未配置时相应视图会缺数据或提示不可用。

## 验收、更新和回退

```sh
shasum -a 256 -c SHA256SUMS
python3 -IB tests/test_bootstrap.py
python3 -IB tests/test_public_rooms.py
bash scripts/smoke-mac.sh "$HOME/Applications/Alma HUD Community"
```

隔离自检使用临时资料目录，只允许回环网络。它检查原生宿主能否启动自己的后台、工作台插件是否启用和两处健康接口。更多测试步骤见 [验收说明](docs/verification.md)。

更新时请用新目录构建，例如 `bash install.sh "$HOME/Applications/Alma HUD Next"`。旧目录保留可回退。先退出当前版本再打开另一版。用户资料位于安装目录的 profile 内，卸载前先备份；不要把安装目录上传至 GitHub。不同版本不共用一份数据库。

[组件与数据边界](docs/architecture.md) · [来源与许可](docs/attribution.md) · [记忆示例](examples/MEMORY.example.md) · [可选协作技能](examples/skills)

examples 里的示例不会自动安装。按自己的工作流编辑后，可将需要的技能文件夹放到本版 profile/.config/alma/skills 下。请勿分享密钥、配对链接、真实对话或私人批注。
