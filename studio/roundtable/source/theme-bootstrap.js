// Invoked in the community host database initializer, after table creation.
this.sqlite.transaction(() => {
 const db = this.sqlite;
 db.exec('CREATE TABLE IF NOT EXISTS community_setup (version TEXT PRIMARY KEY)');

 const originalSetup = db.prepare("INSERT OR IGNORE INTO community_setup VALUES ('themes1')").run().changes;
 const preset = {"general": {"theme": "light"}, "ui": {"fontFamily": "", "codeFontFamily": "", "fontSize": 14, "density": "comfortable", "sidebarMode": "simple", "replyStyle": "folio"}, "themeConfig": {"lightTheme": "custom:alma-studio-2-light", "darkTheme": "custom:alma-studio-2-dark", "pluginThemeId": null, "styles": {"custom:alma-studio-2-light": {"chrome": "", "square": false, "font": ""}, "custom:alma-studio-2-dark": {"chrome": "", "square": false, "font": ""}}}};
 const requestFile=process.getBuiltinModule('path').join(process.getBuiltinModule('os').homedir(),'.config','alma','studio-look.json');
 let request;
 try { request=JSON.parse(process.getBuiltinModule('fs').readFileSync(requestFile,'utf8')) } catch {}
 const applyRequest=request && ['apply','undo'].includes(request.action) && /^[a-f0-9]{32}$/.test(request.id);
 if(!originalSetup && !applyRequest)return;

 const fresh = !this.getSettings() && !db.prepare('SELECT 1 FROM custom_themes LIMIT 1').get();
 const list = [{"name":"claude-warm-light","displayName":"Claude Warm Light","type":"light","base30":{"white":"#1f1e1c","darker_black":"#f0eee6","black":"#faf9f5","black2":"#e7e4d8","one_bg":"#f5f4ee","one_bg2":"#eceae0","one_bg3":"#e2dfd3","grey":"#d4d0c2","grey_fg":"#8a867c","grey_fg2":"#5c5a53","light_grey":"#737067","red":"#bf3f39","baby_pink":"#d46a64","pink":"#b34d6f","line":"#e4e1d5","green":"#3f734e","vibrant_green":"#356844","nord_blue":"#3d6b87","blue":"#b5502e","yellow":"#946b1c","sun":"#a67920","purple":"#78518a","dark_purple":"#654175","teal":"#2f7068","orange":"#b85a2a","cyan":"#2e6f73","statusline_bg":"#f2f0e8","lightbg":"#ebe8dd","pmenu_bg":"#b5502e","folder_bg":"#b5502e"},"base16":{"base00":"#faf9f5","base01":"#f0eee6","base02":"#e2dfd3","base03":"#737067","base04":"#5c5a53","base05":"#292825","base06":"#1f1e1c","base07":"#141413","base08":"#b83b35","base09":"#b5502e","base0A":"#8f6514","base0B":"#386e47","base0C":"#286b64","base0D":"#346385","base0E":"#764b8a","base0F":"#9c4328"}},{"name":"claude-warm-dark","displayName":"Claude Warm Dark","type":"dark","base30":{"white":"#ecebe6","darker_black":"#1f1e1d","black":"#1b1a19","black2":"#232220","one_bg":"#262624","one_bg2":"#30302e","one_bg3":"#3a3936","grey":"#4a4844","grey_fg":"#66645e","grey_fg2":"#85827a","light_grey":"#9e9b93","red":"#e07067","baby_pink":"#eb968f","pink":"#d98ca3","line":"#353431","green":"#8fb58b","vibrant_green":"#9ec49a","nord_blue":"#84a9bf","blue":"#d97757","yellow":"#dfc07a","sun":"#ebd090","purple":"#b99cc8","dark_purple":"#a083b0","teal":"#7cb0a6","orange":"#e09268","cyan":"#82b8b0","statusline_bg":"#21201e","lightbg":"#2e2d2b","pmenu_bg":"#d97757","folder_bg":"#d97757"},"base16":{"base00":"#232220","base01":"#2b2a28","base02":"#3b3a36","base03":"#7c7971","base04":"#9e9b93","base05":"#e6e4de","base06":"#f0eee9","base07":"#faf9f5","base08":"#e0766c","base09":"#e09268","base0A":"#dfc07a","base0B":"#94ba8f","base0C":"#7cb5aa","base0D":"#84acc4","base0E":"#bf9ecf","base0F":"#d97757"}},{"name":"chatgpt-light","displayName":"ChatGPT Style Light","type":"light","base30":{"white":"#171717","darker_black":"#f9f9f9","black":"#ffffff","black2":"#ececec","one_bg":"#f4f4f4","one_bg2":"#ececec","one_bg3":"#e3e3e3","grey":"#d9d9d9","grey_fg":"#767676","grey_fg2":"#494949","light_grey":"#696969","red":"#b42333","baby_pink":"#be5362","pink":"#ad3266","line":"#e5e5e5","green":"#08734d","vibrant_green":"#00765f","nord_blue":"#2361a6","blue":"#00745e","yellow":"#936500","sun":"#896004","purple":"#7240ad","dark_purple":"#59398d","teal":"#00685f","orange":"#ad4a12","cyan":"#016e83","statusline_bg":"#f9f9f9","lightbg":"#ececec","pmenu_bg":"#00745e","folder_bg":"#00745e"},"base16":{"base00":"#ffffff","base01":"#f9f9f9","base02":"#e3e3e3","base03":"#696969","base04":"#494949","base05":"#171717","base06":"#171717","base07":"#171717","base08":"#b42333","base09":"#ad4a12","base0A":"#896004","base0B":"#00765f","base0C":"#00685f","base0D":"#00745e","base0E":"#7240ad","base0F":"#936500"}},{"name":"chatgpt-dark","displayName":"ChatGPT Style Dark","type":"dark","base30":{"white":"#f5f5f5","darker_black":"#171717","black":"#212121","black2":"#383838","one_bg":"#2f2f2f","one_bg2":"#383838","one_bg3":"#464646","grey":"#555555","grey_fg":"#a0a0a0","grey_fg2":"#cccccc","light_grey":"#b4b4b4","red":"#ff8585","baby_pink":"#f59ca6","pink":"#ff99be","line":"#3a3a3a","green":"#57d9a3","vibrant_green":"#5ce0ae","nord_blue":"#95caff","blue":"#49d9b0","yellow":"#ffda74","sun":"#ffcd6a","purple":"#c8a5ff","dark_purple":"#b3a0ff","teal":"#68dace","orange":"#f9ab6b","cyan":"#72d4ec","statusline_bg":"#171717","lightbg":"#303030","pmenu_bg":"#49d9b0","folder_bg":"#49d9b0"},"base16":{"base00":"#212121","base01":"#171717","base02":"#464646","base03":"#b4b4b4","base04":"#cccccc","base05":"#f5f5f5","base06":"#f5f5f5","base07":"#f5f5f5","base08":"#ff8585","base09":"#f9ab6b","base0A":"#ffcd6a","base0B":"#5ce0ae","base0C":"#68dace","base0D":"#49d9b0","base0E":"#c8a5ff","base0F":"#ffda74"}},{"name":"alma-studio-2-light","displayName":"Alma Studio 2 \u00b7 \u7c73\u7eb8","type":"light","base30":{"white":"#24211c","darker_black":"#f1ede3","black":"#f8f5ed","black2":"#eae2d2","one_bg":"#fffefb","one_bg2":"#f1ede3","one_bg3":"#e1dbce","grey":"#d4d0c2","grey_fg":"#71685b","grey_fg2":"#655f55","light_grey":"#737067","red":"#ad4839","baby_pink":"#d46a64","pink":"#b34d6f","line":"#e1dbce","green":"#337463","vibrant_green":"#356844","nord_blue":"#3d6b87","blue":"#725137","yellow":"#946b1c","sun":"#a67920","purple":"#725794","dark_purple":"#654175","teal":"#2f7068","orange":"#b85a2a","cyan":"#2e6f73","statusline_bg":"#f2f0e8","lightbg":"#ebe8dd","pmenu_bg":"#b5502e","folder_bg":"#b5502e"},"base16":{"base00":"#f8f5ed","base01":"#f1ede3","base02":"#e2dfd3","base03":"#737067","base04":"#5c5a53","base05":"#24211c","base06":"#1f1e1c","base07":"#141413","base08":"#b83b35","base09":"#b5502e","base0A":"#8f6514","base0B":"#337463","base0C":"#286b64","base0D":"#3e5c8e","base0E":"#764b8a","base0F":"#9c4328"}},{"name":"alma-studio-2-dark","displayName":"Alma Studio 2 \u00b7 \u591c\u8bfb","type":"dark","base30":{"white":"#f5eee2","darker_black":"#1a2029","black":"#1d2430","black2":"#394659","one_bg":"#252f3f","one_bg2":"#303c4c","one_bg3":"#425166","grey":"#4a4844","grey_fg":"#b1baca","grey_fg2":"#c4cbd5","light_grey":"#9e9b93","red":"#f29583","baby_pink":"#eb968f","pink":"#d98ca3","line":"#48576a","green":"#95d4ba","vibrant_green":"#9ec49a","nord_blue":"#84a9bf","blue":"#f0c18c","yellow":"#dfc07a","sun":"#ebd090","purple":"#c9b2ec","dark_purple":"#a083b0","teal":"#7cb0a6","orange":"#e09268","cyan":"#82b8b0","statusline_bg":"#21201e","lightbg":"#2e2d2b","pmenu_bg":"#d97757","folder_bg":"#d97757"},"base16":{"base00":"#1d2430","base01":"#303c4c","base02":"#3b3a36","base03":"#7c7971","base04":"#9e9b93","base05":"#f5eee2","base06":"#f0eee9","base07":"#faf9f5","base08":"#e0766c","base09":"#e09268","base0A":"#dfc07a","base0B":"#95d4ba","base0C":"#7cb5aa","base0D":"#a2c6fc","base0E":"#bf9ecf","base0F":"#d97757"}}];
 for (const t of list) {
   if (!db.prepare('SELECT 1 FROM custom_themes WHERE name=?').get(t.name)) this.createCustomTheme(t);
 }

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
}).immediate()
