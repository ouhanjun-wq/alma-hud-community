"""Install only the two pinned, standalone Apple Silicon components."""
from pathlib import Path
import hashlib, tarfile, shutil, sys, tempfile, urllib.request
root=Path(__file__).resolve().parents[1]
dest=Path(sys.argv[1])
url='https://github.com/jazzenchen/agent-hud-open/releases/download/v0.7.21/Agent-HUD-0.7.21-arm64.app.tar.gz'
with tempfile.TemporaryDirectory() as tmp:
    archive=Path(sys.argv[2]) if len(sys.argv)>2 else Path(tmp)/'agent.tgz'
    if len(sys.argv)==2:
        urllib.request.urlretrieve(url,archive)
    if hashlib.sha256(archive.read_bytes()).hexdigest()!='f02c15060bcc4506da50247d050d43246974661a15df8cd5c809c6029571af82':
        sys.exit('Agent HUD checksum mismatch')
    dest.mkdir(mode=0o755)
    with tarfile.open(archive) as t:
        for name in ('agent-hud-engine','agent-hud-mcp'):
            entry=t.getmember('Agent HUD.app/Contents/Resources/'+name)
            if not entry.isfile():sys.exit('Expected regular binary')
            with t.extractfile(entry) as src, (dest/name).open('xb') as out:
                shutil.copyfileobj(src,out)
            (dest/name).chmod(0o755)
    shutil.copyfile(root/'tools/community-meter',dest/'community-meter')
    (dest/'community-meter').chmod(0o755)
    shutil.copyfile(root/'LICENSES/Agent-HUD.txt',dest/'LICENSE')
    (dest/'NOTICE').write_text('Agent HUD v0.7.21 • https://github.com/jazzenchen/agent-hud-open\nApache-2.0 • Original engine and MCP. Community launcher uses standalone stdio.\n')
