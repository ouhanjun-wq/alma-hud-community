package app

import (
	"embed"
	"github.com/egoist/mygo/ui"
	"math"
	"sync"
	"time"
)

//go:embed menus_assets/mark*.png menus_assets/glass512.png menus_assets/flat128.png menus_assets/main256.png
var crestFS embed.FS
var crestOnce sync.Once
var crestImages [7]ui.ImageSource

func glassQuartet(c *ui.Context, size float32, start time.Time, phase quadPhase) ui.Element {
	crestOnce.Do(func() {
		for i, name := range []string{"glass512", "flat128", "main256", "mark0128", "mark1128", "mark2128", "mark3128"} {
			src, err := crestFS.ReadFile("menus_assets/" + name + ".png")
			if err == nil {
				crestImages[i], _ = ui.DecodeImage(src)
			}
		}
	})
	active := !c.Preferences().ReduceMotion && !p3Battery() && d1Active(c)
	return ui.Box(c).Size(size, size).Shrink(0).Draw(func(pt *ui.Painter, r ui.Rect) {
		t := pt.Now().Sub(start).Seconds()
		if phase >= 0 {
			angle := float64(phase) * .39
			if active && phase != qApproval && phase != qQuestion && phase != qRetry {
				angle += pt.Now().Sub(cvOrbEpoch).Seconds() * 3.8
				pt.After(time.Second / 30)
			}
			col := ui.Hex("#96d5c6")
			if phase == qApproval || phase == qQuestion || phase == qRetry {
				col = ui.Hex("#efa176")
			} else if phase == qRead || phase == qRun || phase == qWrite || phase == qTool {
				col = ui.Hex("#afcdec")
			}
			for i := 0; i < 12; i++ {
				a := float64(i)*math.Pi/6 + angle
				pt.FillCircle(r.X+r.W*(.5+float32(math.Cos(a))*.46), r.Y+r.H*(.5+float32(math.Sin(a))*.46), r.W*(.019+.025*float32(i)/11), col)
			}
			pt.Image(crestImages[1], ui.Rect{X: r.X + .19*r.W, Y: r.Y + .19*r.H, W: .62 * r.W, H: .62 * r.H}, ui.Contain)
			return
		}
		if r.W < 27 {
			pt.Image(crestImages[1], r, ui.Contain)
			return
		}
		if !active || t < 0 || t > .74 {
			pt.Image(crestImages[2], r, ui.Contain)
			return
		}
		pt.After(time.Second / 60)
		pt.Image(crestImages[0], r, ui.Contain)
		for i := 0; i < 4; i++ {
			k := max(0., min(1., (t-float64(i)*.057)/.5))
			u := 1 - math.Pow(1-k, 3)*math.Cos(5*k)
			dx, dy := float64(i%2)*2-1, float64(i/2)*2-1
			sn, cs := math.Sincos((u - 1) * 1.2)
			l := float32(.1826*u) * r.W
			w := float32(.258*u) * r.W
			if i == 2 {
				w *= .947
			}
			if w > 0 {
				pt.Image(crestImages[i+3], ui.Rect{X: r.X + r.W/2 + l*float32(dx*cs-dy*sn) - w/2, Y: r.Y + r.H/2 + l*float32(dy*cs+dx*sn) - w/2, W: w, H: w}, ui.Contain)
			}
		}
	})
}
