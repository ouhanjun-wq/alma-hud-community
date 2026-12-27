from pathlib import Path
import os,sys,json,hashlib,subprocess,tempfile,zipfile
import importlib.util
root=Path(__file__).resolve().parents[1]
def load():
 s=importlib.util.spec_from_file_location('install',root/'tools/install.py')
 m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
 return m
m=load();m.test()
html=(root/'Alma-Studio.html').read_bytes()
subprocess.run([sys.executable,'-IB',root/'tools/build.py'],check=True)
assert html==(root/'Alma-Studio.html').read_bytes()
assert b'/Users/' not in html and b'github_pat_' not in html and b"connect-src 'none'" in html
assert len(json.loads((root/'src/references.json').read_text()))==47
for z in (root/'downloads').glob('Alma-Studio-2*.zip'):
 with zipfile.ZipFile(z) as f:
  assert not f.testzip()
  assert all('..' not in Path(n).parts and not Path(n).is_absolute() for n in f.namelist())
  assert f.read(next(n for n in f.namelist() if n.endswith('Alma-Studio.html')))==html
with tempfile.TemporaryDirectory() as temp:
 t=Path(temp);m.BACK=t/'backups';h=t/'sandbox';m.HUD=h
 (h/'web').mkdir(parents=True)
 (h/'manifest.json').write_text('{"id":"hud-suite"}')
 for k in ['app.js','styles.css','hudchat-shim.js']:
  (h/'web'/k).write_text('/* renderCanvasFlow mainSeg */\n')
 before={x:x.read_bytes() for x in (h/'web').iterdir()}
 m.apply(h,False)
 m.apply(h,False)
 assert len(list(m.BACK.iterdir()))==1
 m.restore(next(m.BACK.iterdir()))
 assert all(f.read_bytes()==v for f,v in before.items())
print('PASS · offline bundle / package payload / install twice / restore')
