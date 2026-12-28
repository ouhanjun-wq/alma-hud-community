"""Make the same initial, empty sharing scope used by the owner's board helper.
No desktop control, message reading from other tasks or remote calls.
"""
import sys, os, re, json, fcntl
from pathlib import Path
def start(room):
    os.umask(0o077)
    if not re.fullmatch(r'task:[a-f0-9]{18}',room):
        raise ValueError('room')
    root=Path.home()/'.ai-collab'
    api=root/'board.py'
    if not api.is_file() or api.resolve()!=api or api.stat().st_uid!=os.getuid():
        return
    sys.path.insert(0,str(root))
    import board
    d=board.home(room)
    if d!=Path.home()/'AI-Collab'/'群聊'/room[5:] or d.resolve()!=d:
        raise ValueError('binding')
    if (d/'.lock').is_symlink():return
    with (d/'.lock').open('a') as f:
        fcntl.flock(f,fcntl.LOCK_EX)
        meta=d/'.范围.json'
        target=d/'群聊.md'
        desc=d/'.任务.json'
        if any(p.is_symlink() for p in [meta,target,desc]) or meta.exists() or target.exists():return
        row=json.loads(desc.read_text())
        if row.get('task')!=room or row.get('host_source')!='alma':return
        title=board.clean(row['title']);goal=board.clean(row['goal'])
        body=dict(title=title,goal=goal,units=[room[5:]],include=[],format=2,contributions=[])
        text=board.compile_board(room,board.load(room),body)
        board.atomic(meta,json.dumps(body,ensure_ascii=False,indent=2))
        board.atomic(target,text)
        board.verified(room)
if __name__=='__main__':start(sys.argv[1])
