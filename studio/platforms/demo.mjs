      if (url.pathname === "/api/duty-demo") {
        if (req.method !== "POST" || req.headers.authorization !== "Bearer " + this.token || (req.headers.origin && req.headers.origin !== this.getBaseUrl()) || !req.headers["content-type"]?.startsWith("application/json")) return this.sendJson(res,403,{ok:false});
        if(this.demoBusy)return this.sendJson(res,409,{ok:false});
        this.demoBusy=true;
        const file=path17.resolve(this.opts.webDir,"../../../alma-server/resources/bundled-skills/alma-duty/demo.py");
        execFile3(process.env.ALMA_HUD_PYTHON,["-IB",file],{windowsHide:true,timeout:10000,maxBuffer:32768},(err,out)=>{
          this.demoBusy=false;
          const ok=!err&&out.includes("PASS")&&out.includes("archive");
          this.sendJson(res,ok?200:503,{ok,steps:ok?out.trim().split("\n").length-1:0});
        });
        return;
      }
