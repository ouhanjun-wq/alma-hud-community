import Foundation
import CryptoKit
import AppKit
import SwiftUI

private let finalDigest = "969856d788e214e327a043a169be368acd400f9e1e3cdacca6f32c951e5bb97f"
private let baseDigest = "f4ae301cbe8349edf355aa43a7e0b4ac8bc2a229eaaa81c5e1af2b553d6e7378"
private let sourceURL = "https://github.com/ouhanjun-wq/alma-hud-community/releases/download/v2.1.1/Alma-HUD-Community-2.1.1-macOS-arm64.dmg"
private let fileName = "Alma HUD Community.app"
private let fm = FileManager.default

struct Failure: LocalizedError {
    var phase:String
    init(_ phase:String){ self.phase=phase }
    var errorDescription:String?{ phase }
}
struct Change:Decodable {
    var path:String
    var old:String?
    var new:String
    var asset:String
    var algorithm:String
    var sha:String
    var mode:Int
}
func sum(_ file:URL) throws -> String {
    let f=try FileHandle(forReadingFrom:file)
    defer{try? f.close()}
    var hash=SHA256()
    while let buf=try f.read(upToCount:1024*1024),!buf.isEmpty{hash.update(data:buf)}
    return hash.finalize().map{String(format:"%02x",$0)}.joined()
}
func call(_ bin:String,_ params:[String],_ why:String,out:URL?=nil)throws{
    let cmd=Process()
    cmd.executableURL=URL(fileURLWithPath:"/usr/bin/"+bin)
    cmd.arguments=params
    cmd.standardInput=FileHandle.nullDevice
    cmd.standardError=FileHandle.nullDevice
    cmd.standardOutput=FileHandle.nullDevice
    var handle:FileHandle?
    if let out=out{
        guard fm.createFile(atPath:out.path,contents:nil,attributes:[.posixPermissions:0o600]) else{throw Failure("不能写入临时目录。")}
        handle=try FileHandle(forWritingTo:out);cmd.standardOutput=handle
    }
    defer{try? handle?.close()}
    try cmd.run()
    cmd.waitUntilExit()
    guard cmd.terminationStatus==0 else{throw Failure(why)}
}
typealias Tick=(Double,String)->Void
func run(_ root:URL, _ local:URL?, _ tick:@escaping Tick)throws->URL{
    let assets=Bundle.main.resourceURL!.appendingPathComponent("Delivery")
    let manifest=assets.appendingPathComponent("manifest.json")
    guard try sum(manifest)==finalDigest else{throw Failure("安装清单校验失败，请从项目首页重新下载。")}
    let list=try JSONDecoder().decode([Change].self,from:Data(contentsOf:manifest))
    guard list.count>=58 && Set(list.map{$0.path}).count==list.count else{throw Failure("安装文件数量不符。")}
    try fm.createDirectory(at:root,withIntermediateDirectories:true)
    let target=root.appendingPathComponent(fileName)
    guard !fm.fileExists(atPath:target.path) else{throw Failure("此位置已有社区版，已保留原文件。请选另一个文件夹。")}
    let work=root.appendingPathComponent(".Alma-Install-"+UUID().uuidString)
    try fm.createDirectory(at:work,withIntermediateDirectories:false,attributes:[.posixPermissions:0o700])
    let src=work.appendingPathComponent("Base.dmg")
    let mount=work.appendingPathComponent("Base")
    let stage=work.appendingPathComponent("New.app")
    var mounted=false
    defer{
        if mounted{
            do{try call("hdiutil",["detach",mount.path,"-quiet"],"无法卸载只读镜像");mounted=false}
            catch{ /* Never clean across a live mount. */ }
        }
        if !mounted {try? fm.removeItem(at:work)}
    }
    if let f=local{
        tick(0.09,"读取已下载的官方仓库底包")
        try fm.copyItem(at:f,to:src)
    }else{
        tick(0.09,"从项目发布页下载底包 · 298 MiB")
        try call("curl",["-q","--proto","=https","--proto-redir","=https","--fail","--silent","--show-error","--location","--max-redirs","8","--connect-timeout","22","--max-time","1200","--retry","2","--max-filesize","314572800","--output",src.path,sourceURL],"无法下载底包。请检查网络，再点重试。")
    }
    tick(0.34,"核对底包与发布记录")
    guard try sum(src)==baseDigest else{throw Failure("底包与原版不一致，安装已停止。")}
    try fm.createDirectory(at:mount,withIntermediateDirectories:false)
    try call("hdiutil",["attach","-readonly","-nobrowse","-noautoopen","-mountpoint",mount.path,src.path], "无法载入项目镜像。")
    mounted=true
    let app=mount.appendingPathComponent(fileName)
    try call("codesign",["--verify","--deep","--strict",app.path],"底包应用签名不完整。")
    tick(0.43,"准备独立副本")
    try call("ditto",[app.path,stage.path],"无法复制客户端，请检查文件夹权限和可用空间。")
    try call("hdiutil",["detach",mount.path,"-quiet"],"无法卸载只读镜像。请在访达中退出 Alma HUD 2.1 镜像再重试。")
    mounted=false
    let canonical=stage.resolvingSymlinksInPath().standardizedFileURL.path+"/"
    for (index,row) in list.enumerated(){
        let n=index+1
        guard row.path.hasPrefix("Contents/"),!row.path.split(separator:"/").contains(".."),!row.asset.contains("/"),!row.asset.hasPrefix(".") else{throw Failure("更新清单路径无效。")}
        let part=assets.appendingPathComponent(row.asset)
        let dest=stage.appendingPathComponent(row.path)
        guard dest.resolvingSymlinksInPath().standardizedFileURL.path.hasPrefix(canonical),try sum(part)==row.sha else{throw Failure("第 \(n) 项内容不完整，停止安装。")}
        if let old=row.old{
            guard try sum(dest)==old else {throw Failure("第 \(n) 项原版文件不一致。")}
        }else{
            guard !fm.fileExists(atPath:dest.path) else{throw Failure("发现意外文件，未覆盖。")}
            try fm.createDirectory(at:dest.deletingLastPathComponent(),withIntermediateDirectories:true)
        }
        tick(0.56+Double(n)/Double(list.count)*0.33,"核对原生界面与工作台 · \(n) / \(list.count)")
        let out=work.appendingPathComponent("next")
        switch row.algorithm{
        case "diff":
            try call("bspatch",[dest.path,out.path,part.path],"无法合成第 \(n) 项。")
        case "archive":
            try call("bsdtar",["-xOf",part.path,"server"],"后台服务解包失败。",out:out)
        case "copy":
            try fm.copyItem(at:part,to:out)
        default:throw Failure("不支持的更新格式。")
        }
        guard try sum(out)==row.new,row.mode>=0,row.mode<=0o777 else{throw Failure("第 \(n) 项新文件校验失败。")}
        try fm.setAttributes([.posixPermissions:row.mode],ofItemAtPath:out.path)
        if row.old != nil {try fm.removeItem(at:dest)}
        try fm.moveItem(at:out,to:dest)
    }
    tick(0.94,"验证完整客户端")
    guard let info=NSDictionary(contentsOf:stage.appendingPathComponent("Contents/Info.plist")),
          info["CFBundleIdentifier"] as? String=="org.alma-community.studio21",
          info["CommunityVersion"] as? String=="2.1.2" else{throw Failure("应用版本不匹配。")}
    try call("codesign",["--verify","--deep","--strict",stage.path],"签名复核未通过，已保留原版。")
    guard !fm.fileExists(atPath:target.path) else{throw Failure("目标文件夹已有社区版，没有替换。")}
    try fm.moveItem(at:stage,to:target)
    tick(1,"已核对全部更新文件")
    return target
}
@MainActor
final class InstallerState: ObservableObject{
    @Published var status="应用安装在你的用户目录，保留已有的 Alma。"
    @Published var progress=0.0
    @Published var busy=false
    @Published var error=false
    @Published var file:URL?
    func start(){
        if busy{return}
        if let file{NSWorkspace.shared.activateFileViewerSelecting([file]);return}
        var root=fm.homeDirectoryForCurrentUser.appendingPathComponent("Applications")
        if fm.fileExists(atPath:root.appendingPathComponent(fileName).path){
            let picker=NSOpenPanel()
            picker.canChooseDirectories=true;picker.canChooseFiles=false;picker.canCreateDirectories=true
            picker.message="已有社区版。请选一个新文件夹，原文件会保留。";picker.prompt="在这里安装"
            guard picker.runModal() == .OK,let url=picker.url else{return}
            root=url
        }
        busy=true;error=false
        let selected=root
        DispatchQueue.global(qos:.userInitiated).async{
            do{
                let installed=try run(selected,nil){ p,text in
                    DispatchQueue.main.async{self.progress=p;self.status=text}
                }
                DispatchQueue.main.async{self.file=installed;self.busy=false}
            }catch{
                let detail=error.localizedDescription
                DispatchQueue.main.async{self.status=detail;self.error=true;self.busy=false;self.progress=0}
            }
        }
    }
}
@MainActor struct InstallerView:View{
    @ObservedObject var state:InstallerState
    let ink=Color(red:0.15,green:0.19,blue:0.17)
    let accent=Color(red:0.15,green:0.39,blue:0.34)
    var body:some View{
        VStack(alignment:.leading,spacing:18){
            HStack(spacing:11){
                Image(nsImage:NSApp.applicationIconImage).resizable().frame(width:54,height:54)
                VStack(alignment:.leading,spacing:3){Text("Alma × HUD").font(.system(size:19,weight:.semibold));Text("COMMUNITY   /   2.1.2").kerning(1.2).font(.system(size:10,weight:.medium)).foregroundStyle(accent)}
                Spacer()
                Text("Apple 芯片").font(.system(size:12)).padding(.horizontal,12).padding(.vertical,5).background(.white.opacity(0.64),in:Capsule())
            }
            Divider()
            Text(state.file != nil ? "工作台已就绪" : state.busy ? "正在安装" : "安装到这台 Mac").font(.system(size:27,weight:.semibold,design:.serif))
            Text("首次安装需从 GitHub 下载 298 MiB 底包。内置运行环境，不需要开发工具。模型服务由你自行连接。").font(.system(size:14)).lineSpacing(5).fixedSize(horizontal:false,vertical:true)
            if state.busy&&state.progress<0.2{ProgressView().progressViewStyle(.linear).tint(accent)}
            else{ProgressView(value:state.progress).tint(accent)}
            Text(state.status).font(.system(size:13)).foregroundStyle(state.error ? Color(red:0.65,green:0.23,blue:0.12) : accent).fixedSize(horizontal:false,vertical:true)
            Spacer()
            HStack{
                Text("本地临时签名 · 未经 Apple 公证").font(.system(size:11)).opacity(0.7)
                Spacer()
                Button{state.start()}label:{Text(state.busy ? "安装中…" : state.file != nil ? "在访达中显示" : state.error ? "重试" : "开始安装").font(.system(size:14,weight:.semibold)).padding(.horizontal,17).padding(.vertical,11).foregroundStyle(.white).background(accent.opacity(state.busy ? 0.56:1),in:Capsule())}.buttonStyle(.plain).disabled(state.busy)
            }
        }.padding(30).frame(width:500,height:414).foregroundStyle(ink).background(Color(red:0.972,green:0.961,blue:0.93)).environment(\.colorScheme,.light)
    }
}
@MainActor final class Delegate:NSObject,NSApplicationDelegate,NSWindowDelegate{
    var window:NSWindow!
    let state=InstallerState()
    func applicationDidFinishLaunching(_ notification:Notification){
        let view=NSHostingView(rootView:InstallerView(state:state))
        window=NSWindow(contentRect:NSRect(x:0,y:0,width:500,height:414),styleMask:[.titled,.closable,.miniaturizable,.fullSizeContentView],backing:.buffered,defer:false)
        window.titlebarAppearsTransparent=true;window.titleVisibility = .hidden;window.title="安装 Alma × HUD"
        window.delegate=self;window.contentView=view;window.center();window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
    }
    func windowShouldClose(_ sender:NSWindow)->Bool { !state.busy }
    func applicationShouldTerminate(_ sender:NSApplication)->NSApplication.TerminateReply { state.busy ? .terminateCancel : .terminateNow }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool{true}
}
@main struct Program{
 @MainActor static func main(){
    let args=CommandLine.arguments
    if args.count>=3 && args[1]=="--verify-install"{
        do{
            let target=URL(fileURLWithPath:args[2]).standardizedFileURL
            guard target.lastPathComponent.hasPrefix("qa-") && !fm.fileExists(atPath:target.path) else{throw Failure("Requires a fresh qa- directory")}
            let local=args.count==4 ? URL(fileURLWithPath:args[3]) : nil
            let installed=try run(target,local){_,stage in print(stage)}
            print("OK",installed.lastPathComponent)
        }catch{print("FAIL",error.localizedDescription);exit(1)}
        return
    }
    let app=NSApplication.shared
    let delegate=Delegate()
    app.delegate=delegate;app.setActivationPolicy(.regular);app.run()
 }
}
