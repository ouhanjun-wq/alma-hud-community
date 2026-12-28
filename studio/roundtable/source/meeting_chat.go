package app

import (
	"bytes"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"github.com/egoist/mygo/ui"
	"github.com/yetone/alma/desktop-native/internal/hud"
	"github.com/yetone/alma/desktop-native/internal/theme"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"time"
)

var meetingRoomID = regexp.MustCompile("^task:[0-9a-f]{18}$")
var meetingVersion = regexp.MustCompile("^[0-9a-f]{20}$")

type roomBallot struct {
	Version    string
	Supplement bool
	Received   int
	Expected   int
	Stale      bool
	Missing    int

	Room     string
	ID       string
	State    string
	Stage    string
	Question string
	Options  []string
	Choice   string
}
type roomBallotUI struct {
	Key      string
	V        roomBallot
	Next     time.Time
	Pending  bool
	Fail     bool
	Voting   bool
	Expanded bool
}

func readRoomBallot(key string) (v roomBallot) {
	home, _ := os.UserHomeDir()
	dir := filepath.Join(home, ".config", "alma", "hud-roundtables")
	b, e := os.ReadFile(filepath.Join(dir, fmt.Sprintf("source-%x.json", sha256.Sum256([]byte(key)))))
	var ptr struct{ Room string }
	if e != nil || json.Unmarshal(b, &ptr) != nil || !meetingRoomID.MatchString(ptr.Room) {
		return
	}
	b, e = os.ReadFile(filepath.Join(dir, ptr.Room[5:]+".ballot.json"))
	if e != nil || len(b) > 16384 || json.Unmarshal(b, &v) != nil || v.Room != ptr.Room || len(v.Options) > 4 || (len(v.Options) > 0 && !meetingVersion.MatchString(v.Version)) {
		return roomBallot{}
	}
	return
}
func castRoomVote(v roomBallot, i int) bool {
	if !meetingRoomID.MatchString(v.Room) || !meetingVersion.MatchString(v.Version) || v.Stale || i < 0 || i >= len(v.Options) || v.Choice != "" || v.Question == "" {
		return false
	}
	ep, _ := hud.NewManager().Discover()
	if ep == nil || ep.Port < 1 || ep.Token == "" {
		return false
	}
	raw, _ := json.Marshal(map[string]any{"room": v.Room, "id": v.ID, "version": v.Version, "op": "vote", "index": i, "confirm": true})
	req, _ := http.NewRequest("POST", fmt.Sprintf("http://127.0.0.1:%d/api/roundtable", ep.Port), bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+ep.Token)
	client := http.Client{Timeout: 5 * time.Second, Transport: &http.Transport{DisableKeepAlives: true}, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	res, err := client.Do(req)
	if err != nil {
		return false
	}
	defer res.Body.Close()
	var r struct{ OK bool }
	return res.StatusCode == 200 && json.NewDecoder(res.Body).Decode(&r) == nil && r.OK
}
func (a *App) meetingQuestion(c *ui.Context, p *theme.Palette, key string) {
	if key == "" || a.rc.parent != nil || a.qwQuickChat() || a.cmpIncognito(key) || !a.cmpCommitLocalHost() {
		return
	}
	st := &a.chatMeeting
	if st.Key != key {
		*st = roomBallotUI{Key: key}
	}
	if !st.Voting && !st.Pending && !c.Now().Before(st.Next) {
		st.Next = c.Now().Add(time.Second)
		st.Pending = true
		go func() {
			v := readRoomBallot(key)
			a.update(func() {
				if st.Key == key {
					if st.V.ID != v.ID || st.V.Version != v.Version {
						st.Expanded = false
						st.Fail = false
					}
					if !st.Voting {
						st.V = v
					}
					st.Pending = false
				}
			})
		}()
	}
	v := st.V
	if v.Room == "" {
		return
	}
	if v.Choice == "" && !v.Stale && (v.Question != "" || v.State == "讨论中" || v.State == "准备中") {
		c.After(1100 * time.Millisecond)
	}
	a.drawChatBallot(c, p, key, st)
}
func meetingLine(v roomBallot) string {
	parts := []string{v.Stage}
	if v.Expected > 0 && v.Received >= 0 && v.Received <= v.Expected {
		parts = append(parts, fmt.Sprintf("首稿 %d/%d", v.Received, v.Expected))
	}
	if v.Missing > 0 {
		parts = append(parts, fmt.Sprintf("%d 份待核", v.Missing))
	}
	if v.Stale {
		parts = append(parts, "依据变更，需复核")
	} else if v.State != "" && v.State != v.Stage && !(v.Stage == "请你拍板" && v.State == "待你决定") {
		parts = append(parts, v.State)
	}
	if v.Supplement {
		parts = append(parts, "有新补充")
	}
	return strings.Join(parts, "  ·  ")
}
func (a *App) drawChatBallot(c *ui.Context, p *theme.Palette, key string, st *roomBallotUI) {
	v := st.V
	ui.Column(c.Key("meeting-choice")).FillWidth().MinWidth(0).Gap(5).Radius(14).Padding(10, 13).Background(p.Primary.Alpha(.055)).Children(func() {
		caption := meetingLine(v)
		if st.Fail {
			caption = "问题已更新或未收到确认，请核对当前选择"
		}
		if st.Voting {
			caption = "正在核对你的选择…"
		}
		if v.Choice != "" {
			h := ui.ButtonBase(c.Key("show-meeting-choice")).Label("查看本轮选择").KeepFocus().FillWidth().Padding(2)
			if st.Expanded {
				caption += "　收起"
			} else {
				caption += "　查看"
			}
			h.Children(func() { ui.Text(c, caption).FontSize(12).LineHeight(1.45).TextColor(p.MutedForeground).FillWidth() })
			if h.Clicked() {
				st.Expanded = !st.Expanded
			}
			if st.Expanded {
				ui.Scroll(c.Key("choice-text")).MaxHeight(124).Children(func() { ui.Text(c, v.Choice).FontSize(13).LineHeight(1.52).TextColor(p.Foreground).FillWidth() })
			}
			return
		}
		ui.Row(c.Key("meeting-caption")).Gap(6).AlignItems(ui.Center).FillWidth().Children(func() {
			phase := qQuestion
			if v.State == "讨论中" && !v.Stale {
				phase = qTeam
			}
			quadMark(c, 18, c.Now(), phase).Label(quadLabels[phase])
			ui.Text(c, caption).FontSize(11.5).LineHeight(1.4).TextColor(p.MutedForeground).Grow(1).MinWidth(0)
		})
		if v.Question == "" || v.Stale {
			return
		}
		ui.Scroll(c.Key("meeting-ballot-" + v.ID + v.Version)).MaxHeight(212).FillWidth().Children(func() {
			ui.Column(c).Gap(6).FillWidth().MinWidth(0).Children(func() {
				ui.Text(c, v.Question).FontSize(14).FontWeight(600).LineHeight(1.45).TextColor(p.Foreground).FillWidth()
				for i, opt := range v.Options {
					if i > 3 {
						break
					}
					b := ui.ButtonBase(c.Key(fmt.Sprint("meeting-option-", i))).KeepFocus().Label(opt).FillWidth().Padding(7, 11).Radius(10).Background(p.Background)
					b.Children(func() { ui.Text(c, opt).FillWidth().MinWidth(0).FontSize(13).LineHeight(1.5).TextColor(p.Foreground) })
					if b.Clicked() && !st.Voting {
						st.Voting = true
						go func(j int) {
							ok := castRoomVote(v, j)
							fresh := readRoomBallot(key)
							a.update(func() {
								if st.Key == key {
									st.Fail = !ok
									st.Voting = false
									if fresh.Room != "" {
										st.V = fresh
									}
									st.Next = time.Time{}
								}
							})
						}(i)
					}
				}
			})
		})
	})
}
