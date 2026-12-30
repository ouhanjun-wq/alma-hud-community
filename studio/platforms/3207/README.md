# Alma 0.4.3207 与社区桌面宿主

**源码预览，尚未发布。** 保留 5.3.0 社区桌面的工作台、侧栏与会话入口，纳入 [Alma 上游的 29 次提交](https://github.com/yetone/alma/compare/6b8cff3e9278e1ecef111f7945ca4fe11cd253f3...959322b2314d6c493d0df0231e49b02d5b6d28d0)，包括[消息流状态同步和渲染修正](https://github.com/yetone/alma/commit/950ad78b49e92416a4cca22c78acc7dad6f7c2ec)。仅桌面目录含社区改动。其余源码直接取自固定的上游提交。

## 在新目录中还原

准备 Git、Python 3 和符合上游 go.mod 要求的 Go 环境。将 [5.3.0 Source Delta](https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v5.3.0/Alma-HUD-5.3.0-Source-Delta.zip) 下载到社区仓库根目录，在该目录执行以下命令。输出目录必须尚不存在。

```sh
python3 studio/platforms/3207/prepare.py Alma-HUD-5.3.0-Source-Delta.zip ../alma-3207
cd ../alma-3207
(cd desktop-native && go build -o ../Alma .)
(cd server-go && go build -o ../alma-server ./cmd/alma-server)
```

如已有同时包含两个上游提交的可信本地 Git 仓库，可在第一条命令后加 `--local /path/to/alma`。脚本校验压缩包，再核对应用两次补丁后的桌面目录。完成时，Git 工作树相对于上游的差异仅限桌面目录。脚本不会安装、启动或替换应用。HUD 的网页插件单独维护。

## 复验

macOS 上两个 Go 目标均可构建。桌面目录校验值为 `bda02953df274b052d3811ce13e112d2a2b36cf9`。本次选测的 51 项桌面测试通过。可在 desktop-native 目录重跑。

```sh
SHOTS="$(mktemp -d)" go test ./internal/api ./internal/app -run '^Test(AlexSidebar|Bd|Olio|MeetingNativeEntry|HudWorkingFan|StudioRoster|StudioChapterNames|Folio|HUD4Sync|Community|QuickAnswer|Atelier|HudChatPanel|SF|Sf|Delta|Stream)' -count=1 -timeout 6m
```

服务端目录与上游一致。扩展检查仍有四项失败，涉及终端输入回车、状态快照、技能文案与本机 GPU 信息。保留原测试，列出本次环境下的复查命令。未验收 Windows、移动端与完整打包流程。

```sh
cd ../server-go
go test ./internal/herdr ./internal/sysinfo -run '^Test(PiSlashBracketedPasteAndPickerClose|CoreSourceGolden|SkillTextsMirrorNode|Get)$' -count=1
```
