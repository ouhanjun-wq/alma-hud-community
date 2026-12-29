export class BoardEvents {
  boardEvents=new Map()
  boardEvent(name,input){
    const id=input?.context?.threadId||input?.threadId
    if(typeof id!=='string'||!id||id.length>180||this.disposed)return
    const sid='alma:'+id
    const privateRow=x=>x&&(x.isIncognito||x.incognito||x.private||x.privateNote||x.hidden||x.archived||x.visibility==='private')
    if(privateRow(input)||privateRow(input?.context)||privateRow(input?.response)||privateRow(input?.message)||privateRow(input?.thread)){
      for(const [key,r] of this.boardEvents)if(r.id===sid)this.boardEvents.delete(key)
      return
    }
    if(name!=='chat.message.didReceive')return
    const now=Date.now()
    const failed=input?.success===false||!!input?.error||!!input?.response?.error||['error','failed'].includes(input?.status)
    const stopped=input?.cancelled||['cancelled','stopped'].includes(input?.status)
    const event=String(input?.response?.id||input?.messageId||input?.id||now).slice(0,180)
    const key=sid+'#'+event
    if(this.boardEvents.has(key))return
    const prior=this.lastAlmaThreads?.find(t=>t.id===id)
    if(privateRow(prior))return
    const model=typeof input?.model==='string'?input.model:prior?.model
    const safe=x=>typeof x==='string'&&x.length<120&&!/[<>@]|https?:|secret|password|密钥|token|\/Users\//i.test(x)
    const title=safe(prior?.title)?prior.title.slice(0,48):'单聊'
    const result=stopped?'已停止':failed?'失败 · 请核对':'已收到回复'
    this.boardEvents.set(key,{id:sid,at:now,name:safe(model)?model:'Alma',issue:!!(failed||stopped),label:result+' · '+title})
    this.recentBoardEvents()
  }
  recentBoardEvents(){
    const now=Date.now()
    for(const [key,r] of this.boardEvents)if(now-r.at>1800000||r.at>now+3000)this.boardEvents.delete(key)
    while(this.boardEvents.size>96)this.boardEvents.delete(this.boardEvents.keys().next().value)
    return [...this.boardEvents.values()]
  }

}
