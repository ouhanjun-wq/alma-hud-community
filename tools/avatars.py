"""Original small geometric badges. No external icon packs required."""
import sys,struct,zlib,hashlib,math
from pathlib import Path
def chunk(tag,v):
    return struct.pack('>I',len(v))+tag+v+struct.pack('>I',zlib.crc32(tag+v))
def png(i):
    colors=['205951','88504a','364e74','805226','5c527c','455965','916249']
    col=bytes.fromhex(colors[i%len(colors)])
    data=bytearray()
    for y in range(48):
        data.append(0)
        for x in range(48):
            dx,dy=x-23.5,y-23.5
            angle=math.atan2(dy,dx)+i*.27
            r=math.hypot(dx,dy)
            edge=11+3*math.cos((3+i%6)*angle)
            data.extend((b'\xff\xfb\xf5' if abs(r-edge)<2 or r<3 else col)+bytes([255 if r<23.5 else 0]))
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',48,48,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(data))+chunk(b'IEND',b'')
for folder in ('web/avatars','bridge/vendor_hudchat/icons'):
    out=Path(sys.argv[1])/folder;out.mkdir(parents=True,exist_ok=True)
    for i,n in enumerate('HUDMain HUDMini alma antigravity chatgpt claude cursor dot-coordinator dsh-flash gemini grok hud-main sonnet56 generic'.split()):
        (out/(n+'.png')).write_bytes(png(i))
