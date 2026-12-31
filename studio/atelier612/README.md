# Alma × HUD 6.1.2 · 九幅暮景

[下载离线聊天试听](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v6.1.2/Alma-HUD-6.1.2.html)　·　[发布附件和校验值](https://github.com/ouhanjun-wq/alma-hud-community/releases/tag/v6.1.2)

从「山醒之前」开始，试发一句话，再按数字 6 到 9。切换画作会改变消息和输入区域的配色，并播放短促的操作声。试发仅在浏览器内显示，关闭即清空。桌面和窄窗展示模拟对话的原生测试截图，浓度 37%。聊天试色使用网页控件。实际工作台沿用已有选画和静音偏好，操作音可以在工作台中开启。

## 在独立目录准备源码

需要 Python 3.9 以上、Git、Node.js 22.6 以上和匹配上游 go.mod 的 Go 环境。下载 [5.3.0 公开源码增量](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v5.3.0/Alma-HUD-5.3.0-Source-Delta.zip)，在本版源码包解压后的根目录执行。脚本从作者仓库取得固定提交。将 5.3.0 增量解压到单独目录后，使用其中 mac 或 windows 的插件目录。

```sh
python3 -IB studio/atelier612/prepare.py Alma-HUD-5.3.0-Source-Delta.zip ../alma-612
python3 -IB studio/atelier602/plugin/apply.py /path/to/5.3.0/mac/plugins/hud-suite ../hud-suite-602
python3 -IB studio/atelier612/apply.py ../hud-suite-602 ../hud-suite-612
node --experimental-strip-types studio/atelier610/test-goals.cjs
cd ../alma-612/desktop-native
go build -trimpath -o ../Alma .
```

已有完整的社区版 6.0.2 或 6.1.0-beta.21 插件时，可直接将它作为 atelier612/apply.py 的输入。输入六个网页文件都要匹配已知摘要，目标目录需为新路径。脚本不会覆盖本地修改。原生代码与插件需配合对应的宿主和后端构建，保留社区启动隔离。回退时切回原来的配套目录。请勿覆盖个人配置。

## 复验

在生成的 desktop-native 内使用独立的临时偏好与截图目录。

```sh
tmp=$(mktemp -d)
SHOTS="$tmp" ALMA_NATIVE_PREFS="$tmp/prefs.json" go test ./internal/app -count=1 -run '^(TestSalonNarrow|TestOlioReading|TestAtelierOneBar|TestOlioHudChrome|TestDeskModes|TestFolio|TestHudReturnComposerSelection|TestHudChatPanelKeepsNativeChatAndDraft)$'
```

预期 desktop-native Git 树为 `e247d9dc9add1157eca798f14d2a4bb42c2b9e65`。保留 [作者提交 6cfdd3e](https://github.com/yetone/alma/commit/6cfdd3ed5e8d4f9bdc3d8f66b63d8a2ac68d1265) 与社区 6.1.0 预览的目标同步。目标工作簿读取宿主提供的新计划，保留手动编辑。task-goals.ts 是宿主选用的模块，仅在原生事件接线和用户授权均具备时生成本机暂拟计划。

## 画源与声音

前五幅编号 0 到 4 保持不变。新画的展示层、缩略图和原图在原生补丁中，首次载入按需解码。操作音通过 Web Audio 合成，无循环音乐。网页操作声不替换系统通知。

- 麦浪与柏 · [Vincent van Gogh, Wheat Field with Cypresses，The Met](https://www.metmuseum.org/art/collection/search/436535)
- 水城晨光 · [J. M. W. Turner, Venice, from the Porch of Madonna della Salute，The Met](https://www.metmuseum.org/art/collection/search/437853)
- 林间观月 · [Caspar David Friedrich, Two Men Contemplating the Moon，The Met](https://www.metmuseum.org/art/collection/search/438417)
- 莫奈的日落 · [Claude Monet, San Giorgio Maggiore, Twilight，Museum Wales](https://museum.wales/collections/online/object/3c177aac-974b-33fe-9afc-34f7ba533d36/San-Giorgio-Maggiore-Twilight/) · [图像来源](https://commons.wikimedia.org/wiki/File:Claude_Monet,_Saint-Georges_majeur_au_cr%C3%A9puscule.jpg)
