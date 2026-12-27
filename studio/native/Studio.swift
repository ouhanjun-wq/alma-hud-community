import Cocoa
import WebKit

final class Studio: NSObject, NSApplicationDelegate, WKUIDelegate, WKNavigationDelegate, WKDownloadDelegate {
    private var window: NSWindow!
    private var view: WKWebView!
    func applicationDidFinishLaunching(_ note:Notification){
        let menu = NSMenu()
        NSApp.mainMenu = menu
        func add(_ title:String,_ actions:[(String,Selector,String)]){
            let sub=NSMenu(title:title)
            let item=NSMenuItem();item.submenu=sub;menu.addItem(item)
            for action in actions{sub.addItem(withTitle:action.0,action:action.1,keyEquivalent:action.2)}
        }
        add("Alma Studio",[("退出 Alma Studio",#selector(NSApplication.terminate(_:)),"q")])
        add("编辑",[("撤销",Selector(("undo:")),"z"),("剪切",#selector(NSText.cut(_:)),"x"),("复制",#selector(NSText.copy(_:)),"c"),("粘贴",#selector(NSText.paste(_:)),"v"),("全选",#selector(NSText.selectAll(_:)),"a")])
        add("窗口",[("最小化",#selector(NSWindow.performMiniaturize(_:)),"m"),("关闭",#selector(NSWindow.performClose(_:)),"w")])
        guard let resource=Bundle.main.url(forResource:"Alma-Studio",withExtension:"html") else {NSApp.terminate(nil);return}
        let cfg=WKWebViewConfiguration()
        view=WKWebView(frame:.zero,configuration:cfg);view.uiDelegate=self;view.navigationDelegate=self
        let area=NSScreen.main?.visibleFrame.size ?? NSSize(width:1300,height:900)
        window=NSWindow(contentRect:NSRect(x:0,y:0,width:min(1280,area.width*0.9),height:min(840,area.height*0.9)),styleMask:[.titled,.closable,.miniaturizable,.resizable],backing:.buffered,defer:false)
        window.title="Alma Studio · 2.0";window.minSize=NSSize(width:360,height:480);window.center()
        window.contentView=view;window.isReleasedWhenClosed=false
        view.loadFileURL(resource,allowingReadAccessTo:resource)
        window.makeKeyAndOrderFront(nil)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool { true }
    func webView(_ webView:WKWebView,runOpenPanelWith parameters:WKOpenPanelParameters,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping ([URL]?)->Void){
        guard frame.isMainFrame else {completionHandler(nil);return}
        let p=NSOpenPanel();p.allowsMultipleSelection=parameters.allowsMultipleSelection;p.canChooseDirectories=false
        p.beginSheetModal(for:window){completionHandler($0 == .OK ? p.urls:nil)}
    }
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void){
        guard let u=action.request.url else {decisionHandler(.cancel);return}
        if action.shouldPerformDownload && action.sourceFrame.isMainFrame && u.scheme=="blob"{decisionHandler(.download);return}
        if u.scheme=="https" && u.host=="claude.ai" && action.navigationType == .linkActivated {NSWorkspace.shared.open(u);decisionHandler(.cancel);return}
        if u.scheme=="about" || u.standardizedFileURL==Bundle.main.url(forResource:"Alma-Studio",withExtension:"html")?.standardizedFileURL{decisionHandler(.allow)}else{decisionHandler(.cancel)}
    }
    func webView(_ webView:WKWebView,navigationAction:WKNavigationAction,didBecome download:WKDownload){download.delegate=self}
    func download(_ download:WKDownload,decideDestinationUsing response:URLResponse,suggestedFilename:String,completionHandler:@escaping(URL?)->Void){
        let p=NSSavePanel();p.nameFieldStringValue="Alma-Studio.json";p.beginSheetModal(for:window){completionHandler($0 == .OK ? p.url:nil)}
    }
}
let app=NSApplication.shared
let delegate=Studio()
app.delegate=delegate
app.setActivationPolicy(.regular)
app.run()
