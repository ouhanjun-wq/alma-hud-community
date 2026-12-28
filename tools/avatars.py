"""Use the same bundled marks in the workbench and in chat."""
from pathlib import Path
import shutil,sys
art=Path(__file__).resolve().parents[1]/'studio/olio/brand/avatars'
for folder in ('web/avatars','bridge/vendor_hudchat/icons'):
    out=Path(sys.argv[1])/folder
    out.mkdir(parents=True,exist_ok=True)
    for name in 'HUDMain HUDMini alma antigravity chatgpt claude cursor dot-coordinator dsh-flash gemini grok hud-main sonnet56 generic'.split():
        shutil.copyfile(art/(name+'.png'),out/(name+'.png'))
