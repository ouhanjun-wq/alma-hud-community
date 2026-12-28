import os,pathlib,time,subprocess,sys,json,urllib.request
P=pathlib.Path
root=P.cwd()
fn=P(os.environ['LOCALAPPDATA'])/'AlmaHUDCommunity/profile/.config/alma/plugin-runtime/hud-suite.json'
def start():
 p=subprocess.Popen([root/'Alma.exe'])
 for _ in range(120):
  if p.poll()!=None:raise RuntimeError('native exit '+str(p.returncode))
  try:
   info=json.loads(fn.read_text())
   url='http://127.0.0.1:'+str(info['port'])
   if json.load(urllib.request.urlopen(url+'/api/health',timeout=2))['ok']:break
  except Exception:pass
  time.sleep(.5)
 else: raise RuntimeError('HUD not available')
 print('native window:',flush=True)
 subprocess.run(['powershell','-NoProfile','-Command',f'$p=Get-Process -Id {p.pid}; $p|select MainWindowHandle,MainWindowTitle,Responding; if(!$p.Responding -or !$p.MainWindowHandle){{exit 1}}'],check=True)
 return p,url+'/?token='+info['token']
for stage in ['first','restart']:
 p,url=start()
 try:
  subprocess.run(['node',sys.argv[1],stage],env=dict(os.environ,HUD_TEST_URL=url),check=True,timeout=195)
 finally:
  subprocess.run(['taskkill','/F','/T','/PID',str(p.pid)])
  time.sleep(2)
