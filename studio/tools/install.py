"""Opt-in theme and HUD additions. Never replaces the Alma binary or database."""
from pathlib import Path
from urllib.request import Request, build_opener,ProxyHandler,HTTPRedirectHandler
import json, hashlib,os,sys,shutil,tempfile,datetime,stat,subprocess
ROOT=Path(__file__).resolve().parents[1]
HUD=Path.home()/'.config/alma/plugins/hud-suite'
BACK=Path.home()/'.local/share/alma-studio-2/backups'
TOKENS=json.loads((ROOT/'assets/themes.json').read_text('utf8'))
class NoRedirect(HTTPRedirectHandler):
 def redirect_request(self,*args,**kw):return None
def api(route,payload=None,method='GET'):
 req=Request('http://127.0.0.1:23001/api/'+route,data=json.dumps(payload).encode() if payload is not None else None,headers={'Content-Type':'application/json'},method=method)
 with build_opener(ProxyHandler({}),NoRedirect()).open(req,timeout=10) as res:return json.loads(res.read() or b'{}')
def sha(x):return hashlib.sha256(x).hexdigest()
def require(ok,message):
 if not ok:raise RuntimeError(message)
def atomic(p,contents,mode):
 fd,tmp=tempfile.mkstemp(dir=p.parent)
 try:
  with os.fdopen(fd,'wb') as f:
   f.write(contents);f.flush();os.fsync(f.fileno())
  os.chmod(tmp,mode);os.replace(tmp,p)
 finally:
  if os.path.exists(tmp):os.unlink(tmp)
def current():
 c=api('settings').get('themeConfig') or {}
 return {k:c.get(k) for k in ['lightTheme','darkTheme','pluginThemeId']}
def active():
 return dict(lightTheme='custom:'+TOKENS[0]['name'],darkTheme='custom:'+TOKENS[1]['name'],pluginThemeId=None)
def build(hud):
 require(hud.is_dir() and (hud/'web').is_dir() and not hud.is_symlink() and not (hud/'web').is_symlink(),'HUD location unavailable')
 manifest=json.loads((hud/'manifest.json').read_text('utf8'))
 require(manifest.get('id')=='hud-suite','Wrong plugin')
 result={}
 for name,src in [('app.js','live-flow.js'),('styles.css','live.css'),('hudchat-shim.js','live-addon.js')]:
  p=hud/'web'/name;require(p.is_file() and not p.is_symlink(),'Wrong HUD file')
  original=p.read_bytes();base=original.decode()
  begin='/* ALMA-STUDIO-2:BEGIN */';end='/* ALMA-STUDIO-2:END */'
  if begin in base:
   require(base.count(begin)==1 and base.endswith(end+'\n'),'Unrecognized prior customization')
   base=base.split(begin)[0]
  if name=='app.js':
   require('renderCanvasFlow' in base and 'mainSeg' in base,'Incompatible HUD layout')
  addition=(ROOT/'src'/src).read_text('utf8')
  result[name]=(original,(base.rstrip('\n')+'\n'+begin+'\n'+addition+'\n'+end+'\n').encode('utf8'))
 return result
def checkfiles(files):
 node=shutil.which('node')
 for k,(_,new) in files.items():
  if k.endswith('js') and node:subprocess.run([node,'--check'],input=new,check=True)
  require(new.count(b'ALMA-STUDIO-2:BEGIN')==1,'Duplicated add-on')
def verify(t,obj):
 for field in ['name','type','base30','base16']:require(obj.get(field)==t[field],'Conflicting theme: '+t['name'])
def test():
 for t in TOKENS:
  def lum(x):
   rgb=[int(x[i:i+2],16)/255 for i in (1,3,5)]
   return sum(w*(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for w,c in zip([.2126,.7152,.0722],rgb))
  v=t['base30']
  for a,b in [('white','black'),('white','one_bg'),('blue','black'),('grey_fg2','black')]:
   x,y=sorted([lum(v[a]),lum(v[b])]);require((y+.05)/(x+.05)>=4.5,'Insufficient contrast')
  print(t['name'],'contrast PASS')
def apply(hud=HUD,theme=True):
 test();files=build(hud);checkfiles(files)
 before=current() if theme else None
 existing={x['name']:x for x in api('custom-themes')} if theme else {}
 if theme:
  for t in TOKENS:
   if t['name'] in existing:verify(t,existing[t['name']])
 if before==(active() if theme else None) and all(o==n for o,n in files.values()):print('Already current');return
 BACK.mkdir(parents=True,exist_ok=True,mode=0o700)
 backup=Path(tempfile.mkdtemp(prefix=datetime.datetime.now().strftime('%Y%m%d-%H%M%S-'),dir=BACK))
 record={'theme':before,'files':{}}
 for name,(old,new) in files.items():
  p=hud/'web'/name;mode=stat.S_IMODE(p.stat().st_mode)
  (backup/name).write_bytes(old);record['files'][name]=[sha(old),sha(new),mode]
 (backup/'restore.json').write_text(json.dumps(record,indent=2),'utf8')
 print('Backup:',backup,flush=True);changed=[]
 try:
  if theme:
   for t in TOKENS:
    if t['name'] not in existing:api('custom-themes',t,'POST')
   themes={x['name']:x for x in api('custom-themes')}
   for t in TOKENS:verify(t,themes[t['name']])
  for name,(old,new) in files.items():
   p=hud/'web'/name;require(p.read_bytes()==old,'HUD changed mid-update')
   if old!=new:atomic(p,new,record['files'][name][2]);changed.append(name)
   require(p.read_bytes()==new,'HUD readback failed')
  if theme:
   require(current()==before,'Current theme changed')
   api('settings',{'themeConfig':active()},'PUT');require(current()==active(),'Theme readback failed')
 except BaseException:
  for name in reversed(changed):
   p=hud/'web'/name
   if p.read_bytes()==files[name][1]:atomic(p,files[name][0],record['files'][name][2])
  if theme and current()==active():api('settings',{'themeConfig':before},'PUT')
  raise
 print('Readback OK. A new workbench view will load the updated resources.')
def restore(folder):
 backup=Path(folder).resolve();require(backup.parent==BACK.resolve(),'Invalid backup')
 r=json.loads((backup/'restore.json').read_text())
 files=build(HUD);require(set(r['files'])==set(files),'Invalid manifest')
 if r['theme'] is not None:require(current()==active(),'Theme changed since install')
 for k,(old,new,m) in r['files'].items():
  require(sha(files[k][0])==new and sha((backup/k).read_bytes())==old,'Changed files; restore cancelled')
 for k,(_,_,m) in r['files'].items():atomic(HUD/'web'/k,(backup/k).read_bytes(),m)
 if r['theme'] is not None:api('settings',{'themeConfig':r['theme']},'PUT');require(current()==r['theme'],'Theme restore failed')
 print('Restored files and previous theme selection. Custom colors retained.')
if __name__=='__main__':
 os.umask(0o077)
 if sys.argv[1:]==['--apply']:apply()
 elif len(sys.argv)==3 and sys.argv[1]=='--restore':restore(sys.argv[2])
 elif sys.argv[1:]==['--check']:test();checkfiles(build(HUD));print('HUD check OK')
 else:print('Use --check, --apply or --restore BACKUP_FOLDER.')
