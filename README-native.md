# Alma × HUD 6.2.2 · 一幅画，三栏玻璃

**[Mac · Apple 芯片](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v6.2.2/Alma-HUD-Community-6.2.2-macOS-arm64.dmg)　｜　[Windows · x64](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v6.2.2/Alma-HUD-Community-6.2.2-Windows-x64.zip)**　·　[安装与使用](docs/releases/6.2.2.md)　·　[SHA-256](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v6.2.2/SHA256SUMS.txt)

Windows 完整解压后运行 Alma.exe，需要 WebView2，未签名预览。Mac 需 Apple 芯片和 macOS 15 或以上，临时签名、未公证。展开工作台，侧栏、对话与工作台透出同一幅画。空闲成员不再显示完成对勾。

打开右侧协作面板，直接点顶栏「切换」。聊天、群聊、归档三个入口等宽，窄窗中可以读完整的长标题。

随时切换聊天和群聊，七天未活动的记录自动收进归档。星轨缩到 46% 也能看全成员名。聊天和工作台共用九幅画与玻璃设置，AI 预填能从本机历史里找到相关内容。

![九幅画与两种玻璃，原生测试窗口](studio/atelier620/appearance.png)

[6.1.2 桌面源码与九幅暮景](studio/atelier612/)　·　[更新说明](docs/releases/6.1.2.md)

# 5.3.0 安装与升级

[6.0.2 工作台更新与回退](studio/atelier602/) · [先看操作实录](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v6.0.2/Afternoon-Light.mp4)

以下为宿主版本原始说明。

[观看 65 秒宣传片](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v5.0.0/Alma-HUD-5.0.mp4) · [Mac 下载](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v5.3.0/Alma-HUD-Community-5.3.0-macOS-arm64.dmg) · [Windows x64 预览](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v5.3.0/Alma-HUD-Community-5.3.0-Windows-x64.zip) · [源码增量](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v5.3.0/Alma-HUD-5.3.0-Source-Delta.zip)

> `v6.0.0` 已撤回；本版以稳定 `5.0`/`5.2` 线为基线合入上游 `yetone/alma v0.4.3200`（`6b8cff3e`），保留动态权重目标工作簿与快捷回答。

Mac 需要 Apple 芯片与 macOS 15 或以上。将应用拖入应用程序目录。临时签名，未公证。Windows x64 完整解压后打开 Alma.exe，需要 WebView2，未签名，已校验 ZIP 结构，尚未在 Windows 真机复测。请保留系统安全保护。

[完整报告](docs/releases/5.3.0.md) · [构建说明](studio/platforms/5.3.md)

## 旧版说明

# 5.0 安装与升级

[观看 65 秒宣传片](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v5.0.0/Alma-HUD-5.0.mp4) · [Mac 下载](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v5.0.0/Alma-HUD-Community-5.0.0-macOS-arm64.dmg) · [Windows x64 预览](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v5.0.0/Alma-HUD-Community-5.0.0-Windows-x64.zip) · [技能与素材包](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v5.0.0/Alma-HUD-Fieldkit-5.0.zip)

Mac 需要 Apple 芯片与 macOS 15 或以上。将应用拖入应用程序目录。临时签名，未公证。Windows x64 完整解压后打开 Alma.exe，需要 WebView2，未签名，已校验 ZIP 结构，尚未在 Windows 真机复测。客户端沿用 4.1 原生基础组件，部分底层版本显示仍为 4.1。请保留系统安全保护。


[完整报告](docs/releases/5.0.0.md)

## 旧版说明

# Mac 与 Windows 安装指南

[下载 Mac 版](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Alma-HUD-Community-4.1.0-macOS-arm64.dmg)　·　[下载 Windows x64 预览版](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Alma-HUD-Community-4.1.0-Windows-x64.zip)　·　[图文介绍与系统识别](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Showcase.html)

Mac 适用于 Apple 芯片、macOS 15 及以上，临时签名，未公证。Windows x64 为未签名预览版，需 WebView2。请保留系统安全保护。

## 4.1.0 · 谁在工作，谁在等你？

打开侧栏或全局工作台，直接点标题旁的 **工作板**。从「思维流」进来就回到思维流，从「HUD 会话」进来就回到会话。点「返回原处」即可。

[![侧栏的常驻工作板入口，使用测试数据](https://github.com/ouhanjun-wq/alma-hud-community/raw/v4.1.0/docs/releases/410-visible.jpg)](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/LiveBoard.html)

| 你想做什么 | 在哪里操作 |
| --- | --- |
| 找正在执行的任务 | 工作板按会话显示单聊和群聊。宽度足够时，入口同时显示工作数和待核数。 |
| 先处理卡住的任务 | 点等待提示定位卡片，再点头像旁的小仪表，查看可用的时间和用量。 |
| 找刚才的回稿 | 近五分钟优先展示，展开「更多结束记录」可查近半小时。核对群名、轮次、首稿和互评后回原群。 |
| 切换视图或找设置 | 左上标志切页面，精读流、全景画布、星轨切换当前视图。思维流中点漏斗筛选、齿轮打开设置、省略号找更多工具。 |

仅显示已接入且可识别的活动。连接异常时请先核对来源，恢复连接不会自动重发。演示任务使用模拟数据。

[完整报告](https://github.com/ouhanjun-wq/alma-hud-community/blob/main/docs/releases/4.1.0.md) · [离线试用](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/LiveBoard.html) · [Windows 验收日志](https://github.com/ouhanjun-wq/alma-hud-community/actions/runs/52431217201) · [历次更新](https://github.com/ouhanjun-wq/alma-hud-community/blob/main/CHANGELOG.md)

## 4.0 基础功能

**设置 → 关于 → 原作者更新 → 刷新**。直接核对 [yetone/alma](https://github.com/yetone/alma) 的最新提交。发现新版本会把差异同步到本机更新目录，显示待合并状态。未经构建验证不会覆盖应用。

工作板头像左下角可以展开计时与用量详情。目标工作簿有未完成项时，展开「模型接力」，核对摘要后点选本机 Ollama 模型。社区版不携带私人账号、余额和跨账号自动派单配置。

[同步范围与测试](studio/platforms/4.0/) · [Windows 4.0 首用验收](https://github.com/ouhanjun-wq/alma-hud-community/actions/runs/52418552717)

## 第一场会

打开 **HUD 会话 → AI 协作 → 新建群聊 → 开会与回稿**。第一轮可选本机规则检查。要看真实模型回稿，启动本机 Ollama 并准备至少两个聊天模型。选择成员，核对允许分享的内容，再确认派单。

普通主聊和本地群聊中的任务句可形成待复核目标。默认使用本机规则，打开「外观与通道」选择本机 Ollama 模型后可后台整理。AI 填写生成可修改的草稿，模型建议、用户决定和实际执行分开。

[模型准备、接力与边界](studio/member-board/)

## Windows x64 预览版

Windows 用户请将 ZIP 完整解压到较短的本地路径，再打开 AlmaHUD 目录里的 Alma.exe。保留同级文件夹，升级时退出旧版并解压到新目录。资料保存在 %LOCALAPPDATA%\AlmaHUDCommunity\profile。

Windows Server 2022 上已验证原生窗口、内置后端、工作台读数与模拟分工。未覆盖个人电脑的全部显卡、输入法、缩放与真实模型授权。Mac 专属桌面接力仍有差异。

在 HUD 工作台打开「思维流」，展开右上角工具，选择「外观与通道 → 协作技能 → 离线演练」。用模拟任务试一遍分工、回稿、独立复核与归档，全程不调用模型。 [技能说明](studio/skills/) · [平台源码](studio/platforms/)

# 在 Mac 上安装 Alma × HUD Community 4.1.0

[**下载完整 DMG**](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Alma-HUD-Community-4.1.0-macOS-arm64.dmg)　 ·　 [校验文件](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Alma-HUD-Community-4.1.0-macOS-arm64.dmg.sha256)　 ·　 [查看本版测试](studio/reading/README.md)

## 第一次看思维流

展开 Alma 左上角侧栏，点「HUD 工作台」。左侧四格切换工作区，旁边的三条刻线收纳状态、平台、阶段和时间回溯。先点这枚按钮，再选择「时间回溯」和「试用示例」。退出示例即可回到画布。右上画框可切回原主题，聊天区的「…」仍能打开工具。

## 从零开始

1. 在苹果菜单的「关于本机」里确认是 Apple 芯片，macOS 15 或更高版本。下载约 352 MiB 的磁盘镜像，建议留出约 2 GiB 可用空间。
2. 打开 DMG，将 **Alma HUD Community** 拖到 **Applications**。若已装过，请先看下方的升级说明。个人安装也可以用你自己的 `~/Applications/`。
3. 推出磁盘镜像，从安装位置打开应用。首次启动可以跳过音效介绍、稍后配置模型和系统权限。工作台内置所需运行环境，无需安装旧版、Homebrew、Xcode、Node 或 Python。
4. 点击 **HUD 工作台 → 思维流 → 筛选与时间回溯 → 时间回溯 → 试用示例**。先看一次回放，再去 **HUD 会话** 试本地群聊。没有任何账号也能体验这两处。

**请先确认来源。** 本版采用临时签名，没有 Apple Developer ID 公证。系统可能阻止首次打开。请核对来源与校验值，按 [Apple 安全打开第三方 App 的说明](https://support.apple.com/zh-cn/102445)自行判断。不要关闭系统保护。程序声明支持 macOS 15+，本次实测机型、系统和未测场景见[验收记录](studio/reading/README.md)。

### 可选的下载核对

在下载目录运行以下命令，结果应与下面的一行一致。

```sh
shasum -a 256 Alma-HUD-Community-4.1.0-macOS-arm64.dmg
```

```text
0df66573b2f3660a13af69f63774c5391316d62c6158d3079939e4a25a4e7c79
```

## 换机与升级

从旧版升级，请先退出旧应用，备份应用和下方资料目录，再复制新版。3.1、3.0 与 2.1.x 共用原有社区版资料，不能同时运行。并排保留应用不等于备份资料。

- 社区版资料位于 `~/Library/Application Support/Alma HUD Community 2.1/`。程序不会自动导入其他 Alma 实例的真实聊天、账号、密钥或私人批注。
- 新资料默认使用米纸浅色、简洁侧栏、舒适间距和书页排版。界面字号 14，正文使用 Charter，代码使用 Menlo，中文按系统字体回退。
- 老用户保留当前外观。需要同款时，打开 **HUD 工作台 → 右上角设置 → 一键应用作者同款**，正常退出再重开。要撤销，在同一处选「恢复之前外观」再重开。
- 回退时先退出新版，保留新版资料副本，再配对恢复升级前的应用和资料。要卸载只需移走应用，资料目录应在确认不再需要后单独处理。

![同款外观和撤销入口](studio/images/212/appearance.png)

## 在聊天里开第一次会

工作台可以离线打开。真实讨论会把当前议题和获准的成员公开成果交给已配置的服务，可能产生费用。启动前只需做一次配置。

| 你想用的能力 | 要先准备什么 |
| --- | --- |
| 群聊中的自动分工和整理 | 在服务提供商中接入自己的 DeepSeek Flash 账号。启用 HUD 插件的多人会谈设置 `hudSuite.meetings`。本版对 Flash 请求做每场 10 元的保守预留检查，实际账单以服务方为准。 |
| 独立制作和定稿 | 连接可用的 Codex ACP 与现有订阅，确认提供模型 `gpt-6.3-astra`。当前插件在社区版资料的 `profile/.local/bin/codex` 检查订阅。若本机使用其他安装路径或登录环境，请先完成该独立环境的配置。 |
| 桌面 Claude 和 Gemini 入会 | 单独安装、登录两个桌面应用，分别准备一个空白、无附件的会谈窗口。对应型号为 Claude Sonnet 5.6 中等和 Gemini Neon。开通所需的 macOS 辅助功能后，启用 `hudSuite.desktopMeetings`。保持窗口可见、未最小化，回到 Alma 发送。 |
| 第五位独立复核者 | 明确说「开个五方会谈」，并配置有订阅余量的 Antigravity Carbon。没有开启桌面接入时，部分会谈还需要可用的 Antigravity Neon 或 Carbon。 |

两个会谈开关都在 **设置 → Plugins → Alma × HUD 三合一工作台** 中，社区版默认关闭。安装包不提供第三方服务的软件、登录态、订阅、付费额度或系统权限。型号和工具依赖取决于各自的服务。没有满足条件时会提示等待或未接入，不会冒名回复、自动充值或切换其他付费账户。

### 开始、追问与决定

在本机 Alma 的普通新聊天里发「开个会，帮我设计一个小窗口里的原文对照页」。也可以先谈清任务，再在同一聊天里说「开个会」。如果没有可识别的议题，用「补充议题，……」补上。

- **看进度**　回原聊天看首稿数量，在 **HUD 会话 → 任务群聊 → 一起讨论** 展开分工、原文、回应和对照。
- **继续**　说「继续会谈，重点看看最强的反例」。不同意见和先前已做的决定会区分保存。
- **遇到中断**　查看卡片提示，先核对专用窗口与原单。确认窗口恢复空闲后，可在原聊天说「恢复会谈」。遇到已发送但没有回执的任务，程序会保留待核状态，避免重复执行。
- **停止**　发「停止会谈」会中止后续调度。外部应用已接收的任务可能仍会生成。
- **拍板**　在原聊天里选，也可以选「都不选，继续讨论」。离线示例的选择不会写回真实群聊。

桌面应用界面更新、弹窗、登录失效、型号不符、草稿、切换窗口和服务限额都可能阻止自动收发。请勿在共享议题中包含个人隐私或密钥。应用不会替你点系统授权。

## 版本号

社区发行版 **4.1.0** 基于 [Alma 0.4.3183](https://github.com/yetone/alma/tree/b4ce070aae1bc185bdd2274d4d975828ed06f9cc)。访达显示社区版 4.1.0，构建号 4100。当前完整下载在 [GitHub Releases](https://github.com/ouhanjun-wq/alma-hud-community/releases/tag/v4.1.0)。旧的增量 ZIP 使用较早的构建，新安装请选择 DMG。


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

[![Powered by Alma](https://alma.now/badge.svg)](https://alma.now)
