from pathlib import Path
import json,sys
p=Path(sys.argv[1])
themes=json.loads(Path(__file__).with_name('themes.json').read_text())
code="""this.sqlite.transaction(() => {
 const db = this.sqlite;
 db.exec('CREATE TABLE IF NOT EXISTS community_setup (version TEXT PRIMARY KEY)');
 if (!db.prepare("INSERT OR IGNORE INTO community_setup VALUES ('themes1')").run().changes) return;
 const fresh = !this.getSettings() && !db.prepare('SELECT 1 FROM custom_themes LIMIT 1').get();
 const list = THEMES;
 for (const t of list) {
   if (!db.prepare('SELECT 1 FROM custom_themes WHERE name=?').get(t.name)) this.createCustomTheme(t);
 }
 if (fresh) {
   const styles = Object.fromEntries(list.map(t => ['custom:'+t.name,{chrome:'',square:false,font:t.name.startsWith('claude-')?'Charter':''}]));
   this.saveSettings(JSON.stringify({general:{language:'zh'},ui:{replyStyle:'folio'},themeConfig:{lightTheme:'custom:alma-studio-2-light',darkTheme:'custom:alma-studio-2-dark',pluginThemeId:null,styles}}));
 }
}).immediate()""".replace('THEMES',json.dumps(themes,separators=(',',':')))
s=p.read_text()
if p.suffix=='.ts':
    anchor='this.createTables();\n            this.ensureGalleryCacheReady();'
    replace='this.createTables();\n            '+code.replace('this.sqlite','sqlite').replace('createCustomTheme(t)','createCustomTheme(t as any)')+';\n            this.ensureGalleryCacheReady();'
else:
    anchor='this.createTables(),this.ensureGalleryCacheReady()'
    replace='this.createTables(),'+code+',this.ensureGalleryCacheReady()'
if s.count(anchor)!=1 or 'community_setup' in s:sys.exit('Unexpected database source')
p.write_text(s.replace(anchor,replace))
