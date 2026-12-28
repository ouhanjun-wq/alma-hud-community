import AppKit
import Foundation
let dir=URL(fileURLWithPath: CommandLine.arguments[1])
try FileManager.default.createDirectory(at:dir,withIntermediateDirectories:true)
func image(_ n:Int,_ name:String){
 let bitmap=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:n,pixelsHigh:n,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
 let g=NSGraphicsContext(bitmapImageRep:bitmap)!
 NSGraphicsContext.current=g
 let c=g.cgContext;c.scaleBy(x:CGFloat(n)/1024,y:CGFloat(n)/1024)
 let source = URL(fileURLWithPath:#filePath).deletingLastPathComponent().deletingLastPathComponent().appendingPathComponent("olio/brand/main1024.png")
 guard let img=NSImage(contentsOf:source) else {fatalError("Missing main1024.png")}
 g.imageInterpolation = .high
 img.draw(in:CGRect(x:0,y:0,width:1024,height:1024))
 g.flushGraphics()
 try! bitmap.representation(using:.png,properties:[:])!.write(to:dir.appendingPathComponent(name))
}
for sz in [16,32,128,256,512]{image(sz,"icon_\(sz)x\(sz).png");image(2*sz,"icon_\(sz)x\(sz)@2x.png")}
