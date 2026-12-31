"""Run on a new extracted copy of the public Windows 5.3.0 runtime, after replacing Alma.exe."""
import json,shutil,subprocess,sys
from pathlib import Path
here=Path(__file__).resolve().parent
src,app=[Path(x).resolve() for x in sys.argv[1:]]
assert src!=app and (app/'Alma.exe').is_file()
dst=app/'plugins/hud-suite'
manifest=dst/'manifest.json'
data=json.loads(manifest.read_text(encoding='utf8'))
assert data['version']=='5.3.0'
for sub,target in [('web','web'),('vendor','bridge/vendor_hudchat')]:
 for p in (here/sub).iterdir():
  if p.is_file():shutil.copyfile(p,dst/target/p.name)
shutil.copyfile(here/'recall.py',dst/'bridge/recall.py')
subprocess.run(['node',here/'bundle.cjs',dst,src/'plugins/hud-suite'],check=True)
subprocess.run([sys.executable,here/'status.py',dst/'main.mjs'],check=True)
for p in ['main.mjs','web/app.js','web/hudchat-shim.js','bridge/vendor_hudchat/groups.js','bridge/vendor_hudchat/chat.js']:
 subprocess.run(['node','--check',dst/p],check=True)
data.update(version='6.2.3',description='Alma × HUD · 历史预填、七天归档、星图状态修正')
manifest.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
(app/'START.txt').write_text("""Alma × HUD 6.2.3 · Windows x64
Extract the entire ZIP to a short local path and launch Alma.exe. Keep all folders together.
Requires WebView2. This preview is unsigned. Keep system security checks enabled.
请完整解压到新目录，双击 Alma.exe。保留所有子文件夹。需安装 WebView2。
社区版数据在 %LOCALAPPDATA%\\AlmaHUDCommunity\\profile。请先备份旧版配置，保留旧版目录。
聊天需要自行设置模型。历史预填使用本机全文和同义词检索，不包含 Apple 句向量模型。
说明 https://github.com/ouhanjun-wq/alma-hud-community/releases/tag/v6.2.3
""",encoding='utf-8-sig')
