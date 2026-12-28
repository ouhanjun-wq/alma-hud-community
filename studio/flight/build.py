"""Build the offline flight viewer directly from the community HUD frontend."""
from pathlib import Path
import sys
here=Path(__file__).resolve().parent
web=here.parents[1]/'hud-suite/web'
js=(web/'app.js').read_text().replace('navigator.getBattery','false')
css=(web/'styles.css').read_text()
tag="  transport.send({ type: 'ready' });"
assert tag in js
js=js.replace(tag,(here/'example.js').read_text())
page="""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; connect-src 'none'">
<title>Alma × HUD · 派发回放</title><style>"""+css+"""
.topbar,#openDispatchBtn,#flowScopeSel,.map-filters,.map-total,.route-chip,#nowLine,#liveMonitor,#layout-vertical{display:none!important}
.map-tools{justify-content:center;flex-wrap:wrap}
.map-tools:before{content:'Alma × HUD   /   示例';margin-right:auto;font:600 15px system-ui;color:var(--accent)}
#flowSubbar{padding:10px 14px}#pane-flow .canvas-viewport{min-height:150px}
@media(max-width:500px){.map-tools:before{font-size:11px}}
</style><body data-theme="light" data-palette="linen"><div id="app"></div>
<script>window.__HUD_BOOT__={tab:'flow',mode:'panel'};window.alma={postMessage(){},onMessage(){}}</script>
<script>"""+js.replace('</script','<\\/script')+'</script></body></html>'
(here/'Alma-Orbit.html').write_text(page)
