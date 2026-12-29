# 暮景 · Alma × HUD 3.1

[下载完整版](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.0.1/Alma-HUD-Community-4.0.1-macOS-arm64.dmg) · [试用小样](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.0.1/Olio.html) · [安装和回退](../../README-native.md) · [验收记录](../reading/)

[![新图标](brand/main128.png)](brand/)

**3.1** 沿用三枚圆角方块与一枚圆点。油画底和四块玻璃随图标尺寸调整，状态由外沿承担。工作台的四视图入口仍支持点按和横拖。

![Alma 原生阅读窗口](images/alma.png)

## 把空间还给正文

左上角的侧栏按钮让出阅读区，右上角的画框打开外观面板。切换背景时文字和工具仍在原来的位置。四幅画共用暖灰底，正文玻璃可以单独调节。觉得画面太亮时，调高玻璃深度或切回原主题。

| 侧栏导航 | 条件选择 |
| --- | --- |
| ![展开工作台导航](images/nav.png) | ![状态筛选](images/choices.png) |

## 每次只追一件事

点四格图标换页，点三条刻线选状态、平台和阶段。关掉筛选面板后，标记会提示当前仍有筛选条件。点时间回溯，拖动时间轴，试着暂时移除一个成员，再还原。试用过程只操作示例数据。

![模拟事件的时间回溯](images/replay.png)

## 文件与来源

[Olio.html](Olio.html) 是自包含交互示例。封面和动图来自该示例，产品截图由原生测试窗口和隔离 Web 界面渲染，均使用合成资料。界面展示不代表真实模型运行。

[原生增量](native/) 基于 2.1.5 社区构建使用的 desktop-native 工程。appearance.diff 在该工程根目录应用，新增的 Go 文件与图片位于 internal/app/。这是界面改动记录，完整安装请使用 DMG。3.1 原生增量的资源映射见 [图标说明](brand/)。Web 端代码见 [reading/web](../reading/web/)。

背景选自纽约大都会艺术博物馆开放的公共领域馆藏。可查看 [Thomas Cole · The Oxbow](https://www.metmuseum.org/art/collection/search/10497)、[View on the Catskill](https://www.metmuseum.org/art/collection/search/10501)、[John Frederick Kensett · Lake George](https://www.metmuseum.org/art/collection/search/11311) 和 [Frederic Edwin Church · Heart of the Andes](https://www.metmuseum.org/art/collection/search/10481)。部分背景为适应窗口做了裁切、镜像和柔化。

### 看清每一次交接

在「思维流」打开全景画布或星轨，选择 3D 并回放。全景镜头跟随当前交接横移，星轨绕分支转向，最后回到正视全图。拖动画布或缩放可以接管镜头。

分派沿消息关系指向接收方，回传跟随回稿方。Codex 的双束收拢，Gemini Neon 的星芒旋转，Carbon 的棱线折返，Claude 的丝带起伏，DeepSeek 的双波回声和豆特的光环舒展，让不同参与者的连线在运动中也能区分。箭头抵达只表示回放走到了该节点，任务状态以消息记录为准。

[六路慢放](../flight/score.mp4) · [全景与星轨实录](../flight/motion.mp4) · [离线回放](../flight/Alma-Orbit.html)

演示使用模拟数据。日用增强动效需要接入电源并允许运动。原版视角和静态显示继续保留。

### 4.0.1 · 常驻流光

工作台和会话共用桌面版的模型头像，修复宽屏聊天中标志放大、互相遮挡的问题。应用入口沿用暮景油画四格。在全景画布或星轨里打开旧聊天，连线完成后仍有流光沿箭头前进，落点随成员节奏明灭。流光表示已有交接关系，任务状态以文字为准。接电、窗口聚焦且允许动态效果时显示。

[观看旧聊天切换](../flight/pulse.mp4)


[下载 Mac 版](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.0.1/Alma-HUD-Community-4.0.1-macOS-arm64.dmg)　·　[下载 Windows x64 预览版](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.0.1/Alma-HUD-Community-4.0.1-Windows-x64.zip)　·　[图文介绍与系统识别](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.0.1/Showcase.html)

在 HUD 工作台打开「思维流」，展开右上角工具，选择「外观与通道 → 协作技能 → 离线演练」。用模拟任务试一遍分工、回稿、独立复核与归档，全程不调用模型。


## 成员工作板

打开 **HUD 会话 → AI 协作 → 新建群聊 → 开会与回稿**。第一轮可选本机规则检查。要看真实模型回稿，启动本机 Ollama 并准备至少两个聊天模型。选择成员，核对允许分享的内容，再确认派单。

[六人工作板演示](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.0.1/Board.html) · [观看动效](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.0.1/Board.mp4) · [下载暮景学习室](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v4.0.1/Learning.html)
