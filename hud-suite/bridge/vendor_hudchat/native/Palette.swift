import AppKit
import WebKit
@MainActor final class ChatPalette:NSObject {
    private let prefs=UserDefaults(suiteName:"local.aicollab.chatAppearance")!
    private let note=Notification.Name("local.aicollab.hud.paletteChanged")
    private let options=[("米黄纸张","linen"),("月白","mist"),("青瓷","tide"),("银灰","silver")]
    private weak var page:WKWebView?
    private let choices=NSMenu(title:"聊天配色")
    var changed:((String)->Void)?
    private var last:String?
    var selected:String {
        let id=prefs.string(forKey:"color") ?? "mist"
        return options.contains(where:{$0.1==id}) ? id:"mist"
    }
    override init(){
        super.init()
        for (name,id) in options {
            let i=choices.addItem(withTitle:name,action:#selector(pick(_:)),keyEquivalent:"")
            i.target=self;i.representedObject=id
        }
        DistributedNotificationCenter.default().addObserver(self,selector:#selector(sync),name:note,object:nil)
    }
    func attach(to menu:NSMenu){
        let parent=menu.addItem(withTitle:"聊天配色",action:nil,keyEquivalent:"")
        choices.supermenu?.items.first(where:{$0.submenu===choices})?.submenu=nil
        parent.submenu=choices
        check()
    }
    func connect(_ view:WKWebView){
        page=view;last=nil;sync()
    }
    private func check(){
        for i in choices.items {i.state=(i.representedObject as? String==selected) ? .on:.off}
    }
    @objc private func pick(_ sender:NSMenuItem){
        guard let id=sender.representedObject as? String,options.contains(where:{$0.1==id}) else{return}
        prefs.set(id,forKey:"color");prefs.synchronize()
        sync()
        DistributedNotificationCenter.default().postNotificationName(note,object:nil,userInfo:nil,deliverImmediately:true)
    }
    @objc private func sync(){
        check()
        let id=selected
        guard last != id else{return}
        last=id
        changed?(id)
        page?.callAsyncJavaScript("if(document.body)document.body.dataset.palette=palette",arguments:["palette":id],in:nil,in:.page,completionHandler:nil)
    }
}
