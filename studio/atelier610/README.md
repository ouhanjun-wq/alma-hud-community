# 6.1.0 桌面源码预览

本版尚未发布安装包。打开右上角「工作台外观」→「暮景」，可在雨后暮光、卡茨基尔、乔治湖、安第斯和山醒之前之间切换。第五幅仍使用原来的编号 4。截图来自原生测试窗口，使用虚构对话。

![山醒之前，原生测试窗口](dawn.png)

在「目标」里选中一条会话，保持页面打开。宿主送来新计划后，展开的会话和工作簿会跟进。正在编辑时暂停自动合入，手改内容保留。临时目标不表示已经派单或完成。公开版使用已有的本机计划接口，是否能从新任务产生计划，取决于宿主是否启用了相应功能。

## 在新目录中构建

保留当前版本、个人设置和未提交修改。使用 Git、Python 3、Node.js 和上游 go.mod 要求的 Go 环境。在社区仓库根目录准备 [5.3.0 Source Delta](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v5.3.0/Alma-HUD-5.3.0-Source-Delta.zip)，以及按 [6.0.2 说明](../atelier602/) 生成的完整工作台目录。两个脚本都要求输出目录尚不存在。

```sh
python3 -IB studio/atelier610/prepare.py Alma-HUD-5.3.0-Source-Delta.zip ../alma-610
python3 -IB studio/atelier610/apply.py ../hud-suite-602 ../hud-suite-610
node --experimental-strip-types studio/atelier610/test-goals.cjs
cd ../alma-610/desktop-native
go build -trimpath -o ../Alma .
mkdir -p ../shots
SHOTS="$PWD/../shots" go test ./internal/app -run '^(TestAtelierOneBar|TestOlioReading|TestOlioHudChrome|TestFolio|TestDeskModes|TestHudReturnComposerSelection|TestHudChatPanelKeepsNativeChatAndDraft)$' -count=1
```

桌面源码从 [作者 0.4.3220 后的提交](https://github.com/yetone/alma/commit/6cfdd3ed5e8d4f9bdc3d8f66b63d8a2ac68d1265) 取底层依赖，按顺序复原社区 5.3、3207 集成版及本版。最终 desktop-native 目录的 Git 树为 `3b91f00f5c2cec4dbcbf70a4fd27114a16c50dbe`。保留社区启动隔离。工作台脚本只更新三个已知版本的文件，遇到本地改动会停止。源目录原样保留，回退时切回原目录。

## 本机任务预览模块

`task-goals.ts` 是给已有原生提交事件的宿主使用的可选源码。仅在用户启用本机接收、宿主确认当前主会话及读取权限、验证编辑器新消息已经保存后，调用 `taskGoal(thread, event)`。该模块不会自行接管输入。它把可明确拆分的简短中文动作句写入本机独立暂拟文件，后来的正式计划优先。禁止把聊天历史、引文或未提交的输入作为事件重放。原版服务器没有这条接线时仍使用已有计划接口。模块测试需要支持 TypeScript 类型剥离的 Node.js。

## 验收范围

macOS arm64 上从公开增量还原并编译，七组原生测试覆盖五幅画、外观回切、窄窗导航、阅读与工作、输入选区和草稿。Chromium 使用模拟计划测试连续刷新。Mac 和 Windows 公开工作台文件均完成升级校验，Windows 原生运行尚未验证。校验值见仓库根目录 SHA256SUMS。
