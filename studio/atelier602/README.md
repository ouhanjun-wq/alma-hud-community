# 工作台 6.0.2　从一幅画开始

[下载离线工作台](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v6.0.2/Studio-6.0.2.html)　·　[独立工作板预览](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v6.0.2/Workbench-Preview.html)　·　[踩坑与复验](lessons.md)

先下载 HTML 到电脑，再用桌面浏览器打开。文件内置示例数据。发送、联网、用量和模型连接都不代表真实服务。刷新后重置，便于从头试用。

1. 初次使用从暮景系列《雨后暮光》开始。点画作或纸色，点击「看看怎么用」。在完整工作台用 Shift + Alt + / 重看，Mac 用 Option。
2. 在《午后的光》里点两条回复旁的书签。点工作台，点两个加号，选「对读」。点任意一段回原文，再按「回到刚才」。
3. 点四视图，先看星图，再切网格、日历和索引。回到星图，点亮点打开会话。
4. 要看专辑卡片，请打开独立预览，从体验导览选工作板，切换人数，再点「专辑」。该预览取自 6.1.0-beta.19，独立于本版插件。

## 在新的源码目录试装

面向维护桌面工作板源码的人。准备 Python 3.9 以上。下载 [5.3.0 公开源码增量](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v5.3.0/Alma-HUD-5.3.0-Source-Delta.zip) 和 [6.0.2 工作台前端](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v6.0.2/Alma-HUD-Atelier-6.0.2.zip)。与下载页 SHA256SUMS.txt 对照，解压到两个不同目录。进入含有 plugin 的 6.0.2 目录。

```sh
python3 plugin/apply.py /path/to/5.3.0/mac/plugins/hud-suite /path/to/new/hud-suite
```

Windows 输入目录换成 windows/plugins/hud-suite。也可以使用这份桌面源码按公开 6.0.1 脚本生成的副本。目标目录必须尚不存在。脚本检查输入版本和六个前端文件，遇到未知内容立即停止。它只生成副本，保留原目录，不修改签名应用或自动安装。

新目录是前端源码增量，需在匹配的桌面构建环境中配合宿主与服务端使用。保留原始目录和原启动配置。在隔离目录试用，核对新手选色、目标记录、四视图与阅读回程，再决定是否采用。回退时让构建环境重新使用原目录。仓库根目录的社区版使用不同入口，不能跨线套用桌面补丁。

## 范围

主题选择留在工作台。不会改 Mac 系统外观。真实聊天、模型调用和共享记忆都需要另行配置。未配置目标工作簿时，临时目标仅供提示。上游 0.4.3207 的原生宿主仍在[独立验证](../platforms/3207/)，未随这份增量交付。

开发者可在解压后的目录用已安装 Chromium 的 Playwright 运行 `node tests/live-goals.mjs plugin/web`，以模拟响应复验目标列表的更新和隔离。
