"""Synthetic sources only. Does not need a running Alma instance."""
import sys,tempfile,sqlite3,json,os
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import recall as r
with tempfile.TemporaryDirectory() as t:
 h=r.H=Path(t).resolve()
 r.D=h/'cache';r.A=h/'.config/alma'
 p=h/'AI-Collab/群聊/123456789abcdef012'
 p.mkdir(parents=True)
 f=p/'群聊.md';f.write_text('小猫在沙发上睡觉，醒来之后再吃鱼。')
 (p/'.任务.json').write_text('{}')
 db=r.cache()
 assert not r.refresh(db)
 def hits(q):return r.search(db,q)['hits']
 assert hits('小猫在沙发上睡觉')
 assert not hits('数据库定期备份')
 if sys.platform=='darwin' and r.search(db,'猫咪在打盹')['neural']:
  assert hits('猫咪在打盹')[0]['strong']
  print('Zero literal overlap, semantic match passed')
 f.write_text('先复验群组对话跳转流程，并保留手写草稿。')
 r.refresh(db)
 assert not hits('小猫在沙发上睡觉')
 assert hits('群聊切换')
 f.unlink();r.refresh(db)
 assert db.execute('select count(*) from vectors').fetchone()[0]==0
 assert not hits('群聊切换')
 root=h/'Library/Application Support/Alma';root.mkdir(parents=True)
 a=sqlite3.connect(root/'chat_threads.db')
 a.executescript("""create table chat_threads(id,title,is_incognito,metadata,workspace_id,updated_at);
 create table chat_messages(thread_id,message,metadata,timestamp,updated_at);
 create table thread_trash(thread_id);
 create table workspaces(id,name,project_card,project_config);
 insert into thread_trash values(2);""")
 for i in range(4):
  a.execute('insert into chat_threads values(?,?,?,null,null,0)',(i,'测试',int(i==1)))
  parts=[dict(type='text',text='绿色展馆排期逐一复核展览场次，补齐时间信息。'),dict(type='reasoning',text='隐藏推理不入库')]
  a.execute('insert into chat_messages values(?,?,?,?,?)',(i,json.dumps(dict(role='user',parts=parts)),json.dumps(dict(privateNote=i==3)),1,1))
 a.commit()
 p=h/'AI-Collab/目标工作簿';p.mkdir()
 (p/'alma-0.json').write_text(json.dumps(dict(scope='alma:0',plan=dict(goal='风力发电机转速控制',check='核实所有设备的运行环境。'))))
 r.refresh(db)
 assert db.execute("select count(*) from docs where kind='Alma'").fetchone()[0]==1
 assert hits('绿色展馆排期') and hits('风力发电机转速控制')
 assert not db.execute("select 1 from docs where body like '%隐藏推理%'").fetchone()
 a.execute('update chat_threads set is_incognito=1');a.commit();r.refresh(db)
 assert not db.execute("select 1 from docs where kind='Alma'").fetchone()
 print('Alma, projects, rooms, edit, deletion, private mode and trash passed')
