// The IDs match section, task and lower-case item in the 2025 CIA syllabi.
// A question has at most one primary item. Broad items stay at task level.
(function(root){
  'use strict';
  function index(topics,questions,definitions){
    const units={};
    for (const t of topics) {
      t.objectiveIds=t.scope.map((en,i)=>{
        const id=t.id+String.fromCharCode(97+i);
        const spec=definitions[id];
        if (!spec || !spec[0] || !spec[1]) throw Error('考纲细项缺失 '+id);
        const [zh,tip,relative]=spec;
        const base=[],timed=[];
        for (const suffix of relative.split(' ').filter(Boolean)){
          const q=questions[t.id+'-'+suffix];
          if(!q || q.topicId!==t.id || q.objectiveId) throw Error('考纲与题目不对应 '+id+' '+suffix);
          q.objectiveId=id;
          (q.form?timed:base).push(q.id);
        }
        units[id]={id,topic:t.id,part:t.part,section:t.sectionId,en,zh,tip,base,timed};
        return id;
      });
    }
    for (const q of Object.values(questions)) if(q.supplement) {
      const unit=units[q.objectiveId];
      if(!unit || unit.topic!==q.topicId || q.form) throw Error('补充题归类错误 '+q.id);
      unit.base.push(q.id);
    }
    return units;
  }
  // A decision can span related syllabus items. Only practice IDs may be drawn
  // for a new case, even when the error came from a diagnostic or full paper.
  function classify(topics,questions,definitions){
    const groups={};
    for (const t of topics) {
      t.decisionIds=definitions[t.id].map(([label,list],i)=>{
        const id=t.id+'.'+(i+1);
        const base=[];
        for(const suffix of list.split(' ').filter(Boolean)){
          const q=questions[t.id+'-'+suffix];
          if(!q || q.topicId!==t.id || q.decisionId) throw Error('判断练习归类错误 '+id+' '+suffix);
          q.decisionId=id;
          q.concept=label;
          if(!q.form)base.push(q.id);
        }
        groups[id]={id,label,topic:t.id,base};
        return id;
      });
    }
    for (const q of Object.values(questions)) if(!q.decisionId) throw Error('未归类 '+q.id);
    return groups;
  }
  function measure(C,u){
    const st=C.state;
    const base=u.base.map(id=>st.qStats[id]).filter(r=>r?.attempts);
    const records=u.base.concat(u.timed).map(id=>st.qStats[id]).filter(Boolean);
    const unresolved=records.filter(s=>s.lastCorrect===false || s.uncertain).length;
    const lastGap=Math.max(0,...records.map(s=>s.gapAt||(!s.lastCorrect||s.uncertain?s.lastAt:0)||0));
    const confident=base.filter(s=>s.firstAt>lastGap && !s.firstSeen && !s.firstUnsure && s.firstCorrect).length;
    const unseen=u.base.filter(id=>!st.exposed[id] && !st.qStats[id]?.attempts).length;
    return {u,count:base.length,unresolved,confident,unseen,
      needsCheck:!!lastGap && confident<2 && unseen>0,
      status:unresolved?'weak':!base.length?'new':confident>=2?'strong':'working'};
  }
  const statuses={weak:'待复习',new:'未练',working:'练习中',strong:'两题首次答对'};
  const rows=(C,part)=>C.PART_MAP[part].topicIds.flatMap(t=>C.TOPIC_MAP[t].objectiveIds.map(id=>measure(C,C.OBJECTIVES[id])));
  function overview(C,part){
    const list=rows(C,part);
    return {total:list.length,attempted:list.filter(r=>r.count).length,
      strong:list.filter(r=>r.status==='strong').length,weak:list.filter(r=>r.unresolved).length,
      check:list.filter(r=>r.needsCheck).length};
  }
  // Interleave objectives. A timed paper is never a source of new practice questions.
  function drill(C,part,ids=[],size=10,exclude=[]){
    const filter=new Set(ids),skip=new Set(exclude),st=C.state;
    const group=rows(C,part).filter(r=>!filter.size||filter.has(r.u.id));
    const rank=r=>r.needsCheck?0:r.status==='weak'?1:!r.count?2:r.status==='working'?3:4;
    const importance=r=>C.SECTION_MAP[r.u.section].weight / C.SECTION_MAP[r.u.section].topics.length;
    const ordered=C.shuffle(group).sort((a,b)=>rank(a)-rank(b) ||
      b.unresolved-a.unresolved || a.count-b.count || importance(b)-importance(a));
    const pools=ordered.map(({u})=>C.shuffle(u.base.filter(id=>!skip.has(id))));
    const tier=id=>{
      const s=st.qStats[id];
      if (!st.exposed[id] && !s?.attempts) return 0;
      if (s && (s.lastCorrect===false||s.uncertain)) return 1;
      return 2;
    };
    const result=[];
    for(let i=0;i<3;i++){
      const groups=pools.map(ids=>ids.filter(q=>tier(q)===i));
      while(result.length<size && groups.some(g=>g.length)){
        for(const g of groups) if(g.length && result.length<size) result.push(g.shift());
      }
    }
    return C.shuffle(result);
  }
  // For each mistake, prefer a new case testing the same decision. Once
  // exhausted, broaden to the topic. Do not take questions from timed forms.
  function remedy(C,questions,size,exclude=[]){
    const seen=new Set(exclude.concat(questions.map(q=>q.id)));
    const picked=[];
    const rows=new Map();
    for(const q of C.shuffle(questions)){
      const key=q.objectiveId||q.topicId;
      if(!rows.has(key))rows.set(key,{
        narrow:C.OBJECTIVES[q.objectiveId]?.base||[],
        broad:C.TOPIC_MAP[q.topicId].questionIds,
      });
    }
    for(const fresh of [true,false]){
      for(const source of ['narrow','broad']){
        const pools=[...rows.values()].map(r=>C.shuffle(r[source].filter(id=>{
          const stat=C.state.qStats[id];
          return !seen.has(id) && fresh===(!C.state.exposed[id] && !stat?.attempts);
        })));
        while(picked.length<size && pools.some(g=>g.length)){
          for(const g of pools){
            while(g.length && seen.has(g[0]))g.shift();
            if(!g.length || picked.length===size)continue;
            seen.add(g[0]);
            picked.push(g.shift());
          }
        }
        // Avoid filling a small targeted set with repeats solely to reach size.
        if(picked.length>=size)return picked;
      }
      if(picked.length)break;
    }
    return picked;
  }
  const href=(part,id='')=>'#/learn/checklist?part='+part+(id?'&item='+id:'');
  const practice=(part,id='')=>'#/practice?mode=coverage&part='+part+(id?'&item='+id:'');
  function feedback(C,q){
    const u=C.OBJECTIVES[q.objectiveId];
    if(!u)return '';
    return `<div class="skill-note"><b>${u.id} · ${C.esc(u.zh)}</b>
      <p>${C.esc(u.tip)}</p>
      ${StudyTerms.note(u.id)}
      <a class="btn sm" href="${href(u.part,u.id)}">查看细项与练习</a></div>`;
  }
  function lesson(C,t){
    return `<div class="scope">
      <div class="eyebrow">考纲细项 · 逐项练习</div>
      <ul>${t.objectiveIds.map(id=>{
        const u=C.OBJECTIVES[id],r=measure(C,u);
        return `<li><a href="${href(t.part,id)}"><b>${id} · ${C.esc(u.zh)}</b></a>
          <span class="en">${C.esc(u.en)}</span>
          <div class="row"><span class="faint">${statuses[r.status]} · 已练 ${r.count} / ${u.base.length} 题</span>
          <a class="btn sm" href="${practice(t.part,id)}">练此项</a></div></li>`;
      }).join('')}</ul>
    </div>`;
  }
  function home(C,part){
    const m=overview(C,part);
    return `<div class="coverage-overview">
      <div class="row between"><b>考纲细项 · 已练 ${m.attempted} / ${m.total}</b><span>${m.weak} 项待复习</span></div>
      <div class="bar thin"><i style="width:${100*m.attempted/m.total}%"></i></div>
      <div class="row"><a class="btn sm" href="${href(part)}">逐项检查</a>
        <a class="btn sm" href="${practice(part)}">补弱与查漏 · 10 题</a></div>
    </div>`;
  }
  function render(C,el,params){
    const {esc}=C;
    const selected=params.get('item');
    const item=Object.hasOwn(C.OBJECTIVES,selected)?C.OBJECTIVES[selected]:null;
    const part=item?.part || ([1,2,3].includes(+params.get('part'))?+params.get('part'):StudyCoach.focus(C));
    const p=C.PART_MAP[part],list=rows(C,part),m=overview(C,part);
    el.innerHTML=`<div class="checklist stack">
      ${C.studyReturnLink?.() || ''}
      <div class="page-head">
        <div>
          <span class="eyebrow">CIA · ${esc(p.titleZh)}</span>
          <h1>考纲细项检查</h1>
          <p>先独立做题，再展开判断要点。题号按 2025 考纲的模块、考点及细项编排。建议先练 3 题，余下的留作隔日检验。也可以直接做一组 7 题。</p>
        </div>
        <a class="btn primary" href="${practice(part)}">补弱与查漏 · 10 题</a>
      </div>
      <div class="seg">${C.PARTS.map(p=>`<a class="btn sm ${p.part===part?'primary':''}" href="${href(p.part)}">Part ${p.part}</a>`).join('')}</div>
      <section class="card">
        <div class="row between">
          <h2>已练 ${m.attempted} / ${m.total} 项</h2>
          <span class="badge pri">两题首次答对 ${m.strong} 项</span>
        </div>
        <div class="bar thin"><i style="width:${100*m.attempted/m.total}%"></i></div>
        <details class="method"><summary>进度和配题方法</summary>
          <p>每道题最多归入一个主要细项。覆盖率按已回答过至少一道对应基础题的细项计算，综合题只计入所属考点。每个细项的练习优先选新题，不会提前使用模拟卷。</p>
          <p>最近答错、未答或没把握的题（含计时题）会使该细项标记为待复习。最近一次失误之后，有两道不同基础题首次见到就有把握答对，且没有待复习问题，才显示「两题首次答对」。旧版未记录的首次表现不推算。</p>
          <p>练完并不代表一定掌握。已无新题时，先尝试用自己的话讲解，隔日复练，再用独立模拟卷检验。</p>
          <a class="btn sm" href="https://www.theiia.org/globalassets/site/certifications/certifications/cia/cia-part-${part}-syllabus-cht.pdf" target="_blank" rel="noopener noreferrer">IIA 官方考纲 · 繁体 PDF ↗</a>
        </details>
        <div class="row filters">
          <input type="search" id="skill-search" placeholder="编号、中文或英文，例如 1A1a" aria-label="搜索考纲细项" value="${esc(item?.id||'')}">
          <select id="skill-section" aria-label="筛选模块">
            <option value="">全部模块</option>
            ${p.sections.map(s=>`<option value="${s.id}">${s.id} · ${esc(s.titleZh)}（${s.weight}%）</option>`).join('')}
          </select>
          <select id="skill-status" aria-label="筛选进度">
            <option value="">全部进度</option>
            ${Object.entries(statuses).map(([value,label])=>`<option value="${value}">${label}（${list.filter(r=>r.status===value).length}）</option>`).join('')}
          </select>
        </div>
        <div class="row between">
          <span class="muted" id="skill-count" aria-live="polite"></span>
          <button class="btn sm" id="skill-clear">清除筛选</button>
        </div>
        <div id="skill-list"></div>
      </section>
    </div>`;
    const get=id=>el.querySelector('#skill-'+id);
    function update(){
      const tokens=StudyLanguage.query(get('search').value).split(/\s+/);
      const status=get('status').value,section=get('section').value;
      const filtered=list.filter(({u,status:key})=>{
        if(status && status!==key || section && u.section!==section) return false;
        const title=C.TOPIC_MAP[u.topic].titleZh;
        const hay=[u.id,u.zh,u.en,u.tip,title,StudyTerms.words(u.id)].join(' ').toLowerCase();
        return tokens.every(t=>hay.includes(t));
      });
      get('count').textContent='匹配 '+filtered.length+' 项';
      get('list').innerHTML=filtered.map(({u,status,count,unseen,unresolved})=>`
        <article class="skill-row" data-skill="${u.id}">
          <div class="row between">
            <b>${u.id} · ${esc(u.zh)}</b>
            <span class="badge ${unresolved?'amber':status==='strong'?'ok':''}">${statuses[status]}</span>
          </div>
          <span class="en" lang="en">${esc(u.en)}</span>
          <details class="skill-tip"><summary>判断要点</summary>${esc(u.tip)}</details>
          <div class="row between">
            <span class="muted">已练 ${count} / ${u.base.length} · 未见 ${unseen} 题</span>
            <div class="row"><a class="btn sm" href="#/learn/${u.topic}">精讲</a>
              <a class="btn sm" data-practise-skill href="${practice(part,u.id)}">${unseen?'练此项':'重练'} · ${Math.min(u.base.length,3)} 题</a>
              <a class="btn sm" data-seven-skill href="${practice(part,u.id)}&amp;n=7">练 ${Math.min(u.base.length,7)} 题</a></div>
          </div>
        </article>`).join('')||'<p class="muted">没有匹配项，请更换科目或清除筛选。</p>';
    }
    get('search').oninput=update;
    get('status').onchange=get('section').onchange=update;
    get('clear').onclick=()=>{get('status').value=get('section').value=get('search').value='';update();};
    update();
  }
  const api={index,classify,measure,overview,rows,drill,remedy,href,practice,feedback,lesson,home,render};
  if(typeof module!=='undefined')module.exports=api;
  else root.Objectives=api;
})(globalThis);
