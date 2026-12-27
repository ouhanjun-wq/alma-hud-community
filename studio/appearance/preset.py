from pathlib import Path as P
import plistlib,json
app=P("image/Alma HUD Community.app/Contents")
r=app/'Resources';h=r/'plugins/hud-suite'
def replace(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
preset=dict(general=dict(theme="light"),ui=dict(fontFamily="",codeFontFamily="",fontSize=14,density="comfortable",sidebarMode="simple",replyStyle="folio"),themeConfig=dict(lightTheme="custom:alma-studio-2-light",darkTheme="custom:alma-studio-2-dark",pluginThemeId=None,styles={f'custom:alma-studio-2-{t}':dict(chrome='',square=False,font='') for t in ['light','dark']}))
s=P('server.orig').read_text()
s=replace(s," if (!db.prepare(\"INSERT OR IGNORE INTO community_setup VALUES ('themes1')\").run().changes) return;",'''
 const originalSetup = db.prepare("INSERT OR IGNORE INTO community_setup VALUES ('themes1')").run().changes;
 const preset = '''+json.dumps(preset)+''';
 const requestFile=ud.join(FTt.homedir(),'.config','alma','studio-look.json');
 let request;
 try { request=JSON.parse(mp.readFileSync(requestFile,'utf8')) } catch {}
 const applyRequest=request && ['apply','undo'].includes(request.action) && /^[a-f0-9]{32}$/.test(request.id);
 if(!originalSetup && !applyRequest)return;
''')
i=s.index(' if (fresh) {',s.index('const originalSetup'));j=s.index('}).immediate()',i)
s=s[:i]+'''
 if(fresh){
   preset.general.language='zh';
   this.saveSettings(JSON.stringify(preset));
 }
 if(applyRequest){
   db.exec('CREATE TABLE IF NOT EXISTS studio_look (id INTEGER PRIMARY KEY, last TEXT, backup TEXT)');
   const last=db.prepare('SELECT * FROM studio_look WHERE id=1').get();
   if(last?.last===request.id)return;
   const settings=JSON.parse(this.getSettings()?.settingsData||'{}');
   const backup={};
   function change(target,template,prev,restore){
     for(const [key,val] of Object.entries(template)){
       if(val && typeof val==='object'){
         target[key]??={};prev[key]={};change(target[key],val,prev[key],restore?.[key]);
       } else {
         if(Object.hasOwn(target,key))prev[key]=target[key];
         if(request.action==='apply')target[key]=val;
         else if(restore && Object.hasOwn(restore,key))target[key]=restore[key];
         else delete target[key];
       }
     }
   }
   if(request.action==='undo' && !last?.backup)return;
   change(settings,preset,backup,JSON.parse(last?.backup||'{}'));
   this.saveSettings(JSON.stringify(settings));
   db.prepare('INSERT OR REPLACE INTO studio_look VALUES(1,?,?)').run(request.id,request.action==='undo'?null:last?.backup||JSON.stringify(backup));
 }
'''+s[j:]
(r/'alma-server/bin/server.mjs').write_text(s)
s=P('local.orig').read_text()
s=replace(s,"      if (url.pathname === '/api/config' && req.method === 'POST') {",'''
      if (url.pathname === '/api/studio-look' && req.method === 'POST') {
        const {action}=await this.readJsonBody(req);
        const file=path.join(HOME,'.config','alma','studio-look.json');
        if(!['apply','undo'].includes(action))return this.sendJson(res,400,{ok:false});
        if(action==='undo'&&!await this.opts.shelf.get('lookBackup',null))return this.sendJson(res,409,{ok:false});
        if(fs.existsSync(file))return this.sendJson(res,409,{ok:false});
        fs.writeFileSync(file,JSON.stringify({action,id:crypto.randomBytes(16).toString('hex')}),{flag:'wx',mode:0o600});
        return this.sendJson(res,200,{ok:true});
      }
      if (url.pathname === '/api/config' && req.method === 'POST') {''')
(h/'bridge/localServer.ts').write_text(s)
s="import fs from 'node:fs';\n"+P('main.orig').read_text()
s=replace(s,'  const saved = await storage.local.get', '''  const lookFile=path.join(HOME,'.config','alma','studio-look.json');
  if(fs.existsSync(lookFile)){
    try{
      const {action,id}=JSON.parse(fs.readFileSync(lookFile,'utf8'));
      if(!/^[a-f0-9]{32}$/.test(id))throw Error();
      const prefs=await storage.local.get('prefs',{});
      const old=await storage.local.get('lookBackup',null);
      if(action==='apply'){
        if(!old)await storage.local.set('lookBackup',appearance({...initialConfig,...prefs}));
        await storage.local.set('prefs',{...prefs,palette:'linen',theme:'auto',motion:'auto'});
      }else if(action==='undo'&&old){
        await storage.local.set('prefs',{...prefs,...appearance(old)});
        await storage.local.set('lookBackup',null);
      }
      fs.unlinkSync(lookFile);
    }catch{logger.warn('Appearance preset deferred')}
  }
  const saved = await storage.local.get''')
(h/'main.ts').write_text(s)
s=P('web.orig').read_text()
s=replace(s,'  function renderSettingsPopover() {',"""  let lookNotice='米纸 · 书页排版 · Charter 正文 · Menlo 代码';
  function renderSettingsPopover() {""")
s=replace(s,'        <div class="pop-row"><span>阅读底色</span>', '''        <div class="pop-row" style="flex-wrap:wrap;gap:6px">
          <button type="button" class="ls-btn is-active" data-look="apply">一键应用作者同款</button>
          <button type="button" class="ls-btn" data-look="undo">恢复之前外观</button>
        </div>
        <div class="pop-sub" role="status" style="white-space:normal;margin:6px 0 12px">${lookNotice}</div>
        <div class="pop-row"><span>阅读底色</span>''')
s=replace(s,"    pop.querySelector('#popClose')?.addEventListener", """    pop.querySelectorAll('[data-look]').forEach(b=>b.onclick=async()=>{
      try{
        await transport.api('/api/studio-look',{method:'POST',body:JSON.stringify({action:b.dataset.look})});
        lookNotice='已安排'+(b.dataset.look==='apply'?'应用同款':'恢复外观')+'，正常退出并重开客户端后生效';
      }catch(e){lookNotice=String(e).includes('409')?'已有待生效的更改，或没有可恢复的备份':'保存失败，请重新打开工作台后重试'}
      renderSettingsPopover();
    });
    pop.querySelector('#popClose')?.addEventListener""")
(h/'web/app.js').write_text(s)
p=app/'Info.plist';m=plistlib.loads(p.read_bytes());m.update(CFBundleVersion='2110',CommunityVersion='2.1.1');p.write_bytes(plistlib.dumps(m))
s=replace(s,'      state.data = msg.data;',"""      if(!state.lookLoaded && msg.data.config){
        state.lookLoaded=true;
        for(const key of ['palette','theme','motion'])if(msg.data.config[key]){
          state[key]=msg.data.config[key];safeSet('hud_v3_'+key,state[key]);
        }
        applyPrefs();
      }
      state.data = msg.data;""")
(h/'web/app.js').write_text(s)
p=h/'main.ts'
s=p.read_text()
i=s.index('  if(fs.existsSync(lookFile))');j=s.index('  function appearance(',i)
s=s[:i]+"""
  const lookPath=path.join(HOME,'.config','alma','studio-appearance.json');
  let look:any={current:appearance({...initialConfig,...await storage.local.get('prefs',{})})};
  if(fs.existsSync(lookPath)){
    try{look=JSON.parse(fs.readFileSync(lookPath,'utf8'))}catch{}
  }
  function commitLook(next:any){
    const tmp=lookPath+'.'+process.pid+'.tmp';
    fs.writeFileSync(tmp,JSON.stringify(next),{mode:0o600});
    fs.renameSync(tmp,lookPath);
    look=next;
  }
  if(fs.existsSync(lookFile)){
    try{
      const {action,id}=JSON.parse(fs.readFileSync(lookFile,'utf8'));
      if(!/^[a-f0-9]{32}$/.test(id))throw Error();
      if(action==='apply')commitLook({backup:look.backup||look.current,current:{palette:'linen',theme:'auto',motion:'auto'}});
      else if(action==='undo'&&look.backup)commitLook({current:look.backup});
      fs.unlinkSync(lookFile);
    }catch{logger.warn('Appearance preset deferred')}
  }
  const saved=look.current;
"""+s[j:]
s=replace(s,'    saves=saves.then','    commitLook({...look,current:{...look.current,...appearance(patch)}});\n    saves=saves.then')
s=s.replace("const savedPrefs = await storage.local.get('prefs', null);","const savedPrefs = look.current;").replace('aggregator.updateConfig(readConfig(settings))','aggregator.updateConfig({...readConfig(settings),...appearance(look.current)})')
p.write_text(s)
p=h/'bridge/localServer.ts'
p.write_text(p.read_text().replace("!await this.opts.shelf.get('lookBackup',null)","!(()=>{try{return JSON.parse(fs.readFileSync(path.join(HOME,'.config','alma','studio-appearance.json'),'utf8')).backup}catch{return false}})()"))
p=h/'web/app.js'
p.write_text(p.read_text().replace('Alma × HUD v3.2 · 纸墨统一风格','Alma × HUD 2.1.1 · 纸墨统一风格'))
p=h/'main.ts'
p.write_text(p.read_text().replace('  const saved=look.current;',"""  if(!fs.existsSync(lookPath))Object.assign(initialConfig,{allowLegacyLook:true});
  const saved=look.current;""").replace("aggregator.updateConfig(patch as Partial<HudSuiteConfig>);","aggregator.updateConfig({...patch,allowLegacyLook:false} as Partial<HudSuiteConfig>);"))
p=h/'web/app.js'
p.write_text(p.read_text().replace("        state.lookLoaded=true;", """        state.lookLoaded=true;
        if(msg.data.config.allowLegacyLook){
          const legacy={};
          for(const [k,values] of Object.entries({palette:['linen','mist','tide','silver','dusk'],theme:['auto','light','dark'],motion:['auto','on','off']})){
            const value=safeGet('hud_v3_'+k,'');
            if(values.includes(value))legacy[k]=value;
          }
          if(Object.keys(legacy).length){
            Object.assign(msg.data.config,legacy);
            transport.send({type:'updatePref',patch:legacy});
          }
        }"""))
