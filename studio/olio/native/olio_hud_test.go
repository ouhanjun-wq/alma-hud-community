package app

import (
	"fmt"
	"github.com/egoist/mygo/ui"
	"github.com/yetone/alma/desktop-native/internal/i18n"
	"image/png"
	"os"
	"testing"
)

func TestOlioHudChrome(t *testing.T) {
	t.Setenv("ALMA_NATIVE_PREFS", t.TempDir()+"/prefs.json")
	defer i18n.SetLanguage(i18n.Language())
	i18n.SetLanguage("zh-CN")
	for _, w := range []int{324, 390, 1280} {
		a, _ := liveApp()
		a.current = ""
		a.cv.page = hudRoute
		a.sidebarShown = false
		a.olio.original = false
		a.hudState().consoleChecked = true
		tt := ui.NewTester(a.View, w, 810)
		for i := 0; i < 7; i++ {
			tt.Frame()
			tt.Advance(80000000)
		}
		for _, n := range []string{"返回", "边缘 HUD", "迷你会话", "工作台外观"} {
			r, ok := tt.Find(n)
			if !ok || r.W <= 0 || r.X < 0 || r.X+r.W > float32(w) || r.Y > 40 {
				t.Fatalf("%s %d %v", n, w, r)
			}
			t.Log(w, n, r)
		}
		if tt.HasText("Alma × HUD 统一工作台") {
			t.Fatal("duplicate header")
		}
		f, err := os.Create(fmt.Sprintf("%s/top-%d.png", os.Getenv("SHOTS"), w))
		if err != nil {
			t.Fatal(err)
		}
		png.Encode(f, tt.Image())
		f.Close()
		if err := tt.Click("返回"); err != nil {
			t.Fatal(err)
		}
		tt.Frame()
		if a.cvRoute() == hudRoute {
			t.Fatal("back did not leave")
		}
		a.Close()
	}
}
