from pathlib import Path
import json, re
root=Path(__file__).resolve().parents[1]
base=json.loads((root.parent/'tools/themes.json').read_text())
colors=[]
for mode in ['light','dark']:
 d=next(t for t in base if t['name']=='claude-warm-'+mode)
 d['name']='alma-studio-2-'+mode
 d['displayName']='Alma Studio 2 · '+('米纸' if mode=='light' else '夜读')
 if mode=='light':
  d['base30'].update(white='#24211c',black='#f8f5ed',darker_black='#f1ede3',black2='#eae2d2',one_bg='#fffefb',one_bg2='#f1ede3',one_bg3='#e1dbce',grey_fg2='#655f55',grey_fg='#71685b',blue='#725137',green='#337463',red='#ad4839',purple='#725794',line='#e1dbce')
  d['base16'].update(base00='#f8f5ed',base01='#f1ede3',base05='#24211c',base0D='#3e5c8e',base0B='#337463')
 else:
  d['base30'].update(white='#f5eee2',black='#1d2430',darker_black='#1a2029',black2='#394659',one_bg='#252f3f',one_bg2='#303c4c',one_bg3='#425166',grey_fg2='#c4cbd5',grey_fg='#b1baca',blue='#f0c18c',green='#95d4ba',red='#f29583',purple='#c9b2ec',line='#48576a')
  d['base16'].update(base00='#1d2430',base01='#303c4c',base05='#f5eee2',base0D='#a2c6fc',base0B='#95d4ba')
 assert len(d['base30'])>=30 and len(d['base16'])==16
 assert all(re.fullmatch('#[a-fA-F0-9]{6}',color) for color in [*d['base30'].values(),*d['base16'].values()])
 colors.append(d)
(root/'assets/themes.json').write_text(json.dumps(colors,ensure_ascii=False,indent=2)+'\n','utf8')
