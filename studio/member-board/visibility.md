# 怎样看状态

每位成员有自己的工作板。姓名下的线条按计划步骤分段，只在收到对应结果时点亮。起伏波形表示活动、双竖线表示等待、感叹号提示异常、勾形表示该成员的回稿已收齐。停留在卡片上或用辅助技术可读取文字说明。回稿仍需核验。

| 成员 | 运行中的环 | 任务接替 |
| --- | --- | --- |
| Codex | 青绿刻度盘，两束弧光逆向扫过 | 从左侧入场，完成后向右轻移 |
| Gemini Neon | 两道斜交星轨，星芒错相绕行 | 从下方浮入，沿上沿收起 |
| Gemini Carbon | 三片淡紫光阑旋转开合 | 沿横轴轻翻，反向收回 |
| Claude | 四层陶色曲线形成柔带 | 右侧滑入，退向左上 |
| DeepSeek | 三层湖蓝波纹向外传播 | 小幅缩放，在新一轮波纹中淡出 |
| 豆特 | 琥珀珠链聚散 | 从近处凝聚，向中心收拢 |

同一成员在等待时保留自己的低强度轮廓。成员卡的身份保持原位。完成的任务先淡出，余下的条目沿原来位置上移，外框同步收拢。没有进度回执就不把时间换算成百分比。页面不可见、电池供电、减少动态时停止增强运动。

## 参考与区别

研究了 [UI Stacks](https://uistacks.dev/) 的协作视图、[LDRS](https://github.com/GriffinJohnston/ldrs/tree/main/src/elements) 的轨道与错相、[SVG Spinners](https://github.com/n3r4zzurr0/svg-spinners) 的点阵节奏、[Motion](https://motion.dev/docs/react-layout-animations) 的共享布局和 [AutoAnimate](https://auto-animate.formkit.com/) 的列表增删。这里按小尺寸绘制六套独立几何轨迹，卡片使用浏览器原生动画。演示采用虚构的任务时序，实际回稿由工作台读取。
