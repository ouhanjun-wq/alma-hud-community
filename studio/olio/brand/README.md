# 暮景 3.1 · 油画玻璃四格

| 日光 | 夜色 | 会话 | 迷你 |
| --- | --- | --- | --- |
| <img width="128" src="main1024.png" alt="日光"> | <img width="128" src="night512.png" alt="夜色"> | <img width="128" src="chat512.png" alt="会话"> | <img width="128" src="mini512.png" alt="迷你"> |

![Dock 状态示例](../../images/212/dock.gif)

原生增量基于社区工程 desktop-native。将同级 native 目录中的新增 Go 文件、画作与缩略图放在 internal/app，按 appearance.diff 应用修改。把这里的 glass512、flat128、main256、mark0128 至 mark3128 放在 internal/app/menus_assets。main512 和 night512 对应菜单与主题默认、夜间图标，busy 对应 hdc_assets/alma-busy.png。[下载 294 帧 Dock 状态图](Dock-3.1.zip)，解压至 internal/app 下保留 motion_marks 目录。

画作来自 The Met 公共领域馆藏，来源与安装说明见[上级页面](../)。图标用于工作台身份，星图内各来源的图形用于筛选。

## 工作台与会话头像

3.1.3 的两处头像目录均取自 [avatars](avatars/)。模型与平台标志仅用于识别来源，各自的名称与标志归相应权利人所有。
