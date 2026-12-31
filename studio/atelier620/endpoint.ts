      if(url.pathname==='/api/hud4-fill'){
        if(req.method!=='POST'||req.headers.authorization!=='Bearer '+this.token||req.headers.origin!==this.getBaseUrl())return this.sendJson(res,403,{ok:false})
        const b:any=await this.readJsonBody(req)
        return this.sendJson(res,200,await routeDraft(b,path.join(this.opts.webDir,'..','bridge')))
      }
