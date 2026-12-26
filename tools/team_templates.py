"""Install four empty squad templates in a brand new build profile."""
from pathlib import Path
import json,sys,time,uuid,os
os.umask(0o077)
root=Path(sys.argv[1]).resolve()
profile=Path(sys.argv[2]).resolve()
folder=profile/'Library/Application Support/alma/legion'
folder.mkdir(parents=True,exist_ok=False)
work=profile/'Workspace'
work.mkdir()
now=int(time.time()*1000)
roles=[
 ('lead','cmd','总协调','整理任务、范围和交付条件，确认方案后再分工。'),
 ('engineering','cmd','工程负责人','拆分改动，落实构建、测试与回退。'),
 ('architecture','cmd','架构负责人','明确接口边界和依赖顺序。'),
 ('builder','eng','主实现','完成变更并提供复现步骤。'),
 ('integrator','eng','集成','核对改动之间的兼容性。'),
 ('visual','sco','视觉检查','检查层级、布局、动效和窄窗口表现。'),
 ('evidence','rev','证据核验','核实来源，区分假设和观察。'),
 ('privacy','rev','隐私审阅','排除私密数据和越权操作。'),
 ('research','sco','资料检索','用可复查的来源支持结论。'),
 ('editor','eng','文字编辑','保留作者语气和原有事实。'),
 ('desktop','eng','桌面验证','仅在获得具体授权后操作应用。'),
 ('review','rev','交叉审阅','指出冲突并给出可验证的修改。'),
 ('quality','rev','终审','核对目标、保留项和验收结果。'),
 ('language','sco','语义核对','核实指代、补充和否定范围。'),
 ('counter','rev','反例检验','寻找失败场景并提出测试。'),
 ('reserve','rev','备选审阅','独立复查争议项。')]
units=[]; labels={}
for name,role,title,note in roles:
    uid=str(uuid.uuid4())
    units.append(dict(id=uid,callsign=name,role=role,agent='alma',notes=[note],skills=[],createdAt=now,
                      stats=dict(ops=0,wins=0,reworks=0,minutes=0)))
    labels[uid]=dict(callsign=name,role=role,title=title,detail=note)
squads=[]
for name,formation,indexes in [('协作讨论','relay',[0,3,9,8,11,12]),('工程实现','pincer',[1,3,4,6,7]),('设计检查','cover',[2,5,9,12]),('独立复核','cover',[0,13,14,15,4])]:
    orders=dict(budget=0,timeLimit=45,askOnlyForPermissions=True,worktrees=False,noPushMain=True,base='here',
                maxRework=1,overBudget='pause',reports='rounds',onFail='halt',confirmBrief=True)
    slots=[dict(unitId=units[i]['id'],area=roles[i][2]) for i in indexes]
    squads.append(dict(id=str(uuid.uuid4()),name=name,cwd=str(root/'profile/Workspace'),projectId=None,
                       formation=formation,slots=slots,orders=orders,objectives=[],signoff=True,createdAt=now,updatedAt=now))
for f,x in [('legion.json',dict(version=1,units=units,squads=squads,ops=[])),('hud-duties.json',labels)]:
    with (folder/f).open('x',encoding='utf8') as stream:json.dump(x,stream,ensure_ascii=False,indent=2)
