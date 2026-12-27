"""Rebuild the portable application without packages, network or workstation data."""
from pathlib import Path
import json,base64,hashlib
root=Path(__file__).resolve().parent.parent
src=root/'src'
def load(k):return (src/k).read_text('utf8')
def literal(v):return json.dumps(v,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
def icon(i):
 c=['#29675d','#2e7967','#8373bf','#306299','#a55a36','#786049'][i]
 path=['M14 46L32 15L50 46H14 M25 37H39','M15 49L32 15L49 49M21 36H43','M16 43L27 19L37 42L48 19','M16 46V18L48 46V18','M46 21C18 7 6 30 32 32S45 56 16 44','M16 16V48M48 16V48M16 32H48'][i]
 svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="19" fill="{c}"/><path d="{path}" stroke="#fffdf5" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>'
 return 'data:image/svg+xml;base64,'+base64.b64encode(svg.encode()).decode()
icons=[icon(i) for i in range(6)]
badges={k:icons[i] for k,i in zip(['dsh-flash.png','antigravity.png','chatgpt.png','gemini.png','claude.png','hud-main.png','alma.png'],[4,2,1,3,0,5,0])}
sample=literal(json.loads(load('sample.json')))
hud=load('hud.html').replace('%%CSS%%',load('hud.css')).replace('%%SAMPLE%%',sample).replace('%%BADGES%%',literal(badges))
js=load('desk.js').replace('%%ICONS%%',literal(icons)).replace('%%SAMPLE%%',sample).replace('%%REFS%%',literal(json.loads(load('references.json')))).replace('%%HUD%%',literal(hud)).replace('%%VAULT%%',load('vault.js'))
s=load('desk.html').replace('%%CODE%%',js).replace('%%CSS%%',load('desk.css'))
assert '%%HUD%%' not in s and '/Users/' not in s
out=root/'Alma-Studio.html'
out.write_text(s,'utf8')
print(out.name,len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
