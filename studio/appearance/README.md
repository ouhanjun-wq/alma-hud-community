# 2.1.1 外观改动

直接安装用户请下载正式 DMG。这里提供相对 2.1.0 的外观改动，便于核对首次初始化、升级和回退逻辑。

维护者可在独立构建目录中将已校验的 2.1.0 客户端复制到 image/Alma HUD Community.app。将其 Contents/Resources 中 alma-server/bin/server.mjs、plugins/hud-suite/main.ts、plugins/hud-suite/bridge/localServer.ts、plugins/hud-suite/web/app.js 依次复制到构建目录的 server.orig、main.orig、local.orig、web.orig。执行 preset.py 后在插件目录用 esbuild 打包 main.ts 为 main.mjs（platform=node，format=esm）。完成签名与校验后再制作镜像。请勿直接修改已安装的客户端。

测试覆盖空白资料启动、工作台设置实际点按、重启后读回及恢复深色、19 号字和暮色。外观备份只涉及指定字段。未把 macOS 自带字体打进安装包。
