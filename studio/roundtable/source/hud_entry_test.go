package app

import "testing"

func TestMeetingNativeEntry(t *testing.T) {
	for _, text := range []string{"开个会", "开个会，谁先做哪件事", "开个五方会谈，比较两个方案？", "设计页面", "怎么开会？"} {
		if !allowHUDCommit(text, text, 0, false) {
			t.Fatalf("native dropped eligible text: %s", text)
		}
		if allowHUDCommit(text, text, 1, false) || allowHUDCommit(text, text, 0, true) || allowHUDCommit(text, text+" additional text", 0, false) || allowHUDCommit("", text, 0, false) {
			t.Fatal("private, transformed or attached content passed")
		}
	}
}
