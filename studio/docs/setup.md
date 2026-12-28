# 3.0 安装与试用

[下载完整安装包并检查摘要](../../README-native.md) · [查看新工作台](../olio/) · [打开交互演示](../olio/Olio.html)

以下是历史版本的独立工作簿与导入说明。当前 Mac 版本请使用上面的完整安装包。

# 安装与复验

## 最短路径

[下载通用 ZIP](https://github.com/ouhanjun-wq/alma-hud-community/raw/refs/heads/main/studio/downloads/Alma-Studio-2-Portable.zip)，完整解压，双击 Alma-Studio.html。无需注册。按「文件与备份」导入个人资料或新建笔记。可用「整合体验」走一遍模拟评审。打开本地文件无需访问外部服务器。链接到第三方参考作品时才离开本页。

Mac 应用使用系统 WebKit。Windows x64 启动器将内嵌网页写到当前用户的 LocalAppData 下，以内容摘要命名，然后优先用系统 Edge 打开。浏览器行为、企业策略或系统签名要求可能阻止启动。不要关闭安全保护。直接选通用版即可。未验证 Windows 真机、跨显示器拖动、无障碍全覆盖、真实模型派发和系统级功耗。

## 在已有 Alma 上使用

下列命令只适用于已有兼容 Alma 及 hud-suite 的用户，需 Python 3.9+。已在 macOS 的 Studio 1.3.0 / HUD 3.6.0 上验证文件。先下载并解压仓库，在根目录运行。

```sh
python3 -IB studio/tools/install.py --check
python3 -IB studio/tools/install.py --apply
```

安装器检查插件标识，备份 web/app.js、web/styles.css、web/hudchat-shim.js 与主题选择，再追加有边界标记的增强。它把两套自定义色写入本机 Alma 的 23001 服务，使用部分更新接口选择浅色、深色主题，原显示模式保持不变。不会复制本机聊天库，也不重启客户端。旧视图可能继续使用缓存，下一次打开新工作台再检查。若本机主题名相同而内容不同，安装器中止。

原生增量的范围为主题、工作台翻页、改进回放、节点高亮、对当前可见会话的只读视图。它不把离线工作簿的合成统计插进真实服务。真实平台数据、外部模型授权、应用间连接和操作系统权限需要由设备所有人设置。正式增强与离线工作簿不共用会话库。原生插件的视图是轻量版，完整的斜叠日历和群聊浮窗在独立工作簿中。

撤销时使用安装命令打印的备份目录。若文件后来又被编辑，恢复会拒绝覆盖。恢复会重新选择原主题，保留新加入的颜色记录。

```sh
python3 -IB studio/tools/install.py --restore "/替换为安装时显示的备份目录"
```

## 重建

工作簿源码、样例、图标生成、参考索引和启动器均在 studio/。在仓库根目录执行以下命令。

```sh
python3 -IB studio/tools/build.py
python3 -IB studio/tests/offline.py
bash studio/tools/package.sh
```

第一条只需 Python 标准库。第二条检查压缩包内网页一致、导出结构、主题对比度和沙箱内重复安装与恢复。最后一条需要 Go 和 zip；macOS 上额外需要 Swift、iconutil、codesign。自行打包的时间戳和临时签名可能与发布包不同。

原生增量另见 Alma-Native-Source.zip，基于上游 35083d67fe34d9ebcef2f5e641c583896340c670。解压后遵循其中的重建要求，不与社区 1.0.3 的补丁叠装。Windows 的进程存活检查用只等待访问的句柄。Windows 原生前端已在 Mac 上交叉编译；它仍需要匹配的后端和运行时，不单发这个裸程序。Windows ZIP 是可独立启动工作簿的单独发行件。

## 首轮验收

- 解开两个平台包，将其中的 HTML 和构建输出逐字节比较。检查 macOS 本地签名与 Windows PE x64 架构。
- 在空白测试上下文中开启保存、新建文字、刷新，再读取原稿。没有带入日用会话数据。
- 只读会话选择器通过模拟侧栏测试。隐藏条目没有进入列表，切换四种视图后可以定位回原条目。
- 公开原生源码增量完成独立重建和文件验证，HUD 模块测试通过。Windows 原生前端从两份源树构建得到相同的可执行文件摘要。
- 展示图来自本地合成任务。动图是操作序列，不能作为渲染帧率测试。
