package app
import("testing";"net/http";"io";"strings";"os";"path/filepath")
type hudRT func(*http.Request)(*http.Response,error)
func(f hudRT) RoundTrip(r *http.Request)(*http.Response,error){return f(r)}
func TestHUD4Sync(t *testing.T){
 for _,test:=range []string{"same","new","malformed","rate-limit","diverged","invalid-diff"}{
 t.Run(test,func(t *testing.T){
 dir:=t.TempDir();sha:=strings.Repeat("a",40)
 client:=&http.Client{Transport:hudRT(func(req *http.Request)(*http.Response,error){
 if req.URL.Host!="api.github.com"||!strings.HasPrefix(req.URL.Path,"/repos/yetone/alma/")||req.Header.Get("Authorization")!=""{t.Fatal("unexpected target")}
 status:=200
 if test=="same"{sha=hudBaseline}
 body:="{\"sha\":\""+sha+"\"}"
 if test=="malformed"{body="{}"}
 if test=="rate-limit"{status=403}
 if strings.Contains(req.URL.Path,"compare/"){
 body=`{"status":"ahead","ahead_by":2}`
 if test=="diverged"{body=`{"status":"diverged"}`}
 if req.Header.Get("Accept")=="application/vnd.github.diff"{body="diff --git a/a b/a\n";if test=="invalid-diff"{body="<html>"}}}
 return &http.Response{StatusCode:status,Body:io.NopCloser(strings.NewReader(body))},nil
 })}
 got,e:=hudSyncUpstream(client,func()(string,error){return dir,nil})
 _,err:=os.Stat(filepath.Join(dir,"Alma-HUD","Updates",hudBaseline+"..."+sha,"compare.json"))
 if (test=="new")!=(err==nil)||((test=="same"||test=="new"||test=="diverged")!=(e==nil)){t.Fatal(got,e,err)}
 })
 }
}
