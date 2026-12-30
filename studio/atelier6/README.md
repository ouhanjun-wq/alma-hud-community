# Atelier 6.0.1 · 工作台插件

下载并打开 [preview.html](preview.html)。标记两条对话，打开工作台，按两个加号对读。示例为虚构，不连接账户。

## 从 5.3.0 试用

只处理解包的 hud-suite 插件副本。保留旧目录，在新目录试装。输入须包含 manifest.json 与 web 目录。脚本拒绝未知版本和写入已有目录。关闭正在使用该副本的工作台，验证后再替换插件，回退时换回原目录。不要修改签名应用内部的文件。

    python3 apply.py /path/to/5.3.0/hud-suite /path/to/staging/hud-suite

5.3.0 源码增量仅含 web 与 manifest，生成的也是前端增量，需保留对应的运行环境。含匹配 bridge/localServer.ts 的完整源码才包含后台改进。仓库根目录 hud-suite 已集成，无需再打补丁。根目录 prepare.py 服务于原社区源码构建线，保留该线的军团入口。5.3.0 桌面线保留工作板。不要跨线覆盖。

## 验证

在仓库根目录运行以下检查。需要 Python 3、Bun 与 Node。

    node --check hud-suite/web/app.js
    node --check hud-suite/web/hudchat-shim.js
    bun studio/atelier6/cachetest.ts "$PWD/hud-suite"
    python3 -m unittest discover -s tests

书签不作为正式决议保存，刷新或关窗即清空。未载入的消息需要手动载入。无稳定标识的消息只在原节点存在时可找回。
