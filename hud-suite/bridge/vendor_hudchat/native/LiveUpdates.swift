import AppKit
import CoreServices

// File notifications only. No out-of-process poller, key capture or network.
final class LiveUpdates {
    private var stream:FSEventStreamRef?
    private var scheduled=false
    private var action:(()->Void)?
    private var last=Date.distantPast
    private var started=false
    private var dirty=false
    private func paths()->[String] {
        let h=ProcessInfo.processInfo.environment["HOME"] ?? NSHomeDirectory()
        return ["/Library/Application Support/Alma HUD/rooms","/Library/Application Support/alma","/AI-Collab/模型外观","/AI-Collab/群聊","/AI-Collab/独立审阅","/AI-Collab/Cursor","/Library/Application Support/AgentHUDPrivate","/Library/Application Support/local.aicollab.hudchat/thread-notes","/.gemini/antigravity-agent-hud/brain"].map{h+$0}
    }
    func start(_ block:@escaping ()->Void) {
        if started{return};started=true;action=block
        var ctx=FSEventStreamContext(version:0,info:Unmanaged.passUnretained(self).toOpaque(),retain:nil,release:nil,copyDescription:nil)
        let callback:FSEventStreamCallback = {_,raw,count,paths,flags,_ in
            guard let raw=raw else{return}
            let me=Unmanaged<LiveUpdates>.fromOpaque(raw).takeUnretainedValue()
            let names=paths.assumingMemoryBound(to:UnsafeMutablePointer<CChar>.self)
            for i in 0..<count {
                let s=String(cString:names[i])
                if s.hasSuffix("/rooms.sqlite") || s.hasSuffix("/chat_threads.db-wal") || s.contains("/.批注投递/") || s.hasSuffix("/.席位状态.json") || s.contains("/桌面交接/") || s.contains("/模型外观/") || s.contains("/发言原件/") || s.hasSuffix("/群聊.md") || s.hasSuffix("/.成员.json") || s.hasSuffix("/.任务.json") || (s.contains("/.桌面交接/") && s.hasSuffix(".json")) || s.hasSuffix("/.范围.json") || s.hasSuffix("/回稿.md") || s.hasSuffix("/回执.json") || s.hasSuffix("/conversations.sqlite-wal") || s.hasSuffix("/conversations.sqlite") || s.hasSuffix("/transcript_full.jsonl") || s.contains("/thread-notes/") && s.hasSuffix(".json") {
                    me.poke();break
                }
            }
        }
        let opts=FSEventStreamCreateFlags(kFSEventStreamCreateFlagFileEvents | kFSEventStreamCreateFlagNoDefer)
        stream=FSEventStreamCreate(nil,callback,&ctx,paths() as CFArray,FSEventStreamEventId(kFSEventStreamEventIdSinceNow),0.35,opts)
        if let s=stream {FSEventStreamSetDispatchQueue(s,.main);FSEventStreamStart(s)}
    }
    func poke(){
        dirty=true
        if scheduled{return}
        scheduled=true
        let delay=max(0.38,1.8-Date().timeIntervalSince(last))
        DispatchQueue.main.asyncAfter(deadline:.now()+delay){[weak self] in
            guard let me=self else{return}
            me.scheduled=false
            if me.dirty{me.dirty=false;me.last=Date();me.action?()}
        }
    }
    deinit {if let s=stream {FSEventStreamStop(s);FSEventStreamInvalidate(s);FSEventStreamRelease(s)}}
}
