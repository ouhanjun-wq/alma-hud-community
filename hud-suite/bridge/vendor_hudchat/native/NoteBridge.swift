import Foundation
import WebKit

// Only the fixed task annotation helper accepts these local commands.
enum TaskNote {
    static func packetPaths(_ data:[String:Any])->[String] {
        guard let c=data["context"] as? [String:Any],let a=c["materials"] as? [[String:Any]] else{return []}
        return a.compactMap{$0["path"] as? String}
    }
    @MainActor static func preview(_ key:String,_ web:WKWebView) {
        let h=NSHomeDirectory()
        let roots=[h+"/Library/Application Support/local.aicollab.hudchat/packets/",h+"/AI-Collab/群聊/",h+"/AI-Collab/Cursor/",h+"/AI-Collab/独立审阅/"]
        let url=URL(fileURLWithPath:key).resolvingSymlinksInPath().standardizedFileURL
        guard url.path==key,roots.contains(where:{key.hasPrefix($0)}),!url.lastPathComponent.hasPrefix(".") else{return}
        DispatchQueue.global(qos:.userInitiated).async {
            var text=""
            if let size=try? url.resourceValues(forKeys:[.fileSizeKey]).fileSize, size<=16000000, let value=try? String(contentsOf:url,encoding:.utf8) {text=value}
            let content=text
            DispatchQueue.main.async {
                web.callAsyncJavaScript("window.packetResult?.(key,content)",arguments:["key":key,"content":content],in:nil,in:.page){_ in}
            }
        }
    }
    static func modified()->Date {
        let p=FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/local.aicollab.hudchat/thread-notes")
        return (try? p.resourceValues(forKeys:[.contentModificationDateKey]).contentModificationDate) ?? .distantPast
    }
    @MainActor static func submit(_ key:String,_ web:WKWebView) {
        guard let input=key.data(using:.utf8),input.count<=128*1024,
              let body=try? JSONSerialization.jsonObject(with:input) as? [String:Any],
              let id=body["task"] as? String,id.range(of:"^task:[a-f0-9]{18}$",options:.regularExpression) != nil,
              let path=Bundle.main.path(forResource:"tasknotes",ofType:"py") else{return}
        DispatchQueue.global(qos:.userInitiated).async {
            let proc=Process(),pipe=Pipe(),source=Pipe()
            proc.executableURL=URL(fileURLWithPath:"/usr/bin/python3")
            proc.arguments=["-IB",path];proc.standardInput=source;proc.standardOutput=pipe;proc.standardError=FileHandle.nullDevice
            var bytes=Data()
            do {
                try proc.run()
                try source.fileHandleForWriting.write(contentsOf:input)
                try source.fileHandleForWriting.close()
                bytes=pipe.fileHandleForReading.readDataToEndOfFile()
                proc.waitUntilExit()
            } catch {try? source.fileHandleForWriting.close()}
            let result=(try? JSONSerialization.jsonObject(with:bytes)) as? [String:Any] ?? ["error":"无法保存，请刷新再试。"]
            DispatchQueue.main.async {
                web.callAsyncJavaScript("window.taskNoteDone?.(task,result)",arguments:["task":id,"result":result],in:nil,in:.page){_ in}
            }
        }
    }
}
