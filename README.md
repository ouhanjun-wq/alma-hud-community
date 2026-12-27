# Alma × HUD · 看见任务如何完成

![Alma × HUD · 晨光。浅色星轨展示任务从发起到多方回稿的关系](studio/images/daylight.jpg)

<div align="center">

**一项任务分给了谁？哪些意见已经回来？最后的决定来自哪一条消息？**

[**下载 3D 回放体验包**](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-Orbit.zip)　 ·　 [**打开下载中心**](studio/docs/setup.md)　 ·　 [**Mac 客户端**](README-native.md)　 ·　 [**查看发行记录**](https://github.com/ouhanjun-wq/alma-hud-community/releases)

</div>

Alma × HUD 把多模型协作放在一张工作台上。用星轨追踪一条分支，用全景画布看任务之间的依赖，遇到分歧时再回到时间树和原文。

**第一次来，试试 37 个节点的回放。** 下载上面的 ZIP，解压后双击 `Alma-Orbit.html`。打开即用，无需账号、开发工具或模型密钥。里面是一场虚构的设计评审，操作不会发出真实任务。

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

## 选择适合自己的版本

| 想做什么 | 入口 | 使用范围 |
| --- | --- | --- |
| 马上玩一下新的镜头 | [3D 回放 ZIP](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-Orbit.zip) | Mac、Windows 用现代浏览器打开。独立示例，不访问本机聊天。 |
| 试完整工作簿 | [通用版](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-Studio-2-Portable.zip) · [Mac 启动包](studio/downloads/Alma-Studio-2-macOS-arm64.zip) · [Windows 启动包](studio/downloads/Alma-Studio-2-Windows-x64.zip) | 离线整理、四视图、对照与笔记。启动包不含完整 AI 服务。 |
| 在 Mac 上连接自己的模型 | [社区客户端 1.0.3](README-native.md) | Apple Silicon。旧版安装包不含本次 3D 更新，首次打开请阅读签名和安装说明。 |
| 用自己的数据运行新版工作台 | [当前源码](hud-suite/) · [构建说明](README-native.md) | 3D 已合入主分支源码。需要本地构建，尚未提供验证过的新版完整安装包。 |
| 自定义已有工作台 | [主题、增强与回退](studio/docs/setup.md) | 先备份。已有的主题安装工具不会自动安装新版 3D 引擎。 |

3D 自动运镜遵循动效与供电设置。实机在电池供电或开启减少动态效果时会关闭增强运动。若只想看静态关系，随时可选择原版。

## 数据与版本

- 回放示例不读取真实记录，不调用模型。工作簿的个人文字默认不自动保存，换设备前请先导出。
- 主分支源码和离线示例先行更新。正式版及支持平台以 [Releases](https://github.com/ouhanjun-wq/alma-hud-community/releases) 为准。
- [下载文件校验值](studio/downloads/SHA256SUMS) · [重建 3D 示例](studio/flight/) · [原生增量](studio/downloads/Alma-Native-Source.zip) · [许可](LICENSE)

非官方社区项目。公开示例均使用合成数据。
