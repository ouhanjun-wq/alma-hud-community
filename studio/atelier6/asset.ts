  // Bounded by the route's fixed asset allowlist; never used for API or HTML.
  private readonly assetJobs = new Map<string, {signature:string; result:Promise<{body:Buffer;tag:string}>}>();
  private async atelierAsset(req:http.IncomingMessage,res:http.ServerResponse,file:string) {
    const wrapper=path.join(this.opts.webDir,'sse-client.js');
    const wrapped=file===path.join(this.opts.webDir,'app.js') && fs.existsSync(wrapper);
    const paths=wrapped?[wrapper,file]:[file];
    const stats=await Promise.all(paths.map(p=>fs.promises.stat(p,{bigint:true})));
    const signature=stats.map(s=>[s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':')).join('/');
    let job=this.assetJobs.get(file);
    if(!job || job.signature!==signature){
      const result=Promise.all(paths.map(p=>fs.promises.readFile(p))).then(parts=>{
        const body=wrapped?Buffer.concat([parts[0],Buffer.from('(function(EventSource, fetch){\n'),parts[1],Buffer.from('\n});')]):parts[0];
        return {body,tag:'"'+crypto.createHash('sha256').update(body).digest('hex')+'"'};
      });
      job={signature,result};this.assetJobs.set(file,job);
      result.catch(()=>{if(this.assetJobs.get(file)?.result===result)this.assetJobs.delete(file)});
    }
    const {body,tag}=await job.result;
    const hit=req.headers['if-none-match']===tag;
    res.writeHead(hit?304:200,{'Cache-Control':'private, no-cache',ETag:tag,'Content-Type':MIME_MAP[path.extname(file)]||'application/octet-stream'});
    res.end(hit?undefined:body);
  }
