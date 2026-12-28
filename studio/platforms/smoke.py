import sys;sys.stdout.reconfigure(encoding="utf-8",errors="replace")
import os,sys,subprocess,time,json,pathlib,socket,urllib.request
P=pathlib.Path
a=P.cwd(); r=a/'alma-server'
base=P(os.environ['LOCALAPPDATA'])/'AlmaHUDCommunity'
p=base/'profile'
port=(base/'service-port').read_text().strip()
env=dict(os.environ,HOME=str(p),USERPROFILE=str(p),APPDATA=str(p/'AppData/Roaming'),LOCALAPPDATA=str(p/'AppData/Local'),ALMA_DATA_DIR=str(p/'Library/Application Support/alma'),ALMA_NATIVE_BUNDLE='1',ALMA_HUD_COMMUNITY='1',ALMA_HUD_NATIVE_INTAKE='1',ALMA_PORT=port,ALMA_API_URL='http://127.0.0.1:'+port,ALMA_APP_PATH=str(r),ALMA_RESOURCES_PATH=str(r/'resources'),ALMA_PLUGINS_DIR=str(a/'plugins'),HUD_RESOURCES_DIR=str(a/'plugins/hud-suite/bridge/vendor_hudchat'),ALMA_HUD_PYTHON=str(a/'python/python.exe'),PYTHONUTF8='1',PATH=str(r/'runtime')+';'+os.environ['PATH'])
def get(url,body=None,token=None):
 req=urllib.request.Request(url,data=json.dumps(body).encode() if body else None,headers={'Content-Type':'application/json',**({'Authorization':'Bearer '+token} if token else {})})
 with urllib.request.urlopen(req,timeout=20) as q:return q.read()
with open(a/'service.log','wb') as log:
 z=subprocess.Popen([r/'runtime/node.exe',r/'lib/server.mjs'],cwd=p,env=env,stdout=log,stderr=log)
 try:
  fn=p/'.config/alma/plugin-runtime/hud-suite.json'
  for _ in range(50):
   if z.poll()!=None:break
   try:
    d=json.loads(fn.read_text());url='http://127.0.0.1:'+str(d['port']);token=d['token']
    if json.loads(get(url+'/api/health'))['ok']:break
   except Exception:pass
   time.sleep(.6)
  assert fn.exists() and z.poll()==None,'HUD unavailable'
  for key in ('list','task:list'):
   obj=json.loads(get(url+'/api/hudchat',{'op':'load','key':key},token))
   print(key,list(obj)[:6],str(obj.get('error',''))[:220]);assert not obj.get('error')
  assert b'hudTravel' in get(url+'/app.js',token=token)
  demo=json.loads(get(url+'/api/duty-demo',{'mode':'offline'},token))
  print('Demo',demo)
  assert demo=={'ok':True,'steps':10}
  print('HUD ok' ,json.loads(get(url+'/api/state',token=token)).get('onAC'))
 finally:
  if z.poll()==None:z.terminate();z.wait(10)
  log.flush()
  for l in (a/'service.log').read_text(errors='replace').splitlines():
   if any(k in l.lower() for k in ['hud-suite','error','bundled skill','failed']) and 'token' not in l.lower():print(l[:190])
time.sleep(2)
fn.unlink(missing_ok=True)
gui=subprocess.Popen([a/'Alma.exe'])
try:
 for i in range(50):
  if gui.poll()!=None:break
  if fn.exists():
   try:
    data=json.loads(fn.read_text())
    if json.loads(get('http://127.0.0.1:'+str(data['port'])+'/api/health'))['ok']:break
   except Exception:pass
  time.sleep(.6)
 time.sleep(5)
 print('Native PID live:',gui.poll()==None,'runtime',fn.exists())
 subprocess.run(['powershell','-NoProfile','-Command',f'Get-Process -Id {gui.pid} | Select MainWindowHandle,Responding,MainWindowTitle'])
 assert gui.poll()==None and fn.exists()
finally:
 if gui.poll()==None:gui.terminate()
