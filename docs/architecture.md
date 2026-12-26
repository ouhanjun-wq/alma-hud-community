# 组件和数据流

项目以固定版本的 Alma 为基线，修改通过 patches/f521.patch 重放。source-hashes.json 逐文件核对重建结果。工作台文件直接位于 hud-suite 目录，可以在 GitHub 上逐个审阅。

| 层次 | 代码入口 | 作用 |
| --- | --- | --- |
| 原生宿主 | 补丁中的 desktop-native/internal/app/hud_page.go、hud_state.go 和 internal/hud | 侧栏、工作台、边缘入口、窗口管理、本地实例发现 |
| 协作宿主 | 补丁中的 electron、server-go、computer-use | 当前线程、Lead、用量、手机连接及辅助工具 |
| 工作台 | hud-suite/main.ts、web/app.js | 六个主视图和插件面板 |
| 群聊 | bridge/hudchat_full.py、bridge/vendor_hudchat | 目录、任务投影、历史、消息阅读和手动分组 |
| 本地群 | bridge/public_rooms.py | 新建群、关联可见 Alma 会话、保存本地留言 |
| 桌面小窗 | bridge/vendor_hudchat/native、bridge/reader-ui、bridge/reader_data.py | Swift 与 WebKit 的迷你阅读器 |
| 目标与计量 | web/goals.js、web/workbook.js、bridge/realtimeAggregator.ts | 目标、变化记录、会话与使用概览 |
| 外部数据 | bridge/agentHudClient.ts、bridge/hudChatClient.ts | 独立 Agent HUD 接口和本机索引读取 |

## 群聊的边界

本地任务群使用新的独立编号，重名也不会合并。写消息只写入本机。手动关联的会话只保留编号，读取时按可见性查询原记录。解除关联不会删除原对话。在普通 Alma 会话里用自己的模型继续工作，再回群查看。手动选择某条会话会汇总这条会话可见的公开历史，选择前检查范围。

自动分组沿用来源标识、任务号、引用和回执关系。明确的新任务可形成独立分组。自然语言识别存在边界，涉及多个项目时建议主动分开建群。目录缓存和大群消息分批填充、切走暂停、回到页面续载都在源码内。没有历史数据的用户不会获得其他人的记录。

## 运行目录

安装目录内的 Alma.app、alma、plugins、bin、profile 是一套。程序通过构建时的绝对路径启动本地后台。移动目录后需要重新构建。运行数据在 profile 下生成，临时文件或系统服务也可能由 macOS 自行管理。独立资料目录不等同于系统沙盒。不要上传安装目录。只有公开仓库的源码适合再分发。

四支队伍和十六个角色是新生成的通用模板。它们没有历史战绩、登录或付费授权。实际启动任务前先了解所选模型的费用、工作区和工具权限。预算字段不是硬性账单上限。未配置外部来源时，相关余额、用量和模型结果可以为空。

## 附属项目

DMG 带有独立的 Agent HUD 引擎与 MCP，源码安装从官方 Release 下载并检查 SHA-256。离线构建请用 AGENT_HUD_ARCHIVE 指定同一份 arm64.app.tar.gz。服务使用社区版 profile/.meter 作为独立主目录，按 SQLite rowid 增量读取新增用量，同一事务更新进度。只传递计量所需的标识、模型、时间与数字，过滤隐身、隔离以及读取时已在回收站的会话。已计入的历史用量不会随原会话删除自动清零。应用退出后可删除整个 .meter 目录，从现有记录重建。请勿单独修改其中某个数据库。

桌面接力、特定供应商登录、独立的归档和反馈工具按实际安装情况工作。请勿为了启用这些选项复制别人的主目录、签名或数据库。
