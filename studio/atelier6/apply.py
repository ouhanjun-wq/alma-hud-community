"""Apply Atelier to an offline copy. Writes only to a fresh destination."""
from pathlib import Path as P
import sys,json,shutil
here=P(__file__).resolve().parent
def build(src,out,personal=False):
 if out.exists() or src.is_symlink() or src.resolve() in out.resolve().parents:raise ValueError('Need fresh staging path')
 cfg=json.loads((src/'manifest.json').read_text())
 if cfg['id']!='hud-suite' or cfg['version'] not in ('5.3.0','3.6.0-community.2.1'):raise ValueError('Unrecognized base')
 assets={'hudchat-shim.js':'chat.js','app.js':'atelier.js','styles.css':'atelier.css','hudchat-embed.css':'chat.css'}
 updates={}
 for f,a in assets.items():
  name='web/'+f;text=(src/name).read_text()
  if 'ATELIER_601' in text:raise ValueError('Already applied')
  updates[name]=text+'\n/* ATELIER_601 */\n'+(here/a).read_text()
 name='bridge/localServer.ts'
 if (src/name).exists():
  t=(src/name).read_text()
  code=(here/'asset.ts').read_text()
  if 'private async sendWebAsset(' in t:
   left=t.index('  private assetTags =');right=t.index('  private isAllowedHost',left)
   if 'private async sendWebAsset(' not in t[left:right] or t[left:right].count('private ')!=2:raise ValueError('Unknown server')
   t=(t[:left]+code+'\n'+t[right:]).replace('this.sendWebAsset(','this.atelierAsset(')
  elif 'export class LocalServer {' in t and 'res.end(fs.readFileSync(file))' in t:
   left=t.index('        const ext = path.extname(file);',t.index('// Main workbench CSS'))
   right=t.index('        return;',left)
   t=t[:left]+'        await this.atelierAsset(req,res,file);\n'+t[right:]
   t=t.replace('export class LocalServer {','export class LocalServer {\n'+code,1)
   pos=t.index('        const ext = path.extname(target);',t.index("if (file === 'hudchat-embed.css'"))
   t=t[:pos]+"        if (file === 'hudchat-embed.css' || file === 'hudchat-shim.js') { await this.atelierAsset(req,res,target); return; }\n"+t[pos:]
  else:raise ValueError('Unknown server. Preserve custom backend.')
  updates[name]=t
 cfg.update(version='6.0.1',description='Atelier 6.0 · 决定书签、阅读工作台、视图导航与原位回程')
 updates['manifest.json']=json.dumps(cfg,ensure_ascii=False,indent=2)+'\n'
 if any(f.is_symlink()for f in src.rglob('*')):raise ValueError('Links in source')
 shutil.copytree(src,out)
 for name,text in updates.items():(out/name).write_text(text)
if __name__=='__main__':build(P(sys.argv[1]),P(sys.argv[2]))
