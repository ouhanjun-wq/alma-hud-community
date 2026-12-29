# Alma × HUD Community 4.0.0

原作者 [Alma 0.4.3183](https://github.com/yetone/alma/tree/b4ce070aae1bc185bdd2274d4d975828ed06f9cc) 与 [上一个合入点之间的改动](https://github.com/yetone/alma/compare/698bccd831ddca27d2008a01b0c5f6498385c1b3...b4ce070aae1bc185bdd2274d4d975828ed06f9cc) 包含 128 次提交。范围为桌面应用、服务端与桌面运行时。移动端没有在此发行。

本目录保留「设置 → 关于」的刷新实现、测试以及冲突文件相对上游的增量。核对提交后，如果有新变化，在系统用户配置目录下的 Alma-HUD/Updates 保存 changes.diff 与 compare.json。离线、返回异常、分支偏离时保留当前程序。下次合入需做三方合并、重新构建和测试。此功能不会下载并运行未知程序。

社区端沿用 3.1.5 的本机工作区。模型接力入口使用本机 Ollama，先看待办再决定是否发出。配套主进程改动见上一级 400-mac.patch 与 400-windows.patch，界面见 [reading/web](../../reading/web/)。安装请直接使用发行包，这些文件是审阅用增量。

Mac 为 Apple 芯片临时签名版，未公证。已检查空白资料目录、启动、工作台接口、Chromium 和 WebKit 视图。Windows x64 仍是预览版，验证记录见 [Windows Server 2022](https://github.com/ouhanjun-wq/alma-hud-community/actions/runs/52418552717)。两端均未验证所有账号和外部模型。随附旧示例沿用各自原来的演示数据。
