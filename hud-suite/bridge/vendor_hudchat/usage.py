"""Only aggregated numeric usage is exported to the desktop widget."""
import datetime as dt, sqlite3, json, os, tempfile, time
from pathlib import Path

FIELDS = ('input','output','read','write','reasoning')
DATA_DIR = Path.home()/'Library/Application Support/local.aicollab.hudchat/Widget'
def detail(db, row):
    # Aggregate per minute, without reading event text or tool arguments.
    try:
        entries = db.execute('''select at_ms/60000*60000, sum(input),sum(output),sum(cache_read),
        sum(cache_write),sum(reasoning) from usage_meter_event where contribution=?
        group by 1 order by 1''',(row['_path'],)).fetchall()
        return entries
    except sqlite3.Error:
        return []

def periods(db):
    now=dt.datetime.now()
    midnight=now.replace(hour=0,minute=0,second=0,microsecond=0)
    week=midnight-dt.timedelta(days=6)
    starts=[int((week+dt.timedelta(days=i)).timestamp()*1000) for i in range(7)]
    cutoff=int(now.timestamp()*1000)
    # Join only the canonical paths already mapped by HUD, once per contribution.
    query='''select s.session_id, e.at_ms, e.input, e.output, e.cache_read,e.cache_write,e.reasoning,e.model
             from usage_meter_event e join
             (select canonical_path, min(session_id) session_id from session_mapping
             where source in ('codex','cursor','antigravity') group by canonical_path) s
             on e.contribution=s.canonical_path where e.at_ms>=? and e.at_ms<=?'''
    def init(labels):
        return dict(labels=labels,series=[[0]*5 for _ in labels],rank={},models={})
    today=init(['%02d:00'%h for h in range(24)])
    days=init([(week+dt.timedelta(days=i)).strftime('%m/%d') for i in range(7)])
    def record(scope,slot):
        for i,val in enumerate(values): scope['series'][slot][i]+=val
        scope['rank'][uid]=scope['rank'].get(uid,0)+total
        scope['models'][model]=scope['models'].get(model,0)+total
    for uid,ts,*rest in db.execute(query,(starts[0],cutoff)):
        model=rest[-1] or 'Unknown'
        values=rest[:5]
        total=sum(values)
        if not total:continue
        moment=dt.datetime.fromtimestamp(ts/1000)
        idx=(moment.date()-week.date()).days
        if 0<=idx<7:record(days,idx)
        if idx==6:record(today,moment.hour)
    return dict(today=today,week=days,asof=cutoff)

def publish(period):
    today=period['today']
    arr=today['series']
    payload=dict(updated=period['asof']/1000,counts=[sum(c) for c in zip(*arr)],
                 hours=list(map(sum,arr)),days=list(map(sum,period['week']['series'])),sessions=len(today['rank']))
    DATA_DIR.mkdir(mode=0o700,parents=True,exist_ok=True)
    if DATA_DIR.is_symlink():return False
    target=DATA_DIR/'totals.json'
    try:
        old=json.loads(target.read_text())
        stamp=old.pop('updated')
        if abs(stamp-payload['updated'])<300 and old=={k:v for k,v in payload.items() if k!='updated'}:return False
    except (OSError,ValueError,KeyError):pass
    with tempfile.NamedTemporaryFile('w',dir=DATA_DIR,delete=False) as f:
        json.dump(payload,f)
    os.replace(f.name,target)
    return True

if __name__=='__main__':
    import sys
    sys.path.insert(0,str(Path(__file__).resolve().parent))
    from read import db,SUP
    with db(SUP/'app.agenthud.mac/ingestion.sqlite') as c:
        print('changed' if publish(periods(c)) else 'same')
