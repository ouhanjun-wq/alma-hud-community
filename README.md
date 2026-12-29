<p align="center"><img src="studio/olio/brand/main256.png" width="88" alt="Alma × HUD 油画玻璃四格标志"></p>

<h1 align="center">Alma × HUD Community</h1>

<p align="center"><strong>4.1.0 · 暮景</strong>　在同一张工作板上查看单聊和群聊。</p>

<p align="center">
  <a href="https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Alma-HUD-Community-4.1.0-macOS-arm64.dmg"><strong>下载 Mac 客户端</strong></a>　 ·　 <a href="https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Alma-HUD-Community-4.1.0-Windows-x64.zip"><strong>Windows x64 预览版</strong></a>　 ·
  <a href="https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/LiveBoard.html">试用实时工作板</a>　 ·
  <a href="studio/olio/">暮景系列</a>　 ·　 <a href="https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Showcase.html">下载图文介绍</a>　 ·
  <a href="README-native.md">安装与升级</a>　 ·
  <a href="https://github.com/ouhanjun-wq/alma-hud-community/releases/tag/v4.1.0">本版发布页</a>　 ·　 <a href="CHANGELOG.md">全部版本报告</a>
</p>

## 4.1.0 · 谁在工作，谁在等你？

打开侧栏或全局工作台，直接点标题旁的 **工作板**。从「思维流」进来就回到思维流，从「HUD 会话」进来就回到会话。点「返回原处」即可。

[![侧栏的常驻工作板入口，使用测试数据](docs/releases/410-visible.jpg)](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/LiveBoard.html)

| 你想做什么 | 在哪里操作 |
| --- | --- |
| 找正在执行的任务 | 工作板按会话显示单聊和群聊。宽度足够时，入口同时显示工作数和待核数。 |
| 先处理卡住的任务 | 点等待提示定位卡片，再点头像旁的小仪表，查看可用的时间和用量。 |
| 找刚才的回稿 | 近五分钟优先展示，展开「更多结束记录」可查近半小时。核对群名、轮次、首稿和互评后回原群。 |
| 切换视图或找设置 | 左上标志切页面，精读流、全景画布、星轨切换当前视图。思维流中点漏斗筛选、齿轮打开设置、省略号找更多工具。 |

仅显示已接入且可识别的活动。连接异常时请先核对来源，恢复连接不会自动重发。演示任务使用模拟数据。

[完整报告](docs/releases/4.1.0.md) · [离线试用](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/LiveBoard.html) · [Windows 验收日志](https://github.com/ouhanjun-wq/alma-hud-community/actions/runs/52431217201) · [历次更新](CHANGELOG.md)

## 暮景 · 在 Mac 上开一次会

[![真实会谈中的成员与交接](docs/film/mac-12.jpg)](docs/film/)
[![精读流中的一段讨论](docs/film/mac-15.jpg)](docs/film/)

[看 12 张实录画面](docs/film/) · [下载 65 秒公开剪辑](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Alma-HUD-MacLive-public.mp4)

影片拍于本次升级前，展示真实讨论和任务标题。新版入口以本页上方及版本报告为准。

## 4.0 基础功能

**设置 → 关于 → 原作者更新 → 刷新**。直接核对 [yetone/alma](https://github.com/yetone/alma) 的最新提交。发现新版本会把差异同步到本机更新目录，显示待合并状态。未经构建验证不会覆盖应用。

工作板头像左下角可以展开计时与用量详情。目标工作簿有未完成项时，展开「模型接力」，核对摘要后点选本机 Ollama 模型。社区版不携带私人账号、余额和跨账号自动派单配置。

[同步范围与测试](studio/platforms/4.0/) · [Windows 4.0 首用验收](https://github.com/ouhanjun-wq/alma-hud-community/actions/runs/52418552717)

[![在星轨中筛选待核事项，切换布局，再回到决定发生的时刻](studio/olio/images/tour.gif)](studio/olio/)

Mac 适用于 Apple 芯片、macOS 15 及以上，临时签名，未公证。Windows x64 为未签名预览版，需 WebView2。请保留系统安全保护。[核对 SHA-256](studio/reading/SHA256.txt)

## 群聊里，每个成员都有自己的工作板

打开 **HUD 会话 → AI 协作 → 新建群聊 → 开会与回稿**。第一轮可选本机规则检查。要看真实模型回稿，启动本机 Ollama 并准备至少两个聊天模型。选择成员，核对允许分享的内容，再确认派单。

[![暮景六人工作板 · 模拟任务](studio/member-board/board.jpg)](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Board.mp4)

头像外圈和波形表示活动，分段条按收到的步骤点亮。任务卡收起后，展开「已收步骤」或回到原群查阅。双模型可先独立作答，再互读首稿。收到回稿不表示内容已通过验收。

[六人工作板演示](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Board.html) · [观看动效](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Board.mp4) · [下载暮景学习室](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Learning.html)

普通主聊和本地群聊中的任务句可形成待复核目标。默认使用本机规则，打开「外观与通道」选择本机 Ollama 模型后可后台整理。AI 填写生成可修改的草稿，模型建议、用户决定和实际执行分开。

学习室收录 21 条实践笔记和 507 篇 Alma 上游复盘的可检索索引，涵盖分工、资料整理、PPT、偏好提炼和纸墨。客户端内可从「外观与通道 → 学习室」进入。 [在线阅读](studio/library/) · [配置与验收](studio/member-board/)

## 3.1.4 · 一次离线演练

在 HUD 工作台打开「思维流」，展开右上角工具，选择「外观与通道 → 协作技能 → 离线演练」。用模拟任务试一遍分工、回稿、独立复核与归档，全程不调用模型。

Windows 用户请将 ZIP 完整解压到较短的本地路径，再打开 AlmaHUD 目录里的 Alma.exe。保留同级文件夹，升级时退出旧版并解压到新目录。资料保存在 %LOCALAPPDATA%\AlmaHUDCommunity\profile。

[协作与学习技能](studio/skills/) · [系统差异与安装](README-native.md) · [两端校验值](studio/reading/SHA256.txt)

## 3.1.3 · 桌面图标与旧聊天

工作台和会话共用桌面版的模型头像，修复宽屏聊天中标志放大、互相遮挡的问题。应用入口沿用暮景油画四格。思维流从完整目录补齐较早的任务组。

在全景画布或星轨里打开旧聊天，连线完成后仍有流光沿箭头前进，落点随成员节奏明灭。流光表示已有交接关系，任务状态以文字为准。接电、窗口聚焦且允许动态效果时显示。

[观看旧聊天切换与流光演示](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/pulse.mp4)

![暮景星轨中的模型头像与方向](studio/olio/images/orbit313.jpg)

## 四格，换一层玻璃

青绿、陶橙、赭黄和灰蓝仍在原位。应用入口、工作台按钮和 Dock 状态图标共用同一套玻璃材质。打开 HUD 会话的「四视图」，可以按模型和来源找会话，收拢网格卡组，翻看日历，或拉起群聊索引。

[查看 3.1 图标与状态](studio/olio/brand/) · [四视图与阅读界面](studio/olio/)

## 看清每一次交接

在「思维流」打开全景画布或星轨，选择 3D 并回放。全景镜头跟随当前交接横移，星轨绕分支转向，最后回到正视全图。拖动画布或缩放可以接管镜头。

分派沿消息关系指向接收方，回传跟随回稿方。Codex 的双束收拢，Gemini Neon 的星芒旋转，Carbon 的棱线折返，Claude 的丝带起伏，DeepSeek 的双波回声和豆特的光环舒展，让不同参与者的连线在运动中也能区分。箭头抵达只表示回放走到了该节点，任务状态以消息记录为准。

[六路慢放](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/score.mp4) · [全景与星轨实录](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/motion.mp4) · [离线回放](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Alma-Orbit.html)

演示使用模拟数据。日用增强动效需要接入电源并允许运动。原版视角和静态显示继续保留。

## 从一段文字开始

桌面上有一篇初稿和两条待核的意见。点「思维流」旁的圆钮，选择「待核」。切到全景画布，看看这两条意见影响了谁。再打开时间回溯，找到分歧出现的那一步。

上面的动图录自[离线小样](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Olio.html)。下载后用浏览器打开即可体验模拟项目，不连接任何模型。

| 读一段长文 | 选一幅背景 |
| --- | --- |
| ![专注阅读](studio/olio/images/focus.png) | ![在 Alma 中选择四幅画和玻璃深度](studio/olio/images/appearance.png) |
| 专注时收起导航、时间戳和辅助工具，保留退出入口。 | 右上角画框中切换四幅风景画、调节正文玻璃或恢复原主题。 |

## 一次会谈，留下可以复查的全过程

四份方案摆在面前，最值得读的往往是那条让人撤回承诺的反例。Alma × HUD 把独立首稿、追问、补答和你的决定留在同一个工作台。下次有人问「当时为什么这么选」，你可以直接翻到原话。

| 你想弄清什么 | 在工作台里怎么查 |
| --- | --- |
| 谁做过独立验证？ | 先分题，各自交稿。首稿收齐后再互评，沿编号回查原件。 |
| 进度卡在哪一步？ | 切到星轨或全景画布，看派发、分支与汇合。拖动时间线，回看当时已经收到的材料。 |
| 一条证据撤回后还有什么成立？ | 对照原稿与反驳，查看受影响的后续记录。保留不同意见，由你在原聊天决定。 |
| 下周还能接着做吗？ | 用项目文件夹、待确认标记、双向定位和工作簿接续任务。星图、网格、日历和索引共用同一批会话。 |
| 多个模型用了多少资源？ | 在用量视图查看已回报的数据，用迷你窗口跟进讨论，需要细节时再回到正文。 |

**先试一个会让直觉出错的问题。** [下载离线实验](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-HUD-45s-Demo.zip)，把时钟停在第 45 秒。第一份已经收到，却还没核验完。第二份能不能先给你看？切换展示规则，亲自验证。

## 四视图 · 拖动预览，松手切换

展开左上角四格导航，拖动四视图按钮，在星图、网格、日历和索引间预览。松手打开选中的视图，按 Esc 取消。顶部导航支持左右方向键、Home 和 End。「更多工具」按用途分组，按 Esc 可以逐层退回上一个按钮。

[下载四视图离线小样](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v2.1.5/views.html) · 在浏览器里打开，用模拟会话试试拖动、工具分组和明暗切换。

### 会话用量与状态

等待输出时，读数旁是一条缓慢的三瓣曲线。开始输出，它展开成五瓣。待回执时收成单环。点开用量，曲线随读数移到详情里。采样过期就停下，空闲也不会显示成功。

右上角的圆钮向左展开工具栏，图标保持原比例。窄屏把放不下的操作收进「更多工具」。电池供电、关闭增强或系统减少动态时，状态仍有文字可读。

[下载离线动效小样](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/reading/motion.html) · [4.0.1 安装包校验值](studio/reading/SHA256.txt) · [界面源码和实测范围](studio/reading/)

## 2.1.3 · 群聊可以像一页文章那样读

![同一页里看见多位作者的正文和表格，采用合成内容演示](studio/reading/reading.png)

*图为离线排版小样，使用虚构对话。「看旧版」仅用于小样对照。*

点作者查看原话和前后各两条发言，读完回到刚才那一行。工具收在右上角，需要时可以固定。把两条发言放在一起，分清正文引用、指定互评和时间先后。临时隐藏一条依据，检查剩下的内容还能支持什么判断，原始记录保持不变。

[下载新旧排版对照小样](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/reading/demo.html) · [本次界面源码](studio/reading/)

**同样的字号，多读一段。** 在 710 × 770 的本机 Chromium 对照中，同一篇展开长文从同一行开始，一屏可读字符从 719 增加到 895。结果随文字、字体和窗口而变。[查看测试条件和安装包核对记录](studio/reading/README.md)

## 同一个目标，四个值得单独做的问题

打开本机聊天，说出想解决的问题。下面的例子来自一场协作实验。

> 开个会。四份结果分别要等 12、36、95 和 150 秒。我想在 45 秒内先做点有用的事，又怕漏掉后来的结果。怎么设计，怎么验证？

| 谁来解决 | 它负责回答什么 | 这件事为什么重要 |
| --- | --- | --- |
| Codex | 做一个可以实际运行的首版，换几种条件计时。 | 有了独立完成的基准，才知道后面的讨论改进了什么。 |
| DeepSeek Flash | 计算并行任务的时间余量。哪个假设一改，算法就得重算？ | 两份同时开始，较慢的一份用 36 秒，留给核验和显示的时间只有 9 秒。 |
| 桌面 Claude | 在回稿到达和正文保存之间打断流程，追查哪一步会漏。 | 断线后直接重发，可能让同一件事执行两次。 |
| 桌面 Gemini | 换一种组织方式，让晚到的证据能修正已经展示的内容。 | 先看到一条可查的线索，完整结论仍等全员到齐。 |

这些分工随题目变化。成员可以自己查资料、做实验、反驳提问的前提。有人先交了稿，就能在聊天里展开看。**收齐首稿后，所有人才读同一批公开成果并开始互评。** 只有被追问的人需要补答。

![四个不同的问题。先到的成果可以展开，未回的任务仍保留状态](studio/images/212/questions.png)

*上图是实际工作台加载公开示例后的画面。示例文案经过改写，不含私人聊天。*

## 一条反驳，怎样改变最后的方案？

最初有人把 12 秒和 36 秒相加，觉得 45 秒内拿不到两份结果。同伴指出，任务同时开始就要取较慢的时间。进一步实测又发现，即便第一份先到，如果核验卡住，等待两份的界面依然会空着。

![原稿与互评可以同时展开，对照每个人为什么修改了判断](studio/images/212/debate.png)

[**下载 45 秒离线实验**](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-HUD-45s-Demo.zip)　解压打开 `Open-me.html`，让 A 先到、核验变慢。将时间停在第 45 秒，切换「逐份展示」和「等两份」，看看 B 的线索何时才会出现。使用本机实验数据回放，无需账号，不调用模型。

[![四人协作的时间预算，可以调整显示规则和到达顺序](studio/images/212/timing.png)](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-HUD-45s-Demo.zip)

## 最后一个决定留给你

讨论结束，DeepSeek 整理决定依据、反对意见、验证缺口和下次能复用的做法。需要交付时，Codex 根据材料制作成品。**选择题直接回到原聊天。** 可以选方案，也可以选「都不选，继续讨论」。以后撤回某条依据，依赖它的结论会提示复核。

<p align="center"><img src="studio/images/212/chat-choice.png" width="72%" alt="聊天里的选择题"><img src="studio/images/212/reading.png" width="25%" alt="窄窗原文就地展开"></p>

[离线复核示例](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-HUD-Decision-Demo.zip)支持按人、关键词和原文编号查找，能导出 Markdown 与 JSON。公开导出保留完整的发言记录，私人批注留在本地。

## 从一句话开始

1. **第一次打开就能试**　进入 HUD 工作台 → 思维流 → 时间回溯 → 试用示例，拖动时间线，查看任务是怎样一层层派发出去的。
2. **准备真实会谈**　使用自己的模型账号与额度，按[接入说明](README-native.md)配置成员。社区版的多人会谈、桌面接入默认关闭，两者可分开开启。
3. **回到聊天**　说「开个会，……」。普通聊天不会主动拉进其他成员。要追问就说「继续会谈，……」，停止后续派发就说「停止会谈」。

只有开通了相应服务并准备好授权的专用窗口，桌面 Claude 和 Gemini 才能自动参加。应用不会附送订阅、密钥或系统权限。桌面应用更新、未登录、额度不足或有人正在使用该窗口时，自动收发可能暂停。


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

| 油画玻璃四格标志 | Dock 动效 | 米纸书页 |
| :---: | :---: | :--- |
| <img src="studio/olio/brand/main256.png" width="100" alt="暮景四格图标"> | <img src="studio/images/212/dock.gif" width="100" alt="没有文字底条的状态动画"> | 界面默认 14 号字，长文用 Charter，代码用 Menlo。中文由 macOS 字体回退显示。可在工作台应用作者同款外观，也能恢复之前的设置。 |

## 历次更新

[按功能查找](CHANGELOG.md)　·　点击版本号阅读对应报告，含使用路径、验证范围和下载入口。

| 版本报告 | 日期（UTC） | 这次解决的问题 | 发行范围 |
| --- | --- | --- | --- |
| [4.1.0](docs/releases/4.1.0.md) | 2026-12-29 | 一步看全局工作，按轮次回到现场 | Mac · Windows 预览 |
| [4.0.1](docs/releases/4.0.1.md) | 2026-12-29 | 不进群也能看到谁在工作 | Mac · Windows 预览 |
| [4.0.0](docs/releases/4.0.0.md) | 2026-12-29 | 核对上游更新，把剩下的任务交给本机模型 | Mac · Windows 预览 |
| [3.1.5](docs/releases/3.1.5.md) | 2026-12-29 | 看到每位成员的分工、回稿与复核 | Mac · Windows 预览 |
| [3.1.4](docs/releases/3.1.4.md) | 2026-12-28 | Windows 首次加入，先用离线任务走一遍协作 | Mac · Windows 预览 |
| [3.1.3](docs/releases/3.1.3.md) | 2026-12-28 | 在旧聊天里找准人、任务和消息方向 | Mac |
| [3.1.1](docs/releases/3.1.1.md) | 2026-12-28 | 镜头跟着交接走，也能随时接管 | Mac |
| [3.1.0](docs/releases/3.1.0.md) | 2026-12-28 | 从同一枚四格标志进入四种会话视图 | Mac |
| [3.0.0](docs/releases/3.0.0.md) | 2026-12-28 | 暮景让聊天和画布共用一套阅读环境 | Mac |
| [2.1.5](docs/releases/2.1.5.md) | 2026-12-28 | 先预览四个视图，再决定要不要切换 | Mac |
| [2.1.4](docs/releases/2.1.4.md) | 2026-12-28 | 等待输出、正在输出、待回执，一眼分清 | Mac |
| [2.1.3](docs/releases/2.1.3.md) | 2026-12-28 | 从长回复直接跳到作者和原稿 | Mac |
| [2.1.2](docs/releases/2.1.2.md) | 2026-12-28 | 一句话分工，带着证据回到原聊天拍板 | Mac |
| [2.1.1](docs/releases/2.1.1.md) | 2026-12-27 | 一键应用作者外观，也能找回自己的设置 | Mac |
| [2.1.0](docs/releases/2.1.0.md) | 2026-12-27 | 在 Mac 客户端里把讨论、阅读和回放连起来 | Mac |
| [2.0](docs/releases/2.0.md) | 2026-12-27 | 把目标、分歧和原文放进可携带的工作簿 | 浏览器工作台 |
| [1.0.3](docs/releases/1.0.3.md) | 2026-12-26 | 项目收起来了，待确认的事仍然看得见 | Mac |
| [1.0.2](docs/releases/1.0.2.md) | 2026-12-26 | 在多路工作流里看清用量归属 | Mac |
| [1.0.1](docs/releases/1.0.1.md) | 2026-12-26 | 第一次安装，从拖入应用程序开始 | Mac |
| [1.0.0](docs/releases/1.0.0.md) | 2026-12-26 | 一个任务一个群，先把分散的会话找回来 | 源码版 |

## 会谈功能速查

| 日常动作 | 这一版的变化 |
| --- | --- |
| 发起讨论 | 从本机一条聊天提取议题，生成不同问题，先独立、后汇合，再把决定送回原聊天。 |
| 等待回稿 | 在分工卡上方先看已到的原文。有人提出反例时，可以并排读他的质疑和被质疑的首稿。 |
| 定位原文 | 能按编号回查、核验原件、区分迟到与撤回。阶段性结果、正式成品和你的选择各自保存。 |
| 看进展 | 保留桌面工作台、迷你会话、按需展开的群聊索引和双模式日历。独立军团页签并入会谈流程。 |
| 换机 | 完整磁盘镜像一次安装，保留同款主题、四彩图标与无文字的 Dock 状态动效。 |

基于 [Alma 0.4.3183](https://github.com/yetone/alma/tree/b4ce070aae1bc185bdd2274d4d975828ed06f9cc) 的独立社区版本。展示素材使用公开示例，影片部分画面含后期运镜。个人账号、历史会谈和第三方应用不随客户端分发。

[会谈实现](studio/roundtable/README.md)　 ·　 [本地实验与适用条件](studio/roundtable/verification.md)　 ·　 [2.1.2 基础源码](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v2.1.2/Alma-HUD-2.1.2-source.zip)　 ·　 [来源与许可](docs/attribution.md)　 ·　 [历史版本](https://github.com/ouhanjun-wq/alma-hud-community/releases)
