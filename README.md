<p align="center"><img src="studio/olio/brand/main256.png" width="76" alt="Alma × HUD"></p>
<h1 align="center">Alma × HUD　6.0</h1>
<p align="center"><strong>把一个问题交给几个 AI。回来时，先看谁在等你，再回到原话。</strong></p>
<p align="center"><a href="https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v6.0.0/Alma-HUD-Community-6.0.0-macOS-arm64.dmg"><b>下载 Mac 版 6.0</b></a>　 ·　 <a href="https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v6.0.0/Alma-HUD-Community-6.0.0-Windows-x64.zip">Windows 预览版</a>　 ·　 <a href="https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v6.0.0/Alma-HUD-6.0.0-Workboard-Demo.html">离线体验工作板</a>　 ·　 <a href="https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v6.0.0/Alma-HUD-6.0.0-Source-Delta.zip">源码增量包</a>　 ·　 <a href="https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v5.0.0/Alma-HUD-5.0.mp4">▶ 5.0 过程短片</a></p>

![6.0 工作板与原地预览，使用合成演示数据](docs/releases/600-peek.jpg)

我最早做这个工作台，是因为同时开着好几个 AI 时，我成了最忙的那个人。把第一份稿子复制给第二个，等第三个提意见，再回头找最初的要求。等终于拿到一份漂亮的总结，已经很难说清，那条让我改主意的意见到底是谁提的。

**所以我给每个决定留了一条回去的路。** 在工作板上点进任务，在群里并排看首稿和反驳，沿着时间树回到那一轮。最后选哪条路，由你决定。

## 一条任务，三种距离

> “明天要发布这个应用。请从第一次使用、断网恢复和交付完整性三个角度各自检查，再互相挑错。”

**先看谁还在忙。** 单聊与群聊里的任务汇到工作板。展开头像旁的仪表，分清等了多久、什么时候开始生成、用量有没有回报。一个任务刚结束，也有机会从最近记录找回来。

[![工作板切换星轨，沿用同一组成员](docs/film/5-board.jpg)](docs/film/)

**拉远看分工，拉近读原话。** 同一批成员，可以在精读流里逐条读，也可以在全景画布上顺着连线追踪交接，或切到星轨看分支。切视图时不必重新找人。桌面旁边留着小窗，主窗口还能继续写。

**最后看争议。** 有人说断网重试能避免漏稿，另一个人举出反例——服务器其实已收稿，只是回执丢了。这时可以把两份原文摆在一起，保留分歧，把决定改成“先查原单，再决定是否重发”。回稿、验收、采纳分别记录。

[![精读一条讨论](docs/film/mac-06.jpg)](studio/roundtable/README.md)

## 6.0 新变化

- **任务侧栏与就地预览**：顶栏入口把任务按「待你审批、先核对回执、进行中、等待回复或依赖」分组并支持搜索；点开右侧就地预览，`Esc` 回到原任务，不丢筛选与滚动位置。
- **卡片 / 清单双布局与固定筛选**：支持卡片与紧凑清单切换、状态筛选、`/` 聚焦搜索、临时固定及 `⌥J` 跳至下一项待处理任务；断线时标明「连接待核」且停止进行中状态。
- **原生聊天保护（6.0.0 / 构建 6000）**：编辑排队消息时自动暂停该条发送，保护中文组字与切换聊天；长对话记录消息标识和偏移，补载 20 条旧消息后仍回到原位。
- **自动 / 完整 / 轻量性能模式**：保留五种底色与深浅主题；轻量模式降低模糊、动效与轮询频率，系统减弱动态效果时自动接管，同时保留审批、核对与离线信号。

![原生排队编辑保护界面](docs/releases/600-queue.jpg)

## 我在原版 Alma 上加了什么

[原版 Alma](https://github.com/yetone/alma/tree/b4ce070aae1bc185bdd2274d4d975828ed06f9cc) 提供了多模型对话、工具、浏览器和本地记忆。这个独立社区版把我反复用到的协作动作做进了它的桌面工作流。原生客户端现已升级至 **6.0.0 / 构建 6000**（增量补丁见 [studio/platforms/6.0.md](studio/platforms/6.0.md)）。

| 从 Alma 已有的能力出发 | 我做的改动 | 用起来有什么不同 |
|---|---|---|
| 对话与模型接入 | 一句话召集、共同目标工作簿、独立首稿、交叉互评 | 同一个问题只交代一次，拿着反例回到原群拍板 |
| 会话与任务 | 常驻工作板、桌面 HUD、迷你会话、按日索引 | 不必挨个切窗口找卡住的任务 |
| 对话历史 | 反驳对照、回执、时间回溯、分支连线 | 能追到当时的依据，也能看见哪一稿还缺着 |
| 用量信息 | 按成员展开小仪表，区分等待、生成、缓存与未上报 | 可以区分“还没开始”和“正在慢慢写” |
| 本地记忆与 Skill | 按主题查目录，选中再读。Codex ACP 单独精简自动附加信息 | 让普通问答少背一份历史包袱 |
| 桌面外观 | 暮景、五种纸底、书页排版与四视图切换 | 读长文时收起工具，查完证据再回原处 |

## 你可以把这部分单独带走

**134 个目录条目，124 个不同名称。** 52 项指向客户端内置技能，82 项是重新编写的公开操作卡（6.0 新增 `orca/*` 七张卡片）。每项保留来源，适合查分工、排错、排队保护、长对话续读、论文与文档排版、统计、发布检查、影片转场等方法。第三方模型、订阅与专属运行环境需自行配置。

- [按需资料库与本地 MCP](studio/fieldkit/)　试着查“转场”，再打开一项。默认共享记忆为空，只读取你主动标明可共享的内容。
- [纸墨 1.7](studio/skills/atelier-paper/guide.md)　从一行长文的阅读位置开始设计。附[五色样式变量](studio/skills/atelier-paper/paper.css)和动效降级规则。
- [我踩过的坑](studio/library/README.md)　开发机上好好的，为什么下载后打不开？一条任务怎么会被派两次？附[可离线阅读的资料](studio/library/Learning.html)。
- [暮景图集](docs/film/) · [工作板示例](studio/member-board/) · [协作练习](studio/skills/) · [离线 Studio](studio/Alma-Studio.html)

## 第一次打开

从 **思维流 → 设置 → 协作技能 → 离线演练** 开始。演练用临时数据，不发真实任务。再去 **HUD 会话 → AI 协作** 建群，准备好自己的模型后再确认派单。模型接力、桌面控制和外部服务取决于你启用的通道与权限。

Mac 版适用于 Apple 芯片、macOS 15 及以上，临时签名，未公证。Windows x64 预览版需要 WebView2，未签名。独立桌面 HUD 是 Mac 专属组件。影片为历史会谈和实录素材剪辑，含后期运镜，画面中的账号用量不代表你的额度。

[6.0 验收与限制](docs/releases/6.0.0.md) · [安装指南](README-native.md) · [所有版本](CHANGELOG.md) · [5.0 图文档案](docs/releases/5.0.0.md) · [4.1 图文档案](https://github.com/ouhanjun-wq/alma-hud-community/blob/v4.1.0/README.md) · [许可](LICENSE)

感谢 [yetone/alma](https://github.com/yetone/alma) 和 [Agent HUD](https://github.com/jazzenchen/agent-hud-open) 的开源工作。本项目独立维护，与上游无官方隶属关系。

[![Powered by Alma](https://alma.now/badge.svg)](https://alma.now)
