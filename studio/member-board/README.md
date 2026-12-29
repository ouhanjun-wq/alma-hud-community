# 工作板与首次使用

打开 **HUD 会话 → AI 协作 → 新建群聊 → 开会与回稿**。第一轮可选本机规则检查。要看真实模型回稿，启动本机 Ollama 并准备至少两个聊天模型。选择成员，核对允许分享的内容，再确认派单。

[六人工作板演示](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.0.0/Board.html) · [观看动效](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.0.0/Board.mp4) · [下载暮景学习室](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.0.0/Learning.html)

## 选择派单方式

- 本机规则检查使用固定检查项核对议题是否提及交付、测试、权限和回退。无需账号，无法替代模型分析。
- Ollama 使用本机回环服务 11434。选择两个或更多已安装的不同聊天模型。首稿收齐后，各自核对下一位成员的稿件。请使用支持中文、上下文足够的本地模型。小模型会跑题，检查原文再作决定。没有附带模型权重。
- Mac 桌面协作要先启用插件的多人协作与桌面接力选项，给当前客户端授予所需的辅助功能权限，准备 Claude Sonnet 5.6 中等和 Gemini Neon 各自的独立空白窗口。选择桌面方式、核对共享范围并确认后，程序尝试后台收发与互评。草稿、窗口变化、型号不符、权限不全或投递不明时保留原单，不切换账号。服务可能消耗额度。Windows 没有这套 Mac 辅助功能接口。
- 选择「军团与 Herdr 蜂群」读取已配置队伍和现有蜂群。发送前核对目标、权限与费用。部署编号或发帖编号不是验收结论。没有现成蜂群时不虚构成员。该路径与模型工作板独立。
- 原生 Alma 主聊的多人会谈仍使用原模型和额度门槛。显式开会、授权后才会派发。普通任务不会因被提炼成目标而自动发给其他人。

## 目标与状态

普通主聊和本地群聊中的任务句可形成待复核目标。默认使用本机规则，打开「外观与通道」选择本机 Ollama 模型后可后台整理。AI 填写生成可修改的草稿，模型建议、用户决定和实际执行分开。

关掉自动整理不删除已保存目标。隐身、回放、系统消息和敏感输入跳过。手动改过的主目标不会被后台改写。议题、目标、派单正文、主路与复核说明等文本栏支持本机 AI 辅助。权限、成员、预算和最终确认必须本人选择。不能把回稿当成目标完成。每轮历史留在本机；本地群本版本最多保留 60 轮，超出需新建群聊。

头像外圈和波形表示活动，分段条按收到的步骤点亮。任务卡收起后，展开「已收步骤」或回到原群查阅。双模型可先独立作答，再互读首稿。收到回稿不表示内容已通过验收。

环与波形仅表达阶段活动，不表示 CPU 负载。等待时双竖线，异常时感叹号，收齐时勾形。悬停或辅助技术可读具体说明。插电并允许动效时增强。六人演示使用模拟时间，真实会谈根据参与者和回执绘制。

## 适用边界

Windows 测试使用托管的 Windows Server 2022 与 Edge 操作由客户端启动的真实 HUD 服务，另核对原生窗口响应。没有覆盖每一种 Windows 电脑、系统安全提示、物理显示器和嵌入式窗口。Mac 使用隔离资料、内置服务及浏览器与 WebKit 测试。没有使用个人的付费额度、真实桌面模型账号或对外发送生产任务。

## 来源与实现

参考 [UI Stacks](https://uistacks.dev/) 的协作视图、[分段进度](https://fluent2.microsoft.design/components/web/react/core/progressbar/usage) 和 [Motion 的错峰时序](https://motion.dev/docs/stagger)。本项目独立实现了 SVG 状态圈和卡片进退动作。实际集成代码见 [工作台脚本](../reading/web/) 与 [平台增量](../platforms/)。

[六种状态圈与进退场](visibility.md) · [离线与首次使用测试](tests/) · [Windows 原始基线](https://github.com/ouhanjun-wq/alma-hud-community/actions/runs/52407493284) · [新版 Windows 运行记录](https://github.com/ouhanjun-wq/alma-hud-community/actions/runs/52418552717)
