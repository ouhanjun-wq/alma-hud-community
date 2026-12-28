package app

import (
	"embed"
	"fmt"
	"github.com/egoist/mygo/ui"
	"github.com/yetone/alma/desktop-native/internal/theme"
	"golang.org/x/image/draw"
	"image"
	"image/color"
	"image/jpeg"
	"math"
	"sync"
)

//go:embed art10497.jpg art10501.jpg art11311.jpg art10481.jpg thumb*.jpg
var paintings embed.FS
var olioFiles = []string{"art10497.jpg", "art10501.jpg", "art11311.jpg", "art10481.jpg"}
var olioDrop = lucide(`<rect x="3" y="4" width="18" height="16" rx="4"/><circle cx="9" cy="9" r="1.4"/><path d="m4 17 5-4 3 2 4-5 5 6"/>`)
var olioPalette = func() *theme.Palette {
	p := folioPalette(true)
	p.Foreground = ui.Hex("#FAF5ED")
	p.Background = ui.Hex("#241F1C")
	p.Card = ui.Hex("#AEA391").Alpha(.17)
	p.SidebarAccent = ui.Hex("#FFF6DF").Alpha(.13)
	p.SidebarAccFg = p.Foreground
	p.CodeBlockBg = ui.Hex("#655E55").Alpha(.32)
	p.Sel = ui.Hex("#FFE6BD").Alpha(.17)
	p.Ring = ui.Hex("#EAD3A8")
	p.Input = ui.Hex("#FFEBCD").Alpha(.2)
	p.Sidebar = ui.Hex("#2C2925").Alpha(.49)
	p.Popover = ui.Hex("#332D29")
	p.MutedForeground = ui.Hex("#D2C9BD")
	p.Muted = ui.Hex("#463E37")
	p.Primary = ui.Hex("#F1CF97")
	p.PrimaryForeground = ui.Hex("#211C19")
	p.ChatUserBg = ui.Hex("#51453A").Alpha(.84)
	p.ChatUserFg = p.Foreground
	p.Border = ui.Hex("#F3DCBE").Alpha(.17)
	p.CardEdge = p.Border
	p.SidebarBorder = p.Border
	p.ComposerBg = ui.Hex("#E4DCCA").Alpha(.115)
	return p
}()
var olioUI = func() *ui.Theme { u := olioPalette.UI(); u.Font = "PingFang SC"; u.Radius = 10; return u }()

type olioState struct {
	reveal                                           presence
	open                                             bool
	depth                                            float64
	ready, original, wasOpen, pinned, settingsClosed bool
	picture                                          int
}

var olioArts [4]struct {
	sync.Mutex
	key  string
	soft *ui.Bitmap
}

func (a *App) olioLoad() {
	o := &a.olio
	if o.ready {
		return
	}
	o.ready = true
	artPrefGet("olio.depth", &o.depth)
	if o.depth < 37 || o.depth > 87 {
		o.depth = 49
	}
	o.settingsClosed = true
	artPrefGet("olio.original", &o.original)
	artPrefGet("olio.pin", &o.pinned)
	artPrefGet("olio.art", &o.picture)
	if o.picture < 0 || o.picture >= len(olioFiles) {
		o.picture = 0
	}
	o.wasOpen = a.sidebarShown
	if !o.original && a.rc.parent == nil && !a.qwQuickChat() && !a.sb.inited {
		a.sidebarShown = false
	}
}
func (a *App) olioScene(root ui.Element, p *theme.Palette) {
	if p != olioPalette {
		return
	}
	k := olioFiles[a.olio.picture]
	olioArt := &olioArts[a.olio.picture]
	olioArt.Lock()
	if olioArt.key != k {
		if f, err := paintings.Open(k); err == nil {
			if im, e := jpeg.Decode(f); e == nil {

				small := image.NewRGBA(image.Rect(0, 0, 96, 96*im.Bounds().Dy()/im.Bounds().Dx()))
				draw.BiLinear.Scale(small, small.Bounds(), im, im.Bounds(), draw.Src, nil)
				// Scattered light is baked once per picture. A soft shoulder keeps
				// clouds luminous without washing out the type or processing each frame.
				for pass := 0; pass < 4; pass++ {
					dst := image.NewRGBA(small.Bounds())
					for y := 0; y < small.Rect.Dy(); y++ {
						for x := 0; x < small.Rect.Dx(); x++ {
							var r, g, b int
							for j := -1; j <= 1; j++ {
								for i := -1; i <= 1; i++ {
									pix := small.RGBAAt(max(0, min(small.Rect.Dx()-1, x+i)), max(0, min(small.Rect.Dy()-1, y+j)))
									wt := (2 - i*i) * (2 - j*j)
									r += int(pix.R) * wt
									g += int(pix.G) * wt
									b += int(pix.B) * wt
								}
							}
							dst.SetRGBA(x, y, color.RGBA{uint8((r + 8) / 16), uint8((g + 8) / 16), uint8((b + 8) / 16), 255})
						}
					}
					small = dst
				}
				for y := 0; y < small.Rect.Dy(); y++ {
					for x := 0; x < small.Rect.Dx(); x++ {
						q := small.RGBAAt(x, y)
						u, v := float64(x)/float64(small.Rect.Dx()), float64(y)/float64(small.Rect.Dy())
						bloom := math.Exp(-7*(u-.68)*(u-.68) - 13*(v-.2)*(v-.2))
						glow := math.Exp(-10*(u-.12)*(u-.12) - 14*(v-.75)*(v-.75))
						tint := func(channel uint8, fog float64) uint8 { return uint8(min(226., float64(channel)*.82+fog)) }
						small.SetRGBA(x, y, color.RGBA{tint(q.R, 19+28*bloom+14*glow), tint(q.G, 20+24*bloom+15*glow), tint(q.B, 23+15*bloom+19*glow), 255})
					}
				}
				olioArt.soft = ui.NewBitmap(small)
				olioArt.key = k
			}
			f.Close()
		}
	}
	soft := olioArt.soft
	olioArt.Unlock()
	if soft == nil {
		return
	}
	root.Draw(func(pt *ui.Painter, r ui.Rect) {
		full := ui.Rect{X: r.X - .04*r.W, Y: r.Y - .04*r.H, W: r.W * 1.08, H: r.H * 1.08}
		// Let AppKit be the single outer clip, including the traffic lights.
		pt.Image(soft, full, ui.Cover)
		pt.Fill(r, ui.Hex("#201E1C").Alpha(.425), 0)
	})
}

var olioPictures = []string{"雨后暮光", "卡茨基尔", "乔治湖", "安第斯"}
var olioPreviews [4]*ui.Bitmap
var olioOnce sync.Once

func (a *App) olioButton(c *ui.Context, p *theme.Palette) {
	o := &a.olio
	b := a.sbIconButton(c, p, olioDrop, "工作台外观", 0)
	if b.Clicked() {
		o.open = !o.open
	}
	if !o.reveal.shown(o.open) {
		return
	}
	olioOnce.Do(func() {
		for i, k := range olioFiles {
			f, e := paintings.Open("thumb" + k[3:])
			if e != nil {
				continue
			}
			im, e := jpeg.Decode(f)
			f.Close()
			if e == nil {
				olioPreviews[i] = ui.NewBitmap(im)
			}
		}
	})
	shown := true
	ui.PopoverBase(c, b, &shown, func(panel ui.Element) {
		panel.AttachTo(b, ui.AnchorBottomEnd, ui.AnchorTopEnd).Margin(8, 0, 0, 0)
		if olioMotion(c) {
			o.reveal.radix(panel, o.open, 0, -9, 1, 0)
		} else if !o.open {
			o.reveal.end(panel)
			panel.Opacity(0)
		}
		if !o.open {
			panel.IgnoreInput(true)
		}
		popShadow(panel.Width(294).Padding(12).Gap(10).Radius(18).Background(ui.Hex("#302D2B").Alpha(.96)).Border(1, ui.Hex("#FFF4DC").Alpha(.23)), olioPalette)
		panel.Children(func() {
			ui.Row(c).Gap(6).FillWidth().Children(func() {
				for i, label := range []string{"暮景", "原主题"} {
					selected := o.original == (i == 1)
					bg, ink := ui.Hex("#211F1C"), ui.Hex("#F9F4E9")
					if selected {
						bg, ink = ink, bg
					}
					t := ui.ButtonBase(c.Key(label)).Label(label).Grow(1).Height(31).Justify(ui.Center).AlignItems(ui.Center).Radius(9).Background(bg)
					t.Children(func() { ui.Text(c, label).FontSize(13).FontWeight(550).TextColor(ink) })
					if t.Clicked() {
						if !selected {
							if o.original {
								o.wasOpen = a.sidebarShown
								a.sidebarShown = false
							} else {
								a.sidebarShown = o.wasOpen
							}
							o.original = i == 1
							artPrefSet("olio.original", o.original)
						}
						o.open = false
						c.Invalidate()
					}
				}
			})
			for r := 0; r < 2; r++ {
				ui.Row(c).Gap(8).Children(func() {
					for i := r * 2; i < r*2+2; i++ {
						name := olioPictures[i]
						t := ui.ButtonBase(c.Key(name)).Label(name).Size(130, 72).Radius(10).Clip()
						t.Draw(func(pt *ui.Painter, box ui.Rect) {
							if im := olioPreviews[i]; im != nil {
								pt.Image(im, box, ui.Cover)
							}
							pt.FillGradient(box, ui.LinearGradient{From: ui.Transparent, To: ui.Hex("#120E09").Alpha(.84), Angle: 180}, 10)
							if !o.original && i == o.picture {
								pt.Stroke(box, ui.Hex("#FFE7BB"), 10, 2)
							} else if t.Hovered() {
								pt.Stroke(box, ui.Hex("#FFF4DC").Alpha(.7), 10, 1)
							}
						})
						t.Children(func() {
							ui.Text(c, name).Absolute().Left(10).Bottom(8).FontSize(12.5).FontWeight(550).TextColor(ui.Hex("#FFFBF2"))
						})
						if t.Clicked() {
							if o.original {
								o.wasOpen = a.sidebarShown
								a.sidebarShown = false
								o.original = false
								artPrefSet("olio.original", false)
							}
							o.picture = i
							artPrefSet("olio.art", i)
							c.Invalidate()
						}
					}
				})
			}
			ui.Row(c).Gap(9).AlignItems(ui.Center).Children(func() {
				ui.Text(c, "正文玻璃").TextColor(ui.Hex("#EDE5D8")).FontSize(12)
				slider := ui.StepSlider(c.Key("olio-depth"), &o.depth, 37, 87, 1).Width(154).Label("正文玻璃")
				if slider.Changed() {
					artPrefSet("olio.depth", o.depth)
					c.Invalidate()
				}
				ui.Text(c, fmt.Sprintf("%.0f%%", o.depth)).FontSize(12).TextColor(ui.Hex("#EDE5D8"))
			})
		})
		if panel.PressedOutside() || panel.OverlayShortcut(0, ui.KeyEscape) {
			o.open = false
		}
	})
	if !shown {
		o.open = false
	}
}
