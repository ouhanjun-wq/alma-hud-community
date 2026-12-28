"""Demo in a temporary database. No model, network or persistent state."""
import importlib.util,sys,tempfile,time
from pathlib import Path
spec=importlib.util.spec_from_file_location('duty',Path(__file__).with_name('duty.py'))
d=importlib.util.module_from_spec(spec)
spec.loader.exec_module(d)
def demo():
    now=int(time.time())
    checks={}
    roster={}
    for key,(seat,call,agent,model) in d.CFG['models'].items():
        if call:roster[call]=(agent,model)
        checks[key]=dict(available=True,authorized=True,agent=agent,model=model,remaining=80,billing='included',proof='offline sample',at=now,safeBackground=True)
    with tempfile.TemporaryDirectory() as folder:
        db=Path(folder)/'demo.sqlite'
        def run(op,**kw):
            if op!='open':
                kw.update(task=state['task'],version=state['version'],job='source')
                a=state['jobs']['source'].get('assignment',{})
                if a:kw['ticket']=a['ticket']
                if op=='received':kw.update(agent=a['agent'],model=a['model'],effort=a.get('effort'),ref=a['route']+'-demo')
            if op=='reserve':kw.update(checks=checks,originalChecked=True,approvedBrief=True,channel='group')
            result=d.run(dict(op=op,**kw),db,roster)
            job=result['jobs']['source']
            print(result['version'],op,job.get('assignment',{}).get('seat','-'),job['state'])
            return result
        state=run('open',key='offline',goal='核对下载说明',jobs={'source':dict(role='research',accept='逐项核验安装条件')})
        for i in range(2):
            state=run('reserve')
            state=run('sent',proof='模拟入列')
            state=run('received',proof='模拟确认')
            state=run('result',proof='模拟核验',**({'sources':'示例安装包清单'} if not i else {'pass':True,'counterexample':'缺少依赖时不可宣称通过'}))
        state=run('archive',proof='演练完成')
        assert state['archived']
        print('PASS · 仅模拟，未发送、未计费。')
if __name__=='__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    demo()
