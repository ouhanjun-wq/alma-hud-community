# 给不同助手一份可查的工作手册

Mac 和 Windows 的 6.0 工作台随包注册 hud_library。普通对话可以跳过查询。需要具体工作方法时，先让模型查目录，再按返回的完整编号读取一项。

| 用途 | mode | query 示例 |
|---|---|---|
| 查目录，最多四项 | skills | 转场 |
| 读一项 | read | codex/cinematic-product-reel |
| 查主动共享的短条目 | memory | 发布 |

[目录原件](catalog.json)保留来源前缀。52 项指向 Alma 随包技能，82 项是按工作场景编写的公开操作卡（共 134 个目录条目，124 个不同名称；6.0 新增 `orca/context`、`orca/approval`、`orca/recovery`、`orca/inbox`、`orca/queue`、`orca/reading`、`orca/lite` 七张卡片）。相同名字可能来自不同环境。外部插件的账户、模型、浏览器控制权和专属执行环境需要自行配置。另附[纸墨设计练习](../skills/atelier-paper/guide.md)、[样式变量](../skills/atelier-paper/paper.css)和[故障复盘](../library/README.md)。

## 接到自己的 MCP 客户端

解压资料包并保留整个 fieldkit 文件夹。在支持本机 stdio 的客户端添加命令 node，参数为该文件夹下 mcp.mjs 的绝对路径。使用 Node.js 22 或更高版本。关闭该连接即可停用，无须开放端口。客户端应使用同一份目录与相同的主目录。可用下面的指令试读。

    echo '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"hud_library","arguments":{"mode":"skills","query":"纸墨"}}}' | node mcp.mjs

## 选择可以共享的内容

在运行工具的主目录下新建 .alma-hud/shared.json，保存 UTF-8 数组。社区桌面客户端可能使用隔离的配置主目录，外部客户端可统一连接上述 MCP。默认空库。只有明确标记为 shared 的条目会参与检索。

    [{"visibility":"shared","text":"发布前请对照压缩包清单，按平台分别验证。"}]

不要放入凭据、私聊、人员信息和未公开项目。文件最大 512 KiB，最多返回四条，每条最多 160 字符。过滤规则仅作辅助。工具不读取其他应用的原始聊天库。客户端可能将命中内容交给其模型服务，隐身任务和独立盲审请断开此工具。

[![Powered by Alma](https://alma.now/badge.svg)](https://alma.now)
