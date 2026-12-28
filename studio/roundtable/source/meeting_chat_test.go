package app

import (
	"fmt"
	"github.com/egoist/mygo/ui"
	"image/png"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestMeetingChatChoices(t *testing.T) {
	a, _ := liveApp()
	question := "哪种呈现方式最适合下一次复盘？"
	a1 := "A · 优先保留原文与意见差异，先做逐项对照，再用时间线标出修订。"
	a2 := "B · 将相互矛盾的建议放到第一屏，可展开查看证据和每位成员的原文。"
	v := roomBallot{Room: "task:0123456789abcdef00", Version: "12345678123456781234", ID: "only-local-test", State: "待你决定", Stage: "请你拍板", Question: question, Options: []string{a1, a2, "都不选，继续讨论"}, Received: 4, Expected: 5, Missing: 1}
	for _, w := range []int{324, 390, 714, 1120} {
		for _, dark := range []bool{false, true} {
			st := roomBallotUI{Key: "demo", V: v}
			tt := ui.NewTester(func(c *ui.Context) {
				pl := a.palette(c)
				ui.Column(c).Fill().Padding(16).Gap(12).Background(pl.Background).Children(func() {
					a.drawChatBallot(c, pl, "demo", &st)
					ui.Text(c, "继续输入…").FontSize(13).TextColor(pl.MutedForeground)
				})
			}, w, 346)
			tt.SetDark(dark)
			for i := 0; i < 4; i++ {
				tt.Advance(32 * time.Millisecond)
				tt.Frame()
			}
			if !tt.HasText(question) || !tt.HasText(a1) || !tt.HasText(a2) {
				t.Fatalf("missing label at %d, %v", w, tt.Texts())
			}
			for _, label := range []string{question, a1, a2, "继续输入…"} {
				box, ok := tt.Find(label)
				if !ok || box.W < 30 || box.X+box.W > float32(w) || box.X < 0 || box.H < 12 {
					t.Errorf("%d %s %v", w, label, box)
				}
			}
			if dest := os.Getenv("HUD_TEST_SHOTS"); dest != "" {
				f, err := os.Create(filepath.Join(dest, fmt.Sprintf("vote-%d-%v.png", w, dark)))
				if err != nil {
					t.Fatal(err)
				}
				if err = png.Encode(f, tt.Image()); err != nil {
					t.Fatal(err)
				}
				f.Close()
			}
		}
	}
	v.Stale = true
	if castRoomVote(v, 1) || !strings.Contains(meetingLine(v), "需复核") {
		t.Fatal("stale voting allowed")
	}
	v.Stale = false
	v.Version = ""
	if castRoomVote(v, 1) {
		t.Fatal("unversioned voting allowed")
	}
}
