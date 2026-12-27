import AppKit
import WebKit
let app=NSApplication.shared
final class Host:NSObject,NSApplicationDelegate,WKNavigationDelegate,NSWindowDelegate{
 var win:NSWindow!
 var web:WKWebView!
 var port:Int!
 func applicationDidFinishLaunching(_ notification:Notification){
 guard let line=readLine(),let url=URL(string:line),url.scheme=="http",url.host=="127.0.0.1",let n=url.port else{exit(2)}
 port=n
 let config=WKWebViewConfiguration()
 config.websiteDataStore = .nonPersistent()
 web=WKWebView(frame:.zero,configuration:config)
 web.navigationDelegate=self
 win=NSWindow(contentRect:NSRect(x:0,y:0,width:710,height:770),styleMask:[.titled,.closable,.resizable,.miniaturizable],backing:.buffered,defer:false)
 win.title="Alma · 群聊索引"
 win.minSize=NSSize(width:390,height:490);win.center()
 win.isReleasedWhenClosed=false;win.delegate=self;win.contentView=web
 win.orderFront(nil)
 web.load(URLRequest(url:url))
 DispatchQueue.global().async {
  while let op=readLine(){if op=="show"{DispatchQueue.main.async{if self.win.isMiniaturized{self.win.deminiaturize(nil)};self.win.orderFront(nil)}}}
  DispatchQueue.main.async{app.terminate(nil)}
 }
 }
 func windowWillClose(_ notification:Notification){app.terminate(nil)}
 func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping (WKNavigationActionPolicy)->Void){
 let u=action.request.url
 decisionHandler(u?.scheme=="http" && u?.host=="127.0.0.1" && u?.port==port ? .allow:.cancel)
 }
}
let host=Host()
app.setActivationPolicy(.accessory)
app.delegate=host
app.run()
