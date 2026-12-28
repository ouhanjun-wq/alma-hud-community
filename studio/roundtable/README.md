# 一起讨论 · 2.1.2

[下载客户端](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-HUD-2.1.2-macOS-arm64.zip) · [离线示例](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-HUD-Decision-Demo.zip) · [设计依据](design.md) · [验收记录](verification.md) · [源码包](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-HUD-2.1.2-source.zip)

在原生聊天里说“开个会，帮我做一份对比表”即可触发。带问号的具体议题也能识别。询问“群聊功能为什么用不了”、转述别人的派单和“别开会”不会自动邀请成员。成员排除条件无法精确满足时，默认不向该组派单。

## 同一条消息如何走完全程

| 阶段 | 发生了什么 | 代码 |
| --- | --- | --- |
| 收到消息 | 在本机原生输入框提交后，核对会话、消息编号、隐身状态和来源。重复事件只认一次。 | [入口](bridge/automation.ts) · [原会话处理](bridge/workflow.ts) |
| 识别任务 | 普通可识别的工作请求由原会话处理。明确要求开会、群聊或多人协作，才进入自动建群路径。引用、否定、隐身和受保护内容不会触发自动分发。 | [分流规则](bridge/automation.ts) |
| 分工 | DeepSeek Flash 改写目标、整理约束、列出互补分工与验收条件。回复格式存在小偏差时，本机修正字段和分工数。 | [组织与收发](bridge/meetingOps.ts) · [结构校验](bridge/meetingReview.ts) |
| 独立建议 | 对同一份议题并行取稿，本轮首稿之间相互不可见。每个成员有单独的工作目录和身份。 | [成员与席位](bridge/mission.ts) |
| 互评 | 第二轮带上本轮公开建议，可以追问其他成员。只有被点名的在线成员需要额外回应。在证据不够时可按编号回查。 | [上下文与索引](bridge/history.ts) |
| 整理 | 汇总时标注缺席与未核项，保留不同意见。提出今日收获、复用条件和不适用的场景。 | [提示与用量](bridge/meetingOps.ts) |
| 实作 | 对明确要求产出文稿或决策页的会谈，由已核实的执行成员撰写正文。本机核对格式、原文编号与依赖。仅对未通过的候选稿返工一次。 | [实作与返工](bridge/actionExecutor.ts) |
| 现场决定 | 上方出现原生选择题，也可在 HUD 中写下决定。点击时核对本轮身份和问题版本；已处理的问题不能再投第二次。 | [原生聊天卡片](source/meeting_chat.go) · [决策记录](bridge/meetingReview.ts) |
| 文件验收 | 生成证据索引、Markdown 记录和离线页。重新核对遇到手改文件时，保留它，另存一份修复版。 | [文件生成](bridge/delivery.ts) · [离线页](bridge/offlinePage.ts) |

## 原文、摘录和决定分开保存

每条回稿都有本群、本轮和作者绑定的编号。正文按内容保存，事件记录指向对应版本。能装下的短讨论使用全文。长讨论按当前问题和被点名的对象挑选摘录，保留来源编号，用户仍可查完整原件。超出关键约束的容量预算时会停止打包，避免无声丢弃。

一条依据撤回后，原文仍供核对，后续共享材料排除已撤回或已过期内容。引用它的结论需要复核。**收齐回稿、通过文件检查、本人选定方案**分开记录。补收不会改写历史投票。当前本机的记录摘要和校验链用于发现错配、损坏和重复，不提供第三方签名证明。

![带编号的作者原件和检索结果](../images/212/lookup.png)

## 执行边界

- **聊天通知**。原生选择题属于本次聊天。工作台能看见成员、状态、文本、证据、验收和用量。离线页内的选择只保留在当前页面，关闭前可导出。
- **协作工具**。群聊吸收了军团的分工和验收方式、Herdr 的独立工作区与任务归属、蜂群的公开交流和点名。常规文字会谈使用内置逻辑。明确的工程任务仍需相应执行环境。消息里出现一条命令不会让它自动在电脑上运行。
- **后台接力**。有已核实的桌面回执时，按原始任务、席位、轮次、题面和文件内容核对。个人版的主持接力工具与订阅未包含在公开包里。缺席者没有回执就不会被标成已回稿。[核对实现](bridge/meetingRelay.ts)
- **不确定的原单**。发出前先登记。服务明确确认长度截断时可以受控恢复一次。超时或断网但不能证明未完成时，保留原单，禁止盲重试。系统不会自动充值或临时改走其他计费账户。
- **费用**。默认用已配置的指定通道。需要订阅的成员在无法核实额度时会受阻。Flash 使用高峰未缓存输入与输出价格做保守预留，默认每场预估 10 元上限，包含重试余量。这里只控制通过本模块发出的请求；最终扣费以模型账户账单为准。[价格依据](https://api-docs.deepseek.com/zh-cn/quick_start/pricing) · [推理模式](https://api-docs.deepseek.com/guides/thinking_mode) · [请求限制](source/hud-completion.ts)
- **本地隐私**。仅在信任的设备上处理资料。私注没有导出到离线公开记录，但你主动写入公开理由的文字会进入文件。不要把密钥或敏感内容写进共享议题。含隐私特征的短语检查只能减少误发，不能替代保密判断。

## 读源码

上游版本固定为 [yetone/alma 33f2be8e](https://github.com/yetone/alma/tree/33f2be8e8e49b757c16cc49e7852f2dab109e00c)。源码包包含以这个提交为基准的核心差异、原生启动入口、插件源文件、主题初始化与安装器源码。已对该提交运行补丁检查。构建工具、模型凭据、个人目录和私有协作配置未包含。开发者可在解压后查看包内说明。普通用户只需[安装器](../../README-native.md)。

[安装文件摘要](source/installed-files.json) · [原生选择题测试](source/meeting_chat_test.go) · [请求限额测试](source/hud-completion.test.ts) · [接力回执校验](bridge/meetingRelay.ts)
