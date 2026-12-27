import AppKit
import Foundation
let dir=URL(fileURLWithPath: CommandLine.arguments[1])
try FileManager.default.createDirectory(at:dir,withIntermediateDirectories:true)
func image(_ n:Int,_ name:String){
 let bitmap=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:n,pixelsHigh:n,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
 let g=NSGraphicsContext(bitmapImageRep:bitmap)!
 NSGraphicsContext.current=g
 let c=g.cgContext;c.scaleBy(x:CGFloat(n)/1024,y:CGFloat(n)/1024)
 func rounded(_ r:CGRect,_ radius:CGFloat,_ color:NSColor){color.setFill();NSBezierPath(roundedRect:r,xRadius:radius,yRadius:radius).fill()}
 rounded(CGRect(x:64,y:64,width:896,height:896),212,NSColor(calibratedRed:0.08,green:0.27,blue:0.25,alpha:1))
 let paper=NSColor(calibratedRed:1,green:0.98,blue:0.88,alpha:1)
 let link=NSBezierPath();link.move(to:NSPoint(x:512,y:700));link.curve(to:NSPoint(x:320,y:340),controlPoint1:NSPoint(x:512,y:480),controlPoint2:NSPoint(x:320,y:535));link.move(to:NSPoint(x:512,y:700));link.curve(to:NSPoint(x:704,y:340),controlPoint1:NSPoint(x:512,y:480),controlPoint2:NSPoint(x:704,y:535));link.lineWidth=48;paper.setStroke();link.stroke()
 for (x,y) in [(512,707),(320,328),(704,328)] {rounded(CGRect(x:x-119,y:y-93,width:238,height:186),62,x==704 ? NSColor(calibratedRed:0.91,green:0.66,blue:0.42,alpha:1) : paper)}
 g.flushGraphics()
 try! bitmap.representation(using:.png,properties:[:])!.write(to:dir.appendingPathComponent(name))
}
for sz in [16,32,128,256,512]{image(sz,"icon_\(sz)x\(sz).png");image(2*sz,"icon_\(sz)x\(sz)@2x.png")}
