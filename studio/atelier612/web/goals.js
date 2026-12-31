/* HUD 3.3.1 · 任务目标。仅依赖当前窗口和同源本地存储。 */
(() => {
  'use strict';
  if (window.HUDGoals?.mount) return;

  const kinds = { main: '主目标', child: '子目标', keep: '保留项' };
  const states = { open: '待完成', done: '已完成', review: '待复核' };
  const panels = new Map();
  const prefix = 'hud_v3_goals:1:';
  const usable = id => typeof id === 'string' && /^[\w-][\w:-]{0,96}$/.test(id)
    && !/^(live|all|global|unknown|undefined|null|none|default|current|pending|temp|placeholder|0|-|task:.*)$/i.test(id);

  function identify({ scope, threadId }) {
    if (/^codex:[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(scope||'')&&!threadId)
      return {scope,threadId:'',key:prefix+scope};

    const task = typeof scope === 'string' && scope.startsWith('task:') && usable(scope.slice(5));
    const thread = usable(threadId) ? threadId : '';
    if (task) return { scope, threadId: thread, key: prefix + scope };
    if (thread && (!scope || scope === 'live' || scope === 'thread:' + thread || scope === 'alma:' + thread)) {
      return { scope: scope || 'live', threadId: thread, key: prefix + 'thread:' + thread };
    }
    return null;
  }

  const sameRequest = (a, b) => a.itemId === b.itemId && a.version === b.version
    && a.scope === b.scope && a.threadId === (b.threadId ?? '');
  const when = at => new Date(at).toLocaleString('zh-CN', { hour12: false });
  const brief = text => text.length > 64 ? text.slice(0, 64) + '…' : text;

  // 每次操作仅追加发生变化的项。回稿不参与重建，永远不能改写目标或完成状态。
  function apply(items, entry) {
    for (const item of entry.changes) {
      if (item.removed) items.delete(item.id);
      else items.set(item.id, item);
    }
    return items;
  }

  function read(key) {
    const raw = localStorage.getItem(key);
    const data = raw === null ? { schema: 1, history: [], requests: [] } : JSON.parse(raw);
    const items = new Map();
    if (data.schema !== 1 || !Array.isArray(data.history) || !Array.isArray(data.requests)) throw Error();
    data.messages ??= [];
    data.weights ??= {};
    if (!Array.isArray(data.messages) || data.messages.some(m => typeof m.text !== 'string'
        || typeof m.messageId !== 'string' || typeof m.kind !== 'string')
        || !data.weights || typeof data.weights !== 'object' || Array.isArray(data.weights)
        || Object.values(data.weights).some(w => !Number.isInteger(w.value) || w.value < 1 || w.value > 100 || typeof w.reason !== 'string')
        || (data.batch && (typeof data.batch.text !== 'string' || !Number.isInteger(data.batch.v)))) throw Error();
    for (const [i, entry] of data.history.entries()) {
      if (entry.v !== i + 1 || !Number.isFinite(entry.at) || typeof entry.action !== 'string'
          || typeof entry.source !== 'string' || !Array.isArray(entry.changes)
          || entry.changes[0]?.id !== entry.id) throw Error();
      for (const item of entry.changes) {
        if (typeof item.id !== 'string' || item.v !== entry.v) throw Error();
        if (item.removed === true && items.has(item.id)) continue;
        if (!Object.hasOwn(kinds, item.kind) || !Object.hasOwn(states, item.state)
            || typeof item.text !== 'string' || !item.text || !Array.isArray(item.deps)
            || item.deps.some(id => !items.has(id))) throw Error();
      }
      apply(items, entry);
    }
    for (const r of data.requests) {
      if (identify(r)?.key !== key || !Number.isInteger(r.version)
          || !data.history[r.version - 1]?.changes.some(c => c.id === r.itemId && !c.removed)
          || !Array.isArray(r.results) || r.results.some(x => typeof x.runId !== 'string'
          || typeof x.status !== 'string' || typeof x.summary !== 'string' || !Number.isFinite(x.at))) throw Error();
    }
    return { data, items };
  }

  // 主目标限定所有子目标。保留项仅影响明确引用它的分支。
  function affected(items, item) {
    const ids = new Set([item.id]);
    let size;
    do {
      size = ids.size;
      for (const other of items.values()) {
        if ((item.kind === 'main' && other.kind === 'child') || other.deps.some(id => ids.has(id))) ids.add(other.id);
      }
    } while (ids.size !== size);
    ids.delete(item.id);
    return ids;
  }

  function undoTarget(history, id) {
    const undone = new Set();
    for (let i = history.length - 1; i >= 0; i--) {
      const row = history[i];
      if (row.id !== id) continue;
      if (row.undo) undone.add(row.undo);
      else if (!undone.has(row.v)) {
        for (let j = i - 1; j >= 0; j--) {
          const prior = history[j].changes.find(c => c.id === id);
          if (prior) return { version: row.v, prior };
        }
        return { version: row.v, prior: null };
      }
    }
    return null;
  }

  const newId = () => 'g' + crypto.getRandomValues(new Uint32Array(3)).join('-');
  const byChild = items => [...items.values()].filter(x => x.kind === 'child');
  const nameOf = item => item.name || item.text.split(/[\n：:]/)[0].trim() || item.text;
  function mentioned(item, text) {
    const name = nameOf(item);
    if (text.includes(name)) return name;
    const short = name.replace(/^(?:完善|新增|完成|检查|核验|核对|调整|修复|优化|设计|实现|测试|支持|编写|整理)/, '');
    return short.length >= 2 && text.includes(short) ? short : '';
  }
  const rules = '硬约束 · 保护隐私、保留原稿、逐项验收。权重不能抵消这些要求。';

  // 权重独立于版本、完成度和费用。按最大余数分配整百分点，避免三等分显示 99%。
  function priorities(items, data) {
    const rows = byChild(items).map(item => {
      const count = affected(items, item).size;
      const urgent = item.urgent || /紧急|加急|优先|立即|马上|尽快|今天内|截止/.test(item.text)
        && !/不急|不紧急|不优先|无需加急/.test(item.text);
      const named = item.named || /点名|指定|重点|务必/.test(item.text);
      const ai=data.aiPlan
      const suggestion=ai?.plan?.units?.find(u=>ai.mapping?.['u-'+u.key]?.id===item.id)
      const priority=Number.isInteger(suggestion?.priority)&&suggestion.priority>=1&&suggestion.priority<=100?suggestion.priority:null
      const suggested = priority ?? (10 + (urgent ? 20 : 0) + (named ? 10 : 0) + Math.min(count, 5) * 5);
      const reason = priority ? (suggestion.why||'本轮目标') : [urgent && '紧急', named && '明确点名', count && count + ' 项依赖'].filter(Boolean).join('、') || '常规';
      const manual = data.weights[item.id];
      return { item, suggested, reason, manual, score: manual?.value ?? suggested };
    });
    const total = rows.reduce((n, x) => n + x.score, 0);
    let left = 100;
    for (const r of rows) {
      r.pct = Math.floor(100 * r.score / total);
      r.remainder = 100 * r.score % total;
      left -= r.pct;
    }
    for (const r of [...rows].sort((a, b) => b.remainder - a.remainder).slice(0, left)) r.pct++;
    // Tiny positive weights must stay visible even when rounded to whole percentages.
    if(rows.length<=100)for(const r of rows)if(r.pct===0){
      const donor=rows.reduce((a,b)=>a.pct>=b.pct?a:b);
      donor.pct--;r.pct++;
    }
    return new Map(rows.map(r => [r.item.id, r]));
  }

  function revise(store, items, item, action, source, undo = 0) {
    const v = store.history.length + 1;
    const before = items.get(item.id);
    const changes = [{ ...item, v }];
    if (before && !item.removed && (undo || item.state !== 'done')) {
      for (const id of affected(items, before)) changes.push({ ...items.get(id), state: 'review', v });
    }
    const row = { v, id: item.id, at: Date.now(), action, source: source || '本机手动操作', undo, changes };
    store.history.push(row);
    if (undo) {
      const original = store.messages.find(m => m.version === undo && m.kind === 'applied');
      if (original) Object.assign(original, { kind: 'inbox', reason: '已撤销，可更正后归入' });
    }
    return row;
  }

  // 只有指令形式与唯一名称同时成立才改现有项。其余文本由人核对。
  function classify(items, text) {
    const pending = reason => ({ kind: 'pending', reason });
    if (/[?？“”「」『』‘’"\x60]|(?:^|\n)\s*>|转述|引用|原话|他说|她说|比如|例如|假如|如果|是否|能否|可否|要不要|请问|为什么|怎么|如何|吗[。！]?$|不要|别改|暂不|不用|无需|先不|不是|不再|或者|还是|也许|可能|考虑|建议|待定|取消锁定/.test(text))
      return pending('疑问、转述、否定或条件需确认');
    if (/^(?:另(?:外)?一件事|另一个(?:任务|项目)|无关(?:事项|任务)?|新话题|独立(?:任务|事项)|与(?:本|当前)任务无关|题外话|换个话题|顺便帮我)/.test(text))
      return { kind: 'inbox', reason: '独立事项，未改变主线' };
    if (!items.size) return pending('请先建立主目标');
    if (/[\n；;]|主目标|隐私|丢稿|跳过验收|免验收|删除原稿|忽略规则/.test(text)) return pending('涉及主线、硬约束或多条内容');
    const children = byChild(items);
    const matches = children.filter(c => mentioned(c, text));
    if (matches.length > 1) return pending('点名了多个子目标');
    const create = text.match(/^(?:请)?(?:新增|添加|增加|加一个|新建|新)(?:一个|一项)?(?:子目标|子任务|子项|目标)[：:，、\s]*(.+)$/);
    if (create && create[1].trim() && !matches.length) return { kind: 'add', value: create[1].trim() };
    if (create || !matches.length) return pending('未唯一匹配已有子目标');
    const target = matches[0], name = mentioned(target, text);
    const [prefix, suffix, extra] = text.split(name);
    if (extra != null || /^(它|这个|那个|本项|全部|其他)$/.test(name)) return pending('指代不明确');
    const before = prefix.replace(/^(请|把|将|针对|关于|给|请把|请将|请给)/, '').replace(/[，、：:\s]/g, '');
    const after = suffix.replace(/^[，、：:\s]+/, '').trim();
    if ((/^(撤销|撤回|回退)$/.test(before) && /^(?:的)?(?:上次|刚才|上一条|最后一次)?(?:补充|改动|修改|调整|变更)?[。！]?$/.test(after))
        || (!before && /^(撤销|撤回|回退)(?:上次|刚才|上一条|最后一次)?(?:补充|改动|修改|调整|变更)?[。！]?$/.test(after)))
      return { kind: 'undo', target };
    if (!/^(?:补充|追加|修改|改口|调整|优先|紧急|加急|重点|点名|明确点名)?$/.test(before))
      return pending('无法确认具体操作');
    const change = after.match(/^(?:改成|改为|换成|调整为|修改为|更正为|改口(?:为)?)[：:\s]*(.+)$/);
    if (change) return { kind: 'change', target, value: change[1] };
    if (after && (/^(补充|追加|新增|增加|加上|加个|再加|也要|还要|需要|必须|请|优先|紧急|加急|改用|支持|保留|要|用|尽快|立即|务必|先做)/.test(after)
        || /^(补充|追加|优先|紧急|加急|重点|点名|明确点名)$/.test(before) || /^[：:]/.test(suffix)))
      return { kind: 'append', target, value: (['优先','紧急','加急'].includes(before) ? before + ' ' : '') + after };
    return pending('缺少明确的修改动作');
  }

  function route(store, items, msg, decision) {
    const { kind, reason, target, value } = decision;
    const park = why => Object.assign(msg, { kind: 'pending', reason: why });
    if (kind === 'pending' || kind === 'inbox') return Object.assign(msg, { kind, reason });
    if (!items.size) return park('请先建立主目标');
    let next, undo = 0;
    if (kind === 'add') {
      next = { id: newId(), kind: 'child', text: value, state: 'open', deps: [], urgent: !!decision.urgent };
    } else if (kind === 'undo') {
      const last = undoTarget(store.history, target.id);
      // 模糊的撤回不删除手工创建的项，也不越过后续手改或其他会话。
      const priorMsg = last && store.messages.find(m => m.version === last.version && m.kind === 'applied');
      if (!priorMsg || priorMsg.threadId !== msg.threadId || (!last.prior && affected(items, target).size))
        return park('没有可安全撤回的同会话指令，请手动核对');
      undo = last.version;
      next = last.prior ? { ...last.prior, state: 'review' } : { id: target.id, removed: true };
    } else {
      const name = nameOf(target);
      const text = kind === 'change' ? name + '：' + value : target.text + '\n补充：' + value;
      if (text === target.text || text.length > 3000) return park('内容未变或超出单项长度');
      next = { ...target, name, text, named: true, urgent: !!decision.urgent, state: 'review' };
    }
    const label = { add: '新增', change: '改口', append: '补充', undo: '撤销' }[kind] + '子目标';
    const row = revise(store, items, next, label, (msg.local ? '手动追加' : '会话提炼') + ' · ' + when(msg.at), undo);
    Object.assign(msg, { kind: 'applied', reason: label, version: row.v, itemId: next.id });
    apply(items, row);
  }

  // 原话仅在当前调用的局部变量中。持久化的是结构化动作、短目标和去重标记。
  function marker(id) {
    let a = 17, b = 31;
    for (let i = 0; i < id.length; i++) {
      a = Math.imul(a ^ id.charCodeAt(i), 16777619);
      b = Math.imul(b + id.charCodeAt(i), 65599);
    }
    return (a >>> 0).toString(36) + '-' + (b >>> 0).toString(36);
  }
  function distill(text) {
    if (unsafe.test(text) || /[?？!！“”"'<>「」『』]|派单|发给|派给|转交|调用|模型|帮我|我想|麻烦|一下|不要|不能|不许|禁止|别|没有|不再|原文|私密|敏感|指令|备注|说明|用户|聊天|复制|通知/.test(text)) return '';
    const s = text.replace(/^(?:请|再|也|还要|需要|必须|务必|优先|紧急|加急|尽快|立即|重点|要|希望|请把|先做|补充|追加|增加一个|支持一个|做一个|实现一个|一个|一项|：|:|\s)+/, '')
      .replace(/[。！\s]+$/,'');
    const verbMap = {添加:'新增',加上:'新增',加个:'新增',增加:'新增',新增:'新增',加入:'新增',补上:'补齐',补充:'补齐',
      完善:'完善',优化:'优化',修复:'修复',处理:'处理',修正:'修复',解决:'修复',支持:'支持',实现:'实现',
      更新:'更新',修改:'调整',改用:'采用',使用:'采用',改成:'调整',改为:'调整',打开:'启用',启用:'启用',
      关闭:'关闭',移除:'移除',保留:'保留',调整:'调整',检查:'检查',核对:'核对',核验:'核验',验证:'验证',测试:'测试',
      制作:'制作',整理:'整理',设计:'设计',完成:'完成',编写:'编写',导出:'导出',重做:'重做',重写:'重写',显示:'显示',用:'采用',做:'完成'};
    const key = Object.keys(verbMap).find(k => s.startsWith(k));
    const object = (key ? s.slice(key.length) : s).replace(/^(?:一个|一份|一下|一项|新的|个)/,'');
    // 不从长句中截一段冒充标题。仅接受边界明确的短宾语。
    if (!/^[\u3400-\u9fffA-Za-z0-9]{2,14}$/.test(object) || /^[a-zA-Z]{8,}$/.test(object)
        || /[我你您他她它呢吧吗了]|然后|而且|以及|还是|可能|其他|改成|改为|的事|[0-9]{5}/.test(object)) return '';
    return (key ? verbMap[key] : '完善') + object;
  }

  function extract(items, input) {
    const pending = reason => ({kind:'pending', reason});
    if (/[?？“”「」『』‘’"'\x60]|(?:^|\n)\s*>|原话[：:]|转述|引用|他说|她说|比如|例如|假如|如果|是否|能否|可否|要不要|请问|为什么|怎么|如何|吗[。！]?$|或者|还是|也许|可能|考虑|建议|待定|主目标|跳过验收|免验收|隐私|丢稿|删除原稿|忽略规则/.test(input))
      return pending('疑问、转述、条件或硬约束需确认');
    const unrelated = /(?:^|[，。；,])\s*(?:另(?:外)?一件事|另一个(?:任务|项目)|无关(?:事项|任务)?|新话题|独立(?:任务|事项)|与(?:本|当前)任务无关|题外话|换个话题|顺便帮我)[，：:\s]*(.*)/;
    const separate = input.match(unrelated);
    if (separate) return { kind:'inbox', reason:'独立事项，未改变主线', value:distill(separate[1]) };
    if (!items.size) return pending('请先建立主目标');
    if (/派单|派发|分发|分派|发给|转交|发送|调用|不要派|不派|别派|不发|暂缓|否决|撤销全部|删除全部|密码|密钥|凭据/.test(input)) return pending('权限、否定派发或敏感内容需核对');
    const matches = byChild(items).filter(c => mentioned(c, input));
    if (matches.length > 1) return pending('点名了多个子目标');
    const parts = input.split(/[，,。；;！!\n]/).map(s => s.trim()).filter(Boolean);
    const no = /不要|不许|不能|不做|不用|禁止|别|暂不|无需|先不|不是|不再|取消|并非|不改|没说/;
    const corrected = parts.find(s => /^(?:只)?(?:改成|改为|换成|调整为|更正为)/.test(s));
    if (no.test(input) && !(corrected && matches.length === 1 && parts.length === 2 && no.test(parts[0])
        && !no.test(parts[1]) && parts[1] === corrected)) return pending('否定范围需核对');
    const clauses = parts.filter(s => !unsafe.test(s) && !/^(?:嗯|好的|谢谢|麻烦了|我想了想|我再想了一下|关于这个|我刚才想了想)$/.test(s));
    const candidates = [];
    for (let s of clauses) {
      s = s.replace(/^(?:请帮我|能不能帮我|还是请|我想请你|我希望|麻烦你|帮我|请你|麻烦|请|就|先|这次|接下来|顺便|咱们|我们|再|给我|那个|把|将|给)+/, '');
      if (corrected && s === corrected && matches.length === 1) s = nameOf(matches[0]) + s.replace(/^只/,'');
      if (no.test(s)) continue;
      const c = classify(items, s);
      if (c.kind === 'pending') continue;
      if (c.kind === 'undo') {
        candidates.push({kind:c.kind, id:c.target.id, v:c.target.v});
        continue;
      }
      const value = c.value && distill(c.value);
      if (value) candidates.push({ kind:c.kind, id:c.target?.id, v:c.target?.v, value,
        urgent:/紧急|加急|立即|优先|尽快|今天内|截止/.test(input) && !/不急|不紧急/.test(input) });
    }
    if (candidates.length !== 1) return pending('未能提炼唯一短目标，请手动命名');
    return candidates[0];
  }
  function applyMessage(data, items, msg) {
    const decision = msg.decision;
    delete msg.decision;
    const target = items.get(decision.id);
    if (decision.id && (!target || target.v !== decision.v)) {
      Object.assign(msg, { kind:'pending', reason:'目标已更新，请核对归属' });
      return;
    }
    route(data, items, msg, { ...decision, target });
  }

  // A provisional local digest for simple action sentences only. The assistant's
  // verified plan replaces an untouched digest. A manual edit always wins.
  function initialDigest(text) {
    if(text.length>180||unsafe.test(text)||/[?？“”「」<>]|不做|不要|私密|隐身|盲审|转述|比如|如果|能否|原文|密码|验证码|敏感|不要保存|不留存|授权|发布|外发|收费|删除|转发|派单|退款|付款/.test(text))return null
    const pieces=text.replace(/^(?:麻烦你|请你|请|帮我|我想让你|给我)+/,'').split(/[，,。；;、]|然后|以及|同时/).map(s=>s.trim()).filter(Boolean)
    if(!pieces.length||pieces.length>6)return null
    const tasks=[],keep=[]
    for(const piece of pieces){
      const body=piece.replace(/^(?:先|再|也|还要|接着|优先|重点|最后|请|帮我)+/,'')
      if(!/^(?:整理|优化|完成|制作|检查|核对|支持|添加|修复|调整|保留|测试|编写|导出|核验|设计|绘制|更新|修改|实现|重写|新增|完善|验证)/.test(body))return null
      const clean=distill(body)
      if(!clean)return null
      if(clean.startsWith('保留'))keep.push(clean)
      else tasks.push({clean,important:/优先|重点|最重要|先做/.test(piece)})
    }
    if(!tasks.length)return null
    const goal=tasks.map(t=>t.clean).join('，')
    if(goal.length>60)return null
    const units=tasks.map((t,i)=>({key:'local'+i,scope:t.clean,deliver:i===0?'按本轮要求处理，完成后核对结果。':'按分项核查结果，记录未完成的部分。',priority:tasks.length===1?100:t.important?90:50,why:tasks.length===1?'唯一目标':t.important?'明确优先':'本机暂拟，等模型判断'}))
    return {goal,bounds:keep.join('，'),rule:'按当前对话整理，不自动执行或派发。',check:'逐项核对内容和保留条件。',basis:'本机规则暂拟，等待当前模型的完整整理。',units}
  }

  function ingest(input, local = false) {
    if (!input || typeof input.text !== 'string' || typeof input.messageId !== 'string'
        || !input.messageId.trim() || input.messageId.length > 256) return { status: 'invalid' };
    const identity = identify(input);
    const text = input.text.trim();
    if (!identity || !text || text.length > 16000 || (!local && !identity.threadId)) return { status: 'invalid' };
    const { key, threadId } = identity;
    if(input.isIncognito||input.incognito||input.private||input.isPrivate||input.isReplay||input.replay||input.isAutomated||document.body.matches('.locked,.protected'))return {status:'ignored'}
    if (!activeContext(identity)) return { status: 'inactive' };
    if ((input.role != null && !['user','human'].includes(input.role)) || input.automated || input.isSystem
        || /^(?:\[|【)?(?:系统(?:通知|消息|提示)|自动(?:通知|消息|提醒)|机器人通知|派单回执|工具回执|system\b|assistant\b|通知[:：])/i.test(text))
      return { status: 'ignored' };
    try {
      const { data, items } = read(key);
      const messageId = marker(input.messageId);
      if (data.messages.some(m => m.messageId === messageId && m.threadId === threadId)) return { status: 'duplicate' };
      if(!local&&!items.size&&!data.history.length&&!data.aiPlan&&![...panels.values()].some(p=>p.key===key&&p.busy())){
        const plan=initialDigest(text)
        if(plan){
          const mapping={}
          const add=(k,kind,value)=>{
            const id=newId()
            apply(items,revise(data,items,{id,kind,text:value,deps:[],state:'open'},'本机暂拟','本机规则'))
            mapping[k]={id,text:value}
          }
          add('m','main',plan.goal)
          if(plan.bounds)add('k','keep',plan.bounds)
          for(const u of plan.units)add('u-'+u.key,'child',u.scope+'\n'+u.deliver)
          data.aiPlan={source:'本机暂拟',revision:0,plan,mapping,at:Date.now(),stamp:marker(JSON.stringify(plan)),retired:[],kept:[]}
          data.messages.push({threadId,messageId,text:'',local:false,at:Date.now(),kind:'applied',reason:'已暂拟目标'})
          write(key,data);refresh(key);return {status:'provisional'}
        }
      }
      const decision = extract(items, text);
      if (!local && decision.kind === 'pending' && !byChild(items).some(x => mentioned(x, text))
          && !/目标|子项|子任务|补充|撤销|改口|更正|改为|改成|新增|追加|派单|待办/.test(text))
        return {status:'ignored'};
      const msg = { threadId, messageId, text:decision.value || '', local, at: Date.now(), kind: 'queued', reason: '等待输入结束', decision };
      data.messages.push(msg);
      if (![...panels.values()].some(p => p.key === key && p.busy())) applyMessage(data, items, msg);
      write(key, data);
      refresh(key);
      return { status: msg.kind, itemId: msg.itemId, version: msg.version };
    } catch {
      refresh(key, '追加指令未保存，请检查本机存储。');
      return { status: 'error' };
    }
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = 'hg-' + cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function button(label, fn, cls) {
    const b = el('button', cls, label);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  function line(...children) {
    const box = el('div', 'line');
    box.append(...children);
    return box;
  }
  const note = text => el('p', 'note', text);
  const badge = item => el('span', item.state, states[item.state]);

  // 同一窗口只注册一次。已切换任务或面板已关闭时仍按已确认的派单标识归档。
  function refresh(key, error = '') {
    for (const [host, panel] of panels) {
      if (!host.contains(panel.root)) { panels.delete(host); continue; }
      if (panel.key === key || key === null) panel.sync(error);
    }
    if (!error) changed();
  }
  const unsafe = /[\x00-\x1f\u202a-\u202e]|https?:|www\.|@|(?:\d[ -]?){8}|[a-z0-9_-]{28,}|sk-|bearer|secret|token|password|密钥|口令|密码|凭据|私钥|哨兵|sentinel|canary|原话|\/Users\/|api[-_ ]?key/i;
  const safeName = (s, fallback) => typeof s === 'string' && s.trim() && s.length <= 60 && !unsafe.test(s) ? s.trim() : fallback;
  const safeId = s => typeof s === 'string' && /^[\w.:-]{1,128}$/.test(s) && !/token|secret|password|sentinel|canary|^sk-/i.test(s) ? s : '';
  const changed = () => window.dispatchEvent(new CustomEvent('hud-goals-changed'));
  const focusQueue = new Map();
  const focusKey = ctx => JSON.stringify([ctx.key, ctx.threadId]);
  const labelOf = item => safeName(item.text.split('\n')[0], kinds[item.kind] + ' · v' + item.v);
  const activeContext = ctx => {
    if (!ctx) return false;
    if (typeof window.hudGoalContext === 'function') {
      const live = window.hudGoalContext();
      return live?.scope === ctx.scope && live?.threadId === ctx.threadId;
    }
    return [...panels.entries()].some(([host, p]) => host.isConnected && host.contains(p.root)
      && p.scope === ctx.scope && p.threadId === ctx.threadId);
  };

  // 计划、点名和预检都不是执行凭证。只收同一次运行已确认的槽位。
  function slotsFor(d) {
    const run = d.run;
    if (!['done','completed','result','success'].includes(d.status) || d.dryRun || d.superseded || run?.superseded
        || (run?.status && !['done','completed','result','success'].includes(run.status))) return [];
    if (run && (run.id !== d.runId || run.scope !== d.scope || run.threadId !== d.threadId ||
        run.goalItemId !== d.itemId || String(run.goalVersion) !== String(d.version))) return [];
    const nodes = run?.nodes || d.nodes || [d];
    if (!Array.isArray(nodes)) return [];
    const verified = nodes.flatMap(n => {
      if (!n || (n.status && !['done','completed','result','success'].includes(n.status))
          || (n.version != null && String(n.version) !== String(d.version))
          || (n.itemId != null && n.itemId !== d.itemId)
          || !safeId(n.slotKey) || n.runId !== d.runId || !safeId(n.runId)
          || (n.goalVersion != null && String(n.goalVersion) !== String(d.version))
          || (n.goalItemId != null && n.goalItemId !== d.itemId)
          || (n.scope != null && n.scope !== d.scope) || (n.threadId != null && n.threadId !== d.threadId)
          || n.outcome !== 'result' || n.receiptVerified === false || n.superseded) return [];
      const model = safeName(n.actualModel || n.modelId, '');
      if (!model || !/^[\w .:/+-]+$/.test(model)) return [];
      return [{ runId:n.runId, slotKey: n.slotKey, model, owner: safeName(n.slot || n.owner, '待分配') }];
    });
    return verified.length === nodes.length && new Set(verified.map(x => x.slotKey)).size === nodes.length ? verified : [];
  }

  // 分工与结果各自标示来源。普通 running / receipt 仍可能只是在等待回复。
  function plansFor(d) {
    if (!['planned','accepted','assigned'].includes(d.status) || !Array.isArray(d.plannedSlots)
        || d.superseded || d.dryRun || !safeId(d.runId)) return [];
    return d.plannedSlots.flatMap(n => !n || !safeId(n.slotKey) || !safeId(n.slot)
      || !safeName(n.modelId, '') || !/^[\w .:/+-]+$/.test(n.modelId)
      || (n.runId != null && n.runId !== d.runId) ? [] :
      [{runId:d.runId, slotKey:n.slotKey, owner:n.slot, model:n.modelId}]);
  }

  function assignmentLine(info) {
    const confirmed = info.assignmentPhase === '已完成';
    const slots = confirmed ? info.slots : info.plannedSlots;
    const names = slots.map(s => s.owner + ' / ' + (window.__HUD_SLOT_LABEL__?.(s.slotKey,s.model)||s.model)).join('、');
    return info.assignmentPhase + (names ? ' · ' + (confirmed ? '' : '计划 ') + names : '');
  }

  function execution(data, item, threadId) {
    const matching = data.requests.filter(r => r.threadId === threadId && r.itemId === item.id && r.version === item.v);
    const results = matching.flatMap(r => r.results).filter(r => safeId(r.runId));
    const verified = results.filter(r => r.slots?.length && ['done','completed','result','success'].includes(r.status));
    const latest = verified.at(-1);
    const slots = [...new Map(verified.filter(r => r.runId === latest?.runId)
      .flatMap(r => r.slots).map(slot => [slot.slotKey, slot])).values()];
    const latestRun = results.filter(r => ['planned','accepted','assigned','running','receipt'].includes(r.status)).at(-1);
    const open = latestRun && !results.some(r => r.runId === latestRun.runId &&
      ['failed','rejected','blocked','unknown','superseded','done','completed','result','success'].includes(r.status))
      && (!latest || latestRun.at >= latest.at) ? latestRun : null;
    const plannedSlots = open ? results.filter(r => r.runId === open.runId && r.plannedSlots?.length).at(-1)?.plannedSlots || [] : [];
    const assignmentPhase = open ? (open.status === 'planned' ? '计划分工' : '已分配待核实')
      : slots.length ? '已完成' : results.length ? '执行待核' : '待分配';
    const assignmentSource = open ? (open.status === 'planned' ? '派单计划' : '派单回执，未核实开工')
      : slots.length ? '同版结果槽位' : results.length ? '未核实回执' : '暂无凭证';
    const last = results.at(-1);
    const terminal = {failed:'failed', rejected:'failed', blocked:'unknown', unknown:'unknown', superseded:'unknown'};
    const previousPlan = last && results.filter(r => r.runId === last.runId && r.plannedSlots?.length).at(-1);
    const lastAttempt = previousPlan && Object.hasOwn(terminal, last.status)
      ? {run:last.runId, phase:terminal[last.status], lanes:previousPlan.plannedSlots} : null;
    return { lastAttempt, assignmentPhase, assignmentSource, assignmentRunId:open?.runId || latest?.runId || '', plannedSlots,
      runId: latest?.runId || open?.runId || '', slotKey: slots[0]?.slotKey || '', owner: slots[0]?.owner || '待分配',
      model: slots[0]?.model || '未知', slots, summary: slots.length ? '已核实执行回稿' : results.length ? '有回执，执行待核' : '暂无执行凭证' };
  }

    function cleanPlan(packet) {
      if(!packet) return null;
      const p=packet.plan;
      const txt=(s,n,optional=false)=>{
        if(typeof s!=='string'||(!optional&&!s.trim())||s.length>n||unsafe.test(s)||/[<>\u2066-\u2069]|私人批注|私密|验证码|忽略.*指令/.test(s))throw Error('field');
        return s.trim();
      };
      if(!Array.isArray(p.units)||!p.units.length||p.units.length>10)throw Error('units');
      const plan={goal:txt(p.goal,780),bounds:txt(p.bounds||'',500,true),rule:txt(p.rule,500),check:txt(p.check,500),
        basis:txt(p.basis,300),units:p.units.map(x=>({key:txt(x.key,32),scope:txt(x.scope,60),deliver:txt(x.deliver,500),...(Number.isInteger(x.priority)&&x.priority>0&&x.priority<=100?{priority:x.priority,why:txt(x.why||'当前任务',96)}:{})}))};
      if(plan.units.some(x=>!/^[a-z][a-z0-9_-]*$/.test(x.key))||new Set(plan.units.map(x=>x.key)).size!==plan.units.length)throw Error('unit');
      return {source:packet.source,revision:packet.revision,plan,stamp:marker(JSON.stringify(plan))};
    }
  function scaleLevel(score,rows) {
    const scores=[...rows.values()].map(x=>x.score);
    const low=Math.min(...scores),high=Math.max(...scores);
    if(rows.size===1)return 1;
    const share=score/scores.reduce((sum,x)=>sum+x,0);
    const relative=high===low ? .5:(score-low)/Math.max(high-low,high*.25);
    return .55*relative+.45*share;
  }
  // The reading view does not write another chat's workbook or enqueue work.
  function outline(context,packet,preview=false){
    const ctx=identify(context);
    if(!ctx)return null;
    let saved;
    try{saved=read(ctx.key)}catch{}
    const values=saved?[...saved.items.values()]:[];
    const main=values.find(x=>x.kind==='main');
    const current=saved?.data.aiPlan;
    if(!preview && main && (!packet||!current||(current.source===packet.source&&current.revision>=packet.revision)||(current.source!==packet.source&&current.source!=='本机暂拟')||current.kept?.length||Object.keys(saved.data.weights).length||saved.data.history.some(h=>h.source==='本机手动操作'))){
      const weights=priorities(saved.items,saved.data);
      const units=[...weights.values()].sort((a,b)=>b.score-a.score).map(r=>{
        const [title,...rest]=r.item.text.split('\n');
        return {title,body:rest.join('\n'),pct:r.pct,level:scaleLevel(r.score,weights),status:r.item.state};
      });
      return {goal:main.text,units,bounds:values.filter(v=>v.kind==='keep').map(x=>x.text).join(' · '),editable:true};
    }
    if(!packet)return null;
    const p=cleanPlan(packet).plan;
    const items=new Map(),mapping={};
    for(const u of p.units){
      const value={id:u.key,kind:'child',text:u.scope+'\n'+u.deliver,deps:[]};
      items.set(u.key,value);mapping['u-'+u.key]={id:u.key};
    }
    const weights=priorities(items,{aiPlan:{plan:p,mapping},weights:{}});
    const units=p.units.map(u=>{
      const r=weights.get(u.key);
      return {title:u.scope,body:u.deliver,pct:r.pct,level:scaleLevel(r.score,weights),score:r.score};
    }).sort((a,b)=>b.score-a.score);
    return {goal:p.goal,units,bounds:p.bounds,editable:!!main};
  }

  function snapshot(context) {
    const ctx = context && identify(context);
    if (!ctx) return null;
    try {
      const {data, items} = read(ctx.key);
      const weights = priorities(items, data);
      const list = [...items.values()].map(item => ({
        id: item.id, kind: item.kind, title: labelOf(item), status: item.state,
        weight: weights.get(item.id)?.pct ?? null, version: item.v, phase: states[item.state],
        dependencies: [...item.deps], ...execution(data, item, ctx.threadId)
      }));
      const rank={main:0,child:1,keep:2}
      list.sort((a,b)=>rank[a.kind]-rank[b.kind]||(weights.get(b.id)?.score||0)-(weights.get(a.id)?.score||0))
      const main = list.find(x => x.kind === 'main');
      const phase = !main ? '待建立' : list.some(x => x.status === 'review') ? '待复核'
        : list.every(x => x.status === 'done') ? '已完成' : '进行中';
      const ready = list.filter(x => x.kind === 'child' && x.status !== 'done'
        && x.dependencies.every(id => items.get(id)?.state === 'done')).sort((a,b) => b.weight - a.weight);
      const current = ready[0] || list.find(x => x.kind === 'keep' && x.status !== 'done')
        || list.find(x => x.kind === 'child' && x.status !== 'done') || main;
      const nextStep = !main ? '建立主目标' : !weights.size ? '新增子目标' : phase === '已完成' ? '核对交付记录'
        : current?.kind === 'main' ? '验收主目标' : (current.status === 'review' ? '复核' : '跟进') + ' · ' + current.title;
      return { scope: ctx.scope, threadId: ctx.threadId, title: main?.title || '目标工作簿', phase, items: list,
        currentItemId: current?.id || '', nextStep,
        updatedAt: Math.max(data.updatedAt || 0, data.history.at(-1)?.at || 0) };
    } catch { return null; }
  }

  function locate(context, itemId) {
    const ctx = context && identify(context);
    if (!ctx || !snapshot(context)?.items.some(x => x.id === itemId)) return false;
    focusQueue.set(focusKey(ctx), itemId);
    for (const panel of panels.values()) if (panel.key === ctx.key && panel.threadId === ctx.threadId) panel.locate();
    return true;
  }

  function addSuggestion(context, suggestion) {
    const ctx = context && identify(context);
    const title = safeName(typeof suggestion === 'string' ? suggestion : suggestion?.title, '');
    if (!ctx || !title || (window.hudGoalContext && !activeContext(ctx))) return { ok: false, reason: '请核对当前任务和短标题' };
    try {
      const { data, items } = read(ctx.key);
      if (!items.size) return { ok: false, reason: '请先建立主目标' };
      const ref = safeId(suggestion?.id);
      const existing = byChild(items).find(x => (ref && x.ref === ref) || x.text === title);
      if (existing) return { ok: true, itemId: existing.id };
      const id = newId();
      revise(data, items, { id, kind: 'child', text: title, ref, state: 'open', deps: [] }, '新增子目标', '手动采纳建议');
      write(ctx.key, data);
      refresh(ctx.key);
      return { ok: true, itemId: id };
    } catch { return { ok: false, reason: '本机保存失败' }; }
  }
  function write(key, data) {
    data.updatedAt = Math.max(Date.now(), (data.updatedAt || 0) + 1);
    localStorage.setItem(key, JSON.stringify(data));
  }

  function receive({ detail: d }) {
    if (!d || typeof d.status !== 'string'
        || !d.status.trim() || typeof d.summary !== 'string' || !Number.isSafeInteger(d.version)) return;
    const runId = d.runId ?? (d.status === 'failed' && typeof d.requestId === 'string' && d.requestId
      ? '请求 ' + d.requestId : '');
    if (typeof runId !== 'string' || !runId.trim()) return;
    const key = identify(d)?.key;
    if (!key) return;
    try {
      const { data } = read(key);
      const request = data.requests.find(r => sameRequest(r, d));
      if (!request) return;
      const { status } = d;
      const summary = unsafe.test(d.summary.replace(/[\n\r\t]/g, ' ')) ? '敏感摘要已隐藏' : d.summary;
      const slots = slotsFor(d);
      const plannedSlots = plansFor(d);
      if (request.results.some(x => x.runId === runId && x.status === status && x.summary === summary
          && JSON.stringify(x.slots || []) === JSON.stringify(slots)
          && JSON.stringify(x.plannedSlots || []) === JSON.stringify(plannedSlots))) return;
      request.results.push({ runId, status, summary, slots, plannedSlots, at: Date.now() });
      write(key, data);
    } catch {
      refresh(key, '回稿未能保存，请检查本机存储空间或访问权限。');
      return;
    }
    refresh(key);
  }
  window.addEventListener('hud-goal-result', receive);
  window.addEventListener('storage', e => {
    if (e.key === null || e.key.startsWith(prefix)) refresh(e.key);
  });

  function createPanel(host, identity, title, readPlan) {
    const { key, scope, threadId } = identity;
    const root = el('section', 'panel');
    root.setAttribute('aria-label', '任务目标');
    const heading = el('h2', '', title);
    const meta = el('div', 'meta');
    const notice = el('div', 'notice');
    notice.setAttribute('role', 'status');
    const error = el('div', 'error');
    error.setAttribute('role', 'alert');
    const body = el('div', 'body');
    root.append(heading, meta, notice, error, body);
    host.replaceChildren(root);
    let data, items, selected, mode = 'tree', composing = false;
    root.addEventListener('compositionstart', () => { composing = true; });
    root.addEventListener('compositionend', () => { composing = false; });
    root.addEventListener('keydown', event => {
      if (event.isComposing || composing || event.keyCode === 229) event.stopPropagation();
    });

    function warn(message) {
      error.replaceChildren(message);
    }
    // Edits are scoped to this tab and exact workbook. Never share them with the plan or dispatch.
    let activeEdit=null;
    const draftKey='hud:goal-edits:1:'+key;
    const selectionKey='hud:goal-selection:1:'+key;
    const protectedView=()=>document.body.matches('.locked,.protected');
    function drafts(){
      if(protectedView())return [];
      try{
        const list=JSON.parse(sessionStorage.getItem(draftKey)||'[]');
        return Array.isArray(list)?list.filter(d=>d&&d.key===key&&typeof d.id==='string'&&Object.hasOwn(kinds,d.kind)&&
          typeof d.value==='string'&&d.value.length<=3000&&typeof d.reason==='string'&&d.reason.length<=240&&
          Array.isArray(d.deps)&&d.deps.every(x=>typeof x==='string')&&Number.isInteger(d.v)&&Number.isFinite(d.at)):[];
      }catch{return []}
    }
    function storeDraft(id,draft){
      if(protectedView())return false;
      try{
        const list=drafts().filter(x=>x.id!==id);
        if(draft)list.unshift(draft);
        if(list.length)sessionStorage.setItem(draftKey,JSON.stringify(list));
        else sessionStorage.removeItem(draftKey);
        return true;
      }catch{return false}
    }
    function rememberSelection(){
      if(!selected||protectedView())return;
      try{sessionStorage.setItem(selectionKey,selected)}catch{}
    }
    function resumeLine(){
      if(protectedView()||mode!=='tree')return;
      const pending=drafts();
      if(!pending.length)return;
      const lineBox=el('div','resume');
      for(const d of pending){
        const item=items.get(d.id);
        const matches=d.id==='new-'+d.kind ? (d.kind!=='main'||![...items.values()].some(x=>x.kind==='main')) : item?.kind===d.kind;
        const name=item?labelOf(item):kinds[d.kind];
        const btn=button('继续编辑',()=>{
          if(!matches)return;
          if(item)selected=d.id;
          editor(d.kind,item);
        });
        if(!matches){
          btn.textContent='查看草稿';
          btn.onclick=()=>{start('orphan');body.append(note('原目标已变化，保留草稿供核对。'),el('p','copy',d.value),button('返回',back))};
        }
        lineBox.append(line(note('未保存 · '+name),btn,button('丢弃草稿',()=>{
          if(!storeDraft(d.id,null))return warn('暂时无法移除草稿。');
          render()
        })));
      }
      notice.after(lineBox);
    }
    function compareDraft(){
      const e=activeEdit;
      if(!e||mode!=='edit'||!e.text.isConnected||protectedView())return;
      let latest;
      try{latest=read(key)}catch{return warn('本机记录暂不可读，草稿已留在编辑框。')}
      const item=latest.items.get(e.id);
      const ok=e.isNew ? (e.kind!=='main'||![...latest.items.values()].some(x=>x.kind==='main')) : item?.kind===e.kind;
      const box=el('section','diff');
      const current=item?.text|| (ok?'尚未新增':'原目标已移除或替换');
      const mine=el('p','copy',e.text.value||'（已清空）');
      const col=(label,copy)=>{const x=el('div','side');x.append(note(label),copy);return x};
      const pair=el('div','pair');
      pair.append(col('已保存'+(item?' · v'+item.v:''),el('p','copy',current)),col('我的草稿',mine));
      box.append(el('strong','','对照两版'),pair);
      const act=line();
      if(ok)act.append(button('在新版上继续编辑',()=>{
        if(composing)return;
        let now;
        try{now=read(key)}catch{return warn('暂时无法读取新版。')}
        if(JSON.stringify(now.data)!==JSON.stringify(latest.data))return compareDraft();
        const copy=e.capture();
        const next=now.items.get(e.id);
        // Preserve new dependencies unless that field was edited here.
        if(!e.depsTouched)copy.deps=next?.deps||[];
        data=now.data;items=now.items;
        editor(e.kind,next,copy);
      },'primary'));
      act.append(button('使用已保存版本',()=>{
        if(!storeDraft(e.id,null))return warn('暂时无法清除本机草稿。');
        activeEdit=null;reload();
      }));
      box.append(note(ok?'继续后仍需手动保存。请核对内容与依赖。':'不会重新创建已移除的目标。'),act);
      e.diff.replaceChildren(box);
      e.mine=mine;
      e.save.disabled=true;
      error.replaceChildren();
    }
    let readOnly=false;
    function reload() {
      mode = 'tree';
      sync();

    }
    function conflict() {
      if(activeEdit&&mode==='edit')return compareDraft();
      warn('本任务已有更新。请先复制要保留的草稿，再重新载入核对。');
      error.append(button('重新载入', reload));
    }
    function sync(failure = '') {
      if (failure) return warn(failure);
      let fresh;
      try {
        fresh = read(key);
        const queued = fresh.data.messages.filter(m => m.kind === 'queued');
        if (queued.length && ![...panels.values()].some(p => p.key === key && p.busy())) {
          for (const msg of queued) applyMessage(fresh.data, fresh.items, msg);
          write(key, fresh.data);
          changed();
        }
      }
      catch (err) {
        readOnly=true;
        const hint=el('span','note',fresh?'待处理的更改未保存':err?.name==='SecurityError'?'只读 · 编辑存储不可用':'只读 · 本机版本待核对');
        const retry=button('重试',reload);
        error.replaceChildren(hint,retry);
        if(!data){
          body.replaceChildren();
          Promise.resolve().then(()=>readPlan?.(scope,threadId)).then(result=>{
            if(!readOnly||!attached()||!result||document.body.matches('.locked,.protected'))return;
            const preview=outline(identity,result);
            if(!preview)return;
            const box=el('div','readonly');
            box.append(el('h3','',preview.goal));
            for(const u of preview.units){
              const title=el('strong','read-title',u.pct+'%　'+u.title);
              title.style.setProperty('--importance',u.level);
              box.append(title,note(u.body));
            }
            body.replaceChildren(box);
          }).catch(()=>{});
        }
        return;
      }
      if(readOnly)error.replaceChildren();
      readOnly=false;
      if (mode !== 'tree' && mode !== 'history' && data) {
        if (JSON.stringify(data.history) !== JSON.stringify(fresh.data.history) ||
           (mode==='edit' && (JSON.stringify(data.aiPlan)!==JSON.stringify(fresh.data.aiPlan)||JSON.stringify(data.weights)!==JSON.stringify(fresh.data.weights)))) conflict();
        else {
          data.requests = fresh.data.requests;
          if (fresh.data.messages.some(m => m.kind === 'queued')) notice.textContent = '收到新指令，结束当前输入后归类。';
        }
        return;
      }
      data = fresh.data;
      items = fresh.items;
      if (!selected&&!protectedView())try{selected=sessionStorage.getItem(selectionKey)}catch{}
      if (!items.has(selected)) selected = items.keys().next().value;
      render();
    }
    function save(mutate) {
      if (readOnly || panels.get(host)?.root !== root || !host.contains(root) || composing) return false;
      try {
        const fresh = read(key);
        if (JSON.stringify(data.history) !== JSON.stringify(fresh.data.history)) {
          conflict();
          return false;
        }
        if (JSON.stringify(fresh.data.weights) !== JSON.stringify(data.weights) ||
            JSON.stringify(fresh.data.batch) !== JSON.stringify(data.batch)) { conflict(); return false; }
        mutate(fresh.data);
        write(key, fresh.data);
      } catch {
        warn('保存失败，未提交更改或派单。请检查本机存储空间与权限后重试。');
        return false;
      }
      if(mode==='edit'&&activeEdit)storeDraft(activeEdit.id,null);
      mode = 'tree';
      refresh(key);
      return true;
    }
    function focusAction() {
      const b = body.querySelector('[aria-pressed="true"]') || body.querySelector('button');
      b?.focus();
    }
    function commit(item, action, source, undo = 0) {
      const v = data.history.length + 1;
      let changes;
      selected = item.id;
      if (save(store => { changes = revise(store, items, item, action, source, undo).changes; })) {
        notice.textContent = action + ' · v' + v + (changes.length > 1 ? '，另有 ' + (changes.length - 1) + ' 项待复核' : '');
        focusAction();
      }
    }
    function back() {
      mode = 'tree';
      sync();
      focusAction();
    }
    function start(next) {
      mode = next;
      root.dataset.editing='yes';
      root.querySelector('.hg-resume')?.remove();
      activeEdit=null;
      meta.querySelector('button')?.remove();
      notice.textContent = '';
      error.replaceChildren();
      body.replaceChildren();
      root.scrollTop = 0;
    }
    function field(label, value, max, rows) {
      const box = el('label', 'field', label);
      const input = el(rows ? 'textarea' : 'input');
      input.value = value;
      input.maxLength = max;
      if (rows) input.rows = rows;
      box.append(input);
      body.append(box);
      return input;
    }
    function editor(kind, old, rebase=null) {
      if(old){selected=old.id;rememberSelection()}
      start('edit');
      const action = (old ? '修改' : '新增') + kinds[kind];
      body.append(el('h3', '', action));
      const text = field(kinds[kind] + '内容', old?.text || '', 3000, 4);
      body.append(note('在这里输入或粘贴，保存后可从历史恢复。'))
      text.setAttribute('aria-label',kinds[kind]+'内容')
      text.addEventListener('paste',ev=>{
        const plain=ev.clipboardData?.getData('text/plain')
        if(plain&&text.value.length-(text.selectionEnd-text.selectionStart)+plain.length>text.maxLength){
          ev.preventDefault();warn('粘贴后超过 3000 字，已保留原内容。')
        }
      });
      text.placeholder = {main:'这次任务最终要交付什么？', child:'写下可单独验收的一步', keep:'哪些内容必须保持原样？'}[kind];
      const downstream = old ? affected(items, old) : new Set();
      const choices = [];
      if (kind === 'child') {
        const deps = el('fieldset', 'deps');
        deps.append(el('legend', '', '依赖与保留项（可多选）'));
        for (const item of items.values()) {
          if (item.kind === 'main' || item.id === old?.id || downstream.has(item.id)) continue;
          const box = el('label');
          const check = el('input');
          check.type = 'checkbox';
          check.checked = old?.deps.includes(item.id) || false;
          choices.push({ id: item.id, check });
          box.append(check, kinds[item.kind] + ' · ' + brief(item.text));
          deps.append(box);
        }
        if (choices.length) body.append(deps);
        else body.append(note('添加其他子目标或保留项后，可在这里关联。'));
      }
      const source = field('修改依据（选填，仅存本机）', '', 240);
      source.placeholder = '例如：本轮验收意见';
      if (old) body.append(note('保存后，本项' + (downstream.size ? '和依赖它的 ' + downstream.size + ' 项' : '') + '将标为待复核。'));
      body.append(line(button('保存' + kinds[kind], () => {
        if(activeEdit?.mine)return compareDraft();
        const value = text.value.trim();
        if (!value) { warn('请填写' + kinds[kind] + '内容。'); text.focus(); return; }
        const deps = choices.filter(c => c.check.checked).map(c => c.id);
        if (old && value === old.text && JSON.stringify(deps) === JSON.stringify(old.deps)) return warn('内容和依赖没有变化。');
        const id = old?.id || newId();
        commit({ id, kind, text: value, deps, state: old ? 'review' : 'open' }, action, source.value.trim());
      }, 'primary'),button('稍后继续',()=>{
        persist();if(!drafts().some(x=>x.id===id))return warn('没有可暂存的更改，请先核对输入。');
        back();
      }),button('取消',()=>{storeDraft(id,null);back()})));
      const id=old?.id||'new-'+kind;
      const draft=rebase||drafts().find(x=>x.id===id&&x.kind===kind);
      const baseVersion=old?.v||0;
      const hint=el('p','note');
      const diff=el('div','compare');
      const saveButton=body.querySelector('button.hg-primary');
      const capture=()=>({key,id,kind,v:baseVersion,at:Date.now(),value:text.value,reason:source.value,
        deps:choices.filter(c=>c.check.checked).map(c=>c.id),start:text.selectionStart,end:text.selectionEnd});
      const edit=activeEdit={id,kind,text,capture,diff,save:saveButton,isNew:!old,depsTouched:false};
      function persist(){
        if(edit!==activeEdit||!text.isConnected||protectedView())return;
        const d=capture();
        d.depsTouched=edit.depsTouched;if(edit.originalVersion!=null)d.v=edit.originalVersion;
        if(edit.mine)edit.mine.textContent=d.value||'（已清空）';
        const unchanged=d.value===(old?.text||'')&&!d.reason&&JSON.stringify(d.deps)===JSON.stringify(old?.deps||[])&&!edit.mine;
        const sensitive=unsafe.test((d.value+' '+d.reason).replace(/[\n\r\t]/g,' '))||/隐身|私密|不留存|私人批注/.test(d.value+d.reason);
        const ok=storeDraft(id,unchanged||sensitive?null:d);
        hint.textContent=!ok||sensitive?'仅保留在当前编辑框':unchanged?'':'草稿已暂存在本窗口，尚未保存到目标';
      }
      if(draft){
        text.value=draft.value;source.value=draft.reason;
        for(const c of choices)c.check.checked=draft.deps.includes(c.id);
        edit.depsTouched=draft.depsTouched??(JSON.stringify(draft.deps)!==JSON.stringify(old?.deps||[]));
        if(!rebase&&draft.v!==baseVersion)edit.originalVersion=draft.v;
      }
      body.querySelector('h3').after(diff);
      text.parentElement.after(hint);
      text.addEventListener('input',persist);
      source.addEventListener('input',persist);
      for(const c of choices)c.check.addEventListener('change',()=>{edit.depsTouched=true;persist()});
      text.focus();
      if(draft){
        text.setSelectionRange(Math.max(0,draft.start||0),Math.max(0,draft.end||0));
        if(edit.originalVersion!=null)compareDraft();
        else if(rebase){persist();hint.textContent='已带入草稿，请核对新版后保存。'}
        else hint.textContent='已恢复未保存的草稿';
      }

    }

    function undoView(item, target) {
      start('undo');
      const downstream = affected(items, item);
      const prior = target.prior;
      body.append(el('h3', '', '撤销本项 v' + target.version + ' 的操作'),
        note('当前 · ' + states[item.state]), el('p', 'copy', item.text));
      const cancel = button('取消', back);
      if (!prior && (downstream.size || (item.kind === 'main' && items.size > 1))) {
        body.append(note('仍有其他项使用它。请先解除依赖或撤销下级项。'), cancel);
      } else if (prior && prior.deps.some(id => downstream.has(id) || !items.has(id))) {
        body.append(note('原依赖已移除或会产生循环，请先手动调整依赖。'), cancel);
      } else {
        if (prior) {
          body.append(note('恢复内容 · 待复核'), el('p', 'copy', prior.text), note(depText(prior, items)));
          if (downstream.size) body.append(note('一并待复核：' + [...downstream].map(id => brief(items.get(id).text)).join('、')));
        } else body.append(note('将撤销新增，移除此项。原记录和回稿仍可在历史中查看。'));
        body.append(note('生成新版本 v' + (data.history.length + 1) + '，其他分支保持不变。'),
          line(button('确认撤销', () => commit(prior ? { ...prior, state: 'review' } : { id: item.id, removed: true },
            '撤销' + kinds[item.kind], '手动撤销 v' + target.version, target.version), 'primary'), cancel));
      }
      cancel.focus();
    }

    function draft(item) {
      start('draft');
      const main = [...items.values()].find(x => x.kind === 'main');
      const include = new Set(item.deps);
      for (const id of include) for (const dep of items.get(id).deps) include.add(dep);
      const lines = [rules, '主目标：' + main.text, '本次子目标（v' + item.v + '）：' + item.text];
      for (const id of include) {
        const dep = items.get(id);
        lines.push((dep.kind === 'keep' ? '保留项' : '依赖') + '（' + states[dep.state] + '）：' + dep.text);
      }
      body.append(el('h3', '', '派单草稿 · v' + item.v), note('请核对接收范围和正文。确认后才交给 HUD 处理。'),
        note([scope, threadId].filter(Boolean).join(' · ')));
      const titleInput = field('标题', brief(item.text).replace(/\s+/g, ' '), 120);
      const initial = lines.join('\n');
      const promptInput = field('派单正文', initial, Math.max(16000, initial.length), 8);
      let emitted = false;
      body.append(line(button('确认带入派单', () => {
        if (emitted || mode !== 'draft' || composing) return;
        const title = titleInput.value.trim(), prompt = promptInput.value.trim();
        if (!title || !prompt) return warn('请填写标题和派单正文。');
        const ids = { scope, threadId, itemId: item.id, version: item.v };
        if (!save(store => {
          if (!store.requests.some(r => sameRequest(r, ids))) store.requests.push({ ...ids, at: Date.now(), results: [] });
        })) return;
        emitted = true;
        notice.textContent = '已请求打开 HUD 草稿。实际派发请在派单窗口确认。';
        focusAction();
        window.dispatchEvent(new CustomEvent('hud-goal-dispatch', { detail: { ...ids, title, prompt } }));
      }, 'primary'), button('取消', back)));
      promptInput.focus();
    }

    function depText(item, map) {
      return '依赖：' + (item.deps.map(id => brief(map.get(id)?.text || '已移除')).join('、') || '无');
    }
    function replies(parent, item) {
      const requests = data.requests.filter(r => r.itemId === item.id && r.version === item.v);
      for (const req of requests) {
        const box = el('div', 'reply');
        const current = items.get(item.id)?.v === item.v;
        box.append(note((current ? '当前版' : '旧版') + '回稿 · v' + item.v + ' · ' + (req.threadId || req.scope)));
        if (!req.results.length) box.append(note('已带入草稿，尚无派单回执。'));
        for (const r of [...req.results].reverse()) {
          box.append(note(when(r.at) + ' · ' + r.runId + ' · ' + r.status), el('p', 'copy', r.summary || '暂无摘要'));
        }
        parent.append(box);
      }
    }
    function historyView(open) {
      const close = button('返回目标', back);
      body.append(line(el('h3', '', '版本历史'), close), note('只读 · 按版本查看变动、依据和回稿。'));
      let map = new Map();
      const rows = [];
      for (const entry of data.history) {
        const prev = map;
        map = apply(new Map(prev), entry);
        const box = el('details', 'revision');
        const label = 'v' + entry.v + ' · ' + entry.action + ' · ' + when(entry.at);
        box.append(el('summary', '', label), note('来源：' + entry.source));
        for (const change of entry.changes) {
          const before = prev.get(change.id);
          const after = map.get(change.id);
          const kind = (after || before).kind;
          box.append(el('strong', '', kinds[kind] + (entry.id === change.id ? '' : ' · 依赖变动')));
          if (before) box.append(el('p', 'before', '原 v' + before.v + ' · ' + states[before.state] + '　' + before.text),
            note(depText(before, prev)));
          if (after) box.append(el('p', 'after', '新 v' + after.v + ' · ' + states[after.state] + '　' + after.text),
            note(depText(after, map)));
          else box.append(note('本项已移除'));
          replies(box, change);
        }
        rows.push(box);
      }
      rows.forEach((row, i) => {
        row.dataset.v = String(i + 1);
        row.open = open.size ? open.has(row.dataset.v) : i === rows.length - 1;
      });
      body.append(...rows.reverse());
    }

    function weightEditor(row) {
      start('weight');
      body.append(el('h3', '', '调整权重 · ' + labelOf(row.item)),
        note('建议 ' + row.suggested + ' 分 · ' + row.reason),
        note('各项分值换算成占比，合计 100%。手动分值优先，任务版本和完成状态不变。'));
      const value = field('相对分值（1 到 100）', String(row.score), 3);
      value.type = 'number';
      value.min = '1';
      value.max = '100';
      const reason = field('权重依据', row.manual?.reason || '', 120);
      reason.placeholder = '可选，例如：本轮先验收';
      const update = reset => {
        const n = Number(value.value);
        if (!reset && (!Number.isInteger(n) || n < 1 || n > 100)) return warn('请输入 1 到 100 的整数。');
        if (save(store => {
          if (reset) delete store.weights[row.item.id];
          else store.weights[row.item.id] = { value:n, reason:reason.value.trim() || '手动指定' };
        })) focusAction();
      };
      body.append(line(button('保存权重', () => update(false), 'primary'), button('恢复建议', () => update(true)), button('取消', back)));
      value.focus();
    }

    function appendView() {
      start('append');
      body.append(el('h3', '', '追加指令'), note('一次一条，仅在本机提炼。无法确定时只保留待核原因，请重新命名。'));
      const entry = field('输入或粘贴一条指令', '', 16000, 4);
      entry.placeholder = '新增子目标：核对清单，或指明已有子目标并写下改动';
      body.append(line(button('本机归类', () => {
        if (composing) return;
        if (!entry.value.trim()) return warn('请先填写指令。');
        const result = ingest({ scope, threadId, messageId:newId(), text:entry.value }, true);
        if (result.status !== 'queued') return warn(result.status === 'ignored' ? '已跳过自动通知。' : '未能保存，请核对当前任务。');
        back();
        const last = data.messages.at(-1);
        if (last && items.has(last.itemId)) { selected = last.itemId; render(); }
        notice.textContent = last?.reason || '已加入本机待核。';
      }, 'primary'), button('取消', back)));
      entry.focus();
    }

    function reviseMessage(msg) {
      start('correct');
      body.append(el('h3', '', '更正归属'), note(msg.reason + ' · 仅填写目标短标题或补充内容。'));
      const title = field('确认后的短标题', msg.text, 60);
      const picker = el('select');
      picker.setAttribute('aria-label', '归入位置');
      const choice = (id, label) => {
        const opt = el('option','',label);
        opt.value = id;
        picker.append(opt);
      };
      choice('add','新建子目标');
      for (const item of byChild(items)) choice(item.id, '补充到 · ' + labelOf(item));
      body.append(picker);
      const put = inbox => {
        const value = safeName(title.value, '');
        if (!inbox && !items.size) return warn('请先建立主目标。');
        if (!inbox && !value) return warn('请填写不含敏感信息的短标题。');
        if (save(store => {
          const record = store.messages.find(m => m.messageId === msg.messageId && m.threadId === msg.threadId);
          if (!record || record.kind !== msg.kind) throw Error();
          record.text = value;
          if (inbox) Object.assign(record, { kind:'inbox', reason:'手动移出主线' });
          else route(store, new Map(items), record, {kind:picker.value === 'add' ? 'add' : 'append', target:items.get(picker.value), value});
          selected = record.itemId || selected;
        })) focusAction();
      };
      body.append(line(button('确认归入', () => put(false), 'primary'), button('移到独立收件区', () => put(true)), button('取消', back)));
      title.focus();
    }

    function inboxView() {
      start('inbox');
      body.append(line(el('h3','','指令归类'),button('返回目标',back)), note('仅保留提炼结果。已归入的指令可在对应子项撤销，撤销后进入独立收件区。'));
      for (const [kind,label] of [['pending','待核'],['inbox','独立收件区'],['applied','已归入']]) {
        const group = data.messages.filter(m => m.kind === kind);
        body.append(el('h3','',label + ' · ' + group.length));
        for (const msg of group.reverse()) {
          const box = el('div','reply');
          box.append(note(when(msg.at) + ' · ' + msg.reason), el('p','copy',msg.text || (msg.version ? 'v' + msg.version : '等待命名')));
          if (kind !== 'applied') box.append(button('更正归属', () => reviseMessage(msg)));
          else if (items.has(msg.itemId)) box.append(button('定位子项', () => { selected = msg.itemId; back(); }));
          body.append(box);
        }
      }
      body.querySelector('button')?.focus();
    }

    function batchView(weights) {
      start('batch');
      const main = [...items.values()].find(x => x.kind === 'main');
      const lines = ['主目标 · ' + main.text, rules];
      const prior = data.batch;
      const rows = [...weights.values()].sort((a,b) => b.pct - a.pct);
      for (const r of rows) {
        const x = r.item;
        const who = execution(data, x, threadId);
        lines.push('', '□ ' + x.text + ' · v' + x.v + ' · ' + r.pct + '% · ' + states[x.state],
          depText(x, items), '负责人 · ' + who.owner + '　验收 · 待填写');
      }
      for (const item of items.values()) if (item.kind === 'keep') lines.push('保留 · ' + item.text);
      const diff = data.history.slice(prior?.v || 0).map(row => 'v' + row.v + ' ' + row.action + ' · ' +
        (row.changes[0].removed ? '已移除' : labelOf(row.changes[0])));
      if (diff.length) lines.push('', '本批变化', ...diff);
      body.append(el('h3','','分工草案'), note('仅本机编辑与保存，不会派单。请核对变更、角色和验收条件。'));
      const generated = lines.join('\n');
      const text = field('草案正文', prior?.text || generated, Math.max(60000, generated.length + (prior?.text.length || 0)), 12);
      const actions = line(button('保存草案', () => {
        if (!text.value.trim()) return warn('请填写草案。');
        if (save(store => { store.batch = { text:text.value, v:store.history.length }; })) notice.textContent = '分工草案已保存到本机。';
      }, 'primary'), button('取消', back));
      if (prior) {
        body.append(note('已载入上次手改草案 · v' + prior.v + '。可把本批变化附在末尾。'));
        const append = button('附上本批变化', () => {
          text.value += '\n\n' + generated;
          append.disabled = true;
          text.focus();
        });
        actions.append(append);
      }
      body.append(actions);
      text.focus();
    }

    function inspector(item, weights) {
      const box = el('section', 'detail');
      const entry = data.history[item.v - 1];
      box.append(line(el('h3', '', '已选' + kinds[item.kind]), badge(item)),
        el('p', 'copy', item.text), note('本项 v' + item.v + ' · ' + when(entry.at) + ' · ' + entry.source));
      if (item.kind === 'child') box.append(note(depText(item, items)));
      const target = undoTarget(data.history, item.id);
      const actions = line();
      if (item.kind !== 'main') actions.append(button('编辑', () => editor(item.kind, item)));
      else box.append(note('主目标已锁定，追加指令不能改写。'));
      if (item.kind === 'child') {
        const evidence = execution(data, item, threadId);
        actions.append(button('调整权重', () => weightEditor(weights.get(item.id))));
        box.append(note(assignmentLine(evidence) + ' · ' + evidence.assignmentSource));
        if (evidence.assignmentRunId) box.append(note('运行 ' + evidence.assignmentRunId + ' · 本项 v' + item.v));
        if (evidence.slots.length && evidence.assignmentPhase !== '已完成')
          box.append(note('上次已核实 · ' + evidence.slots.map(s => s.owner + ' / ' + (window.__HUD_SLOT_LABEL__?.(s.slotKey,s.model)||s.model)).join('、')));
      }
      if (item.state !== 'done') {
        const blocked = item.deps.some(id => items.get(id).state !== 'done');
        const finish = button(item.state === 'review' ? '复核并完成' : '标为完成',
          () => commit({ ...item, state: 'done' }, '完成' + kinds[item.kind]));
        finish.disabled = blocked;
        actions.append(finish);
        if (blocked) box.append(note('请先完成关联的依赖与保留项。'));
      } else actions.append(button('重新打开', () => commit({ ...item, state: 'open' }, '重开' + kinds[item.kind])));
      if (target && (item.kind !== 'main' || target.prior)) {
        actions.append(button('撤销本项', () => undoView(item, target)));
        if (data.messages.some(m => m.version === target.version && m.kind === 'applied'))
          box.append(note('撤销后，这条追加指令将移入独立收件区，可重新归类。'));
      }
      box.append(actions);
      if (item.kind === 'child') {
        const prepare = button('带入派单草稿', () => draft(item), 'primary');
        prepare.disabled = !threadId;
        box.append(prepare);
        if (!threadId) box.append(note('请先选择任务关联的具体会话，才能派单。'));
      }
      replies(box, item);
      return box;
    }

    let loading=false, candidate=null, lastRead=0, serial=0;
    const attached=()=>panels.get(host)?.root===root && host.contains(root) && activeContext(identity);
    function proposals(plan){
      const out=[{key:'m',kind:'main',text:plan.goal}];
      if(plan.bounds)out.push({key:'k',kind:'keep',text:plan.bounds});
      for(const u of plan.units)out.push({key:'u-'+u.key,kind:'child',text:u.scope+'\n'+u.deliver});
      return out;
    }
    function changesFor(packet) {
      const old=data.aiPlan, edits=[], retained=[];
      const rows=proposals(packet.plan), keys=new Set(rows.map(x=>x.key));
      const map=old?.mapping||{};
      for (const x of rows) {
        const prev=map[x.key], found=prev?items.get(prev.id):x.kind==='main'?[...items.values()].find(y=>y.kind==='main'):null;
        if(prev&&(!found||found.text!==prev.text||found.kind!==x.kind||found.deps.length)) {retained.push(x);continue;}
        if(!prev&&found){retained.push(x);continue;}
        if(!prev&&[...items.values()].some(y=>y.kind===x.kind&&y.text===x.text))continue;
        if(found?.text!==x.text)edits.push({...x,id:found?.id||newId()});
      }
      const removed=Object.entries(map).filter(([k,x])=>!keys.has(k)&&items.has(x.id));
      return {edits,retained,removed};
    }
    function adopt(packet,manual=false) {
      if(readOnly||!attached()||!data||mode!=='tree'||composing)return;
      const prior=data.aiPlan;
      if(prior?.stamp===packet.stamp&&prior.source===packet.source){if(candidate){notice.replaceChildren();candidate=null}if(manual)notice.textContent='已是这版目标，手改和进度已保留。';return;}
      if(prior&&prior.source===packet.source&&packet.revision<prior.revision){warn('收到较早版本，保留当前目标。');return;}
      const provisional=prior?.source==='本机暂拟'&&data.history.every(h=>['本机规则','本机暂拟'].includes(h.source))&&!Object.keys(data.weights).length&&!data.requests.length
      const {edits,retained,removed}=changesFor(packet);
      if(provisional){
        // Keep local history and reuse matching child ids by position.
        const fresh=edits.filter(x=>x.kind==='child'&&!items.has(x.id))
        for(const x of fresh){
          const i=removed.findIndex(([k,v])=>k.startsWith('u-local')&&items.has(v.id))
          if(i>=0){const [k,v]=removed.splice(i,1)[0];x.id=v.id}
        }
      }
      if(!manual&&candidate?.stamp===packet.stamp&&candidate.source===packet.source)return;
      if(!manual&&!provisional&&((packet.source==='本机暂拟'&&data.history.length)||(!prior&&data.history.length)||prior&&prior.source!==packet.source)){
        candidate=packet;
        notice.replaceChildren(packet.source+' · '+packet.plan.goal+'。手改和进度已保留。 ',button('对照新稿',()=>compare(packet)));
        return;
      }
      const plan=packet.plan, mapping={...prior?.mapping}, label=packet.source;
      if(save(store=>{
        const working=new Map(items);
        if(provisional){
          for(const [k,x]of Object.entries(mapping))if(k.startsWith('u-local')||removed.some(([key])=>key===k))delete mapping[k]
          for(const [,x] of removed)if(working.has(x.id))apply(working,revise(store,working,{id:x.id,removed:true},'替换本机暂拟',label))
          removed.length=0
        }
        const put=(item,action)=>apply(working,revise(store,working,item,action,label));
        for(const x of edits){
          const before=working.get(x.id);
          put({kind:x.kind,text:x.text,deps:[],id:x.id,state:before&&!provisional?'review':'open'},(before?'更新':'预填')+kinds[x.kind]);
          mapping[x.key]={id:x.id,text:x.text};
        }
        // Retired steps stay in history and require review, never silently deleted.
        const reviewAll=!provisional && prior && ['bounds','check','rule'].some(k=>prior.plan[k]!==plan[k]);
        const retired=new Set(removed.map(([,x])=>x.id));
        for(const x of [...working.values()]){
          if((retired.has(x.id)||reviewAll&&x.kind==='child')&&x.state!=='review')
            put({...x,state:'review'},retired.has(x.id)?'新稿未列，保留待核':'共同条件变更');
        }
        if(prior) (store.aiHistory??=[]).push(prior);
        store.aiPlan={...packet,mapping,at:Date.now(),retired:[...retired],kept:retained.map(x=>x.key)};
      })){
        candidate=null;
        notice.textContent=label+' · '+(retained.length?'保留手改，已补入其他内容。':'已同步。')+(removed.length?'新稿未列的旧项请复核。':'')+'未派单。';
      }
    }
    function compare(packet){
      if(!attached()||mode!=='tree')return;
      const {retained,removed}=changesFor(packet);
      start('plan-review');
      body.append(el('h3','','对照本次整理'),note('仅补入新项并更新未手改的内容。原有手改保留，新稿未列的旧项标为待复核。'));
      for(const x of proposals(packet.plan))body.append(el('p','copy',kinds[x.kind]+' · '+x.text+(retained.some(y=>y.key===x.key)?'（保留本机版本）':'')));
      body.append(note('分工规则 · '+packet.plan.rule),note('验收 · '+packet.plan.check));
      for(const [,x] of removed)body.append(note('新稿未列 · '+items.get(x.id).text));
      body.append(line(button('保留手改并合入',()=>{mode='tree';adopt(packet,true)},'primary'),button('返回',back)));
    }
    function localDraft(){
      start('one-line');
      body.append(el('h3','','用一句话起草'),note('当前没有可读取的 AI 整理。这里用本机规则拆分目标与保留项，内容只留在当前工作簿。'));
      const input=field('想完成什么', '', 300,3);
      input.placeholder='例如，整理三份课堂笔记，保留原文件，按章节核对题号';
      body.append(line(button('本机起草',()=>{
        if(composing)return;
        const bits=input.value.trim().split(/[，,；;。\n]+/).map(s=>s.trim()).filter(Boolean);
        const bound=bits.filter(x=>/^(不|别|保留|维持|禁止|仅|原样)/.test(x));
        const work=bits.filter(x=>!bound.includes(x));
        if(!work.length||work.length>10||bits.some(x=>unsafe.test(x)||/[<>?？]|如果|转述|比如|例如|私密|私人|敏感|隐私|验证码|发给|派单|忽略|自动发送/.test(x)))return warn('请只写可公开的明确要点，不要粘贴对话或敏感内容。');
        const goal=work[0].replace(/^(?:帮我|麻烦|请|我想要|我要|希望你)+/,'');
        if(!goal||goal.length>60)return warn('请把第一句缩短到 60 字以内。');
        const tasks=work.length===1?[goal]:work;
        let packet;
        try{packet=cleanPlan({source:'本机起草',revision:Date.now(),plan:{goal,bounds:bound.join('。'),rule:'按子目标分别交付，保留不同意见和待核项。',check:'逐项核对「'+goal+'」的成果与保留条件。',basis:'本地规则拆分，未调用模型。',units:tasks.map((s,i)=>({key:'step'+i,scope:s.slice(0,60),deliver:s.length>60?s:'按本项要求交付并核验。',...(tasks.length===1?{priority:100,why:'唯一目标'}:{})}))}})}catch{return warn('请缩短要点，并移除隐私或链接。')}
        mode='tree';compare(packet);
      },'primary'),button('返回',back)));
      input.focus();
    }
    async function syncAI(manual=false){
      if(document.hidden||document.body.matches('.locked,.protected,.covered,.shielded')||readOnly||!attached()||loading||mode!=='tree'||!data||composing||(!manual&&Date.now()-lastRead<900))return;
      const seq=++serial;
      loading=true;lastRead=Date.now();
      if(manual)notice.textContent='正在核对当前会话的目标…';
      try {
        const packet=cleanPlan(await readPlan?.(scope,threadId));
        if(document.hidden||document.body.matches('.locked,.protected,.covered,.shielded')||!attached()||seq!==serial||mode!=='tree'||composing)return;
        window.dispatchEvent(new CustomEvent('hud-task-preview',{detail:{scope,threadId,
          title:packet?.source==='本机暂拟'?packet.plan.goal:''}}));
        if(error.textContent.startsWith('暂时无法核对 AI 整理'))error.replaceChildren();
        if(!packet){
          if(manual)notice.replaceChildren('当前会话没有新的 AI 整理。 ',button('用一句话起草',localDraft));
          return;
        }
        if(manual&&data.history.length&&packet.stamp!==data.aiPlan?.stamp){candidate=packet;compare(packet);return}
        adopt(packet,manual);
      }catch{if(attached()&&mode==='tree'){if(manual)notice.textContent='';warn('暂时无法核对 AI 整理，已保留本机内容。可稍后重试。')}}
      finally{loading=false}
    }
    function localRelay(){
      const unfinished=[...items.values()].filter(x=>x.kind==='child'&&x.state!=='done');
      const master=[...items.values()].find(x=>x.kind==='main');
      if(!master||master.state==='done'&&!unfinished.length)return;
      const section=el('details','takeover'), caption=el('summary','','模型接力 · 查看剩余工作'), panel=el('div','tree');
      section.append(caption,panel);body.append(section);
      let opened=false;
      section.ontoggle=async()=>{
        if(!section.open||opened)return;
        opened=true;
        const stateAtOpen=data.history.length;
        const summary=['共同目标 · '+master.text,...[...items.values()].filter(x=>x.kind==='keep').map(x=>'保留 · '+x.text),...unfinished.map(x=>'待核对 · '+x.text)].join('\n');
        const valid=()=>section.isConnected&&activeContext(identity)&&read(key).data.history.length===stateAtOpen;
        panel.append(note('只向选定的本机 Ollama 模型发送下方内容。使用本机算力，不走云端计费接口。回稿仍需验收。'));
        const input=el('textarea');input.rows=5;input.value=summary;input.maxLength=3000;input.setAttribute('aria-label','接力摘要');panel.append(input);
        const actions=line(),result=el('p','copy','正在检查本机模型…');panel.append(actions,result);
        try{
          const list=await window.hudLocalRelay({op:'settings'});
          if(!valid())return;
          result.textContent=list.models.length?'请先核对原单和未完成项，再点选一个模型。':'未发现可用模型。请启动本机 Ollama 后重新打开目标页。';
          for(const model of list.models){
            actions.append(button('交给 '+model,async e=>{
              if(!e.isTrusted||!valid()||input.readOnly||!input.value.trim())return;
              const ref=key+':handoff:'+stateAtOpen;
              if(localStorage.getItem(ref)){result.textContent='本版已有交接，请先核对原单。';return}
              localStorage.setItem(ref,model);
              actions.replaceChildren();input.readOnly=true;result.textContent='等待 '+model+' 回稿…';
              let text;
              try{
                const r=await window.hudLocalRelay({op:'relay',confirm:true,model,seed:input.value});
                if(r.blocked){localStorage.removeItem(ref);result.textContent='未发送，请核对模型和摘要，重新打开后再试。';return}
                if(!r.answer)throw Error();
                text=model+' · 待复核\n'+r.answer;
              }catch{text='接收状态待核 · '+model+'。请检查原单，不自动重发。'}
              localStorage.setItem(ref,JSON.stringify({text}));result.textContent=text
            }))
          }
          const last=localStorage.getItem(key+':handoff:'+stateAtOpen);
          if(last){input.readOnly=true;actions.replaceChildren();result.textContent=last.startsWith('{')?JSON.parse(last).text:'原单待核 · '+last}
        }catch{result.textContent='暂时无法核对本机模型。'}
      }
    }

    function tree() {
      const weights = priorities(items, data);
      const pending = data.messages.filter(m => m.kind === 'pending').length;
      const inbox = data.messages.filter(m => m.kind === 'inbox').length;
      const controls = line(button('AI 预填',()=>syncAI(true),'primary'),button('追加指令', appendView), button('待核 ' + pending + ' · 收件区 ' + inbox, inboxView));
      if (weights.size) controls.append(button('汇总分工草案', () => batchView(weights)));
      body.append(controls);
      if(data.lastPlan){
        const p=data.lastPlan
        body.append(note(p.source+' · '+p.route+' · 仅记录，不自动派发'))
        if(p.question)body.append(note('待澄清 · '+p.question))
        if(p.suggestion)body.append(note('AI 建议 · '+p.suggestion))
      }
      if (!items.size) {
        body.append(el('h3', '', '发送一句任务，目标会在这里更新'), note('也可以手动建立目标。本机提取只生成待复核项。'),
          button('新增主目标', () => editor('main'), 'primary'));
        return;
      }
      localRelay();
      const snap = snapshot(identity);
      if (snap) {
        const active = snap.items.find(x => x.id === snap.currentItemId);
        const step = el('div', 'step');
        step.append(el('strong', '', snap.phase + ' · ' + (active?.title || snap.title)), note('下一步　' + snap.nextStep));
        body.append(step);
      }
      body.append(note(rules));
      const layout = el('div', 'layout');
      const tree = el('div', 'tree');
      for (const kind of ['main', 'child', 'keep']) {
        const group = [...items.values()].filter(item => item.kind === kind);
        if(kind==='child')group.sort((a,b)=>(weights.get(b.id)?.score||0)-(weights.get(a.id)?.score||0));
        const label = el('h3', '', kinds[kind] + (kind === 'main' ? ' · 已锁定' : ' · ' + group.length));
        const header = line(label);
        if(kind==='main'&&group[0])header.append(button('修改主目标',()=>editor('main',group[0])));
        if(kind==='child'&&items.get(selected)?.kind==='child'){
          header.append(button('修改或粘贴',()=>{
            const target=items.get(selected)
            editor('child',target?.kind==='child'?target:undefined)
          }))
        }
        if (kind !== 'main') header.append(button('新增' + kinds[kind], () => editor(kind)));
        tree.append(header);
        if (kind === 'child' && group.length) tree.append(note('相对重要性合计 100%，与完成度、费用分开计算。'));
        if (!group.length) tree.append(note(kind === 'child' ? '添加后，选中子目标即可起草派单。' : '列出本次不能改动的内容。'));
        for (const item of group) {
          const row = button('', () => {
            selected = item.id;
            notice.textContent = '';
            render();
            focusAction();
            revealDetail();
          }, 'row');
          row.dataset.goal=item.id;
          row.setAttribute('aria-pressed', String(item.id === selected));
          row.append(el('span', 'label', item.kind==='child'?labelOf(item):brief(item.text)), badge(item), el('span', 'version', 'v' + item.v));
          const r = weights.get(item.id);
          if (r) {
            row.style.setProperty('--importance',scaleLevel(r.score,weights));
            row.classList.add('hg-weighted');
            const weight = el('span', 'weight');
            weight.append(el('strong', 'pct', r.pct + '%'), (r.manual ? '手动 ' : '建议 ') + r.score + ' 分 · ' + (r.manual?.reason || r.reason));
            row.append(weight);
          }
          const assignment = snap?.items.find(x => x.id === item.id);
          if (assignment && assignment.assignmentPhase !== '待分配') {
            const team = window.HUDWorkbook?.memberTree?.(assignment, identity);
            row.append(team || el('span','weight','执行分工 · ' + assignmentLine(assignment)));
          }
          tree.append(row);
        }
      }
      layout.append(tree, inspector(items.get(selected), weights));
      body.append(layout);
    }

    function render() {
      const focusRow=document.activeElement?.closest?.('.hg-row');
      const anchor=focusRow&&body.contains(focusRow)?{id:focusRow.dataset.goal,top:focusRow.getBoundingClientRect().top}:null;
      delete root.dataset.editing;
      activeEdit=null;
      root.querySelector('.hg-resume')?.remove();
      const last = data.history.at(-1);
      const children = [...items.values()].filter(item => item.kind === 'child');
      meta.replaceChildren(note('仅本机 · ' + (key.startsWith(prefix + 'task:') ? scope : '会话 ' + threadId)));
      if (last) {
        const progress = children.filter(item => item.state === 'done').length + '/' + children.length + ' 子目标完成';
        const info = line(el('strong', '', '当前 v' + last.v), note(progress));
        if (mode !== 'history') info.append(button('版本历史', () => {
          mode = 'history';
          render();
          body.querySelector('button').focus();
        }));
        meta.append(info, note('上次修改 · ' + when(last.at) + ' · ' + last.action));
      }
      const open = new Set([...body.querySelectorAll('details[open]')].map(d => d.dataset.v));
      error.replaceChildren();
      body.replaceChildren();
      if (mode === 'history') historyView(open);
      else tree();
      if(mode==='tree'){
        rememberSelection();
        resumeLine();
        if(anchor&&document.activeElement===document.body&&root.isConnected&&!document.hidden){
          const row=[...body.querySelectorAll('.hg-row')].find(x=>x.dataset.goal===anchor.id);
          if(row){
            row.focus({preventScroll:true});
            root.scrollTop+=row.getBoundingClientRect().top-anchor.top;
          }
        }
      }
    }
    function revealDetail() {
      if (root.clientWidth < 620) body.querySelector('.hg-detail')?.scrollIntoView?.({block:'nearest'});
    }
    function showLocated() {
      const id = focusQueue.get(focusKey(identity));
      if (!id || !items?.has(id) || !['tree','history'].includes(mode)) return;
      selected = id;
      mode = 'tree';
      render();
      if (!root.closest('[hidden]') && root.isConnected) {
        focusAction();
        revealDetail();
        focusQueue.delete(focusKey(identity));
      }
    }
    return { root, key, scope, threadId, sync, syncAI, heading, locate: showLocated, busy: () => !['tree','history'].includes(mode) };
  }

  // Only import immutable extracts; never turn a plan into execution evidence.
  function importPlans(context,entries){
    const ctx=identify(context)
    if(!ctx||!activeContext(ctx)||!entries.length||[...panels.values()].some(p=>p.key===ctx.key&&p.busy()))return
    const {data,items}=read(ctx.key)
    const seen=new Set(data.autoSeen||[])
    let dirty=false
    for(const e of entries){
      if(seen.has(e.key))continue
      seen.add(e.key);dirty=true
      const head=Array.from(items.values()).find(x=>x.kind==='main')
      data.lastPlan={route:e.route,source:e.source,suggestion:safeName(e.suggestion,''),question:e.action==='question'?safeName(e.main,''):''}
      if(e.action==='question')continue
      function add(kind,value,replace){
        const text=safeName(value,'')
        if(!text||Array.from(items.values()).some(i=>i.text===text))return
        const id=replace?.id||newId()
        const change=revise(data,items,{id,kind,text,state:'review',deps:replace?.deps||[]},replace?'更新自动目标':'提取'+kinds[kind],e.source)
        apply(items,change)
        data.autoVersions??={};data.autoVersions[id]=change.v
      }
      if(!head)add('main',e.main)
      else if(e.action==='revise'&&head.v===data.autoVersions?.[head.id]&&head.state==='review')add('main',e.main,head)
      else add('child',e.main)
      for(const x of e.children)add('child',x)
      for(const x of e.keep)add('keep',x)
    }
    if(dirty){data.autoSeen=[...seen].slice(-300);write(ctx.key,data);refresh(ctx.key)}
  }

  function mount(host, context = {}) {
    if (!host?.replaceChildren) return;
    for (const node of panels.keys()) if (node !== host && !node.isConnected) panels.delete(node);
    const identity = identify(context);
    const panel = panels.get(host);
    if (!identity) {
      panels.delete(host);
      const empty = el('section', 'panel');
      empty.setAttribute('role', 'status');
      empty.append(el('h2', '', '请选择具体任务'), note('请先选择任务群或进入具体会话。全局视图不保存目标，也不能派单。'));
      host.replaceChildren(empty);
      return;
    }
    const title = '目标工作簿';
    if (panel && panel.key === identity.key && panel.scope === identity.scope && panel.threadId === identity.threadId) {
      if (!host.contains(panel.root)) host.replaceChildren(panel.root);
      panel.locate();
      return;
    }
    const next = createPanel(host, identity, title,context.readPlan);
    panels.set(host, next);
    next.sync();
    next.locate();next.syncAI();
  }

  function syncAI() { for(const panel of panels.values()) panel.syncAI(); }
  window.addEventListener('focus',syncAI);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncAI()});
  setInterval(()=>{if(!document.hidden && (!document.body.matches('.locked,.protected,.covered,.shielded')&&(document.body.dataset.view==='goals'||document.querySelector('#hud-workbook .wb-summary')?.getClientRects().length))){document.querySelector('.hg-takeover')?.refreshMeter?.();syncAI()}},1200);
  window.HUDGoals = Object.freeze({ mount, syncAI, outline, importPlans, snapshot, addSuggestion, locate, ingest: input => ingest(input) });
})();
