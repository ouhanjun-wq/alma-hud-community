import subprocess,os,json,sys,time,tempfile,shutil,sqlite3,uuid,datetime
from pathlib import Path
edge=Path(sys.argv[1]).resolve()
base=edge/'Alma HUD.app/Contents'
with tempfile.TemporaryDirectory() as td:
 h=Path(td).resolve()
 d=h/'hud-data';d.mkdir()
 shutil.copy(edge/'presentation.json',d)
 env=dict(HOME=str(h),LANG='en_US.UTF-8',PATH='/usr/bin:/bin:/usr/sbin:/sbin',TMPDIR=str(h),AGENTHUD_DATA_DIR=str(d),ALMA_HUD_MANAGED='1')
 uid=str(uuid.uuid4());now=datetime.datetime.now(datetime.timezone.utc)
 folder=h/'.codex/sessions'/now.strftime('%Y/%m/%d');folder.mkdir(parents=True)
 p=folder/('rollout-'+now.strftime('%Y-%m-%dT%H-%M-%S')+'-'+uid+'.jsonl')
 with p.open('w') as f:
  for typ,content in [('session_meta',dict(id=uid,cwd=str(h),source='cli')),('turn_context',dict(model='gpt-5')),('event_msg',dict(type='user_message',message='Synthetic local test')),('event_msg',dict(type='token_count',info=dict(total_token_usage=dict(input_tokens=1500,cached_input_tokens=1000,output_tokens=300,reasoning_output_tokens=200))))]:
   f.write(json.dumps(dict(timestamp=now.isoformat(),type=typ,payload=content))+'\n')
 policy='(version 1)(allow default)(deny network-outbound (remote ip "*:*"))(deny process-exec* (subpath "/Applications/Agent HUD.app") (literal "/usr/bin/security"))(deny file-read* file-write* (subpath "'+str(Path.home()/'Library/Application Support/app.agenthud.mac')+'") (subpath "'+str(Path.home()/'Library/Application Support/AgentHUDPrivate')+'"))'
 guard=['/usr/bin/sandbox-exec','-p',policy]
 with open('host.err','wb') as log:
  proc=subprocess.Popen([*guard,base/'MacOS/Alma HUD'],env=env,stdin=subprocess.PIPE,stdout=log,stderr=log)
  try:
   for i in range(18):
    if proc.poll() is not None:break
    if (d/'ingestion.sqlite').exists() and i>5:break
    time.sleep(1)
   print('running',proc.poll(),[x.name for x in d.iterdir()][:22])
   assert proc.poll() is None
   if proc.poll() is None:
    result=subprocess.run([*guard,base/'Resources/agent-hud-engine','--app-channel'],input='{"id":1,"method":"snapshot","params":{}}\n',capture_output=True,text=True,env=env,timeout=12)
    print('relay',result.returncode,len(result.stdout),result.stdout[:115],result.stderr[:120])
    for method,params in [('host_tools',{}),('statistics',dict(tokenKinds=['input','output','cacheRead','cacheWrite','reasoning'],timeZone='Asia/Shanghai',bucketMinutes=60,**{'from':(now-datetime.timedelta(days=1)).isoformat(),'to':(now+datetime.timedelta(minutes=1)).isoformat()}))]:
     result=subprocess.run([*guard,base/'Resources/agent-hud-engine','--app-channel'],input=json.dumps(dict(id=2,method=method,params=params))+'\n',capture_output=True,text=True,env=env,timeout=12)
     packet=json.loads(result.stdout)
     if method=='host_tools':print('tools', [x.get('name') for x in packet.get('result',{}).get('tools',[])])
     else:print('stats',str(packet.get('error')),str(packet.get('result',{}).get('models',[]))[:340])
    assert (d/'ingestion.sqlite').is_file()
    reqs=[dict(jsonrpc='2.0',id=1,method='initialize',params=dict(protocolVersion='2025-06-18',capabilities={},clientInfo=dict(name='codex',version='1'))),dict(jsonrpc='2.0',method='notifications/initialized',params={}),dict(jsonrpc='2.0',id=2,method='tools/list',params={})]
    import select
    cli=subprocess.Popen([*guard,base/'Resources/agent-hud-mcp'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=log,env=dict(env,AGENTHUD_ENGINE=str(base/'Resources/agent-hud-engine'),AGENTHUD_MCP_CLIENT='codex'))
    try:
     for req in reqs:
      cli.stdin.write((json.dumps(req)+'\n').encode());cli.stdin.flush()
      if 'id' in req:
       assert select.select([cli.stdout],[],[],12)[0]
       response=json.loads(cli.stdout.readline())
       if req['id']==2:print('MCP',[t['name'] for t in response['result']['tools']][:32])
     req=dict(id=3,jsonrpc='2.0',method='tools/call',params=dict(name='get_hud',arguments={}))
     cli.stdin.write((json.dumps(req)+'\n').encode());cli.stdin.flush()
     assert select.select([cli.stdout],[],[],12)[0]
     res=json.loads(cli.stdout.readline())['result']
     ui=res.get('structuredContent') or json.loads(res['content'][0]['text'])
     layout=ui['screens'][0]['hud']
     print('layout',layout['edge'],layout['separateAgents'],layout['simpleSize'],layout['simpleGap'],layout['position'])
     assert layout['edge']=='right' and layout['separateAgents'] and layout['simpleSize']==24
    finally:
     cli.stdin.close();cli.wait(timeout=8)
    assert {'hud_statistics','get_hud','get_replies','send_message','start_session'}<=set(t['name'] for t in response['result']['tools'])
    assert packet['result']['models'][0]['selectedTokens']==1800
    if (d/'ingestion.sqlite').exists():
     c=sqlite3.connect(d/'ingestion.sqlite')
     print('usage',c.execute('select sum(input),sum(cache_read),sum(output),sum(reasoning) from usage_meter_event').fetchone())
  finally:
   proc.stdin.close()
   try: print('exit',proc.wait(timeout=10))
   except subprocess.TimeoutExpired:proc.terminate();proc.wait();raise
   assert proc.returncode==0
