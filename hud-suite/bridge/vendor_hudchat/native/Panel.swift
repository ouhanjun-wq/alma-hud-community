import AppKit
import WebKit
import IOKit.ps

enum CardSize:Int,CaseIterable {
    case compact,medium,large
    var label:String {["小号","中号","大号"][rawValue]}
    var size:NSSize { [NSSize(width:488,height:344), NSSize(width:604,height:440),NSSize(width:716,height:516)][rawValue] }
}
final class Web:WKWebView {
    override func acceptsFirstMouse(for event:NSEvent?)->Bool { true }
}
final class Panel:NSPanel {
    weak var desk:Mini?
    override var canBecomeKey:Bool { true }
    override var canBecomeMain:Bool { false }
    override func sendEvent(_ ev:NSEvent){
        guard let desk else{return super.sendEvent(ev)}
        let p=ev.locationInWindow,w=frame.width
        if ev.type == .rightMouseDown || (ev.type == .leftMouseDown && ev.modifierFlags.contains(.control)){
            desk.menu(ev);return
        }
        if ev.type == .magnify {
            desk.zoom(desk.font+ev.magnification*15);return
        }
        if ev.type == .smartMagnify {desk.zoom(desk.font>15 ? 14:17);return}
        if ev.type == .leftMouseDown && p.y>frame.height-41 && !desk.covered {
            let side:CGFloat=desk.collapsed ? 0:(w<560 ? 142:172)
            if p.x<side-36 || (p.x>side+39 && p.x<w-(w<560 ? 146:180)) {
                if ev.clickCount==2 {desk.toggleSize();return}
                performDrag(with:ev)
                DispatchQueue.main.async {desk.settle()}
                return
            }
        }
        if ev.type == .keyDown && ev.modifierFlags.contains(.command){
            switch ev.charactersIgnoringModifiers {
            case "=", "+":desk.zoom(desk.font+1);return
            case "-":desk.zoom(desk.font-1);return
            case "0":desk.zoom(14);return
            case "c": firstResponder?.tryToPerform(NSSelectorFromString("copy:"),with:nil);return
            case "a":desk.web.selectAll(nil);return
            case "v":firstResponder?.tryToPerform(NSSelectorFromString("paste:"),with:nil);return
            default:break
            }
        }
        super.sendEvent(ev)
    }
}

@MainActor final class Mini:NSObject,NSApplicationDelegate,WKScriptMessageHandler,WKNavigationDelegate {
    let defaults=UserDefaults.standard
    let palette=ChatPalette()
    let root=Bundle.main.resourceURL!
    let test=CommandLine.arguments.contains("--check")
    let window=Panel(contentRect:.zero,styleMask:[.borderless,.nonactivatingPanel],backing:.buffered,defer:false)
    var web:Web!
    var size=CardSize.medium
    var covered=false,collapsed=false,resting=false
    var theme=0,serial=0
    var files=Set<String>()
    var font:Double=14
    let roomUpdates=LiveUpdates()
    var powerSource:CFRunLoopSource?
    var motionAllowed:Bool {defaults.object(forKey:"motionOnAC") as? Bool ?? true}
    @objc func adjustPower(){
        var ac=false
        if let info=IOPSCopyPowerSourcesInfo()?.takeRetainedValue(),
           let s=IOPSGetProvidingPowerSourceType(info)?.takeUnretainedValue(){ac=(s as String)==kIOPSACPowerValue}
        let live=motionAllowed && ac && !covered && !resting
        let motion=live && !NSWorkspace.shared.accessibilityDisplayShouldReduceMotion
        let glass=live && !NSWorkspace.shared.accessibilityDisplayShouldReduceTransparency
        web?.callAsyncJavaScript("window.setMiniPower?.({motion,glass})",arguments:["motion":motion,"glass":glass],in:nil,in:.page,completionHandler:nil)
    }
    @objc func toggleMotion(){
        if !test{defaults.set(!motionAllowed,forKey:"motionOnAC")};adjustPower()
    }
    @objc func visibleRoom(){
        if window.occlusionState.contains(.visible){roomUpdates.poke()}
    }
    var lastStamp="",pin=""
    var lastTime=Date.distantPast
    var timer:Timer?
    func applicationDidFinishLaunching(_ note:Notification){
        guard let screen=NSScreen.main else {exit(1)}
        window.desk=self
        window.title="HUD 迷你会话"
        window.identifier=NSUserInterfaceItemIdentifier("HUDMiniChat")
        size=CardSize(rawValue:defaults.object(forKey:"chatSize") as? Int ?? 1) ?? .medium
        palette.changed={ [weak self] id in
            guard let self else{return}
            self.theme=id=="linen" ? (self.defaults.object(forKey:"linenTone") as? Int ?? 1):self.defaults.integer(forKey:"tone")
            self.setAppearance()
        }
        theme=palette.selected=="linen" ? (defaults.object(forKey:"linenTone") as? Int ?? 1):defaults.integer(forKey:"tone")
        covered = !test && defaults.bool(forKey:"privacy")
        font=defaults.object(forKey:"font") as? Double ?? 14
        pin=test ? "":defaults.string(forKey:"session") ?? ""
        window.level=NSWindow.Level(rawValue:Int(CGWindowLevelForKey(.desktopIconWindow))+2)
        window.collectionBehavior=[.stationary,.canJoinAllSpaces,.ignoresCycle,.fullScreenNone]
        window.isOpaque=false;window.backgroundColor = .clear
        window.becomesKeyOnlyIfNeeded=true;window.hidesOnDeactivate=false
        window.animationBehavior = .none;window.hasShadow=true;window.isRestorable=false;window.isReleasedWhenClosed=false
        window.isMovable=true;window.isMovableByWindowBackground=false
        let start=initialPosition(screen:screen)
        let x=defaults.object(forKey:"chatLeft") as? Double ?? start.x
        let y=defaults.object(forKey:"chatTop") as? Double ?? start.y
        window.setFrame(fit(NSRect(x:x,y:y-size.size.height,width:size.size.width,height:size.size.height)),display:false)
        let rect=NSRect(origin:.zero,size:size.size)
        let cfg=WKWebViewConfiguration()
        cfg.websiteDataStore = .nonPersistent()
        cfg.userContentController.add(self,name:"hud")
        web=Web(frame:rect,configuration:cfg)
        web.navigationDelegate=self
        web.autoresizingMask=[.width,.height]
        web.underPageBackgroundColor = .clear
        web.setValue(false,forKey:"drawsBackground")
        web.allowsMagnification=false
        if #available(macOS 26.0,*) {
            let glass=NSGlassEffectView(frame:rect)
            glass.style = .regular;glass.cornerRadius=22
            glass.contentView=web
            window.contentView=glass
        }else{
            let glass=NSVisualEffectView(frame:rect)
            glass.blendingMode = .behindWindow;glass.material = .popover;glass.state = .active
            glass.wantsLayer=true;glass.layer?.cornerRadius=22;glass.layer?.masksToBounds=true
            glass.addSubview(web);window.contentView=glass
        }
        setAppearance()
        web.loadFileURL(root.appendingPathComponent("index.html"),allowingReadAccessTo:root)
        if test {DispatchQueue.main.asyncAfter(deadline:.now()+18){exit(4)};return}
        let ctx=Unmanaged.passUnretained(self).toOpaque()
        powerSource=IOPSNotificationCreateRunLoopSource({raw in
            guard let raw else{return}
            let m=Unmanaged<Mini>.fromOpaque(raw).takeUnretainedValue()
            DispatchQueue.main.async{m.adjustPower()}
        },ctx)?.takeRetainedValue()
        if let powerSource {CFRunLoopAddSource(CFRunLoopGetMain(),powerSource,.commonModes)}
        NSWorkspace.shared.notificationCenter.addObserver(self,selector:#selector(adjustPower),name:NSWorkspace.accessibilityDisplayOptionsDidChangeNotification,object:nil)
        NotificationCenter.default.addObserver(self,selector:#selector(visibleRoom),name:NSWindow.didChangeOcclusionStateNotification,object:window)
        roomUpdates.start { [weak self] in
            guard let self=self,!self.covered,!self.resting,self.window.occlusionState.contains(.visible) else{return}
            if self.busy{self.roomUpdates.poke();return}
            self.web.evaluateJavaScript("window.hudSignal?.()")
        }
        if !test { window.orderFrontRegardless() }
        let t=Timer.scheduledTimer(timeInterval:9,target:self,selector:#selector(poll),userInfo:nil,repeats:true)
        t.tolerance=1.5;timer=t
        let c=NSWorkspace.shared.notificationCenter
        c.addObserver(self,selector:#selector(sleepNow),name:NSWorkspace.screensDidSleepNotification,object:nil)
        c.addObserver(self,selector:#selector(wake),name:NSWorkspace.screensDidWakeNotification,object:nil)
        DistributedNotificationCenter.default().addObserver(self,selector:#selector(setAppearance),name:NSNotification.Name("AppleInterfaceThemeChangedNotification"),object:nil)
    }
    func webView(_ w:WKWebView,decidePolicyFor a:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void){
        decisionHandler(a.request.url?.standardizedFileURL == root.appendingPathComponent("index.html").standardizedFileURL ? .allow:.cancel)
    }
    func webView(_ w:WKWebView,didFinish nav:WKNavigation!){
        palette.connect(w);adjustPower()
        w.callAsyncJavaScript("setReadSize(font);beginMini(id,hide,tone)",arguments:["font":font,"id":pin,"hide":covered,"tone":theme],in:nil,in:.page){r in
            if case .failure(let e)=r,self.test {print(e.localizedDescription);exit(4)}
        }
    }
    func webViewWebContentProcessDidTerminate(_ w:WKWebView){w.reload()}
    @objc func sleepNow(){resting=true}
    @objc func wake(){resting=false;adjustPower();refresh();roomUpdates.poke()}
    func applicationDidChangeScreenParameters(_ note:Notification){if web != nil {window.setFrame(fit(window.frame),display:true)}}
    func applicationShouldHandleReopen(_ a:NSApplication,hasVisibleWindows flag:Bool)->Bool {window.orderFrontRegardless();refresh();return false}
    func userContentController(_ controller:WKUserContentController,didReceive msg:WKScriptMessage){
        guard msg.frameInfo.isMainFrame,let req=msg.body as? [String:String],let op=req["op"] else{return}
        let key=req["key"] ?? ""
        if op=="privacy"{privacy();return}
        if covered{return}
        if op=="readPacket" { if files.contains(key){TaskNote.preview(key,web)};return }
        if op=="taskNote" {if !test {TaskNote.submit(key,web)};return}
        if op=="tone"{theme=window.effectiveAppearance.bestMatch(from:[.aqua,.darkAqua]) == .darkAqua ? 1:2;setAppearance();return}
        if op=="sidebar"{collapsed=key=="true";return}
        if op=="copy" && !test {NSPasteboard.general.clearContents();NSPasteboard.general.setString(key,forType:.string);return}
        if (op=="open" || op=="reveal") && !test && files.contains(key){
            let url=URL(fileURLWithPath:key).resolvingSymlinksInPath()
            guard url.path.hasPrefix(NSHomeDirectory()+"/") else{return}
            if op=="open" && ["pdf","jpg","jpeg","png","heic","mov","mp4","webp","txt","md","rtf"].contains(url.pathExtension.lowercased()) && !url.hasDirectoryPath { NSWorkspace.shared.open(url) }
            else {NSWorkspace.shared.activateFileViewerSelecting([url])}
            return
        }
        if op=="full" && !test {
            let components=key.split(separator:"/")
            if components.count==2,components[0]==pin,let ts=Int64(components[1]){openFull(ts)}
            return
        }
        if op=="index"{refresh();return}
        guard key.range(of:"^[a-zA-Z0-9_-][a-zA-Z0-9:_-]{0,96}$",options:.regularExpression) != nil else{return}
        if key.hasPrefix("task:") {
            let pattern=op=="regroup" ? "^task:(?:split:[0-9a-f]{18}|(?:add|join):[0-9a-f]{18}:[0-9a-f]{18})$":"^task:(?:list|[0-9a-f]{18}|local-(?:demo|[0-9a-f]{32}))$"
            guard key.range(of:pattern,options:.regularExpression) != nil else{return}
            if op=="regroup"{read(key,op);return}
        }
        if op=="pin" {pin=key;if !test{defaults.set(key,forKey:"session")};return}
        guard op=="load" || (op=="update" && key==pin) else{return}
        read(key,op)
    }
    var busy=false
    func read(_ key:String,_ op:String) {
        if covered{return}
        serial+=1;busy=true
        let job=serial
        DispatchQueue.global(qos:.utility).async {
            let p=Process(),pipe=Pipe()
            p.executableURL=URL(fileURLWithPath:"/usr/bin/python3")
            p.arguments=["-IB",Bundle.main.bundleURL.deletingLastPathComponent().appendingPathComponent("reader_data.py").path,key]
            p.standardOutput=pipe;p.standardError=FileHandle.nullDevice
            var bytes=Data()
            do{try p.run();bytes=pipe.fileHandleForReading.readDataToEndOfFile();p.waitUntilExit()}catch{}
            let result=(try? JSONSerialization.jsonObject(with:bytes)) as? [String:Any] ?? ["error":"无法读取此会话"]
            DispatchQueue.main.async {
                guard self.serial==job else{return}
                self.busy=false
                if let a=result["messages"] as? [[String:Any]] {
                    let all=a+(result["related"] as? [[String:Any]] ?? [])
                    self.files=Set(all.flatMap{$0["files"] as? [String] ?? []}).union(TaskNote.packetPaths(result))
                }
                let js="if(op==='index')quickUpdate(payload);else if(op==='update')softReply(key,payload);else receive(key,payload,false);return [document.querySelectorAll('.row').length,document.querySelectorAll('.msg').length,document.body.scrollWidth<=innerWidth,document.body.dataset.palette==='linen',document.body.classList.contains('dark'),getComputedStyle(document.querySelector('main')).backgroundColor==='rgb(248, 245, 237)']"
                self.web.callAsyncJavaScript(js,arguments:["key":key,"payload":result,"op":op],in:nil,in:.page){r in
                    if self.test {
                        if case .failure(let e)=r {print(e.localizedDescription);exit(5)}
                        if key != "list",case .success(let x)=r,let a=x as? [NSNumber] {
                            print("WebKit desktop",self.window.frame,a);exit(a.count==6 && a[0].intValue>0 && a[1].intValue>0 && a[2].boolValue ? 0:6)
                        }
                    }
                }
            }
        }
    }
    @objc func privacy(){
        defer{adjustPower();if !covered{roomUpdates.poke()}}
        covered.toggle();serial+=1;busy=false;files=[]
        defaults.set(covered,forKey:"privacy")
        web.evaluateJavaScript(covered ? "cover(true)":"cover(false)")
    }
    func zoom(_ n:Double){
        font=min(19,max(11.5,n));defaults.set(font,forKey:"font")
        web.evaluateJavaScript("setReadSize("+String(font)+")")
    }
    @objc func setAppearance(){
        window.appearance=theme==0 ? nil:NSAppearance(named:theme==2 ? .darkAqua:.aqua)
        if !test{defaults.set(theme,forKey:palette.selected=="linen" ? "linenTone":"tone")}
        web.evaluateJavaScript("if(typeof setTone==='function')setTone("+String(theme)+")")
    }
    @objc func refresh(){if !busy && !covered && !resting{lastTime=Date();read("list","index")}}
    @objc func poll(){
        guard !resting,!covered,!busy else{return}
        let dir=FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support")
        let s=["app.agenthud.mac/ingestion.sqlite","AgentHUDPrivate/conversations.sqlite"].flatMap{base in
            [base,base+"-wal"].map{k in
                let v=try? FileManager.default.attributesOfItem(atPath:dir.appendingPathComponent(k).path)
                return String((v?[.modificationDate] as? Date)?.timeIntervalSince1970 ?? 0)
            }
        }.joined(separator:"/")+String(TaskNote.modified().timeIntervalSince1970)
        if s != lastStamp || Date().timeIntervalSince(lastTime)>60 {lastStamp=s;refresh()}
    }
    func openFull(_ stamp:Int64){
        guard !test,!covered else{return}
        if let d=try? JSONSerialization.data(withJSONObject:["id":pin,"at":stamp]),let line=String(data:d,encoding:.utf8){
            print(line);fflush(stdout)
        }
    }
    @objc func showDetails(){web.evaluateJavaScript("document.getElementById('full').click()")}
    @objc func removeCard(){timer?.invalidate();NSApp.terminate(nil)}
    @objc func color(_ s:NSMenuItem){theme=s.tag;setAppearance()}
    @objc func scale(_ sender:NSMenuItem) {resize(CardSize(rawValue:sender.tag) ?? .medium)}
    func toggleSize(){resize(size == .large ? .medium:.large)}
    func resize(_ next:CardSize) {
        size=next;defaults.set(next.rawValue,forKey:"chatSize")
        let r=NSRect(x:window.frame.minX,y:window.frame.maxY-size.size.height,width:size.size.width,height:size.size.height)
        window.setFrame(fit(r),display:true);settle()
    }
    @objc func resetFont(){zoom(14)}
    func menu(_ event:NSEvent) {
        let menu=NSMenu()
        func item(_ label:String,_ sel:Selector,_ tag:Int=0,_ selected:Bool=false){
            let i=menu.addItem(withTitle:label,action:sel,keyEquivalent:"")
            i.target=self;i.tag=tag;i.state=selected ? .on:.off
        }
        if !covered {item("打开完整会话",#selector(showDetails));item("刷新消息",#selector(refresh))}
        item(covered ? "显示会话":"隐藏会话",#selector(privacy))
        menu.addItem(.separator())
        for s in CardSize.allCases {item(s.label,#selector(scale(_:)),s.rawValue,s==size)}
        item("恢复默认字号",#selector(resetFont))
        item("插电时使用增强动效",#selector(toggleMotion),0,motionAllowed)
        palette.attach(to:menu)
        menu.addItem(.separator())
        for (i,n) in ["跟随系统","浅色","深色"].enumerated(){item(n,#selector(color(_:)),i,i==theme)}
        menu.addItem(.separator());item("从桌面移除",#selector(removeCard))
        NSMenu.popUpContextMenu(menu,with:event,for:web)
    }
    func initialPosition(screen:NSScreen)->NSPoint {
        // Use existing widget bounds only. No screen capture, titles or window contents.
        let area=screen.visibleFrame
        let screenTop=NSScreen.screens.first?.frame.maxY ?? area.maxY
        let entries=CGWindowListCopyWindowInfo([.optionOnScreenOnly],kCGNullWindowID) as? [[String:Any]] ?? []
        let taken:[NSRect]=entries.compactMap { e in
            guard let name=e[kCGWindowOwnerName as String] as? String,
                  ["NotificationCenter","通知中心","Notification Center","WidgetRenderer"].contains(name),
                  let dict=e[kCGWindowBounds as String] as? NSDictionary,
                  var r=CGRect(dictionaryRepresentation:dict),
                  r.width>80,r.height>80,r.width<850,r.height<850 else{return nil}
            r.origin.y=screenTop-r.maxY
            return r
        }
        let card=size.size
        var choices=[NSRect]()
        let anchor=area.maxY-20
        for dx in stride(from:CGFloat(0),to:area.width-card.width-16,by:180) {
            for dy in [CGFloat(360),0,180,540]{
                let rect=NSRect(x:area.minX+20+dx,y:anchor-dy-card.height,width:card.width,height:card.height)
                if area.insetBy(dx:6,dy:6).contains(rect) {choices.append(rect)}
            }
        }
        let target=choices.first { rect in
            !taken.contains(where:{$0.insetBy(dx:2,dy:2).intersects(rect)})
        } ?? NSRect(x:area.midX-card.width/2,y:area.midY-card.height/2,width:card.width,height:card.height)
        if test {print("Layout",taken.count,"existing widget frames")}
        return NSPoint(x:target.minX,y:target.maxY)
    }
    func fit(_ rect:NSRect)->NSRect {
        let chosen=NSScreen.screens.max{a,b in
            func area(_ s:NSScreen)->CGFloat {let part=s.visibleFrame.intersection(rect);return part.width*part.height}
            return area(a)<area(b)
        }
        guard let screen=(chosen?.visibleFrame.intersects(rect)==true ? chosen : NSScreen.main) else{return rect}
        let bounds=screen.visibleFrame.insetBy(dx:8,dy:8)
        return NSRect(x:min(max(rect.minX,bounds.minX),bounds.maxX-rect.width),y:min(max(rect.minY,bounds.minY),bounds.maxY-rect.height),width:rect.width,height:rect.height)
    }
    func settle(){
        window.setFrame(fit(window.frame),display:true)
        defaults.set(Double(window.frame.minX),forKey:"chatLeft")
        defaults.set(Double(window.frame.maxY),forKey:"chatTop")
    }
}
@main struct Main {
    @MainActor static func main(){
        let app=NSApplication.shared
        let d=Mini()
        app.setActivationPolicy(d.test ? .prohibited:.accessory)
        app.delegate=d
        if !d.test {DispatchQueue.global().async{while readLine() != nil {} ;exit(0)}}
        withExtendedLifetime(d){app.run()}
    }
}
