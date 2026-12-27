# Alma Studio 2.0 · 会话与工作台

![Alma Studio 2.0：从任务发起、三路首稿、交叉复核到定稿](studio/images/cover.jpg)

<div align="center">

**把散落在长对话里的分工、回稿和依据，放在一张能走回原文的工作台上。**

[**下载通用版 · 解压即用**](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-Studio-2-Portable.zip)　 ·　 [观看操作短片](studio/images/walkthrough.mp4)　 ·　 [九项体验](#九项体验)　 ·　 [部署和回退](studio/docs/setup.md)

</div>

> **第一次来，选通用版。** 解压后双击 `Alma-Studio.html`，用现代浏览器即可浏览、导入和整理个人文字。不需要先装 Alma、Node、Go 或模型。工作台配有合成案例，演示不会发送消息、调用 AI 或产生模型费用。已有 Alma 的用户也可以单独安装配色与 HUD 增强。

## 一次评审，沿着一条线看完

假设你收到了三份意见。有人主张提示只亮一下，有人希望让动作慢一点。最后采用的 **380 毫秒** 从哪里来？谁改过主意？能否一边保留自己的编辑，一边回去看那句话？

在工作台点 **开始派发**。第一个框发出任务，线抵达后接收框才出现。三个成员在同一层，真正等齐三份意见，汇总卡才出现。接着是第二轮复核。

![分派与回传动态演示，使用离线样例，按步骤选帧](studio/images/dispatch.gif)

| 从决定回到依据 | 对照改动，再选要保留的那句 |
| --- | --- |
| ![时间树聚焦到复核节点](studio/images/tree.jpg) | ![首稿和互评并排比较](studio/images/diff.jpg) |
| 点目标旁的「依据」，定位到对应节点。点时间树上的记录，展开上下游。 | 对比 600 ms 和 380 ms 的反馈，分别试播，选中后带回草稿。 |

## 同一批会话，四种找法

| 星图 · 按主题靠近 | 日历 · 按日期回看 |
| --- | --- |
| ![会话主题星图](studio/images/atlas.jpg) | ![卡片切换至点阵日历](studio/images/calendar-motion.gif) |
| 拖动会话，悬停追踪同主题条目。虚线表示主题归类。 | 先斜叠浏览，再按日落位。同日多稿可展开，选中身份随布局保留。 |
| **网格与索引 · 快速筛选** | **群聊 · 抽出来联看** |
| ![左侧群聊目录与索引](studio/images/index.jpg) | ![单独浮起的群聊窗与底层画布](studio/images/group.jpg) |
| 用标题、成员和状态缩小范围。想看一组任务时，从索引里找群名。 | 拖出群名，在画布旁读讨论。点击某条复核就能去当时的流程。 |

## 翻到另一页，还能回到这一行

| 纸张翻页 | 小窗收束 |
| --- | --- |
| ![从时间树翻到会话的实拍连续帧](studio/images/flip.gif) | ![页面内的迷你窗向胶囊收拢](studio/images/minimize.gif) |
| 切页按前进与返回换向。星图、网格和日历使用卡片连续移位。 | 从模型胶囊拖出迷你会话。如需安静阅读，可在「动效」选择轻移或静态。 |

动图来自实际工作簿的脱敏画面，经过裁切或缩放和帧率调整。页面内的收束不是系统级最小化。浏览器不支持视图过渡时会使用较轻的切换方式。

## 用量为什么能对上

![按平台合并的用量和九步来源](studio/images/usage.jpg)

在案例中选择 **Antigravity → 按成员合计**。Iris 的 3,490 与 Nori 的 4,000 合计 7,490 tok。点击成员，再从军团进入目标核对。未接入的平台显示未知。个人导入的文字不会计入演示数据。

| 军团 · 从人找工作 | 工作簿 · 从目标找依据 |
| --- | --- |
| ![示例成员和分工](studio/images/team.jpg) | ![目标和验收条件](studio/images/goals.jpg) |

## 九项体验

打开侧栏 **整合体验**，从任意一项进入。

| 想完成的事 | 试一试 |
| --- | --- |
| 01　看清一次改稿 | 标出变化、左右拖动或并排读，再试播改动前后的节奏。 |
| 02　模拟后台接力 | 切到另一条会话，查看谁回稿、哪一件待确认。 |
| 03　追溯示例附件 | 从交付物反查首稿和修改说明，直接定位当时的节点。 |
| 04　回看长聊 | 每六段一组，滑动时间尺预读，回到上一次停下的位置。 |
| 05　辨认成员状态 | 看思考、调用工具、等待确认、回稿、已核验五种反馈。 |
| 06　保护写作现场 | 写一行字，连收三条样例回稿，检查光标与未读数。 |
| 07　尝试两条分支 | 从同一段分出 A 和 B，编辑、比较，带回草稿后撤销。 |
| 08　调整阅读外观 | 米纸、薄雾、潮汐、银灰，另有暮色、深浅、字号和材质调节。 |
| 09　跨会话暂存 | 放入片段、版本意见或附件，在另一个会话取回。 |

![暖纸阅读、附件、来源与输入区](studio/images/folio.jpg)

## 选择安装方式

| 使用场景 | 下载 | 注意 |
| --- | --- | --- |
| 首次使用、Windows 或 Mac 无开发环境 | [通用 ZIP](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-Studio-2-Portable.zip) | 双击 HTML，优先用新版 Chrome、Edge 或 Safari。 |
| Apple Silicon · macOS 14+ | [Mac 应用 ZIP](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-Studio-2-macOS-arm64.zip) | 内嵌同一工作簿。临时签名、未经公证，系统可能拦截。可直接选通用版。 |
| Windows 10/11 x64 | [Windows ZIP](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-Studio-2-Windows-x64.zip) | 解压运行 EXE，优先使用 Edge 应用窗口。附 HTML。已交叉编译，未在 Windows 真机验收，未签名。 |
| 已有兼容的本地 Alma 和 HUD | [主题与 HUD 安装说明](studio/docs/setup.md) | 自带备份和回退，使用原客户端已有的本地服务。 |
| 需要完整 Mac 原生 AI 客户端 | [已有 1.0.3 全包与使用说明](README-native.md) | 旧版完整宿主，需自行连接模型。不会自动包含全部 2.0 交互。 |
| 开发者重建原生扩展 | [固定上游版本源码包](studio/downloads/Alma-Native-Source.zip) | 含增量、校验清单及 Windows 进程检查适配。需工具链。 |

## 和原来有什么不同

原生 Alma 提供对话、模型和工具调用。社区 1.0.3 已经支持按项目找群、待确认、双向定位和大群加载。2.0 新增一份可以独立使用、能带走个人文字的工作簿，并为已有用户提供主题与 HUD 增强。三者的职责不同。

| | 原生客户端与已有社区套件 | Studio 2.0 工作簿 |
| --- | --- | --- |
| 真实模型对话 | 连接自己的服务后使用 | 不内置服务，个人文字在本地整理 |
| 资料组织 | 现有会话与项目 | 导入 Markdown、文本和个人工作簿备份，四视图切换 |
| 多人任务 | 取决于所装的 HUD 和后端 | 可重放的三路案例，包含完整时间树与目标核对 |
| 外观 | 保留现有配置，可选新主题 | 自带主题、翻页、动效控制、群聊浮窗 |
| 数据迁移 | 取决于原应用 | 选择「文件与备份」导出个人文字 JSON，换机再导入 |

**隐私**　默认不自动保存个人文字。开启本机保存后，文字留在当前浏览器存储中。导出不含示例会话、附件原件、私人群笔记、暂存条目和未选分支。换设备或更新前先导出。点参考原作会打开外部网站。

[本地展示页](studio/docs/showcase.html) · [校验值](studio/downloads/SHA256SUMS) · [安装、测试和回退](studio/docs/setup.md) · [设计依据与参考目录](studio/docs/design.md) · [署名与许可](docs/attribution.md) · [MIT](LICENSE)

本项目为非官方社区作品。界面采用自制几何图标和虚构任务。没有打包他人的作品、付费模型、个人聊天和账号资料。
