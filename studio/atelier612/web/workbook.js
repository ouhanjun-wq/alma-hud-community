(() => {
  'use strict';
  if (window.HUDWorkbook?.mount) return;

  const mounted = new Map();
  let nextPanel = 0;
  const statuses = { open: '待完成', review: '待复核', done: '已完成' };
  const markers = { open: '○', review: '◇', done: '✓' };
  const labels = { main: '主目标', child: '子目标', keep: '保留项' };
  const phases = new Set(['待建立', '进行中', '待复核', '已完成']);
  const summaries = new Set(['已核实执行回稿', '有回执，执行待核', '暂无执行凭证']);
  const restricted = /[\x00-\x1f\u202a-\u202e\u2066-\u2069]|https?:|www\.|@|\/Users\/|凭据|私钥|密码|哨兵|原话|bearer|secret|sentinel|canary|api[-_ ]?key|sk-/i;
  const modelFormat = /^[\w .:/+()-]{1,60}$/;
  const idFormat = /^[\w.:-]{1,128}$/;
  const text = (s, fallback = '') => typeof s === 'string' && s.length <= 72 && !restricted.test(s) ? s.trim() || fallback : fallback;
  const id = s => typeof s === 'string' && idFormat.test(s) && !restricted.test(s) ? s : '';

  function node(tag, className, value) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (value) el.textContent = value;
    return el;
  }

  function button(label, key, fn) {
    const el = node('button', 'wb-button', label);
    el.type = 'button';
    el.dataset.wbFocus = key;
    el.addEventListener('click', fn);
    return el;
  }

  function snapshot(context) {
    const raw = window.HUDGoals?.snapshot?.(context);
    if (!raw || raw.scope !== context.scope || raw.threadId !== context.threadId || !Array.isArray(raw.items)) return null;
    const items = raw.items.flatMap(item => {
      if (!id(item?.id) || !Object.hasOwn(labels, item.kind) || !Object.hasOwn(statuses, item.status)) return [];
      const run = id(item.runId);
      const slots = Array.isArray(item.slots) && item.slots.length ? item.slots
        : item.summary === '已核实执行回稿' ? [item] : [];
      const executions = run ? slots.flatMap(slot => {
        if (!id(slot?.slotKey) || (slot.runId && slot.runId !== run) || !modelFormat.test(slot.model || '')) return [];
        const name = text(window.__HUD_SLOT_LABEL__?.(slot.slotKey,slot.model)||slot.model);
        return name && !/^(unknown|n\/a)$/i.test(name) ? [{ name, owner: text(slot.owner) }] : [];
      }) : [];
      return [{
        id: item.id, kind: item.kind, status: item.status,
        title: text(item.title, labels[item.kind]),
        version: Number.isSafeInteger(item.version) && item.version > 0 ? item.version : 0,
        weight: item.kind === 'child' && Number.isInteger(item.weight) && item.weight >= 0 && item.weight <= 100 ? item.weight : null,
        dependencies: Array.isArray(item.dependencies) ? item.dependencies.filter(id) : [],
        summary: summaries.has(item.summary) && item.summary !== '已核实执行回稿' ? item.summary : '暂无执行凭证',
        executions, members:membersFor(item),
      }];
    });
    const main = items.find(item => item.kind === 'main');
    const current = items.find(item => item.id === raw.currentItemId);
    return { phase: phases.has(raw.phase) ? raw.phase : '待核对', main, current, items };
  }

  // Avatar choice describes a known model family only after a verified execution.
  function avatarKey(name) {
    if (/deepseek/i.test(name)) return 'dsh-flash.png';
    if (/gemini/i.test(name)) return 'gemini.png';
    if (/sonnet\s*5[.-]6/i.test(name)) return 'sonnet56.png';
    if (/claude|sonnet|opus|haiku/i.test(name)) return 'claude.png';
    if (/gpt|codex|astra/i.test(name)) return 'chatgpt.png';
    if (/grok/i.test(name)) return 'grok.png';
    return '';
  }

  function modelTag(execution, avatarSrc) {
    const tag = node('span', 'wb-model');
    const key = avatarKey(execution.name);
    const source = key && (window.__HUD_AVATARS__?.[key] || avatarSrc?.(key));
    if (source && /^(?:data:image\/(?:png|svg\+xml|webp|jpeg)[;,]|\/avatars\/|https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/avatars\/)/i.test(source)) {
      const img = node('img', 'wb-avatar');
      img.alt = '';
      img.src = source;
      tag.append(img);
    }
    tag.append(node('span', '', execution.name));
    if (execution.owner && !['待分配', '已执行', execution.name].includes(execution.owner)) {
      tag.append(node('span', 'wb-model-owner', execution.owner));
    }
    return tag;
  }

  // Phase updates are transient. Only the goals ledger can verify a completed assignment.
  let liveRuns = new Map();
  let disconnected = false;
  const bindings = new WeakMap();
  const voices = [
    [/carbon/i, 'carbon'], [/gemini|neon/i, 'neon'], [/claude|sonnet|opus/i, 'silk'],
    [/deepseek|flash/i, 'tide'], [/豆特|\bdot\b/i, 'beads'], [/codex|gpt|astra/i, 'compass'],
    [/grok/i, 'spark'],
  ];
  const activityLabels = {
    plan:'计划分工', assigned:'已分配，待核实', pending:'等待回执', receipt:'已收回执，等正文',
    result:'已回稿', failed:'执行失败', unknown:'状态待核', offline:'连接中断', late:'迟到回稿，待核',
  };

  function membersFor(item) {
    const confirmed = item.assignmentPhase === '已完成';
    const fallback = item.lastAttempt;
    const run = id(fallback?.run || item.assignmentRunId);
    const lanes = fallback?.lanes || (confirmed ? item.slots : item.plannedSlots);
    if (!run || !Array.isArray(lanes)) return [];
    const members = [];
    const seen = new Set();
    for (const lane of lanes) {
      const key = id(lane?.slotKey);
      if (!key || lane.runId !== run || seen.has(key) || !modelFormat.test(lane.model || '')) return [];
      const name = text(window.__HUD_SLOT_LABEL__?.(key, lane.model) || lane.model);
      if (!name || /^(unknown|n\/a)$/i.test(name)) continue;
      seen.add(key);
      members.push({key, name, model:lane.model, owner:text(lane.owner), run, confirmed:confirmed && !fallback, terminal:fallback?.phase,
        phase:confirmed ? 'result' : item.assignmentPhase === '计划分工' ? 'plan' : 'assigned'});
    }
    return members;
  }

  function memberPhase(member, item, context) {
    if (member.terminal) return member.terminal;
    if (member.confirmed) return 'result';
    const run = liveRuns.get(member.run);
    if (!run || run.scope !== context.scope || run.threadId !== context.threadId ||
        run.goalItemId !== item.id || String(run.goalVersion) !== String(item.version)) return disconnected ? 'offline' : member.phase;
    if (run.superseded || !Array.isArray(run.nodes)) return 'unknown';
    const matches = run.nodes.filter(n => n?.runId === member.run && n.slotKey === member.key && n.slot === member.owner);
    if (matches.length !== 1) return 'unknown';
    const [lane] = matches;
    if (lane.outcome === 'result') return lane.receiptVerified && lane.modelId === member.model ? 'result' : 'unknown';
    if (lane.outcome === 'late' || lane.outcome === 'failed') return lane.outcome;
    if (disconnected) return 'offline';
    if (run.status === 'blocked' || run.status === 'failed' || run.status === 'done') return 'unknown';
    if (lane.outcome === 'receipt' && lane.receiptVerified) return 'receipt';
    return lane.outcome === 'pending' ? 'pending' : 'unknown';
  }

  function paintTeam(team) {
    const binding = bindings.get(team);
    if (!binding) return;
    const {item, context, rows, count} = binding;
    let received = 0;
    for (const {member, row, activity, signal} of rows) {
      const phase = memberPhase(member, item, context);
      if (phase === 'result') received++;
      if (row.dataset.phase === phase) continue;
      row.dataset.phase = phase;
      activity.textContent = activityLabels[phase];
      signal.textContent = phase === 'result' ? '✓' : ['failed','late','offline','unknown'].includes(phase) ? '!' : '';
    }
    const planned = rows.every(({row}) => row.dataset.phase === 'plan');
    const label = planned ? '计划 ' + rows.length + ' 项分工' : '已回稿 ' + received + ' / ' + rows.length;
    if (count.textContent !== label) count.textContent = label;
  }

  // The live board is read-only and never contributes to goal receipt totals.
  function entryContext(entry) {
    const k = String(entry.id || '');
    if (/^task:[a-f0-9]{18}$/.test(entry.room || '')) return {scope:entry.room,threadId:''};
    if (/^alma:[\w-]{1,96}$/.test(k)) return {scope:'live',threadId:k.slice(5)};
    if (/^(codex:)?[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(k)) return {scope:k.startsWith('codex:')?k:'codex:'+k,threadId:''};
    return null;
  }

  function renderOutline(row, plan, failed) {
    const area=row.lastElementChild;
    const stamp=JSON.stringify([plan,failed]);
    if(row.stamp===stamp)return;
    row.stamp=stamp;
    area.replaceChildren();
    const summary=row.firstElementChild.children[1];
    if(!plan)return;
    summary.textContent=plan.goal.length>72?plan.goal.slice(0,71)+'…':plan.goal;
    summary.title=plan.goal;
    if(plan.draft){
      area.append(node('div','wb-goal-caption','临时目标 · 根据当前任务'),
        node('h3','wb-main-text',plan.goal));
      if(failed)area.append(node('small','wb-goal-note','同步暂时中断'),button('再读一次','retry',()=>enqueue(row,true)));
      return;
    }
    const header=node('div','wb-goal-caption',plan.provisional?'本机暂拟 · 主目标':'主目标');
    area.append(header,node('h3','wb-main-text',plan.goal));
    if(plan.units.length){
      area.append(node('div','wb-goal-caption','子目标 · '+plan.units.length));
      const list=node('ol','wb-goal-list');
      for(const unit of plan.units){
        const li=node('li','wb-goal-line');
        li.style.setProperty('--importance',unit.level);
        const pct=node('strong','wb-share',unit.pct+'%');
        pct.setAttribute('aria-label','相对权重 '+unit.pct+'%');
        const part=node('div','wb-goal-part');
        part.append(node('strong','wb-goal-title',unit.title));
        if(unit.body)part.append(node('p','wb-goal-copy',unit.body));
        if(unit.status && unit.status!=='open')part.append(node('small','wb-goal-note',statuses[unit.status]));
        li.append(pct,part);list.append(li);
      }
      area.append(list);
    }
    if(plan.bounds)area.append(node('p','wb-goal-note','保留　'+plan.bounds));
    if(failed)area.append(node('small','wb-goal-note','上次读取的内容'),button('刷新','retry',()=>enqueue(row,true)));
    if(row.current && plan.editable)area.append(button('编辑这条聊天的目标','edit-current',()=>{
      const pane=row.closest('.hg-panel');
      const next=pane?.querySelector('.hg-body .hg-tree button, .hg-body textarea');
      if(next){next.focus({preventScroll:true});(next.closest('.hg-tree')||next).scrollIntoView({block:'start'})}
    }));
  }
  // The roster already contains display-safe summaries. Drafts never enter the
  // goal ledger, never carry receipts and must not start a run.
  function inferredGoal(entry) {
    const hide = /私密|私人|隐身|不留存|口令|验证码|令牌|密钥|password|token|secret|[<>]|[a-z0-9_-]{28,}|\d{9}/i;
    const clean = raw => {
      if(typeof raw!=='string'||restricted.test(raw)||hide.test(raw))return '';
      const t=raw.replace(/^(单聊|群聊) · /,'').trim();
      return /^(?:新对话|当前任务|当前聊天|未命名会话|新聊天|New Chat|Untitled)$/i.test(t)?'':t.slice(0,70);
    };
    const step=entry.steps?.find(s=>!s.done)||entry.steps?.at(-1);
    const stepTitle=clean(step?.detail);
    const title=stepTitle||clean(entry.goalTitle)||clean(entry.title);
    return {goal:title||'确认本次会话要解决的问题',units:[],bounds:'',draft:true};
  }
  const pending = new Set();
  let inflight=0;
  const readable = row => row.isConnected && !row.offline && !document.hidden &&
    !document.body.matches('.protected,.locked,.covered,.shielded') &&
    (!document.body.dataset.view || document.body.dataset.view==='goals');
  function enqueue(row, force=false) {
    if(!row.ctx||!row.reader||!readable(row))return;
    if(row.busy){if(force)row.again=true;return}
    if(!force&&row.at&&Date.now()-row.at<(row.current||row.open||row.live?900:4000))return;
    pending.add(row);
    drain();
  }
  function drain(){
    while(inflight<4 && pending.size){
      const row=pending.values().next().value;
      pending.delete(row);
      if(!readable(row))continue;
      inflight++;
      loadOutline(row).finally(()=>{
        inflight--;
        if(row.again){row.again=false;enqueue(row,true)}
        drain();
      });
    }
  }
  function paintGoal(row, failed=false) {
    let p=null;
    if(row.ctx){
      try{p=window.HUDGoals.outline(row.ctx,row.packet)}
      catch{failed=true;try{p=window.HUDGoals.outline(row.ctx,null)}catch{}}
    }
    if(p&&row.packet?.source==='本机暂拟'){
      try{
        const fresh=window.HUDGoals.outline(row.ctx,row.packet,true);
        if(fresh)p={...fresh,provisional:true,editable:p.editable};
      }catch{failed=true}
    }
    renderOutline(row,p||row.draft,failed);

  }
  async function loadOutline(row){
    row.busy=true;row.at=Date.now();
    const ctx=row.ctx, generation=row.generation;
    let failed=false,packet;
    try{packet=await row.reader(ctx.scope,ctx.threadId)}catch{failed=true}
    row.busy=false;
    if(!readable(row)||ctx!==row.ctx||generation!==row.generation)return;
    if(!failed && (!packet||!row.packet||row.packet.source!==packet.source||
      packet.revision>=row.packet.revision))row.packet=packet;
    paintGoal(row,failed);
  }
  // One heartbeat per open goals screen. No per-chat timers or background reads.
  let heartbeat;
  function watchGoals(){
    if(heartbeat)return;
    heartbeat=setInterval(()=>{
      const rows=document.querySelectorAll('.wb-conversation');
      if(!rows.length||!rows[0].isConnected||document.hidden||document.body.matches('.locked,.protected,.covered,.shielded')||
          (document.body.dataset.view&&document.body.dataset.view!=='goals')){
        clearInterval(heartbeat);heartbeat=null;return;
      }
      for(const row of rows)enqueue(row);
    },1000);
  }
  function revisit(){
    for(const row of document.querySelectorAll('.wb-conversation')){
      if(!readable(row))continue;
      paintGoal(row);enqueue(row);
    }
    if(!document.hidden&&document.querySelector('.wb-conversation'))watchGoals();
  }
  window.addEventListener('hud-goals-changed',revisit);
  document.addEventListener('visibilitychange',revisit);
  function showActivity(host, entries, global, offline, reader, current) {
    const panel=host.querySelector('.hg-panel');
    if(!panel)return;
    let box=panel.querySelector('.wb-live');
    if(document.body.matches('.locked,.protected,.covered,.shielded')||(!entries.length&&!offline)){box?.remove();return}
    if(!box){
      box=node('details','wb-live');box.open=true;
      box.append(node('summary','wb-live-caption'),node('div','wb-team'));
      panel.querySelector('h2')?.after(box);
    }
    const team=box.lastElementChild;
    const caption=(global?'聊天目标':'当前任务')+' · '+entries.length+(offline?'　离线':'');
    if(box.firstElementChild.textContent!==caption)box.firstElementChild.textContent=caption;
    const previous=new Map([...team.children].map(row=>[row.workId,row]));
    for(const [index,entry] of entries.entries()){
      if(!entry||entry.noStore||entry.isPrivate||entry.privateNote||entry.private||entry.hidden||entry.withdrawn||entry.archived||entry.outdated||entry.incognito||entry.isIncognito||entry.visibility==='private')continue;
      const ctx=entryContext(entry);
      const isCurrent=!!ctx && ctx.scope===current?.scope && (ctx.scope!=='live'||ctx.threadId===current.threadId);
      const key=JSON.stringify([entry.id,ctx?.scope,ctx?.threadId,isCurrent]);
      let row=previous.get(key);
      previous.delete(key);
      if(!row){
        row=node('details','wb-conversation');
        row.ctx=ctx;row.workId=key;row.reader=reader;row.current=isCurrent;
        const summary=node('summary','wb-agent');
        summary.append(node('span','wb-who'),node('span','wb-duty'),node('span','wb-activity'),node('span','wb-signal'));
        summary.lastElementChild.setAttribute('aria-hidden','true');
        const area=node('div','wb-goal-outline','正在读取目标…');
        row.append(summary,area);
        row.addEventListener('toggle',()=>{if(row.open)enqueue(row,true)});
        row.open=isCurrent;
      }
      const header=row.firstElementChild;
      const rawName=text(entry.name,'会话');
      const name=/^codex-acp:gpt-[\w.-]+$/i.test(rawName)
        ? 'Codex · '+rawName.slice(10).replace(/^gpt-/i,'GPT-').replace(/-astra$/i,' Astra')
        : rawName;
      const job='同步目标';
      const label=offline?'待重连':text(entry.state,entry.active?'工作中':'待核');
      header.dataset.phase=offline?'offline':entry.active?'active':'hold';
      header.dataset.voice=voiceFor(name);
      [name,header.children[1].textContent||job,label,offline?'!':entry.active?'':'Ⅱ'].forEach((v,i)=>{
        if(header.children[i].textContent!==v)header.children[i].textContent=v;
      });
      if(team.children[index]!==row)team.insertBefore(row,team.children[index]||null);
      const draft=inferredGoal(entry);
      const changed=!row.draft||row.draft.goal!==draft.goal||row.offline!==offline||row.reader!==reader;
      row.reader=reader;row.offline=offline;row.live=!!entry.active;row.draft=draft;
      if(changed){
        row.generation=(row.generation||0)+1;
        paintGoal(row,offline);
      }
      enqueue(row,changed);
    }
    for(const row of previous.values()){pending.delete(row);row.remove()}
    if(!team.children.length){box.remove();return}
    box.firstElementChild.textContent=(global?'聊天目标':'当前任务')+' · '+team.children.length+(offline?'　离线':'');
    watchGoals();
  }

  const voiceFor = name => voices.find(([re]) => re.test(name))?.[1] || 'plain';

  function memberTree(item, context) {
    const members = item.members || membersFor(item);
    if (!members.length) return null;
    const team = node('span', 'wb-team');
    const count = node('span', 'wb-tally');
    const rows = [];
    team.append(count);
    for (const member of members) {
      const row = node('span', 'wb-agent');
      row.dataset.voice = voiceFor(member.name + ' ' + member.model);
      const activity = node('span', 'wb-activity');
      const signal = node('span', 'wb-signal');
      signal.setAttribute('aria-hidden', 'true');
      const who = node('span', 'wb-who', member.name);
      if (member.owner && member.owner !== member.name && member.owner !== '待分配')
        who.append(node('span', 'wb-duty', ({main:'主执行',review:'复核'})[member.owner] || member.owner));
      row.append(who, activity, signal);
      team.append(row);
      rows.push({member, row, activity, signal});
    }
    bindings.set(team, {item, context, count, rows});
    paintTeam(team);
    return team;
  }

  function showTotals(book) {
    const total = book.querySelector('.wb-run-total');
    if (!total) return;
    const rows = book.querySelectorAll('.wb-agent');
    const received = book.querySelectorAll('.wb-agent[data-phase=result]').length;
    const waiting = book.querySelectorAll('.wb-agent:is([data-phase=pending],[data-phase=receipt])').length;
    const offline = book.querySelector('.wb-agent[data-phase=offline]');
    const label = '已回稿 ' + received + '/' + rows.length + (offline ? ' · 连接中断' : waiting ? ' · 等待 ' + waiting : '');
    if (total.textContent !== label) total.textContent = label;
  }

  function syncRuns(runs, offline = false) {
    disconnected = offline;
    if (!offline || runs?.length) {
      liveRuns = new Map((Array.isArray(runs) ? runs : []).filter(r => id(r?.id)).map(r => [r.id, r]));
    }
    document.querySelectorAll('.wb-team').forEach(paintTeam);
    document.querySelectorAll('.wb-book').forEach(showTotals);
  }

  function itemRow(item, state, lookup, fullOpen) {
    const row = node('li', 'wb-item');
    row.dataset.status = item.status;
    row.dataset.wbItem = item.id;
    const mark = node('span', 'wb-marker', markers[item.status]);
    mark.setAttribute('aria-hidden', 'true');
    const body = node('div', 'wb-item-body');
    const heading = node('div', 'wb-item-heading');
    const title = button(item.kind === 'main' ? '主目标' : item.title, 'item:' + item.id, () => fullOpen(item.id));
    title.classList.add('wb-item-link');
    heading.append(title);
    if (item.weight !== null) {
      const weight = node('span', 'wb-weight', item.weight + '%');
      weight.setAttribute('aria-label', '相对权重 ' + item.weight + '%');
      heading.append(weight);
    }
    body.append(heading);
    const meta = node('div', 'wb-item-meta');
    meta.append(node('span', 'wb-item-status', statuses[item.status]));
    if (item.version) meta.append(node('span', '', 'v' + item.version));
    if (!item.executions.length && !item.members.length) {
      if (item.summary === '暂无执行凭证' && item.kind === 'child') meta.append(node('span', '', '待分配'));
      meta.append(node('span', '', item.summary));
    }
    if (state.oldEvidence.has(item.id)) meta.append(node('span', 'wb-old', '旧版有执行记录'));
    const waitingOn = [...new Set(item.dependencies)].map(key => lookup.get(key)).filter(entry => entry && entry.id !== item.id);
    if (waitingOn.length) body.append(node('p', 'wb-dependency', '依赖 ' + waitingOn.map(entry => entry.title).join('、')));
    const team = memberTree(item, state.context);
    if (team) {
      const detail = node('details', 'wb-team-group');
      const key = item.id + ':' + item.version;
      const heading = node('summary', 'wb-team-caption');
      heading.dataset.wbFocus = 'members:' + key;
      heading.append(node('span', '', '成员分工'), team.querySelector('.wb-tally'));
      detail.open = !state.foldedTeams.has(key);
      detail.addEventListener('toggle', () => {
        if (!detail.isConnected) return;
        if (detail.open) state.foldedTeams.delete(key);
        else state.foldedTeams.add(key);
      });
      detail.append(heading, team);
      body.append(detail);
    } else if (item.executions.length) {
      const models = node('span', 'wb-models');
      for (const execution of item.executions) models.append(modelTag(execution, state.avatarSrc));
      meta.append(models);
    }
    body.insertBefore(meta, heading.nextSibling);
    row.append(mark, body);
    return row;
  }

  function suggestions(data, state) {
    if (!data?.main) return [];
    const lookup = new Map(data.items.map(item => [item.id, item]));
    const adopted = new Set([...state.dismissed.values()].filter(Boolean));
    const entries = [];
    for (const item of data.items) {
      if (item.status === 'done' || adopted.has(item.id)) continue;
      const title = Array.from(item.title).slice(0, 39).join('');
      const transition = state.changes.get(item.id);
      const pendingDependency = item.dependencies.map(key => lookup.get(key)).find(dep => dep?.status !== 'done' && dep);
      let type, action, reason;
      if (item.status === 'review') {
        type = 'review';
        action = '复核';
        reason = transition ? '该项待复核，版本从 v' + transition + ' 更新到 v' + item.version : '该项处于待复核';
      } else if (transition) {
        type = 'version';
        action = '核对变更';
        reason = '版本从 v' + transition + ' 更新到 v' + item.version;
      } else if (pendingDependency) {
        type = 'dependency';
        action = '核对依赖';
        reason = '依赖项「' + pendingDependency.title + '」尚未完成';
      } else if (item.kind === 'child' || (item.kind === 'main' && !data.items.some(entry => entry.kind === 'child'))) {
        type = 'open';
        action = '推进';
        reason = item.kind === 'child' ? '子目标尚未完成的相对权重为 ' + (item.weight ?? '未设') : '主目标还没有子目标';
        if (item.weight !== null) reason += '%';
      } else continue;
      const key = ['wb', type, item.id, item.version].join(':');
      if (!id(key) || state.dismissed.has(key)) continue;
      entries.push({ key, type, title: action + '「' + title + '」', reason, weight: item.weight ?? -1 });
    }
    const priority = { review: 0, version: 1, dependency: 2, open: 3 };
    return entries.sort((a, b) => priority[a.type] - priority[b.type] || b.weight - a.weight).slice(0, 3);
  }

  function storageKey(context) {
    return 'hud_workbook_advice:1:' + JSON.stringify([context.scope, context.threadId]);
  }

  function readDismissed(context) {
    try {
      const entries = JSON.parse(localStorage.getItem(storageKey(context)) || '[]');
      return new Map(entries.filter(([key, itemId]) => id(key) && (itemId === '' || id(itemId))));
    } catch { return new Map(); }
  }

  function writeDismissed(state, key, value) {
    state.dismissed.set(key, value);
    try { localStorage.setItem(storageKey(state.context), JSON.stringify([...state.dismissed].slice(-256))); }
    catch { /* The current window can still dismiss when persistence is unavailable. */ }
  }

  function update(state) {
    const data = snapshot(state.context);
    const known = new Map(data?.items.map(item => [item.id, item.version]));
    for (const [key, version] of known) {
      const previous = state.versions.get(key);
      if (previous && version > previous) {
        state.changes.set(key, previous);
        if (state.verifiedItems.has(key)) state.oldEvidence.add(key);
      }
      if (previous && version < previous) {
        state.changes.delete(key);
        state.oldEvidence.delete(key);
      }
    }
    for (const key of state.changes.keys()) if (!known.has(key)) state.changes.delete(key);
    state.versions = known;
    state.verifiedItems = new Set(data?.items.filter(item => item.executions.length).map(item => item.id));
    const advice = suggestions(data, state);
    const signature = JSON.stringify([data, advice, state.feedback, state.goalDraftLabel]);
    if (state.signature === signature) return;
    state.signature = signature;
    draw(state, data, advice);
  }

  function decide(state, key, accept) {
    const action = suggestions(snapshot(state.context), state).find(record => record.key === key);
    if (!action) {
      update(state);
      return;
    }
    if (accept) {
      const result = window.HUDGoals?.addSuggestion?.(state.context, { id: key, title: action.title });
      if (!result?.ok) {
        state.feedback = '暂时无法加入待办，请核对当前目标。';
        update(state);
        return;
      }
      writeDismissed(state, key, id(result.itemId));
      state.feedback = '已加入待办';
    } else {
      writeDismissed(state, key, '');
      state.feedback = '已忽略这条建议';
    }
    update(state);
  }

  function buildBook(root) {
    const book = node('div', 'wb-book');
    const summary = node('button', 'wb-summary');
    const clip = node('div', 'wb-clip');
    const content = node('div', 'wb-content');
    summary.type = 'button';
    summary.dataset.wbFocus = 'toggle';
    content.id = 'wb-panel-' + ++nextPanel;
    summary.setAttribute('aria-controls', content.id);
    function setOpen(open) {
      if (!open && clip.contains(document.activeElement)) summary.focus({ preventScroll: true });
      book.toggleAttribute('open', open);
      clip.inert = !open;
      summary.setAttribute('aria-expanded', String(open));
    }
    summary.addEventListener('click', () => setOpen(!book.hasAttribute('open')));
    setOpen(false);
    clip.append(content);
    book.append(summary, clip);
    root.replaceChildren(book);
    return { book, summary, content, setOpen };
  }

  function draw(state, data, advice) {
    const { root } = state;
    root.hidden = !data;
    if (!data) {
      root.replaceChildren();
      state.ui = null;
      return;
    }
    const { book, summary, content, setOpen } = state.ui ??= buildBook(root);
    book.classList.toggle('wb-empty', !data.main);
    const scrollTop = content.scrollTop;
    const closed = new Set([...content.querySelectorAll('[data-wb-section]:not([open])')].map(el => el.dataset.wbSection));
    const focus = content.contains(document.activeElement) ? document.activeElement?.dataset.wbFocus : '';
    const selected = state.selected && data.items.some(item => item.id === state.selected) ? state.selected : data.current?.id;
    const previous = content.querySelector('[data-selected]')?.dataset.wbItem;
    const highlight = itemId => {
      for (const row of content.querySelectorAll('[data-wb-item]')) {
        row.toggleAttribute('data-selected', row.dataset.wbItem === itemId);
        const control = row.querySelector('.wb-item-link');
        if (row.dataset.wbItem === itemId) control.setAttribute('aria-current', 'true');
        else control.removeAttribute('aria-current');
      }
    };
    const fullOpen = itemId => {
      state.selected = itemId;
      highlight(itemId);
      setOpen(false);
      window.dispatchEvent(new CustomEvent('hud-workbook-open', { detail: { itemId } }));
    };
    const title = node('strong', 'wb-title', data.main?.title || state.goalDraftLabel || 'AI 预填目标');
    const status = node('span', 'wb-summary-status');
    status.append(node('span', 'wb-phase', data.phase));
    const children = data.items.filter(item => item.kind === 'child');
    if (children.length) {
      const completed = children.filter(item => item.status === 'done').length;
      status.append(node('span', 'wb-completion', completed + '/' + children.length + ' 子目标完成'));
    }
    const models = [...new Map(data.items.flatMap(item => item.executions).map(result => [result.name, result])).values()];
    const primary = data.current?.executions[0] || data.main?.executions[0] || models[0];
    summary.replaceChildren(title, status);
    if (data.items.some(item => item.members.length)) {
      summary.append(node('span', 'wb-summary-model wb-run-total'));
    } else if (primary) {
      const modelSummary = node('span', 'wb-summary-model');
      modelSummary.append(modelTag(primary, state.avatarSrc));
      if (models.length > 1) modelSummary.append(node('span', 'wb-model-count', '另有 ' + (models.length - 1) + ' 个'));
      summary.append(modelSummary);
    } else if (data.main) summary.append(node('span', 'wb-summary-model', '暂无已核实执行模型'));
    const fragment = document.createDocumentFragment();
    const tools = node('div', 'wb-tools');
    const progress = data.current && data.current !== data.main ? '当前项 ' + data.current.title : '';
    if (progress) tools.append(node('span', 'wb-current', progress));
    tools.append(button('打开完整版 ↗', 'complete', () => fullOpen(data.current?.id || data.main?.id || null)));
    fragment.append(tools);
    if (data.main) {
      const lookup = new Map(data.items.map(item => [item.id, item]));
      const list = node('ul', 'wb-main wb-list');
      list.append(itemRow(data.main, state, lookup, fullOpen));
      fragment.append(list);
      for (const kind of ['child', 'keep']) {
        const items = data.items.filter(item => item.kind === kind);
        if (!items.length) continue;
        const group = node('details', 'wb-section');
        group.dataset.wbSection = kind;
        group.open = !closed.has(kind);
        const heading = node('summary', '', labels[kind] + ' · ' + items.length);
        heading.dataset.wbFocus = 'section:' + kind;
        if (kind === 'child') heading.append(node('span', 'wb-weight-label', '相对权重'));
        const branches = node('ul', 'wb-branches wb-list');
        for (const item of items) branches.append(itemRow(item, state, lookup, fullOpen));
        group.append(heading, branches);
        fragment.append(group);
      }
      const foot = node('section', 'wb-advice');
      foot.append(node('h3', '', '下一步建议'));
      const feedback = node('p', 'wb-feedback', state.feedback);
      feedback.setAttribute('role', 'status');
      foot.append(feedback);
      if (!advice.length) foot.append(node('p', 'wb-no-advice', '暂无新的建议'));
      for (const entry of advice) {
        const line = node('div', 'wb-advice-row');
        const description = node('div', 'wb-advice-copy');
        description.append(node('strong', '', entry.title), node('span', '', entry.reason));
        const actions = node('div', 'wb-advice-actions');
        const accept = button('加入待办', 'accept:' + entry.key, () => decide(state, entry.key, true));
        const ignore = button('忽略', 'ignore:' + entry.key, () => decide(state, entry.key, false));
        for (const control of [accept, ignore]) control.setAttribute('aria-label', control.textContent + ' ' + entry.title);
        actions.append(accept, ignore);
        line.append(description, actions);
        foot.append(line);
      }
      fragment.append(foot);
    }
    content.replaceChildren(fragment);
    showTotals(book);
    if (previous && selected !== previous && book.hasAttribute('open')) {
      highlight(previous);
      // Commit the current row color before transitioning to the new selection.
      content.getBoundingClientRect();
    }
    highlight(selected);
    content.scrollTop = scrollTop;
    if (focus) {
      const next = [...root.querySelectorAll('[data-wb-focus]')].find(el => el.dataset.wbFocus === focus);
      (next || root.querySelector('.wb-advice button') || summary).focus({ preventScroll: true });
    }
  }

  function mount(host, context = {}) {
    if (!host?.ownerDocument) return;
    const scope = typeof context.scope === 'string' ? context.scope : 'live';
    const threadId = typeof context.threadId === 'string' ? context.threadId : '';
    const ctx = { scope, threadId };
    let state = mounted.get(host);
    if (!state || state.root.parentNode !== host) {
      const root = node('section', 'hud-workbook');
      root.setAttribute('aria-label', '目标工作簿');
      host.append(root);
      state = { root };
      mounted.set(host, state);
    }
    const hint=text(context.taskTitle);
    state.goalDraftLabel=hint&&!/私密|私人|隐身|不留存|口令|验证码|密钥|password|token|[<>]|[a-z0-9_-]{28,}|\d{9}/i.test(hint)?'临时目标 · '+hint:'';
    if (state.context?.scope !== scope || state.context?.threadId !== threadId) {
      state.context = ctx;
      state.versions = new Map();
      state.foldedTeams = new Set();
      state.ui = null;
      state.selected = null;
      state.verifiedItems = new Set();
      state.oldEvidence = new Set();
      state.changes = new Map();
      state.dismissed = readDismissed(ctx);
      state.feedback = '';
      state.signature = '';
      state.root.replaceChildren();
    }
    state.avatarSrc = context.avatarSrc;
    update(state);
  }

  const refresh = () => {
    for (const [host, state] of mounted) {
      if (host.isConnected && host.contains(state.root)) update(state);
      else mounted.delete(host);
    }
  };
  window.addEventListener('hud-goals-changed', () => queueMicrotask(refresh));
  window.addEventListener('storage', event => {
    for (const state of mounted.values()) {
      if (event.key === storageKey(state.context)) {
        state.dismissed = readDismissed(state.context);
        update(state);
      }
    }
  });
  window.HUDWorkbook = Object.freeze({ mount, memberTree, syncRuns, showActivity });
})();
