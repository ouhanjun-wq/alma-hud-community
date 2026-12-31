"""Patch either the source aggregator or the pinned 5.3 runtime."""
from pathlib import Path
import re,sys
def patch(s):
 ts='const status: FlowNode' in s
 s=s.replace("status: 'dispatched' |","status: 'idle' | 'dispatched' |").replace("status: 'done' | 'running' | 'waiting';","status: 'idle' | 'done' | 'running' | 'waiting';").replace("Map<string, 'running' | 'waiting' | 'done'>","Map<string, 'running' | 'waiting' | 'done' | 'idle'>")
 def block(start,end,code):
  nonlocal s
  a=s.index(start);b=s.index(end,a);s=s[:a]+code+s[b:]
 pre="const status: FlowNode['status'] = " if ts else 'const status = '
 block('const isUnverified = s.state', 'const u = s.usage',"""const confirmed = s.leadLabel==='已结束'||(!s.leadLabel&&['done','completed','verified','approved_result'].includes(s.state));
      const idle = s.leadLabel ? s.leadLabel==='空闲' : s.state==='idle';
      """+pre+"""isRunning?'running':isWaiting?'waiting':confirmed?'done':idle?'idle':'waiting';
      const statusLabel = s.leadLabel || (isRunning?'运行中':isWaiting?'待审批':confirmed?'已结束':idle?'空闲':'待核对');
      """)
 block('const isWaiting = snap?.state','const u = b.usage',"""const isWaiting = snap?.state==='waitingForApproval';
        const confirmed = ['done','completed','verified','approved_result'].includes(String(snap?.state||b.status||b.state||''));
        """+pre+"""isRunning?'running':isWaiting?'waiting':confirmed?'done':'idle';
        const statusLabel = isRunning?'运行中':isWaiting?'待审批':confirmed?'已结束':snap?.state==='idle'?'空闲':'记录';
        """)
 i=s.index('const liveStatusBySession');j=s.index('const recentCards',i)
 v=s[i:j].replace('"','\'').replace(" ? 'waiting' : 'done']", " ? 'waiting' : n.status==='done'?'done':'idle']").replace("get(r.id) || 'done'","get(r.id) || 'idle'").replace("status: 'done'","status: 'idle'")
 assert "n.status==='done'" in v and "status: 'idle'" in v
 s=s[:i]+v+s[j:]
 i=s.index('const isDispatch = Boolean(m.dispatch)');j=s.index('const firstLine',i)
 s=s[:i]+s[i:j].split(pre)[0]+"""const isRecord = m.role==='user'||m.progress||m.boardOnly&& !m.event||!bodyStr.trim()||['idle','stopped','cancelled','failed','running','pending'].includes(m.status||m.state);
      """+pre+"""isBlocked?'blocked':isDispatch?'dispatched':isWaiting?'waiting':isRecord?'idle':'done';
      const statusLabel = isBlocked?'受阻':isDispatch?'已派单':isWaiting?'待核对':isRecord?'记录':'已回稿';
      """+s[j:]
 return s
if __name__=='__main__':
 p=Path(sys.argv[1]);p.write_text(patch(p.read_text(encoding='utf8')),encoding='utf8')
