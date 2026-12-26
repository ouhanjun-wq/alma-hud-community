from pathlib import Path
import sys,json
sys.path.insert(0,str(Path(__file__).resolve().parent))
import read
def miniature(key):
    a=read.index()
    if key.startswith('task:'):
        import tasks
        return tasks.handle(key,a)
    if key=='list':
        return dict(rows=[{k:v for k,v in d.items() if not k.startswith('_')} for d in sorted(a.values(),key=lambda d:-d['ts'])])
    if key not in a:return dict(error='会话状态有变，请刷新列表')
    d=read.detail(a[key],a)
    d['messages']=[m for m in d['messages'] if not m['body'].startswith('::browser-complete{')]
    return d
try:print(json.dumps(miniature(sys.argv[1]),ensure_ascii=False))
except Exception:print(json.dumps(dict(error='读取这份记录时遇到问题，请刷新重试')))
