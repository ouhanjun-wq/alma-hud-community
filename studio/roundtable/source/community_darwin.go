package main

import (
	"crypto/sha256"
	"fmt"
	"net"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"syscall"
)

// The macOS socket name limit applies to UTF-8 bytes. A deep profile
// must keep the same database and must never share the everyday client’s daemon.
func communitySocket(home, exe string) (string, error) {
	tag := sha256.Sum256([]byte(home + "\x00" + exe))
	leaf := fmt.Sprintf("alma-hud-%d-%x", os.Geteuid(), tag[:10])
	for _, root := range []string{filepath.Join(home, "Library", "Caches"), "/private/tmp"} {
		dir := filepath.Join(root, leaf)
		fn := filepath.Join(dir, "use.sock")
		if !filepath.IsAbs(fn) || len(fn) >= 104 {
			continue
		}
		if err := os.MkdirAll(dir, 0700); err != nil {
			continue
		}
		st, err := os.Lstat(dir)
		if err != nil || !st.IsDir() || st.Mode().Perm() != 0700 {
			continue
		}
		who, ok := st.Sys().(*syscall.Stat_t)
		if !ok || int(who.Uid) != os.Geteuid() {
			continue
		}
		return fn, nil
	}
	return "", fmt.Errorf("cannot establish a private communication directory")
}

func initCommunity() error {
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	res := filepath.Join(filepath.Dir(exe), "..", "Resources")
	home, err := os.UserHomeDir()
	if err != nil {
		return err
	}
	base := filepath.Join(home, "Library", "Application Support", "Alma HUD Community 2.1")
	profile := filepath.Join(base, "profile")
	if err = os.MkdirAll(profile, 0700); err != nil {
		return err
	}
	app := filepath.Join(res, "alma-server")
	py := filepath.Join(res, "python", "bin", "python3")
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
	socket, err := communitySocket(home, exe)
	if err != nil {
		return err
	}
	env := map[string]string{
		"ALMA_COMMUNITY_CU_SOCKET": socket,
		"HOME":                     profile, "ALMA_DATA_DIR": filepath.Join(profile, "Library", "Application Support", "alma"), "ALMA_APP_PATH": app,
		"ALMA_RESOURCES_PATH": filepath.Join(app, "resources"), "ALMA_FA6_NO_FIXPATH": "1", "ALMA_FA6_NO_CLI": "1",
		"ALMA_PLUGINS_DIR": filepath.Join(res, "plugins"), "HUD_RESOURCES_DIR": filepath.Join(res, "plugins", "hud-suite", "bridge", "vendor_hudchat"),
		"ALMA_HUD_PYTHON": py, "ALMA_PORT": strconv.Itoa(port), "ALMA_API_URL": fmt.Sprintf("http://127.0.0.1:%d", port),
		"ALMA_HUD_NATIVE_INTAKE": "1", "ALMA_HUD_COMMUNITY": "1", "ALMA_GO_SERVER": "1", "PATH": filepath.Join(app, "bin") + ":" + filepath.Dir(py) + ":/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin:/usr/local/bin",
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
		if output, e := c.CombinedOutput(); e != nil {
			return fmt.Errorf("initialize workspace: %v %s", e, output)
		}
	}
	return nil
}
