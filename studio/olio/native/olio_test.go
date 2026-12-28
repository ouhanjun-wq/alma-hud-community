package app

import (
	"github.com/egoist/mygo/ui"
	"github.com/yetone/alma/desktop-native/internal/i18n"
	"image/png"
	"os"
	"testing"
)

func TestOlioReading(t *testing.T) {
	t.Setenv("ALMA_NATIVE_PREFS", t.TempDir()+"/prefs.json")
	defer i18n.SetLanguage(i18n.Language())
	i18n.SetLanguage("zh-CN")
	a, ts := liveApp()
	defer a.Close()
	a.settingsTree = map[string]any{"ui": map[string]any{"replyStyle": "folio", "fontFamily": "Charter"}}
	a.threads[0].Title = "雨后 · 湖畔手记"
	ts.data.Thread.Title = a.threads[0].Title
	a.handleEvent(ev("message_added", mustMsg("u1", "user", "我想把第一章的开头留在湖边。", 0)))
	a.handleEvent(ev("message_added", mustMsg("a1", "assistant", "## 渡船离岸的那一刻\n\n我们在雨停后不久抵达湖边。最后一班渡船刚刚离岸，船尾拖着一道很细的白线，把远山的倒影慢慢分开。\n\n岸上有间旧书店，檐下摆着两把藤椅。店主把淋湿的地图摊在窗台上，用一枚光滑的石头压住西北角。\n\n## 窗边的地图\n\n地图折过四次，最深的一道折痕穿过湖心。铅笔画的路到码头就断了。\n\n窗外的雨声先停，檐下的水还在滴。我们就在那里等了一会儿。", 1)))
	tt := ui.NewTester(a.View, 1360, 860)
	frames := func() {
		for j := 0; j < 7; j++ {
			tt.Frame()
			tt.Advance(80000000)
		}
	}
	shot := func(name string) {
		frames()
		if !tt.HasText("渡船离岸的那一刻") {
			t.Fatal("lost reading")
		}
		f, e := os.Create(os.Getenv("SHOTS") + "/" + name + ".png")
		if e != nil {
			t.Fatal(e)
		}
		defer f.Close()
		png.Encode(f, tt.Image())
	}
	shot("alma")
	if a.sidebarShown || a.olio.original {
		t.Fatal("defaults")
	}
	click := func(k string) {
		if err := tt.Click(k); err != nil {
			t.Fatal(err)
		}
		frames()
	}
	click("工作台外观")
	shot("appearance")
	click("卡茨基尔")
	if a.olio.picture != 1 {
		t.Fatal("change painting")
	}
	click("工作台外观")
	shot("next")
	if !a.olio.open {
		click("工作台外观")
	}
	click("原主题")
	shot("classic")
	if !a.olio.original || !a.sidebarShown {
		t.Fatal("original")
	}
	click("工作台外观")
	click("暮景")
	if a.olio.original {
		t.Fatal("toggle")
	}
	a.sidebarShown = true
	shot("sidebar")
	sw := ui.NewTester(a.SettingsView, 1120, 780)
	for i := 0; i < 6; i++ {
		sw.Frame()
		sw.Advance(80000000)
	}
	for _, n := range []string{"preferences-closed", "preferences"} {
		file, err := os.Create(os.Getenv("SHOTS") + "/" + n + ".png")
		if err != nil {
			t.Fatal(err)
		}
		png.Encode(file, sw.Image())
		file.Close()
		if err := sw.Click("设置侧栏"); err != nil {
			t.Fatal(err)
		}
		sw.Frame()
	}
}
