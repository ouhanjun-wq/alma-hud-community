![Alma × HUD 2.1.2 · 一场讨论如何长成一张协作图](studio/images/212/cover.jpg)

<div align="center">

# Alma × HUD · Mac 协作工作台

**从一句话开会，到在聊天里做决定。**

[**↓ 下载 2.1.2 · Apple 芯片 Mac**](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-HUD-2.1.2-macOS-arm64.zip)　 ·　 [先试离线决策页](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-HUD-Decision-Demo.zip)　 ·　 [看 29 秒演示](studio/images/community-21.mp4)

[安装与回退](README-native.md)　 /　 [校验值](studio/downloads/Alma-HUD-2.1.2-macOS-arm64.zip.sha256)　 /　 [本次实测](studio/roundtable/verification.md)　 /　 [读源码](studio/roundtable)

</div>

> **macOS 15+ · Apple Silicon**　解压后打开安装器，点「开始安装」。安装器约 27 MiB，首次安装从这个仓库下载约 298 MiB 底包，核对更新后装入完整的 2.1.2 客户端。内置运行环境。采用本地临时签名，未经 Apple 公证，系统可能拦截首次启动。请先看[安装说明](README-native.md)。[上一版 2.1.1 DMG](https://github.com/ouhanjun-wq/alma-hud-community/releases/tag/v2.1.1) 仍可单独下载。

## 开会之后，你最先看到什么？

假设你在做一款阅读工具，想改掉用户总是找不到的入口。在 Alma 聊天里说一句话就可以开始。

> 开个会，帮我比较两种阅读侧栏。小窗口要看得完，草稿和阅读位置都要保留。给我一份能逐项核对的方案。

HUD 从当前消息提取目标，自动创建任务群、安排分工。成员各自先给方案，再读同伴的公开发言。有争议时可以点名追问。DeepSeek Flash 负责分工、整理意见和复盘。你可以从聊天里直接选，也可以保留分歧。

<p align="center">
<img src="studio/images/212/chat-choice.png" width="71%" alt="原生会话内的两条建议与继续讨论按钮">
<img src="studio/images/212/chat-dark.png" width="26%" alt="窄窗深色模式，选项文字自然换行">
</p>

**多人协作默认关闭。** 第一次使用请在 HUD 插件设置中启用多人协作，并连接自己的模型。启动多人讨论会将本轮议题与必要的公开回稿发给已配置的参与者，可能消耗订阅和 DeepSeek 余额。普通任务留在原会话。模型账号、订阅以及桌面应用的额外授权不随客户端分发。

## 分歧怎么来的，点回去看

![离线决策页展示分歧、公开理由和独立私注](studio/images/212/decision.png)

有人先赞成大表格，看到窄窗实测后改用一题一卡。你能同时找到首稿、互评和修订，分清**谁改了主意，为什么改**。

| 你遇到的情况 | 工作台如何处理 |
| --- | --- |
| 讨论很长，摘要漏掉一句反对意见 | 按成员、词语或原文编号找回，长消息可以接着读。 |
| 一份回稿晚到 | 在原轮标注补收，保留当时已经做出的决定。 |
| 你撤回了一条依据 | 依赖它的结论提示复核，保留原文和变动记录。 |
| 连接中断后不确定是否送达 | 保留原单，先核实状态，避免同一动作再执行一次。 |
| 只同意整理方式 | 记录为采纳整理，方案仍可未决。 |
| 要把讨论交给同事 | 生成离线复核页、Markdown 和证据索引。离线页的私注不进入公开导出。 |

**不用账号也能试。** [下载离线示例](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-HUD-Decision-Demo.zip)，解压后打开 `Open-me.html`。选一条建议，写一条私注，再查一位作者并导出。导出仍包括全部公开原文，私注留在当前页面。示例不会连接模型，也不会改动任何真实会谈。

## 任务怎样从一个人传到一群人

| 星轨 · 看派发 | 全景画布 · 看合流 |
| --- | --- |
| ![任务派发从发起人向外生长](studio/images/orbit-3d.gif) | ![镜头随任务增多逐步后退](studio/images/canvas-3d.gif) |
| 发起人先出现，线条跟随任务展开。 | 随着任务增加，镜头从局部退回全图。 |

在 **思维流** 里可以切换原版和浅色 3D。想知道哪一步改变了结果，打开 **时间回溯**，拖动时间线，再临时移除一个成员看看影响范围。回溯保留原始记录，不会真的取消任务。空白工作台可直接点「试用示例」。

![时间回溯中的成员与分支，使用内置示例](studio/images/212/replay.png)

## 阅读时，也能留在原来的位置

| 翻页与视图切换 | 日历与历史 |
| --- | --- |
| ![页面平滑切换](studio/images/flip.gif) | ![叠放日历和展开动作](studio/images/calendar-motion.gif) |
| 从会话切去查思维流，再回到原文。 | 从星图、网格、日历、索引里找同一份记录。 |

| 四彩标志 | Dock 动效 | 米纸书页 |
| :---: | :---: | :--- |
| <img src="studio/images/212/preview.png" width="100" alt="四彩应用图标"> | <img src="studio/images/212/dock.gif" width="100" alt="没有文字底条的状态动画"> | 界面默认 14 号字，长文用 Charter，代码用 Menlo。中文由 macOS 字体回退显示。可在工作台应用作者同款外观，也能恢复之前的设置。 |

## 2.1.2 有哪些变化

| 2.1.1 | 2.1.2 |
| --- | --- |
| 以本地会话、任务群和工作台为主 | 可以在原生聊天发起多人讨论，在聊天里收取选择题。 |
| 读一组消息 | 能按编号回查、核验原件、区分迟到与已撤回内容。 |
| 手动找工具入口 | 讨论按阶段组织，能够单独复核交付物。原来的独立军团页签已移除。 |
| 作者同款外观 | 延续书页主题与字体，加入四彩应用图标和无字 Dock 状态。 |

社区版集成 [Alma 0.4.3155](https://github.com/yetone/alma/commit/33f2be8e8e49b757c16cc49e7852f2dab109e00c)。这是独立的非官方 Mac 客户端。图中示例使用公开演示数据，影片含后期运镜。真实协作能力取决于各自配置，桌面 Claude 和 Gemini 需要单独的桌面接力条件，安装包不会自动接管其他应用。

[协作流程与适用范围](studio/roundtable/README.md)　 ·　 [可复核的测试记录](studio/roundtable/verification.md)　 ·　 [来源与许可](docs/attribution.md)　 ·　 [历史版本](https://github.com/ouhanjun-wq/alma-hud-community/releases)
