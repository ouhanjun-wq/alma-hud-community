# 4.1.0 · 工作台与阅读界面

[完整客户端](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Alma-HUD-Community-4.1.0-macOS-arm64.dmg) · [安装说明](../../README-native.md) · [3.1 图文介绍](../olio/) · [安装包摘要](SHA256.txt)

右上画框切换原主题与暮景。左侧四格打开导航，标题旁直接进工作板，漏斗打开筛选。会话阅读栏中的专注、对照和工具共用一组图标。需要更多空间时开启专注，随时可退出。状态动画遵循工作台增强动效、电源与减少动态设置。关系图中的连线保留方向。

## [4.1 验收与范围](../../docs/releases/4.1.0.md)

以下为历史测试记录，安装包以本页顶部校验文件为准。

## 旧版实测范围

- 模型头像使用安装包内资源。1440、390、320 像素宽的模拟会话中，四种标志在 28 像素框内均约为 20 像素。

- 旧版镜像 369,471,498 字节。arm64，CFBundleVersion 3105。底层 Alma 0.4.3183，社区数据目录沿用 2.1 路径，插件内部清单仍为 2.1.2。
- 在同一台 Mac 的隔离资料目录中完成原生启动自检、内置后端和 HUD 健康检查。镜像通过验证，挂载后复制应用，检查临时签名，并核对四份 Web 资源及会话桥接文件。
- 用模拟数据检查 320、390、800、1280 宽度下的筛选、画布尺寸、键盘关闭、筛选保留、时间回溯、示例群聊与讨论入口。Mac WebKit 离屏检查覆盖工作台与独立阅读页的主题切换。未连真实模型，未测全新 Mac 的首次运行。未获 Apple 公证。
- 本目录 web/ 是本次发布的社区界面。原生界面增量见 [olio/native](../olio/native/)，原始动效与四视图小样分别保留在 [motion.html](motion.html) 与 [views.html](views.html)。

## 2.1.3 阅读体验历史测试

排版数字来自同一套阅读样式在日用环境里的前后对照。用隔离 Chromium 展开同一篇长文，字号固定为 15.5 像素，正文起点贴齐可读区上沿，统计完整落在视口内的非空白字符，包括标点、数字和拉丁字母。710 × 770 下从 719 到 895，全文高度从 7,891 像素降至 6,720 像素。390 × 790 下从 496 到 551。单篇样本不代表平均提效。

[下载排版小样](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/reading/demo.html) 后在浏览器打开。八条发言均为合成示例，不需要账号。打开作者卡片、对照原稿、切换深浅色，或把窗口拖窄再比较。小样不含真实会谈数据，不会派发任务。

### 看清每一次交接

在「思维流」打开全景画布或星轨，选择 3D 并回放。全景镜头跟随当前交接横移，星轨绕分支转向，最后回到正视全图。拖动画布或缩放可以接管镜头。

分派沿消息关系指向接收方，回传跟随回稿方。Codex 的双束收拢，Gemini Neon 的星芒旋转，Carbon 的棱线折返，Claude 的丝带起伏，DeepSeek 的双波回声和豆特的光环舒展，让不同参与者的连线在运动中也能区分。箭头抵达只表示回放走到了该节点，任务状态以消息记录为准。

[六路慢放](../flight/score.mp4) · [全景与星轨实录](../flight/motion.mp4) · [离线回放](../flight/Alma-Orbit.html)

演示使用模拟数据。日用增强动效需要接入电源并允许运动。原版视角和静态显示继续保留。

### 4.0.1 · 常驻流光

工作台和会话共用桌面版的模型头像，修复宽屏聊天中标志放大、互相遮挡的问题。应用入口沿用暮景油画四格。在全景画布或星轨里打开旧聊天，连线完成后仍有流光沿箭头前进，落点随成员节奏明灭。流光表示已有交接关系，任务状态以文字为准。接电、窗口聚焦且允许动态效果时显示。

[观看旧聊天切换](../flight/pulse.mp4)


[下载 Mac 版](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Alma-HUD-Community-4.1.0-macOS-arm64.dmg)　·　[下载 Windows x64 预览版](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Alma-HUD-Community-4.1.0-Windows-x64.zip)　·　[图文介绍与系统识别](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Showcase.html)

在 HUD 工作台打开「思维流」，展开右上角工具，选择「外观与通道 → 协作技能 → 离线演练」。用模拟任务试一遍分工、回稿、独立复核与归档，全程不调用模型。


## 成员工作板

打开 **HUD 会话 → AI 协作 → 新建群聊 → 开会与回稿**。第一轮可选本机规则检查。要看真实模型回稿，启动本机 Ollama 并准备至少两个聊天模型。选择成员，核对允许分享的内容，再确认派单。

[六人工作板演示](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Board.html) · [观看动效](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Board.mp4) · [下载暮景学习室](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.1.0/Learning.html)
