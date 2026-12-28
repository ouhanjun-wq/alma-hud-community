<p align="center"><img src="studio/images/212/preview.png" width="88" alt="Alma × HUD 四彩标志"></p>

<h1 align="center">Alma × HUD Community</h1>

<p align="center"><strong>让 AI 各自做一遍，再坐下来互相挑错。最后，你带着证据拍板。</strong></p>

<p align="center">
  <a href="https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v2.1.3/Alma-HUD-Community-2.1.3-macOS-arm64.dmg"><strong>↓ 下载完整客户端 2.1.3</strong></a>　 ·
  <a href="https://github.com/ouhanjun-wq/alma-hud-community/releases/tag/v2.1.3">版本说明</a>　 ·
  <a href="README-native.md">安装、设置与回退</a>　 ·
  <a href="studio/roundtable/verification.md">实测记录</a>
</p>

![四位成员先分工、再互评，最后由本人决定](studio/images/212/meeting-cover.png)

**Apple 芯片 Mac · macOS 15 或更高版本。** 打开 DMG，把应用拖到「应用程序」。约 **341 MiB**，已包含应用、运行环境、工作台、主题和演示数据。安装时无需另找旧版本或安装开发工具。

> 社区版采用本机临时签名，未经 Apple 公证。首次打开可能受系统限制。[安装与安全说明](README-native.md)　·　[看工作台影片](studio/images/community-21.mp4)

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

## 2.1.3 · 群聊可以像一页文章那样读

![同一页里看见多位作者的正文和表格，采用合成内容演示](studio/reading/reading.png)

点作者查看原话和前后各两条发言，读完回到刚才那一行。工具收在右上角，需要时可以固定。把两条发言放在一起，分清正文引用、指定互评和时间先后。临时隐藏一条依据，检查剩下的内容还能支持什么判断，原始记录保持不变。

[下载新旧排版对照小样](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/reading/demo.html) · [本次界面源码](studio/reading/) · [2.1.3 安装包校验值](studio/reading/SHA256.txt)

从最早的任务群聊和迷你阅读窗，到按项目整理的待确认事项，再到能记录目标、权重和版本变化的工作簿，工作台让每一次讨论都可以接着做。日常用它找记录、查用量，需要交叉验证时再开会。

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

| 四彩标志 | Dock 动效 | 米纸书页 |
| :---: | :---: | :--- |
| <img src="studio/images/212/preview.png" width="100" alt="四彩应用图标"> | <img src="studio/images/212/dock.gif" width="100" alt="没有文字底条的状态动画"> | 界面默认 14 号字，长文用 Charter，代码用 Menlo。中文由 macOS 字体回退显示。可在工作台应用作者同款外观，也能恢复之前的设置。 |

## 从 2.1.1 到 2.1.2

| 日常动作 | 这一版的变化 |
| --- | --- |
| 发起讨论 | 从本机一条聊天提取议题，生成不同问题，先独立、后汇合，再把决定送回原聊天。 |
| 等待回稿 | 在分工卡上方先看已到的原文。有人提出反例时，可以并排读他的质疑和被质疑的首稿。 |
| 定位原文 | 能按编号回查、核验原件、区分迟到与撤回。阶段性结果、正式成品和你的选择各自保存。 |
| 看进展 | 保留桌面工作台、迷你会话、按需展开的群聊索引和双模式日历。独立军团页签并入会谈流程。 |
| 换机 | 完整磁盘镜像一次安装，保留同款主题、四彩图标与无文字的 Dock 状态动效。 |

基于 [Alma 0.4.3159](https://github.com/yetone/alma/tree/698bccd831ddca27d2008a01b0c5f6498385c1b3) 的独立社区版本。展示素材使用公开示例，影片部分画面含后期运镜。个人账号、历史会谈和第三方应用不随客户端分发。

[会谈实现](studio/roundtable/README.md)　 ·　 [本地实验与适用条件](studio/roundtable/verification.md)　 ·　 [2.1.2 基础源码](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v2.1.2/Alma-HUD-2.1.2-source.zip)　 ·　 [来源与许可](docs/attribution.md)　 ·　 [历史版本](https://github.com/ouhanjun-wq/alma-hud-community/releases)
