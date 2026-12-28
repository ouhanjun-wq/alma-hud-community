# 3.1 · 从工作台到专注阅读

同一画作分别生成原生和 WebKit 使用的柔化背景，窗口外沿只保留系统圆角。原生顶栏容纳返回、边缘 HUD、迷你会话和外观。左侧筛选按钮展开时，画布坐标不变。收起面板后筛选条件仍在。

[图文介绍](../olio/) · [交互小样](../olio/Olio.html)

# 设计依据与交互参考

公开演示使用合成记录、自制符号和本地主题，不包含原站代码和原站图片。各项是观察及转化建议，非第三方背书。列出 47 份探索记录，另有 [Inspo archive](https://claude.ai/artifact/9e5hp17Dxu6Any8GVEXsWB) 的卡片重排与 [Starlings](https://claude.ai/artifact/N7MJ111aMbFudWgi7XGvEk) 的局部联动。

## 设计约束

- 虚线只表示资料归类，派发线要求真实依赖；演示数据始终标识为样例。
- 只有接收事件发生，接收框才出现。未收到的结果不作为完成依据。
- 视图切换时按同一会话编号调度移动，停留位置与输入草稿分别保存。
- 关闭动效仍可定位、切换、撤销。不同浏览器可能使用简化过渡。

## 参考清单

|编号|原作|观察|转化方向|
|---|---|---|---|
|01|[Exploded View](https://claude.ai/artifact/CBxLSFEFnojedyQW5L458v)|切到夏季后拆开展图，路线穿过各层，按钮变为复原。|从段落进入详情，返回仍指向原句。|
|02|[Kerr Black Hole](https://claude.ai/artifact/TB7hdJp5NKHBG3hfWLGetB)|展开控制并暂停，参数仍留在面板中。|暂停自动滚动后，保留已到达的内容。|
|03|[Hackathon HQ](https://claude.ai/artifact/SNCnu92Jujz7ihZxxXqBiR)|选 Ready，项目列表缩小且当前筛选保留。|按待处理状态筛会话，支持一键复原。|
|04|[Kudos Garden](https://claude.ai/artifact/FcCuRn2WfASyx1AkWKwETr)|调出 People 后看到人物、数量及地块入口。|成员入口同时标明任务数和定位动作。|
|05|[Noise Lab](https://claude.ai/artifact/7d2vF74H3Hu16kgBFdMyhG)|切换网点预设后撤销，类型与滑杆一起复原。|外观试调允许整组撤销。|
|06|[Vignette](https://claude.ai/artifact/MkVZoHjemZLwgbxxFWZHzQ)|点波形后出现完整工具区，再点 Simple，第二次切换未确认。（部分反馈未确认）|常用项常显，细项按需打开。|
|07|[Letterhand](https://claude.ai/artifact/K4jktGhp2cuAzxqx9dBBnR)|切换小写组后出现对应字母，分组数仍在。|目录保留每组未读计数。|
|08|[Fogline](https://claude.ai/artifact/QTNptEkt2RJK7qngF45bcp)|从里程切换为时间，滑杆和单位一起改变。|用量总数和速度放在同一个入口，口径写清楚。|
|09|[Living Cutaways](https://claude.ai/artifact/5RZXVxgjK2FK4gPWy7R3FH)|进入斗兽场再启动 Tour，出现第一个讲解点。|长回复按段落导航，允许中途退出。|
|10|[Deep Time](https://claude.ai/artifact/SpmmXzh6hLTm9xt6kUgeeh)|暂停后单步，时间由 3.19 推进到 3.20。|回放可以逐步核验，不必重头播放。|
|11|[Sheet City](https://claude.ai/artifact/VZ6Un8f7RzJArq7wqMrE72)|点表格后看到单元格轮廓与计算行，租金滑杆改值未证实。（部分反馈未确认）|汇总值可以下钻到对应来源。|
|12|[Koi Pond in the Rain](https://claude.ai/artifact/59URTeykCLz2iKzs26uR2L)|点池面后看见水纹，无法排除自动动画的影响。（部分反馈未确认）|仅在有明确事件时做一次局部反馈。|
|13|[Droste](https://claude.ai/artifact/RjZStie469yP8BUZGKAiUY)|将墙面层级滑杆从 2 调到 1，嵌套墙面可操作。|多层引用保留返回路径，避免无限套叠。|
|14|[The Grand Markup](https://claude.ai/artifact/WgPzNowvy1DGy3jeXhzNMD)|操作房间内部后床头灯状态改变，未确认切书。（部分反馈未确认）|工具靠近被修改的那一项。|
|15|[Swarm](https://claude.ai/artifact/NfKoLhxvZ9AcX32i9CBvHU)|启动页面散开并点 Land 收回，控制入口随状态切换。|专注与退出成对出现，正文不漂移。|
|16|[Knitted Page](https://claude.ai/artifact/Y8uZf2xz48joUiM1nPhxLW)|试用解编并把标题尺寸从 144 调到 123。|调整字号时保留当前段落。|
|17|[Rainpane](https://claude.ai/artifact/CxxmVRwFgSmV9xB7XFsjbf)|切换玻璃预设，折射数值与状态文案一起变化。|提供真实材质预览，不给正文叠视觉滤镜。|
|18|[Six Apps, One Cube](https://claude.ai/artifact/287yYEVG3FekMqofmJkUki)|试了打散与复原，调整 Tempo 到 102，打散步数未确认。（部分反馈未确认）|切换工具保留本地工作状态。|
|19|[Event Horizon](https://claude.ai/artifact/YLk8PESrskZLHiAiyqUZHN)|关闭重力，复原入口变为不可用。|无变更时避免虚假的撤销动作。|
|20|[Jelly](https://claude.ai/artifact/HGJRkas2J1QTVjctgi5A7V)|点 Drop it，温度和动作状态发生变化。|弹性只给小图标，杜绝正文弹跳。|
|21|[Ink](https://claude.ai/artifact/WEmmb18oUbyCSkYyB1JMiB)|试换色和 Settle，操作清单随之打勾。|动画可即时停止，保留文字状态。|
|22|[Lit Room](https://claude.ai/artifact/D5pdvChFfvxBsvVNb5KNCJ)|进入 Inspect 再切 Lamps，属性随当前对象切换。|同一个详情栏跟随所选消息。|
|23|[Team Standup](https://claude.ai/artifact/2Wfex1FG7KvE2h7JCjE2Jj)|点示例人物 Priya，打开近三周记录和阻塞项。|点击成员先看正在等什么，能回原文。|
|24|[Team Zine](https://claude.ai/artifact/JPS63oh1RFZrzMaZc2eCGz)|点第七页，状态变为第六至第七页跨页。|提供清晰的当前位置和段落索引。|
|25|[Holiday Party Invite & RSVP](https://claude.ai/artifact/NKi2K8pC3KiP8tYFwA97H1)|暂停后按钮变为播放，未报名。|给常驻动画显式暂停入口。|
|26|[New hire guide](https://claude.ai/artifact/A4FarqA7u6ibQ9N5vnaHuh)|从目标切换到成员，分组保留各自完成数。|分组内提示有几条仍待确认。|
|27|[Leather Pattern Bench](https://claude.ai/artifact/FcPsqV5zVxDwn2P3Ce1tt9)|尝试设计与预览切换，看到引导按钮，切换结果未充分确认。（部分反馈未确认）|预览关闭后回原来的输入状态。|
|28|[Garden Planner](https://claude.ai/artifact/9KALhm328samky5h1d7ux7)|切到花盆，尺寸标签改为盆宽。|按上下文换输入提示，保留草稿。|
|29|[Sportifacts 3D](https://claude.ai/artifact/BM3vaynEaknjUER9mNdLkN)|选择四分之一速，再切到触球阶段。|关键步骤支持慢看和单步查看。|
|30|[San Francisco Cable Cars in 3D](https://claude.ai/artifact/EK419Htg3LQpG5iAgeusoR)|点夹具与转盘两个站点，图中解释随之更新。|概览到细节用同一标识衔接。|
|31|[Good Company Color Palettes](https://claude.ai/artifact/XvefJcdVN3vJnA2CwpZqgW)|打开 Examples，显示示例组及筛选。|先在真实正文上试色，再决定。|
|32|[Office Designer & Seating Planner](https://claude.ai/artifact/RqiyFGf1noNDMCHWHtVk72)|关掉起始引导后选 Seating，打开 59 人名册和分组。|侧栏内容随工作区变化，搜索位置固定。|
|33|[Icons in motion](https://claude.ai/artifact/CVD9agxsE43Mu57qtgSrb2)|关全体播放，单选发送图标，再打开详情。|仅触发当前动作的图标，空闲静止。|
|34|[My family tree](https://claude.ai/artifact/TvvLkt8FKxcMDBV2Xw7yRM)|切平面图，选 Rose 查看人物关系。|人物详情与结构图分开，位置不重排。|
|35|[Glass text editor](https://claude.ai/artifact/7F7df9ykZ1u6AhAauxNnTD)|收起属性栏后保留重新显示的按钮。|专注阅读时始终能退出。|
|36|[Signable E-Card](https://claude.ai/artifact/LtfjLCCNdyZCXapJaUf131)|打开签名操作说明，未签名或发出。|在不可逆操作前说明对象和范围。|
|37|[Universal File Converter](https://claude.ai/artifact/VYTNG7sxfM26e9qhHxCCxF)|试选销售表，并打开格式清单与搜索。|附件先预览，展示文件类型和范围。|
|38|[Night Garden Path](https://claude.ai/artifact/KdumHwgQqEz4VLgqujmH5F)|进入场景后显示漫游与退出提示，没有锁定鼠标。|进入专注状态时给出退出快捷键。|
|39|[Win Jar](https://claude.ai/artifact/BRAHnSCoAC2sS2oPL8JzrB)|抽取示例星星后出现事件及人员选项。|已完成任务能追溯贡献成员。|
|40|[Icebreaker Gumball Machine](https://claude.ai/artifact/VZyME3LvtK7AGzHAQ4DW8Y)|转动旋钮后出现一条示例问题与再次操作入口。|动作完成后给出明确结果，连续操作不叠发。|
|41|[Sticker Pack](https://claude.ai/artifact/1xVGyvoE7LC9N3m1VGaUF4)|点按并拖动金鱼贴纸，未确认落点保持。（部分反馈未确认）|拖放需要明确落点、取消和点击替代。|
|42|[Tunnel Tops Sunset](https://claude.ai/artifact/KvzQFpFf8HCoz9WxQUuA6L)|切重雾时提示临时用中雾代替，再启动时间推移。|缺失或估算值必须显式标明。|
|43|[Draw Anything](https://claude.ai/artifact/Jrv4nScN3sjbrJCdT95bSy)|展开笔盒后出现工具和纸张选择。|输入区只常驻常用操作，低频工具收拢。|
|44|[Ambient Town](https://claude.ai/artifact/G72q4vHw3qtsZrfwrSX1Vb)|收起 Browser 后主体区域保留，未录音。|收起辅助面板让出阅读空间。|
|45|[The Battle of Trafalgar](https://claude.ai/artifact/71ZmZ1wL6Lr27H72dsuVKR)|开始后点第三幕，场景标签更换。|以章节跳转代替长距离滚动。|
|46|[Dustline Rally](https://claude.ai/artifact/LBxDPoTQBmTgztAWUWUQBp)|进入 Garage，出现车辆浏览和外观选项。|在独立样例中比较样式，不影响实际项目。|
|47|[Trajectory Lab](https://claude.ai/artifact/5P4NvsDiwWaoUaTGWUvSpH)|从预设视角切换 Free 3D，仅试界面。|提供固定与自由视角，不改数据。|
