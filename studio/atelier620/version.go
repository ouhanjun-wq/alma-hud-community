package main

import (
	"github.com/tc-hib/winres"
	"github.com/tc-hib/winres/version"
	"os"
)

func check(e error) {
	if e != nil {
		panic(e)
	}
}
func main() {
	in, e := os.Open(os.Args[1])
	check(e)
	defer in.Close()
	rs, e := winres.LoadFromEXE(in)
	check(e)
	var v version.Info
	v.SetFileVersion("6.2.3.6230")
	v.SetProductVersion("6.2.3.6230")
	for k, val := range map[string]string{version.ProductName: "Alma HUD Community", version.FileDescription: "Alma HUD Community", version.OriginalFilename: "Alma.exe", version.ProductVersion: "6.2.3", version.FileVersion: "6.2.3.6230"} {
		check(v.Set(version.LangDefault, k, val))
	}
	rs.SetVersionInfo(v)
	out, e := os.Create(os.Args[2])
	check(e)
	defer out.Close()
	_, e = in.Seek(0, 0)
	check(e)
	check(rs.WriteToEXE(out, in, winres.WithAuthenticode(winres.RemoveSignature), winres.ForceCheckSum()))
}
