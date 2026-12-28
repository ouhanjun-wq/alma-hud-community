# 什么问题值得分给不同的人

第一份完整解法是对照。其他人的贡献要能改变一个判断、发现一个缺口、提出更好的交互，或证明某种选择会失败。没有证据表明协作带来改进时，保留独立解法。

## 一次并行时序实验带来的改动

- 先前的估算把两份并行回稿当作前后相继。第 36 秒时两份都已到，不必等到第 48 秒。真正容易耗尽时间的是排队、核验和显示。
- 先到的可以先读。通过的局部结果只说明它能覆盖的范围。晚到的稿件补进同一轮。依赖完整材料的决定等全员收齐。
- 回执和结果分开核对。遇到中断，已经落地的正文从原始记录恢复，状态不明的请求留在原单。没有执行方支持时，不许诺跨服务的绝对去重。
- 把争点跟双方原文放在一起。看到改口时，使用者能检查当事人实际引用了什么。只靠发言先后，无法证明是谁说服了谁。

[打开实验代码](timing.html)　·　[查看验收方式](verification.md)　·　[查看源码入口](README.md)

## 参考与判断

多路并行适合可分开取证的任务。严格串行、只需一次查询的问题不一定需要更多成员。这里采用明确触发、按能力分题和最后集中核对。参考 [Anthropic 的多智能体研究系统](https://www.anthropic.com/engineering/multi-agent-research-system) 与 [Towards a Science of Scaling Agent Systems](https://arxiv.org/abs/2512.08296)。

## 往期设计记录

## 一份意见怎样改变结果

有位评审先建议把矩阵放在第一屏，读过另一个成员的反例后，改成窄窗一题一卡。整理人把后来的反对意见误写成了早期方案的强制要求。只读总结，会误判最先是谁提出了限制。把三条原件并排，才看清早期汇总已经保留了「暂不决定」，后来修正的是矩阵的摆放位置。

因此，系统把首稿、互评和更正分开存放。新回复以补充形式出现，已核实的旧决定继续保留。用户要检查判断时，可以按人、按词或按来源编号查，不必相信整理模型的转述。

## 研究怎样改变了实现

| 研究 | 实际采用的做法 | 约束 |
| --- | --- | --- |
| [Anthropic 对上下文组织的讨论](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) 与 [Codex 历史笔记设计](https://github.com/openai/codex/pull/39827) | 每轮先提取明确边界、旧决定和待核项。原文与摘录分离。 | 不能从摘要补出已丢失的发言。 |
| [Google ADK 上下文压缩](https://google.github.io/adk-docs/context/compaction/) 与 [长对话评测 LongMemEval](https://arxiv.org/abs/2410.10813) | 测试连续缩短材料、改口、遗漏和按编号复原。 | 字符变化不当作 token 或费用的实际节省率。 |
| [Anthropic 多智能体研究系统](https://www.anthropic.com/engineering/multi-agent-research-system) 和 [多智能体失败分析](https://arxiv.org/abs/2503.13657) | 独立提案后公开互评，点名对象才做额外回应，记录缺席。 | 不为简单请求凑齐所有模型，也不靠多数票替用户定案。 |
| [LangGraph 持久化](https://docs.langchain.com/oss/python/langgraph/persistence) 与 [Temporal 持续执行](https://temporal.io/blog/the-durable-execution-behind-always-on-agents) | 在请求发出前登记动作和输入版本，收件后再记录状态。 | 不承诺所有第三方系统都能保证恰好一次。缺回执时先停下核对。 |
| [JCode 的协作机制](https://github.com/1jehuang/jcode#swarm) | 将变更沿被引用的记录传播，旧结论显示过期，复验保留手改。 | 当前核对本轮发言、交付文件和登记的依赖，不扫描整个电脑上的文件。 |
| [Harness²](https://github.com/google-research/harness2) 与 [编码代理实验设计](https://openai.com/index/harness-engineering/) | 先写验收条件，再对照两条执行路径，记录返工成本。 | 只在已验证的同类任务中复用结论，不引用外部榜单充当本产品成绩。 |
| [Antigravity 的 /learn](https://antigravity.google/docs/commands/learn/) | 收尾记录经验、复用条件与不适用的场景。 | 复盘不会擅自永久改动用户偏好或扩大授权。 |

## 什么时候值得开会

如果任务能明确拆成几个相互独立的问题，或需要把两种意见放在同一证据下对比，多人协作会更有价值。若问题只是确认单个值、改一句话或保存本地草稿，交给原会话即可。判断成本时，除了模型价格还要看等待、失败和人工重验的时间。

在这次测试里，恢复一次失败交付比让全组从头再来省事。还有一个更重要的教训。技术检查能确认按钮是否可点、原文是否完整；它不能证明建议一定正确，更不能替用户做选择。
