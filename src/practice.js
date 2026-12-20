let filter='trouble',reason='all',scope='all',reviewCount=30;
function practice(){
  const checks=E.transferStats(m,part),available=checks.available.length;
  return `${title('刷题','每组 7 题 · 逐题反馈',menuParts())}${resumeBand()}
    <div class="duo">
    <section class="panel feature practice-start">
      <span class="stamp">${icon('spark',25)}</span>
      <h2>${part?p.titleZh:'三科交错'} · 7 题</h2>
      <p>${part?'到期重练与新题交错，按考纲比重先补未练范围。':splitText(plan.split)+'。按考期与答题表现分配。'}</p>
      <div class="actions">${btn('daily',icon('play',17)+'开始练习',part,'btn primary')}${link('whatsapp',icon('chat',18)+'WhatsApp 7 题','btn')}</div>
    </section>
    <section class="panel feature">
      <span class="stamp warm">${icon('review',25)}</span><h2>换个情境再试</h2>
      <p>${available?'有 '+available+' 个之前答错、估中或漏答的细项，可用没见过的同考点题再试。':stats.weak?'先检查错因，隔天再用同考点新题检验理解。':'答题时可以标记「没把握」。即使答对，也会安排复习。'}</p>
      <div class="actions">${btn('transfer','同考点新题',part,'btn',stats.weak||available?'':'disabled')}${link('skills','按判断细项练习')}</div>
    </section></div>
    <section class="panel block">${panelHead('自选练习',pill('训练题库 '+p.bank.length+' 题'))}
      <form data-form="practice" class="form-stack">
      <div class="form-grid">
      <label>范围<select name="range">${options({all:'全部范围',...Object.fromEntries(p.sections.map(s=>[s.id,s.id+' · '+s.titleZh+' ('+s.weight+'%)']))},'all')}</select></label>
      <label>考点<select name="topic">${topicOptions('all')}</select></label>
      <label>选题<select name="source">${options({mixed:'优先新题',fresh:'仅未见过',cases:'新编情境题',hard:'综合应用题',due:'到期复习',wrong:'待巩固',stars:'已收藏'},'mixed')}</select></label>
      <label>每组题数<select name="count">${options({1:'1 题',7:'7 题',14:'14 题',21:'21 题',35:'35 题'},7)}</select></label>
      </div>
      <div class="flex between wrap"><label class="inline-label">语言<select name="lang">${options(langNames,state.settings.lang)}</select></label><span class="muted" id="pool-count"></span></div>
      <button class="btn primary fit" type="submit">开始自选练习</button>
      </form>
    </section>
    <section class="panel block">${panelHead('按考纲练习',link('skills',p.tags.length+' 个判断细项'))}${sectionBars(part,true)}</section>`;
}
function topicOptions(sec){
  const topics=sec==='all'?p.topics:S[sec].topics;
  return options({all:'范围内全部考点',...Object.fromEntries(topics.map(t=>[t.id,t.id+' '+t.titleZh]))},'all');
}
function customPool(form){
  const f=new FormData(form),sec=f.get('range'),topic=f.get('topic'),kind=f.get('source');
  let ids=[...(topic!=='all'?T[topic].bank:sec!=='all'?S[sec].bank:p.bank)];
  if(['due','wrong','stars'].includes(kind)){
    ids=kind==='stars'?p.ids.filter(id=>state.marks[id]?.value&&(!Q[id].form||m.items[id])):
      E.reviewOrder(m,part,kind==='due'?'due':'trouble');
    return ids.filter(id=>(topic==='all'||Q[id].topicId===topic)&&(sec==='all'||Q[id].sec===sec));
  }
  if(kind==='fresh')ids=ids.filter(id=>!m.seen[id]);
  if(kind==='cases')ids=ids.filter(id=>Q[id].kind==='case');
  if(kind==='hard')ids=ids.filter(id=>Q[id].difficulty>=3);
  return E.shuffle(ids).sort((a,b)=>Number(!!m.seen[a])-Number(!!m.seen[b])||(m.items[a]?.lastAt||0)-(m.items[b]?.lastAt||0));
}
function updatePool(form){
  const n=customPool(form).length;
  $('#pool-count').textContent=n?'符合 '+n+' 题 · 本组 '+Math.min(n,+form.elements.count.value)+' 题':'没有符合的题目，请调整范围';
  $('button[type="submit"]',form).disabled=!n;
}
function reviewPool(){
  let ids;
  if(filter==='star'||filter==='note')ids=p.ids.filter(id=>state[filter==='star'?'marks':'notes'][id]?.value&&(!Q[id].form||m.items[id]));
  else ids=E.reviewOrder(m,part,filter);
  return ids.filter(id=>(scope==='all'||scope===Q[id].sec)&&(reason==='all'||m.items[id]?.mistake===reason));
}
function review(){
  const trouble=E.reviewOrder(m,part,'trouble'),ids=reviewPool();
  const topicCounts={};
  for(const id of trouble)topicCounts[Q[id].topicId]=(topicCounts[Q[id].topicId]||0)+1;
  const focus=Object.keys(topicCounts).sort((a,b)=>topicCounts[b]-topicCounts[a])[0];
  const tag=Object.entries(m.misses[part]||{}).sort((a,b)=>b[1]-a[1])[0]?.[0];
  const names={trouble:'待巩固 '+stats.weak,due:'到期 '+stats.due,guess:'估中',omitted:'漏答',star:'收藏',note:'笔记',stable:'已巩固'};
  return `${title('错题与复习','按记忆表现安排再练',menuParts())}${resumeBand()}
    <div class="duo">
      <section class="panel feature"><div class="flex between">${pill('间隔复习','green')}${btn('method',icon('info',16)+'复习规则','','text-btn')}</div>
        <h2>今天到期 ${stats.due} 题</h2>
        <p>${stats.due?'先处理错题，再重温上次答对的题目。隔日到期重做两次都有把握答对，才计入已巩固。':'每次作答后自动排期。答错当天可再练，估中明天再试，初次答对 3 天后再试。'}</p>
        ${stats.due?btn('do-due','复习 '+Math.min(7,stats.due)+' 题',part,'btn primary'):btn('daily','做一组 7 题',part,'btn primary')}</section>
      <section class="panel feature">${pill('薄弱考点','orange')}<h2>${focus?esc(T[focus].titleZh):'尚未发现集中错题'}</h2>
      <p>${focus?`${focus} · ${topicCounts[focus]} 题待巩固。${reasonTips[tag]||''}`:'答错后标记原因，下次可以按概念、条件或角色等原因集中练习。'}</p>
      ${focus?`<div class="actions">${btn('transfer','同考点新题',part,'btn')}${link('skills?topic='+focus,'找出薄弱细项')}</div>`:link('practice','自选练习','btn')}</section>
    </div>
    <section class="panel block review-list">
    ${group('review-filter',names,filter,'tabs wraps','错题筛选')}
    <div class="actions filters"><select aria-label="筛选章节" id="rev-scope">${options({all:'全部章节',...Object.fromEntries(p.sections.map(s=>[s.id,s.id+' '+s.titleZh]))},scope)}</select><select aria-label="筛选错因" id="rev-reason">${options({all:'全部错因',...typeNames},reason)}</select></div>
    ${ids.length?`<div class="flex between wrap"><strong>${ids.length} 道题目</strong><div class="actions">${btn('variant-filter','换新题','','text-btn')}${btn('review-start','重练 '+Math.min(ids.length,7)+' 题','','btn small primary')}</div></div>
      <div class="list">${ids.slice(0,reviewCount).map(reviewRow).join('')}</div>${ids.length>reviewCount?btn('review-more','再显示 30 题','','btn full'):''}`:
    empty('check','这里暂时没有题目','可以调整筛选条件，或开始新一组练习。',btn('daily','开始 7 题',part,'btn'))}</section>`;
}
function reviewRow(id){
  const q=Q[id],x=m.items[id],note=state.notes[id]?.value;
  const st=x?.trouble?pill(typeNames[x.mistake]||'待巩固','orange'):x?.streak>=2?pill('已巩固','green'):'';
  return `<article class="list-row review-row"><div class="grow">
    <div class="actions">${st}<span class="smalltxt">${id} · ${esc(q.concept)}</span></div>
    <p>${esc(state.settings.lang==='en'?q.stemEn:q.stemZh)}</p>
    ${note?`<p class="muted clip2">笔记　${esc(note)}</p>`:''}
    <div class="smalltxt">${x?`答对 ${x.correct}/${x.tries} · ${x.due?x.due<=m.today?'已到期':'下次 '+shortDay(x.due):x.grouped?'同考点合并提醒':'待练'}`:'尚未作答'}</div>
    </div><div class="actions">${btn('single','重练',id,'btn small')}${btn('variant-one','换情境',id,'text-btn')}${btn('explain','看解析',id,'text-btn')}${markBtn(id)}</div></article>`;
}
function transfer(ids,k,skip=[]){
  const available=E.variants(m,ids,skip);
  if(!available.length){
    const other=E.variants(m,ids,skip,ROUND,false);
    pop('这个细项的新题已练完',`<p>暂时没有未见过的同考点训练题。独立模拟卷会保留至正式开卷。</p>
      ${other.length?'<p>同一课题还有其他细项可以练习，不会当作这次错题的验证。</p>':''}
      <div class="actions">${other.length?btn('related','同课题练习 '+other.length+' 题',k+'_'+other.join(','),'btn primary'):btn('daily','改做混合练习',k,'btn primary')}${btn('close','返回')}</div>`);return;
  }
  launch(available,k,'transfer');
}
function markBtn(id){
  const value=!!state.marks[id]?.value;
  return ib('mark','save','收藏题目',id,'ib'+(value?' on':''),'aria-pressed="'+value+'"');
}
function noteEditor(id){
  pop('我的笔记 · '+id,`<form class="form-stack" data-form="note"><input type="hidden" name="id" value="${id}">
    <label>下次遇到类似情境，要先判断什么？<textarea maxlength="1800" name="note" rows="6" placeholder="写下一句判断规则，或记录今次容易混淆的地方。">${esc(state.notes[id]?.value||'')}</textarea></label>
    <p class="muted">留空再储存可移除笔记。</p>
    <button class="btn primary" type="submit">储存笔记</button></form>`);
}
function shareQuestion(id='',order=''){
  const pick=id||E.sessionSet(state,m,part).find(k=>!Q[k].form)||E.shuffle(p.bank)[0];
  if(!own(Q,pick)||Q[pick].form)return say('独立试卷不能分享');
  const q=Q[pick];
  order=E.choiceOrder(order)?order:E.shuffle([0,1,2,3]).join('');
  const en=state.settings.lang==='en',lines=['CIA · '+partLabel(q.part)+' · '+q.id,
    en?q.stemEn:q.stemZh,...[...order].map((k,i)=>ABC[i]+'. '+q.options[k][en?'en':'zh'])];
  const web=location.protocol==='https:'||location.protocol==='http:';
  if(web)lines.push('','自己先选 A、B、C 或 D，再打开核对。',location.href.split(/[?#]/)[0]+'#/practice?q='+q.id+'&order='+order);
  state.opened[pick] ||= Date.now();save();refresh();
  pop('WhatsApp 一题',`<p>${web?'题目链接会按这里的选项次序打开。私人网站需要原有访问权限。':'离线文件只复制题干和选项，可在此页核对。'}</p>
    <textarea id="question-text" aria-label="分享内容" rows="9" readonly>${esc(lines.join('\n'))}</textarea>
    <p class="muted">只包含本题，不附答案或个人进度。你自行选择联络人并发送，WhatsApp 内的回复不会自动评分。</p>
    <div class="actions">${outside('https://wa.me/?text='+encodeURIComponent(lines.join('\n')),icon('chat',18)+'打开 WhatsApp','btn primary')}${btn('copy','复制内容')}${btn('shared','在这里作答',q.id+'_'+order,'text-btn')}</div>`);
}
