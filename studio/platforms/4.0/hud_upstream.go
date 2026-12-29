package app

import (
	"encoding/json"
	"fmt"
	"github.com/egoist/mygo/ui"
	"github.com/yetone/alma/desktop-native/internal/theme"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"time"
)

const hudBaseline = "b4ce070aae1bc185bdd2274d4d975828ed06f9cc"

var hudSourceStatus = "Alma 0.4.3183 · 已合入 b4ce070a"
var hudChecking bool

func (a *App) hudUpstreamRow(c *ui.Context, p *theme.Palette) {
	sRow(c.Key("hud-source"), p, "原作者更新 · yetone/alma", hudSourceStatus, func() {
		title := "刷新"
		if hudChecking {
			title = "同步中…"
		}
		if sButton(c, p, btnOutline, title, hudChecking).Clicked() && !hudChecking {
			hudChecking = true
			go func() {
				label, e := hudSyncUpstream(&http.Client{Timeout: 45 * time.Second, CheckRedirect: func(req *http.Request, via []*http.Request) error { return http.ErrUseLastResponse }}, os.UserConfigDir)
				if e != nil {
					label = "同步未完成 · 保留现有版本，稍后重试"
				}
				a.onUI(func() {
					hudChecking = false
					hudSourceStatus = label + " · " + time.Now().Format("15:04")
					a.redrawAll()
				})
			}()
		}
	})
}
func hudSyncUpstream(client *http.Client, dir func() (string, error)) (string, error) {
	get := func(route, accept string, limit int64) ([]byte, error) {
		req, e := http.NewRequest("GET", "https://api.github.com/repos/yetone/alma/"+route, nil)
		if e != nil {
			return nil, e
		}
		req.Header.Set("Accept", accept)
		req.Header.Set("Cache-Control", "no-cache")
		req.Header.Set("User-Agent", "Alma-HUD-4")
		res, e := client.Do(req)
		if e != nil {
			return nil, e
		}
		defer res.Body.Close()
		if res.StatusCode != 200 {
			return nil, fmt.Errorf("github %d", res.StatusCode)
		}
		b, e := io.ReadAll(io.LimitReader(res.Body, limit+1))
		if e != nil || int64(len(b)) > limit || len(b) == 0 {
			return nil, fmt.Errorf("invalid response")
		}
		return b, nil
	}
	b, e := get("commits/HEAD", "application/vnd.github+json", 12<<20)
	if e != nil {
		return "", e
	}
	var head struct{ SHA string }
	if json.Unmarshal(b, &head) != nil || !regexp.MustCompile("^[a-f0-9]{40}$").MatchString(head.SHA) {
		return "", fmt.Errorf("invalid revision")
	}
	if head.SHA == hudBaseline {
		return "已是最新 · " + head.SHA[:8], nil
	}
	ref := hudBaseline + "..." + head.SHA
	meta, e := get("compare/"+ref+"?per_page=1", "application/vnd.github+json", 16<<20)
	if e != nil {
		return "", e
	}
	var cmp struct {
		Status string
		Ahead  int `json:"ahead_by"`
	}
	if json.Unmarshal(meta, &cmp) != nil || cmp.Status != "ahead" || cmp.Ahead < 1 {
		return "上游分支已变化，请先核对", nil
	}
	patch, e := get("compare/"+ref, "application/vnd.github.diff", 48<<20)
	if e != nil || !strings.HasPrefix(string(patch), "diff --git ") {
		return "", fmt.Errorf("diff unavailable")
	}
	root, e := dir()
	if e != nil {
		return "", e
	}
	folder := filepath.Join(root, "Alma-HUD", "Updates", ref)
	if e = os.MkdirAll(folder, 0700); e != nil {
		return "", e
	}
	for _, f := range []struct {
		name string
		data []byte
	}{{"changes.diff", patch}, {"compare.json", meta}} {
		tmp, e := os.CreateTemp(folder, ".sync-")
		if e != nil {
			return "", e
		}
		defer os.Remove(tmp.Name())
		_, e = tmp.Write(f.data)
		err := tmp.Close()
		if e != nil {
			return "", e
		}
		if err != nil {
			return "", err
		}
		if e = os.Rename(tmp.Name(), filepath.Join(folder, f.name)); e != nil {
			return "", e
		}
	}
	return fmt.Sprintf("已同步 %d 次提交 · %s 待合并验证", cmp.Ahead, head.SHA[:8]), nil
}
