# 验证入口

使用临时目录运行，测试数据全部为合成内容。测试依赖 Playwright、Chromium 或 Edge。仅对隔离的测试实例运行，避免记录私人窗口。

- 在 Board.html 所在目录运行 board-test.cjs，观察 12 个步骤逐一收起、历史展开和 320 像素静态模式。
- 在 Learning.html 所在目录运行 test-library.cjs，检查 507 项、重号和缺号、明暗主题和窄屏宽度。
- arrival.cjs 后接工作台 hudchat-shim.js 的路径。设置 QUICK=1 可加快四稿场景。检查早到、重复和晚到，以及阅读位置保持。
- launch.py 与 walk.cjs 在隔离 Windows 机器上从空用户目录启动、建群、派单、查看目标和回稿、重启与回读。运行前参考平台增量说明。测试结果仅代表所用模型和环境。
- continuity.cjs 在 Board.html 所在目录比较六个画布的连续帧，检查暂停、快速重播和布局高度。演示中的计时器只驱动模拟步骤，实际板块使用工作台回执。
- plan-test.cjs 在包含 AlmaHUD 的测试目录里载入目标组件，验证重复事件、改口、疑问句、人工编辑和跨会话隔离。仅使用合成数据。
