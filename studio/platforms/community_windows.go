package main

import (
	"bufio"
	"fmt"
	"github.com/egoist/mygo"
	"net"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"syscall"
)

func initCommunity() error {
	if len(os.Args) == 2 && (os.Args[1] == "--hud-index" || os.Args[1] == "--hud-reader") {
		auxWindow(os.Args[1])
		os.Exit(0)
	}
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	res := filepath.Dir(exe)
	home, err := os.UserCacheDir()
	if err != nil {
		return err
	}
	base := filepath.Join(home, "AlmaHUDCommunity")
	profile := filepath.Join(base, "profile")
	if err = os.MkdirAll(profile, 0700); err != nil {
		return err
	}
	app := filepath.Join(res, "alma-server")
	py := filepath.Join(res, "python", "python.exe")
	portFile := filepath.Join(base, "service-port")
	raw, _ := os.ReadFile(portFile)
	port, _ := strconv.Atoi(strings.TrimSpace(string(raw)))
	if port < 1024 || port > 65535 {
		sock, e := net.Listen("tcp4", "127.0.0.1:0")
		if e != nil {
			return e
		}
		port = sock.Addr().(*net.TCPAddr).Port
		sock.Close()
		if e = os.WriteFile(portFile, []byte(strconv.Itoa(port)), 0600); e != nil {
			return e
		}
	}
	for _, k := range []string{"ALMA_SERVER_CMD", "NODE_OPTIONS", "NODE_PATH", "PYTHONPATH", "PYTHONHOME", "ALMA_WEB_DIR", "ALMA_DAEMON"} {
		os.Unsetenv(k)
	}
	env := map[string]string{
		"USERPROFILE": profile, "APPDATA": filepath.Join(profile, "AppData", "Roaming"), "LOCALAPPDATA": filepath.Join(profile, "AppData", "Local"), "PYTHONUTF8": "1",
		"HOME": profile, "ALMA_DATA_DIR": filepath.Join(profile, "Library", "Application Support", "alma"), "ALMA_APP_PATH": app,
		"ALMA_RESOURCES_PATH": filepath.Join(app, "resources"), "ALMA_FA6_NO_FIXPATH": "1", "ALMA_FA6_NO_CLI": "1",
		"ALMA_PLUGINS_DIR": filepath.Join(res, "plugins"), "HUD_RESOURCES_DIR": filepath.Join(res, "plugins", "hud-suite", "bridge", "vendor_hudchat"),
		"ALMA_HUD_PYTHON": py, "ALMA_PORT": strconv.Itoa(port), "ALMA_API_URL": fmt.Sprintf("http://127.0.0.1:%d", port),
		"ALMA_HUD_NATIVE_INTAKE": "1", "ALMA_HUD_COMMUNITY": "1", "ALMA_GO_SERVER": "0", "PATH": filepath.Join(app, "runtime") + ";" + filepath.Dir(py) + ";" + os.Getenv("PATH"),
	}
	for _, dir := range []string{env["APPDATA"], env["LOCALAPPDATA"]} {
		if e := os.MkdirAll(dir, 0700); e != nil {
			return e
		}
	}
	for k, v := range env {
		if err = os.Setenv(k, v); err != nil {
			return err
		}
	}
	if err = os.MkdirAll(filepath.Join(profile, ".config", "alma"), 0700); err != nil {
		return err
	}
	if _, e := os.Stat(filepath.Join(env["ALMA_DATA_DIR"], "legion")); os.IsNotExist(e) {
		c := exec.Command(py, "-IB", filepath.Join(res, "team_templates.py"), base, profile)
		c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
		if output, e := c.CombinedOutput(); e != nil {
			return fmt.Errorf("initialize workspace: %v %s", e, output)
		}
	}
	return nil
}

// The server sends only a loopback URL over a private pipe. Never put its token
// in a shortcut, a command line, or a browser history entry.
func auxWindow(mode string) {
	in := bufio.NewScanner(os.Stdin)
	if !in.Scan() {
		return
	}
	raw := in.Text()
	u, err := url.Parse(raw)
	if err != nil || u.Scheme != "http" || u.Hostname() != "127.0.0.1" || u.Port() == "" || u.User != nil || u.Path != "/hudchat/" || u.Query().Get("token") == "" {
		return
	}
	title, width, height := "HUD 迷你会话", 520, 640
	if mode == "--hud-index" {
		title, width, height = "HUD 会话索引", 920, 720
	}
	mygo.App.WhenReady(func() {
		win := mygo.NewWindow(mygo.WindowOptions{Title: title, Width: width, Height: height, MinWidth: 360, MinHeight: 340})
		win.OnClosed(func() { mygo.App.Quit() })
		if win.Page().LoadURL(raw) != nil {
			mygo.App.Quit()
			return
		}
		win.Show()
		go func() {
			for in.Scan() {
				if in.Text() == "show" {
					mygo.RunOnMain(func() { win.Show(); win.Focus() })
				}
			}
			mygo.RunOnMain(func() { mygo.App.Quit() })
		}()
	})
	_ = mygo.App.Run()
}
