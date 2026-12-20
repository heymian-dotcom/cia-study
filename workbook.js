// Standard practice and optional drills by decision. Both draw from the
// reusable pool. The syllabus list, timed assessments and keys stay separate.
window.StudyWorkbook=(()=>{
  'use strict';
  const newItem=(C,id)=>!C.state.exposed[id]&&!C.state.qStats[id]?.attempts&&!C.state.qStats[id]?.lastAt;
  const widths=(C,k)=>k?[C.PART_MAP[k]]:C.PARTS;
  function choose(C,ids,limit=7){
    // Priority to fresh questions. Interleave distinct points within each
    // tier before repeating a decision, oldest first in the review tier.
    const held=new Set(StudyRounds.list(C).flatMap(s=>s.qids));
    const rank=id=>Number(held.has(id))*4+(newItem(C,id)?0:C.state.wrongSrs[id]?1:2);
    const buckets=Array.from({length:7},()=>[]);
    for(const id of C.shuffle([...new Set(ids)]))buckets[rank(id)].push(id);
    const result=[],topics=new Set(),decisions=new Set();
    for(const bucket of buckets){
      const left=bucket.sort((a,b)=>(C.state.qStats[a]?.lastAt||0)-(C.state.qStats[b]?.lastAt||0));
      for(const mode of ['topics','decisions','all']){
        for(let i=0;i<left.length&&result.length<limit;i++){
          if(!left[i])continue;
          const q=C.Q_MAP[left[i]];
          if(mode==='topics'&&topics.has(q.topicId)||mode!=='all'&&decisions.has(q.decisionId))continue;
          topics.add(q.topicId);decisions.add(q.decisionId);
          result.push(q.id);left[i]=null;
        }
      }
      if(result.length===limit)break;
    }
    return result;
  }
  function beginning(C,k,m){
    const {byPart,icon,splitText}=StudyBoard;
    const ready=m.waiting.filter(x=>!k||x.part===k).length;
    const after=Object.values(m.pending).filter(x=>(!k||x.part===k)&&x.date===m.today&&m.decisions[C.Q_MAP[x.id].decisionId].unseen).length;
    const sub=ready?'有 '+ready+' 个判断点可换题。答完再看解析，检查能否独立判断。':
      after?'今天有 '+after+' 个判断点可留到明天换题。先看错因，再试不同情境。':
        '答错或标记没把握后，隔天再用同一判断点的新情境检验。';
    return `<div class="practice-pair">
      <section class="card seven-panel">
        <div class="pair-title"><span class="tile-badge">${icon('stack',22)}</span><h2>${byPart(k)} · 7 题</h2></div>
        <p class="pair-breakdown">${splitText(C,m,k)}</p>
        <div class="row"><button class="btn primary" id="daily-seven">${icon('play',17)} 开始练习</button>
          <a class="btn ghost" href="#custom-practice" id="show-custom">自选练习 ${StudyBoard.arrow()}</a></div>
      </section>
      <section class="card recall-box">
        <div class="pair-title"><span class="tile-badge">${icon('review',22)}</span><h2>隔日换题</h2></div>
        <p>${sub}</p>
        <div class="row">${ready?`<button class="btn" id="daily-transfer">练 ${Math.min(7,ready)} 题</button>`:''}
          <a href="#decisions" id="show-decisions">按判断点练习 ${StudyBoard.arrow()}</a>
          ${ready?'':`<a href="${Objectives.href(k||StudyCoach.focus(C))}">考纲细项 ${StudyBoard.arrow()}</a>`}</div>
      </section></div>`;
  }
  function catalogue(C,k,m){
    const count=widths(C,k).reduce((n,p)=>n+p.topicIds.reduce((a,t)=>a+C.TOPIC_MAP[t].decisionIds.length,0),0);
    return `<section class="card focus-catalogue" id="decisions">
      <div class="line-title"><h2>按判断点练习</h2><span class="badge">${count} 个判断点</span></div>
      <p>围绕同一项判断集中练，优先出未见的题。判断点按解题思路划分，考纲细项可独立查看。</p>
      <div class="point-controls">
        <label class="field"><span>搜寻判断点</span>
          <input id="point-search" type="search" placeholder="例如，抽样、sampling 或 2A1" autocomplete="off" maxlength="110"></label>
        <label class="field"><span>范围</span>
          <select id="point-section"><option value="">全部模块</option>
          ${widths(C,k).flatMap(p=>p.sections).map(s=>`<option value="${s.id}">${s.id} · ${C.esc(s.titleZh)}</option>`).join('')}</select></label>
        <label class="field"><span>练习进度</span>
          <select id="point-status">
            <option value="">全部进度</option><option value="weak">答错或没把握</option>
            <option value="later">可隔日换题</option><option value="blank">未练过</option>
            <option value="new">仍有新题</option><option value="used">只余重练</option>
          </select></label>
      </div>
      <div class="line-title result-count">
        <span role="status" id="point-count"></span>
        <button class="btn sm ghost" id="point-reset">清除筛选</button>
      </div>
      <div id="point-results"></div>
      <div class="row point-page"><button class="btn sm" id="point-prev">上一页</button>
        <span id="point-n"></span><button class="btn sm" id="point-next">下一页</button></div>
    </section>`;
  }
  function bind(C,el,k,m,seven){
    const $=id=>el.querySelector('#'+id);
    const focus=(target)=>{const t=$(target);t.focus({preventScroll:true});t.scrollIntoView({block:'start'});};
    $('daily-seven').onclick=()=>seven(k);
    if($('daily-transfer'))$('daily-transfer').onclick=()=>seven(k,true);
    for(const [id,key] of [['show-decisions','decisions'],['show-custom','custom-practice']]){
      $(id).onclick=e=>{
        e.preventDefault();
        $(key).tabIndex=-1;
        focus(key);
      };
    }
    $('f-lang').onclick=C.cycleLang;
    const show=8;
    let page=0;
    const waiting=new Set(m.waiting.map(x=>C.Q_MAP[x.id].decisionId));
    const tasks=Object.values(C.DECISIONS).filter(d=>!k||C.TOPIC_MAP[d.topic].part===k).map(d=>{
      const t=C.TOPIC_MAP[d.topic],r=m.decisions[d.id];
      const targets=[...new Set(d.base.map(id=>C.Q_MAP[id].objectiveId).filter(Boolean))];
      const hay=[d.id,d.label,d.en,t.titleZh,t.titleEn,...d.more,...targets.flatMap(id=>[id,C.OBJECTIVES[id].zh,C.OBJECTIVES[id].en,StudyTerms.words(id)])].join(' ').toLowerCase();
      return {d,t,r,hay,ready:waiting.has(d.id)};
    });
    function draw(reset=true){
      if(reset)page=0;
      const keys=StudyLanguage.query($('point-search').value).split(/\s+/).filter(Boolean);
      const section=$('point-section').value,status=$('point-status').value;
      const rows=tasks.filter(({t,r,hay,ready})=>{
        if(section&&t.sectionId!==section)return false;
        if(status&&!({weak:r.weak,later:ready,blank:!r.covered,new:r.unseen,used:!r.unseen})[status])return false;
        return keys.every(word=>hay.includes(word));
      });
      const last=Math.max(0,Math.ceil(rows.length/show)-1);
      page=Math.max(0,Math.min(last,page));
      $('point-count').textContent=rows.length+' 个判断点';
      $('point-prev').disabled=!page;
      $('point-next').disabled=page===last;
      $('point-n').textContent=(page+1)+' / '+(last+1);
      $('point-prev').parentNode.hidden=!last;
      $('point-results').innerHTML=rows.slice(page*show,(page+1)*show).map(({d,t,r,ready})=>{
        const n=Math.min(7,d.base.length);
        return `<div class="point-row" data-point="${d.id}">
          <div><div class="row"><span class="tag p${t.part}">${t.id}</span><b>${C.esc(d.label)}</b></div>
            <p>已练 ${r.covered} / ${d.base.length} · ${r.unseen} 题未见${ready?' · 可隔日换题':r.weak?' · 待巩固':''}</p></div>
          <div class="row">
            <a class="btn sm ghost" href="#/learn/${t.id}">精讲</a>
            <a class="btn sm" data-practise-point href="#/practice?mode=point&amp;key=${d.id}">${r.unseen?'练习':'重练'} ${n} 题</a>
          </div></div>`;
      }).join('')||'<p>没有符合条件的判断点，试试缩短关键字或清除筛选。</p>';
    }
    $('point-reset').onclick=()=>{
      for(const id of ['point-search','point-section','point-status'])$(id).value='';
      draw();
    };
    $('point-search').oninput=()=>draw();
    $('point-status').onchange=$('point-section').onchange=()=>draw();
    const flip=n=>{page+=n;draw(false);$('point-count').tabIndex=-1;focus('point-count');};
    $('point-prev').onclick=()=>flip(-1);
    $('point-next').onclick=()=>flip(1);
    draw();
  }
  return {newItem,choose,beginning,catalogue,bind};
})();
