<p align="center"><img src="studio/olio/brand/main256.png" width="56" alt=""></p>
<h1 align="center">Alma × HUD</h1>
<p align="center"><strong>把一个问题交给几个 AI，看看哪一句话改变了答案。</strong><br>
<sub>A desktop workspace for comparing drafts, tracing decisions and returning to the original conversation.</sub></p>

[![山醒之前 · Before First Light。点击获取 60 秒英文介绍片](studio/first-light/cover.png)](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/first-light/before-first-light.mp4)

<p align="center"><a href="https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/first-light/before-first-light.mp4"><b>下载影片</b></a>　·　<a href="studio/first-light/">中英字幕与分镜</a>　·　<a href="https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v6.0.1/preview.html"><b>离线试读</b></a>　·　<a href="#start">安装</a></p>

我最早做这个工作台，是因为同时开着几个 AI 时，我成了最忙的那个人。我把第一份稿子搬到第二个窗口，再带着反对意见回来。等到终于定稿，最难找的反而是让我改主意的那句话。

现在，我会让它们在同一个任务里各自起稿，交换意见。分歧留在原来的地方，我可以随时回来读。

## 十秒钟，怎么拍一次日出？

片子里，四个 AI 要拍一个十秒的日出镜头。只有一条限制，不能用旁白。

**先看各自在做什么。** Codex 把问题交给两组。Claude 想从山开始，Gemini 想从水声开始。工作板上，每张封面跟着一个成员。看谁在写、谁在等，点开卡片就能继续追问。

[![工作板从原版切到专辑卡片，四位成员的位置保持不变](studio/first-light/board.webp)](studio/first-light/)

**再听一句反对意见。** DeepSeek 问，如果开场就把山给了观众，惊喜留在哪里？我把两份提案并排放着读，最后留下了水声，也留下了山。

**顺着星轨回到那一轮。** 拉远，十二条消息里有六个关键节点。拉近，找到那句质疑，再读后面的两次修改。需要核对措辞时，切回精读流。需要比较前后稿时，打开画布。

[![星轨中的两条建议汇入一次质疑，沿两处修改走向分镜](studio/first-light/orbit.jpg)](studio/first-light/)

到第 45 秒，水里已经有一座山了。等半拍，水纹动了。镜头这才抬起来。

> 《山醒之前》取材于 **6.1.0-beta.19 工作台预览**。使用示例任务，含英文重排、星轨重绘与独立制作的山景。专辑卡片和片中外观尚未随公开安装包发布。

<a id="start"></a>

## 在自己的对话里试一次

**只想读一读**　下载 [6.0.1 离线试读](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v6.0.1/preview.html)，用浏览器打开。标记两句话，点「工作台」，选「对读」。点正文回到原句，再按「回到刚才」。示例不连接账户，书签只保留到本次窗口关闭或刷新。

**想接入自己的模型**　先安装 5.3.0 桌面宿主。打开「思维流 → 设置 → 协作技能 → 离线演练」，走过一遍再到「HUD 会话 → AI 协作」建群。演练使用临时数据。实际派单前，请检查模型、权限和服务商计费。

- [Mac · Apple 芯片](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v5.3.0/Alma-HUD-Community-5.3.0-macOS-arm64.dmg)　macOS 15 及以上，临时签名，未公证。独立桌面 HUD 仅在 Mac 提供。
- [Windows · x64 预览版](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v5.3.0/Alma-HUD-Community-5.3.0-Windows-x64.zip)　需要 WebView2，未签名。请完整解压，先看[验收与限制](docs/releases/5.3.0.md)。
- [6.0.1 · Atelier 工作台](docs/releases/6.0.1.md)　适用于匹配的 5.3.0 插件源码副本。[升级与回退](studio/atelier6/README.md) · [安装指南](README-native.md) · [全部版本](CHANGELOG.md)

开发中的源码已加入目标自动同步与星图加速。详见[改动和测试范围](CHANGELOG.md)。

<details>
<summary><strong>从原版 Alma 到这张工作台</strong></summary>

[Alma](https://github.com/yetone/alma/tree/6b8cff3e9278e1ecef111f7945ca4fe11cd253f3) 提供多模型对话、工具、浏览器和本地记忆。社区版在这些能力上加入了三个日常动作。

- **约定目标。** 用共同目标工作簿写清要做什么、哪些保留、怎样验收。成员先独立写，再看彼此的意见。
- **留在现场。** 在侧栏和迷你会话看进度，时间树保留来路。等待、生成和未上报分开显示。收到回稿后，还可以分别记录核验与采纳。
- **回到原文。** 用星图找关系，网格认卡片，日历找日期，索引搜关键词。读长文时收起工具，要对照时再从页边打开。

[协作示例](studio/roundtable/README.md) · [工作板示例](studio/member-board/) · [开发中的原生源码](studio/platforms/3207/)

</details>

<details>
<summary><strong>只取用资料、技能和历史作品</strong></summary>

[技能与素材包](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v5.0.0/Alma-HUD-Fieldkit-5.0.zip) 有 127 个目录条目、117 个不同名称。52 项指向客户端内置技能，75 项是公开操作卡。通过[本地 MCP](studio/fieldkit/) 按需查阅。共享记忆默认为空，模型、订阅和运行环境需自行配置。

[协作练习](studio/skills/) · [开发笔记](studio/library/README.md) · [离线阅读](studio/library/Learning.html) · [离线 Studio](studio/Alma-Studio.html)

[纸墨 1.7 存档](studio/skills/atelier-paper/guide.md) · [五色样式变量](studio/skills/atelier-paper/paper.css) · [暮景图集](docs/film/) · [5.0 旧片](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v5.0.0/Alma-HUD-5.0.mp4) · [5.0 说明](docs/releases/5.0.0.md) · [4.1 图文档案](https://github.com/ouhanjun-wq/alma-hud-community/blob/v4.1.0/README.md)

</details>

---

感谢 [yetone/alma](https://github.com/yetone/alma) 和 [Agent HUD](https://github.com/jazzenchen/agent-hud-open) 的开源工作。本项目由社区独立维护，与上游无官方隶属关系。 [许可](LICENSE)

[![Powered by Alma](https://alma.now/badge.svg)](https://alma.now)
