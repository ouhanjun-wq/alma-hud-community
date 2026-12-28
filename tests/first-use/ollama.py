import subprocess,time,json,urllib.request,os,pathlib,sys
def call(k,data=None):
 r=urllib.request.Request('http://127.0.0.1:11434/api/'+k,data=json.dumps(data).encode() if data else None,headers={'Content-Type':'application/json'})
 return json.load(urllib.request.urlopen(r,timeout=350))
p=subprocess.Popen([str(next(pathlib.Path('engine').rglob('ollama.exe')).resolve()),'serve'],env=dict(os.environ,OLLAMA_HOST='127.0.0.1:11434',OLLAMA_NO_CLOUD='1',OLLAMA_KEEP_ALIVE='2m'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
for _ in range(60):
 try:print(call('version'));break
 except Exception:time.sleep(1)
for model in ['qwen2.5:0.5b','qwen2.5:1.5b']:
 print(model,call('pull',{'model':model,'stream':False})['status'])
