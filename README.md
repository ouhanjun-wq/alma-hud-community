# Alma × HUD 2.1.1 · Mac 协作工作台

![Alma × HUD Community 2.1，浅色星轨与分支回放](studio/images/cover21.jpg)

<div align="center">

### [下载 Mac 客户端 · Apple Silicon · 298 MiB](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v2.1.1/Alma-HUD-Community-2.1.1-macOS-arm64.dmg)

[29 秒演示短片](studio/images/community-21.mp4)　 ·　 [安装与回退](README-native.md)　 ·　 [SHA-256](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v2.1.1/Alma-HUD-Community-2.1.1-macOS-arm64.dmg.sha256)　 ·　 [发行记录](https://github.com/ouhanjun-wq/alma-hud-community/releases/tag/v2.1.1)

</div>

同一个任务分给几位助手，谁在做、谁已经回复、哪一段值得留下？在 Alma 里打开 HUD，先沿着连线找到回稿，再把两份意见并排放到草稿旁。

**macOS 15 或更高版本 · Apple 芯片**　拖入「应用程序」即可安装，包内已带 Alma、HUD、运行环境、六套配色和四支空白队伍。无需先装 Homebrew、Node、Python、Go 或单独的 Agent HUD。使用 AI 时需自行连接模型。

> **首次打开请注意**　2.1 使用本地临时签名，未通过 Apple 公证。macOS 可能拦截网上下载的应用。请先核对来源和校验值，参阅[安装说明](README-native.md)。不包含作者的账号、模型密钥或聊天历史。

### 装好就能用的米纸书页

全新安装自动使用米纸浅色主题、简洁侧栏和舒适间距。界面字号 14，书页正文使用 Charter，常规窗口 17、窄窗 16，代码用 Menlo。中文由 macOS 字体回退显示。HUD 使用亚麻底色，明暗跟随系统，动效自动调节。

从 2.1.0 升级会保留原有设置。在 **HUD 工作台 → 右上角外观设置 → 一键应用作者同款**，正常退出并重新打开客户端即可生效。想换回去，在同一处点「恢复之前外观」后重开。首次应用时保存原外观，重复应用不会覆盖这份备份。

![工作台外观面板中的同款和恢复按钮](studio/images/appearance-211.png)


## 第一次打开，试试这三步

**01　打开四视图。** 在工作台左上角点一下旋钮，按来源看星图，按标题扫网格。记得日期时，直接在斜叠和按日之间切换。

| 斜叠日历 | 抽出群聊 |
| --- | --- |
| ![按时间斜叠的会话卡片](docs/screens/calendar21.png) | ![群聊从阅读区抽出](docs/screens/drawer21.png) |

**02　点一次回放。** 在全景画布和星轨中切换原版与 3D。你可以暂停、拖动进度，或者直接接管镜头。新用户尚无记录时，下载 [37 节点离线体验包](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-Orbit.zip)，解压后打开 HTML 即可试用。

**03　从回稿里选一段。** 用研读比较段落和议题，保留 A/B 两份草稿，必要时恢复历史版本。阅读和写作仍留在原生会话中。

![书页布局中的正文、公式、代码和表格](docs/screens/folio21.png)

## 从一张卡片开始

| 3D 星轨 | 全景画布 |
| --- | --- |
| ![星轨回放，发起人先出现，分支沿轨道向外展开](studio/images/orbit-3d.gif) | ![全景画布回放，任务卡片依次落位，镜头随关系图拉远](studio/images/canvas-3d.gif) |
| 看发光的线从哪里出发，下一份工作交给谁。 | 看哪些工作可以并行，哪一步还要等多份回稿。 |

动图由离线示例的实际渲染帧制成，节奏经过压缩。下载体验包可自己控制速度和位置。

1. **看第一条线**　点击「3D」。镜头先对准发起人，线抵达后，接收方的卡片才出现。
2. **停在第 13 步**　按暂停，拖动进度条。前面已经展开的卡片留在原位，后续节点不会提前占据画面。
3. **换个角度**　在「星轨」和「全景画布」之间切换。想读清某个细节，拖动画布或手动缩放即可接管镜头。点「原版」回到平面布局。

新版在窄窗口里按关系向周围铺开任务。用同一组 81 个模拟节点在 486 像素宽的视口测试，全景画布的布局高度从 4374 像素降至 1248 像素，收尾缩放从 8% 提升到 28%。具体结果会随任务关系和窗口大小变化。

## 沿着工作过程找回依据

下面的界面来自 [Studio 离线工作簿](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-Studio-2-Portable.zip)。它包含一场有分歧的评审。你可以试着找出团队为什么把提醒时长定在 380 毫秒。

![三路派发、交叉复核和汇总](studio/images/dispatch.gif)

| 先找到那次讨论 | 再读两份不同的意见 |
| --- | --- |
| ![星图与网格](studio/images/atlas.jpg) | ![两份回稿逐段对照](studio/images/diff.jpg) |
| 记得参与者就看星图，记得关键词就搜标题。 | 并排核对原句，选一段放进草稿，保留另一个版本。 |

| 日历 · 抽出一张纸片 | 群聊 · 留在手边 |
| --- | --- |
| ![斜叠与按日切换](studio/images/calendar-motion.gif) | ![群聊浮层与底层画布](studio/images/group.jpg) |
| 按时间斜叠，或按日展开。 | 抽出讨论，一边读回稿，一边回到工作台核对。 |

| 翻页与回到原处 | 缩回入口 |
| --- | --- |
| ![书页切换](studio/images/flip.gif) | ![面板收束](studio/images/minimize.gif) |

[观看工作簿交互短片](studio/images/walkthrough.mp4) · [九项交互与设计参考](studio/docs/design.md)

## 从用量到分工

![按平台和成员查看用量](studio/images/usage.jpg)

工作簿示例中，切到 Antigravity 的「按成员合计」，可以看到两位成员各自的用量。回到军团看分工，再从目标页核对交付。个人导入的文字不参与示例统计。

| 军团 | 目标 |
| --- | --- |
| ![军团与分工](studio/images/team.jpg) | ![目标、产物和验收](studio/images/goals.jpg) |

## 版本与下载

| 需要什么 | 选择 |
| --- | --- |
| 完整 Mac 客户端 | [2.1.1 DMG](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v2.1.1/Alma-HUD-Community-2.1.1-macOS-arm64.dmg) · [详细说明](README-native.md) |
| 无账号试用运镜 | [3D 离线体验包](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-Orbit.zip) |
| 浏览器整理文字 | [Studio 工作簿](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-Studio-2-Portable.zip) |
| 查阅设计与来源 | [交互参考](studio/docs/design.md) · [组件署名](docs/attribution.md) · [许可](LICENSE) |

[下载高清宣传片](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v2.1.0/Alma-HUD-Community-2.1.mp4)

工作台的自动运镜受动效偏好和供电状态影响。不同布局、窗口宽度、数据量和设备会影响显示效果。图示及宣传片使用合成记录、原生测试画面和后期运镜，演示内容不写入用户账号。非官方社区项目。
