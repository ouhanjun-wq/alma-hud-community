//go:build windows

// Package main installs the embedded offline workbook into the current user's
// local data folder. It needs neither elevation nor a network connection.
//
package main

import (
	"crypto/sha256"
	_ "embed"
	"fmt"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"unsafe"
)

//go:embed Alma-Studio.html
var payload []byte

func open() error {
	root := os.Getenv("LOCALAPPDATA")
	if root == "" || !filepath.IsAbs(root) {
		return fmt.Errorf("Cannot locate Local App Data")
	}
	dir := filepath.Join(root, "Alma Studio Community", "2.0")
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	file := filepath.Join(dir, fmt.Sprintf("Studio-%x.html", sha256.Sum256(payload)))
	if prior, err := os.ReadFile(file); err != nil || sha256.Sum256(prior) != sha256.Sum256(payload) {
		tmp, err := os.CreateTemp(dir, "*.tmp")
		if err != nil {
			return err
		}
		defer os.Remove(tmp.Name())
		if _, err = tmp.Write(payload); err != nil {
			tmp.Close()
			return err
		}
		if err = tmp.Close(); err != nil {
			return err
		}
		if err = os.Rename(tmp.Name(), file); err != nil {
			return err
		}
	}
	if len(os.Args) > 1 && os.Args[1] == "--verify" {
		return nil
	}
	uri := (&url.URL{Scheme: "file", Path: "/" + filepath.ToSlash(file)}).String()
	for _, key := range []string{"ProgramFiles(x86)", "ProgramFiles"} {
		base := os.Getenv(key)
		if !filepath.IsAbs(base) {
			continue
		}
		exe := filepath.Join(base, "Microsoft", "Edge", "Application", "msedge.exe")
		if _, err := os.Stat(exe); err == nil {
			return exec.Command(exe, "--app="+uri).Start()
		}
	}
	shell := syscall.NewLazyDLL("shell32.dll").NewProc("ShellExecuteW")
	path, err := syscall.UTF16PtrFromString(file)
	if err != nil {
		return err
	}
	rc, _, _ := shell.Call(0, 0, uintptr(unsafe.Pointer(path)), 0, 0, 1)
	if rc <= 32 {
		return fmt.Errorf("Open the included HTML with a recent browser")
	}
	return nil
}
func main() {
	if err := open(); err != nil {
		msg, _ := syscall.UTF16PtrFromString(strings.ReplaceAll(err.Error(), "\x00", ""))
		title, _ := syscall.UTF16PtrFromString("Alma Studio")
		syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(msg)), uintptr(unsafe.Pointer(title)), 16)
		os.Exit(1)
	}
}
