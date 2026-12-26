"""Read the same task rooms in the macOS mini reader, without a second store."""
import sys, json, os, re
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import hudchat_full as history
import public_rooms as local

def read(key):
    folder=Path.home()/'Library/Application Support/Alma HUD/rooms'
    if re.fullmatch(r'task:local-(demo|[a-f0-9]{32})',key):
        return local.handle({'action':'detail','id':key},folder)
    reply=history.handle(key)
    if key=='task:list':
        rows=local.handle({'action':'list'},folder)['tasks']
        original=reply.get('tasks',[])
        ordinary=[t for t in rows if t['id']!=local.DEMO or t['count']]
        reply['tasks']=sorted(original+(ordinary if original or ordinary else rows),key=lambda t:-t['ts'])
    return reply
if __name__=='__main__':
    os.umask(0o077)
    try: print(json.dumps(read(sys.argv[1]),ensure_ascii=False))
    except Exception: print(json.dumps({'error':'读取群聊失败，请刷新后重试。'},ensure_ascii=False))
