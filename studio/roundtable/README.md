# 从一句话到可核查的结果

[下载 2.1.2 完整 Mac 客户端](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v2.1.2/Alma-HUD-Community-2.1.2-macOS-arm64.dmg)　 ·　 [准备成员](../../README-native.md)　 ·　 [测试范围](verification.md)　 ·　 [源码包](../../studio/downloads/Alma-HUD-2.1.2-source.zip)

## 先给每个人一个真正的问题

以同时到达时间不同的四份回稿为例。请第一位拿出自己愿意交付的独立首版。第二位找会改变选择的时间边界。第三位去复现中断。第四位尝试一种不同的表达方式。这时没有人看过另一位的答案。共同目标、限制和验收条件由本机保存。

如果输入变成文案、研究、产品设计或推理题，出题方向会变。分工器检查相同的问题和高度重合的交付物，保留对方推翻原问题的空间。成员可以在各自已有的权限内使用研究、编程和计算工具。遇到无法实测的部分，应当说明依据和缺口。

![会谈里的分工和先到的回稿](../images/212/questions.png)

## 再用不同意见检验首版

1. 提前看稿。已回的个人观点可以展开，首稿未齐时不能冒充共识。
2. 汇合。公开成果按作者、轮次和原文编号固定下来。各人拿到相同的基础材料和不同的追问。超长内容按预算摘录，界面可回查全文。
3. 互评。主持人根据真实稿件选择需要回答的争点。成员可以直接反驳或点名追问。额外回应只发给被点名的一方。
4. 汇总。DeepSeek Flash 汇合结论、反例、改口、复用条件以及不适用的场景，保留证据不充分的判断。Codex 将结果和独立首版对照，按任务制作可交付内容。无法说明增益时可以保留独立首版。
5. 验收。客户端校验原文编号、依赖和产物完整性。候选成品不合格时可以定向返工一次，仍受订阅余量和本场限额约束。文件完整不代表事实一定正确，最终决定留给使用者。

## 实现入口

| 要查的行为 | 源码 |
| --- | --- |
| 一句口令、群聊建立、原话边界 | [automation.ts](bridge/automation.ts) · [mission.ts](bridge/mission.ts) · [原生提交事件](source/user-commit.ts) |
| 按任务改写不同问题、去重、分配 | [division.ts](bridge/division.ts) · [council.ts](bridge/council.ts) |
| 预算、并发、回执与定向追问 | [meetingOps.ts](bridge/meetingOps.ts) · [table.ts](bridge/table.ts) |
| 桌面接力的目标窗口与型号检查 | [meetingPort.ts](bridge/meetingPort.ts) · [desktopMeeting.ts](bridge/desktopMeeting.ts) |
| 原件、撤回与本地决定 | [history.ts](bridge/history.ts) · [meetingReview.ts](bridge/meetingReview.ts) · [聊天拍板](source/meeting_chat.go) |
| 实作、复核与导出 | [actionExecutor.ts](bridge/actionExecutor.ts) · [delivery.ts](bridge/delivery.ts) · [offlinePage.ts](bridge/offlinePage.ts) |
| 工作台的展示与上下文 | [聊天界面](source/hudchat-shim.js) · [插件入口](source/main.ts) · [社区设置](source/manifest.json) |

## 几个容易误会的地方

- **谁先看什么**　原始任务在本机接收，必要时由原生 DeepSeek 改写和分工。其余成员收到自己需要的改写内容，原始对话、私注和凭据不随稿件共享。自动检测不能识别所有敏感信息，请只提交适合目标服务的内容。
- **会不会抢窗口**　已授权的桌面成员由 Alma 的本机辅助功能接入。程序检查应用、窗口、型号、对应的会谈编号和草稿。遇到前台操作、身份不明或按钮尚未就绪，会等待或留在待核状态。不同版本的桌面应用可能改变控件，无法承诺所有机器都能无干扰接入。
- **会不会重复花钱**　发送前记下原单。送达不明时先找原回执。服务明确报告达到输出上限时，Flash 最多尝试一次受控补全。没有订阅或无法核实额度时，不自动改走其他付费账户。每场的 10 元为本模块对 Flash 的预估预留检查，实际以账单为准。[价格依据](https://api-docs.deepseek.com/zh-cn/quick_start/pricing)
- **能否彻底保证不丢、不重**　如果外部执行方既不确认收件，又不支持查单或去重，光靠本机无法同时保证两点。此时保留不明状态，避免盲目重派。阶段卡和时间回溯不能作为外部送达证明。
- **体验和真实运行**　[时间回放](timing.html)是基于固定测试数据的离线演示。真实任务耗时取决于工具、网络、模型与验证量。桌面收稿依赖可读的完整回复。遇到 Gemini 在同一窗口生成的 HTML 作品，程序会在对应关系明确、源码完整时保存原件。可在消息下点「保存作品源码」取得文本。不会在会谈里直接运行模型写出的脚本。其余独立附件可能仍需从原应用取得。

## 读源码

基准是 [yetone/alma 0.4.3159](https://github.com/yetone/alma/tree/698bccd831ddca27d2008a01b0c5f6498385c1b3)。源码包包含核心差异、社区版启动入口、可读插件源码、主题初始化、组件清单与离线测试。含 `installer` 的早期文件用于旧增量安装器，正式 DMG 不需要这一步。对外材料采用公开样例，真实用户的群聊、密钥和专属环境均不随包分发。

[测试说明](verification.md)　 ·　 [设计背景](design.md)　 ·　 [构建清单](source/installed-files.json)　 ·　 [安装与回退](../../README-native.md)
