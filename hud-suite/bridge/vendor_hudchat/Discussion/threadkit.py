"""Shared, offline HUD turn semantics. No calls, clipboard or system input."""
import hashlib, json, re
KINDS={'ack':'仅回执','draft':'已回稿','unknown':'待核对','blocked':'受阻','verified':'已核验','adopted':'已采纳','decision':'Codex 定稿'}
FINAL={'draft','verified','adopted','decision'}
FIELDS={'goal':'任务目标','keep':'不变项','facts':'核实与出处','open':'未决分歧','next':'下一步','decision':'Codex 裁定'}
def key(value):
    return hashlib.sha256(value.encode()).hexdigest()[:12]
def ident(m):
    return key((m.get('event') or 'local:'+str(m.get('origin',''))+':'+str(m.get('ts','')))+'\n'+m['body'].strip())
def classify(text):
    s=text.strip()
    if re.match(r'^(?:【受阻】|受阻[：:]|请求失败[：:]|调用失败[：:]|额度不足[，。：:]|ActionRequiredError|Error:)',s,re.I):return 'blocked'
    if not s.startswith('【回执】') and re.search(r'(?:建议|实测|反对|结论|更正|应为|核实结果)[：: ]*[^。！；，\n]{3,}',s[:800]) and _legacy(s)=='ack':
        return 'draft' if not re.search(r'(?:建议|结论)(?:见|请见|已发|已在)',s) else 'ack'
    return _legacy(s)

def _legacy(text):
    s=text.strip()
    if not s:return 'unknown'
    # Only classify a protocol marker on its own leading line; no execution.
    tag=re.match(r'^\s*【(回执|回稿|受阻)】',s)
    if tag:return {'回执':'ack','回稿':'draft','受阻':'blocked'}[tag[1]]
    lead=re.sub(r'(?i)^(?:\[agent hud[^\n]*\]\s*|[＊*# \n]|【[^】\n]+】\s*)+','',s)[:800]
    if re.search(r'^(?:未能|无法|没有权限|受阻|请求失败|调用失败|额度不足|ActionRequiredError|Error:)',lead,re.I) and not re.search(r'\n.{15,}',lead):return 'blocked'
    if re.search(r'已在(?:本|原|当前)会话.{0,90}(?:输出|交付|回传|给出).{0,35}(?:稿|方案|报告)',lead) and '\n' not in lead:return 'ack'
    if re.fullmatch(r'(?:已经?|我)?(?:收到|收悉|明白|好[的吧]?|已读|知悉|已收到|已确认|已完成|完成|收到任务|确认收到|处理中|已转交|正在处理|稍后回复|ack|acknowledged|done|ok|got it|thank you|thanks|已发出|已回传|已交稿|已送达|已回复|已提交|已入队|请查收|无需回复|等待中|已返回|已发回|[\s,，：:、!！.。；;✅👍])+',lead,re.I) and len(s)<=800:return 'ack'
    if re.search(r'(?:完整|详细|具体|最终|正文|全文|稿件|报告|成稿|结果|方案|回稿).{0,32}(?:见|已交|已放|已存|另见|在|参考|已发).{0,32}(?:会话|本地|目录|附件|文件|原聊天|原对话|当地|任务中|链接|窗口)',lead) and not re.search(r'\n.{18,}',lead):return 'ack'
    if len(lead)<200 and re.search(r'反对|不同意|不能将|不应|应为|实测为|更正为|不是',lead):return 'draft'
    if re.search(r'^(?:收到|已收到|了解|我会|我将|好的|已接收|正在|我先|已开始|稍后)',lead) and not re.search(r'\n.{18,}|(?:实际|结论|核实|建议|修正|应为|改为|反对|理由|错误|证据)',lead):return 'ack'
    if re.search(r'^(?:反对|不同意|质疑|异议)|(^|\n)#{1,4}\s+\S.*\n[\s\S]*\S|(?:建议|依据|反对|证据|实测|验证结果|不同意|结论|应为|应该改|改成|改为|误写|不能将|不应|实际为|纠正|原因|需修改|修正|不是).{1,}|[0-9].*(?:帧|ms|组|次|秒|MB|页)|\d+\s*[+\-=×]\s*\d+',s,re.I):return 'draft'
    return 'unknown'
def marker(s):
    match=re.match(r'^\[HUD (?:引用|更正) · ([a-f0-9]{12})(?: · ([a-f0-9]{10,12}))?\](?:\n|$)',s)
    if not match:return {}
    return {'supersedes' if s.startswith('[HUD 更正') else 'reply_to':match[1], 'based_on':match[2] or ''}
def digest_data(v):
    return key(json.dumps(v,ensure_ascii=False,sort_keys=True,separators=(',',':')))
def brief(meta,rows):
    ext=meta.get('brief',{})
    info=meta.get('annotations',{})
    ids={r['id'] for r in rows}
    events={r.get('event'):r['id'] for r in rows if r.get('event')}
    allrefs={}
    for r in rows:
        mid=r['id']
        rel=marker(r['text'])
        if r.get('reply') in events:rel.setdefault('reply_to',events[r['reply']])
        detail={**rel,**r.get('links',{}),**info.get(mid,{})}
        kind=detail.get('kind') or _legacy(r['text'])
        detail['kind']=kind if kind in KINDS else 'unknown'
        for k in ('reply_to','supersedes'):
            if detail.get(k) not in ids-{mid}:detail.pop(k,None)
        allrefs[mid]=detail
    return ext,allrefs

