package app

import (
	"context"
	"fmt"
	"time"

	"github.com/egoist/mygo/ui"
	"github.com/yetone/alma/desktop-native/internal/theme"
)

var olioEdge = lucide(`<rect x="3" y="4" width="18" height="16" rx="4"/><path d="M15 4v16M18 10v4"/>`)
var olioMini = lucide(`<rect x="3" y="4" width="18" height="16" rx="4"/><rect x="11" y="11" width="7" height="6" rx="1.5"/>`)

func (a *App) olioHudBar(c *ui.Context, p *theme.Palette) {
	st := a.hudState()
	back := a.sbIconButton(c, p, olioReturn, "返回", 0)
	if back.Clicked() {
		if a.canGoBack() {
			a.goBack()
		} else {
			a.navigate("")
		}
	}
	ui.Spacer(c)
	label := "边缘 HUD"
	if st.edgeShown {
		label = "隐藏边缘"
	}
	if a.sbIconButton(c, p, olioEdge, label, 0).Clicked() {
		a.hudToggleEdge()
	}
	label = "迷你会话"
	if st.miniShown {
		label = "关闭迷你"
	}
	if a.sbIconButton(c, p, olioMini, label, 0).Clicked() {
		a.hudToggleMini()
	}
	ui.Row(c.Key("appearance")).Absolute().Top(chromeTop).Right(5).Children(func() { a.olioButton(c, p) })
}

// Only public display preferences pass to the embedded view. Keep its live DOM.
func (a *App) olioWeb(st *hudAppState, p *theme.Palette) {
	page := st.pageWeb.Page()
	pref := fmt.Sprintf("[%t,%d,%.0f]", p == olioPalette, a.olio.picture, a.olio.depth)
	if st.olioScript == pref {
		return
	}
	st.olioScript = pref
	st.olioSeq++
	script := fmt.Sprintf(`(()=>{if(window!==top||location.hostname!=="127.0.0.1"&&location.hostname!=="localhost")return;const rev=%d;if((window.__olioRev||0)>rev)return;window.__olioRev=rev;window.__olioHost=%s;window.dispatchEvent(new Event("olio-host"))})()`, st.olioSeq, pref)
	page.SetExtraScripts([]string{script})
	if st.pageURL != "" && st.pageURL == st.consoleURL {
		go func() {
			ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
			defer cancel()
			_, _ = page.EvalContext(ctx, script)
		}()
	}
}

var olioReturn = lucide(`<rect x="3.25" y="3.25" width="17.5" height="17.5" rx="6.5"/><path d="m9 9 6 6m0-6-6 6"/>`)
var olioPast = lucide(`<path d="M17 4h2a2 2 0 0 1 2 2v11"/><rect x="4" y="7" width="13.5" height="14" rx="4"/><path d="M8 11h5m-5 4h3"/>`)
var olioFuture = lucide(`<path d="M7 20H5a2 2 0 0 1-2-2V7"/><rect x="6.5" y="3" width="13.5" height="14" rx="4"/><path d="M10 10h6m-3-3v6"/>`)

type olioSpinKey struct{}

func olioMotion(c *ui.Context) bool { return !c.Preferences().ReduceMotion && !p3Battery() }
func (a *App) olioButtonMotion(c *ui.Context, b, ic ui.Element, icon *ui.SVG) {
	if !olioMotion(c) {
		return
	}
	target := float32(0)
	switch icon {
	case olioReturn:
		if b.Hovered() {
			target = -12
		}
		if b.Pressed() {
			target = -90
		}
	case olioEdge:
		if a.hudState().edgeShown {
			target = 180
		} else if b.Hovered() {
			target = 10
		}
	case olioMini:
		if a.hudState().miniShown {
			target = 180
		} else if b.Hovered() {
			target = -9
		}
	case olioDrop:
		if a.olio.open {
			target = -8
		} else if b.Hovered() {
			target = 5
		}
	default:
		return
	}
	t := b.AnimateWith(olioSpinKey{}, target, 255*time.Millisecond, mgMorphEase)
	switch icon {
	case olioMini:
		ic.RotateY(t)
	case olioEdge:
		ic.RotateY(t)
	default:
		ic.Rotate(t)
	}
}
