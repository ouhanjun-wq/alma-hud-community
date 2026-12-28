//go:build darwin

package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestCommunitySocket(t *testing.T) {
	home := filepath.Join(t.TempDir(), strings.Repeat("很长的资料目录", 10))
	a, err := communitySocket(home, "/Applications/A.app")
	if err != nil {
		t.Fatal(err)
	}
	defer os.Remove(filepath.Dir(a))
	b, err := communitySocket(home, "/Applications/B.app")
	if err != nil {
		t.Fatal(err)
	}
	defer os.Remove(filepath.Dir(b))
	again, err := communitySocket(home, "/Applications/A.app")
	if err != nil || a == b || a != again || len(a) >= 104 || !filepath.IsAbs(a) {
		t.Fatalf("inconsistent endpoints")
	}
	if st, err := os.Lstat(filepath.Dir(a)); err != nil || !st.IsDir() || st.Mode().Perm() != 0700 {
		t.Fatal("bad folder")
	}
}
