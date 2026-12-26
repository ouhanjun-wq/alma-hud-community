# 从公开源码做独立验收

先在新的目录运行 README 中的安装流程。构建脚本从固定提交检出文件，应用补丁，并核对受影响文件的 SHA-256。检查过程不会复用原应用签名或读取作者的本机路径。

## 启动与数据检查

运行 `bash scripts/smoke-mac.sh "$HOME/Applications/Alma HUD Community"`。期望见到原生宿主成功连接自己的后台，Alma 与 HUD 服务均返回 HTTP 200，hud-suite 的状态为 enabled。这个测试不创建外部账号或申请控制权限。

`tests/test_bootstrap.py` 以空 HOME 测试没有 Agent HUD 索引时的列表、群聊和迷你阅读器。 `tests/test_public_rooms.py` 使用虚构会话，测试同名群隔离、消息重试、关联与解除、署名和附件、隐身及已删除记录过滤。

## 可选的浏览器交互测试

需可用的 Playwright 与 Chromium。第一个终端执行下列命令，并让它保持运行。测试程序将拒绝已存在的临时目录。

```sh
bash scripts/smoke-mac.sh "$HOME/Applications/Alma HUD Community" --hold "$PWD/.hud-test"
```

第二个终端在仓库根目录运行测试。可以将 PLAYWRIGHT 指向本机的 Playwright 模块路径，CHROME_HEADLESS_SHELL 指向已有的 Chromium 无界面执行文件。

```sh
node tests/workbench.cjs .hud-test/connection.json
```

回到第一个终端按 Control-C 关闭测试服务。临时 connection.json 只用于本机测试，不应发布。脚本在空资料中打开演示群、创建任务、保存消息、重载并逐一检查六页。它不会发送外部模型请求。首次启动、模型登录、手机端配对和图形窗口权限请分开验收。

## 手动检查

- 在新群里写入一条任务记录，切换到文件再回群，确认消息仍然存在。
- 选两个普通会话关联到同一任务，检查署名和时间顺序。解除其中一个，确认其原文没有被删除。
- 从思维流打开时间树，再返回画布。连续切换统计、军团、目标和会话，检查是否保留阅读位置。
- 没有登录模型时，不应把示例、排队或发送回执显示成供应商的真实回复。

## 1.0.3 验收

- 在空白资料环境创建本地群，保存消息并重载，逐页检查 HUD 会话、思维流、时间树、用量统计、军团与目标。
- 使用 10,000 条模拟记录。先读取 32 条，再向前补 96 条，搜索最早一条。用 tests/test_paging.py 检查跨群游标、会话合并和分页完整性。
- 在 Apple Silicon Mac 原生窗口中，将新消息标为待确认，折叠目录核验数量，在待确认中心打开原消息，跳到思维流再返回。
- 测试未使用付费推理。原生窗口和自动化测试使用不同的独立资料目录，未在第二台 Mac 上测试。
