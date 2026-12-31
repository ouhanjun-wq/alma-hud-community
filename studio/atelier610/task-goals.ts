import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash, randomUUID} from 'node:crypto';

// A separate provisional source. Never mutate the model or user ledger.
export function taskGoal(thread:any,event:any,home=os.homedir(),now=Date.now()){
    const id=thread?.id;
    if(!event || !/^[a-zA-Z0-9_-]{5,96}$/.test(id||'') || event.threadId!==id ||
       thread.isIncognito!==false || thread.parentThreadId || event.replay!==false ||
       event.source!=='native-composer' || !event.messageId || typeof event.text!=='string')return;
    for(const obj of [thread,thread.metadata||{}]){
        if(obj.visibility==='private'||['private','privateNote','isPrivate','noStore','hidden','archived','isArchived','isIncognito','incognito','isolated','blindReview','isBlind','withdrawn','parentThreadId'].some(k=>obj[k]))return;
    }
    const text=event.text.trim();
    if(text.length>220||/[^\p{Script=Han}A-Za-z0-9 ，。、；,;.!！_-]|\d{7}|[A-Za-z0-9_-]{24}|不要|不许|不能|取消|禁止|不做|别再|暂缓|可否|能否|是否|为什么|怎么|吗|如果|假设|比如|例如|转述|隐身|私密|私人|不留|敏感|保密|盲审|密码|密钥|口令|验证码|凭据|账号|身份证|电话|地址|邮箱|授权|付款|发布|外发|派单|secret|token|key|password|bearer/iu.test(text))return;
    const titles:string[]=[];
    for(const part of text.split(/[，。、；,;！!]|然后|同时|以及/).filter(x=>x.trim())){
        const m=part.trim().replace(/^(?:请你|请|麻烦你|帮我|想办法|先|再|还要|另外|优先|改为|改成|也)+/,'').match(/^(整理|优化|完成|制作|检查|核对|支持|添加|修复|调整|保留|测试|编写|导出|核验|设计|绘制|更新|修改|实现|重写|新增|完善|验证|同步|解决|分析|研究|安装|升级|改进|生成|比较|排查|搭建|开发|撰写|翻译|总结|查找|清理|处理|做)(.{1,45})$/);
        if(!m||!m[2].trim())return;
        titles.push(m[2].trim()+' · '+m[1]);
    }
    if(!titles.length||titles.length>6)return;
    const dir=path.join(home,'AI-Collab','目标工作簿');
    if(fs.realpathSync(dir)!==dir)return;
    const dest=path.join(dir,'draft-alma-'+id+'.json');
    const hash=createHash('sha256').update(event.messageId).digest('hex');
    if(fs.existsSync(dest)){
        const stat=fs.lstatSync(dest);
        if(!stat.isFile()||stat.size>32000)return;
        const last=JSON.parse(fs.readFileSync(dest,'utf8'));
        if(last.scope!=='alma:'+id||last.message===hash||last.at>=now)return;
    }
    const units=titles.map((scope,i)=>({key:'local'+i,scope,deliver:'核对本轮任务结果。',priority:Math.floor(100/titles.length)+(i<100%titles.length?1:0),why:'本机暂拟，等待模型核对'}));
    const plan={goal:titles.join('，'),units,bounds:'',rule:'仅供本机核对，不派单。',check:'逐项核对结果。',basis:'根据本轮已提交任务暂拟。'};
    const temp=path.join(dir,'.draft-'+randomUUID());
    fs.writeFileSync(temp,JSON.stringify({schema:1,scope:'alma:'+id,message:hash,revision:now,at:now,plan}),{flag:'wx',mode:0o600});
    try{fs.renameSync(temp,dest)}finally{fs.rmSync(temp,{force:true})}
    return plan;
}
