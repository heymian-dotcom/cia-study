// Decisions within the official topics. The list displays learning evidence,
// never the text, order or keys of still-sealed assessment questions.
let skillKind='all',skillSection='all',skillTopic='all',skillLimit=24;
const skillLabels={all:'优先补强',weak:'待巩固',untouched:'未练过',building:'巩固中',retained:'有隔日成果'};
function selectedSkills(){
  return E.skillRows(m,part).filter(x=>(skillSection==='all'||x.sec===skillSection)&&
    (skillTopic==='all'||x.topic===skillTopic)&&(skillKind==='all'||x.kind===skillKind));
}
function resetSkills(){
  skillKind=skillSection=skillTopic='all';skillLimit=24;
}
function skillPage(params){
  const supplied=params.get('topic');
  if(own(T,supplied)&&(!part||T[supplied].part===part)){
    skillSection=T[supplied].sec;skillTopic=supplied;skillKind='all';
    history.replaceState(null,'','#/skills');
  }
  if(!p.sections.some(s=>s.id===skillSection))skillSection='all';
  if(!p.topics.some(t=>t.id===skillTopic&&(skillSection==='all'||t.sec===skillSection)))skillTopic='all';
  const all=E.skillRows(m,part),counts={};
  for(const row of all)counts[row.kind]=(counts[row.kind]||0)+1;
  const selected=selectedSkills(),n=selected.length;
  const cover=all.length-(counts.untouched||0);
  const next=Math.min(ROUND,n);
  return `${title('判断细项','按薄弱位置直接练题',menuParts())}${resumeBand()}
    <section class="panel">
    ${panelHead('从哪一项开始？',link('plan?tab=progress','学习报告'))}
    <div class="row-stats">${valuePair(counts.weak||0,'待巩固')+valuePair(counts.untouched||0,'未练过')+valuePair(counts.retained||0,'有隔日成果')}</div>
    <div class="skill-track" aria-label="细项分布">${['weak','untouched','building','retained'].map(key=>{
      const n=counts[key]||0;
      return n?`<span class="${key}" style="width:${n/all.length*100}%" title="${skillLabels[key]} ${n}"></span>`:'';
    }).join('')}</div>
    <p>已接触 ${cover} / ${all.length} 个细项。先补错漏，再看未练过的范围。每组每个细项只抽一题，隔天起优先换新情境。</p>
    <details><summary>怎样看这些记录？</summary>
    <p>「待巩固」包括答错、没把握或漏答且尚未巩固的题。已经作答但未能隔日稳定答对的细项列为「巩固中」。</p>
    <p>「有隔日成果」代表至少一道题连续两次到期重答都有把握答对，而且该细项没有待巩固题。这个记录不能代表所有情境都能答对。新题用完后会抽已做过的题，未开启的模拟卷不会用来练习。</p></details>
    </section>
    <section class="panel block">
    <div class="form-grid">
      <label>章节<select id="skill-section">${options({all:'全部章节',...Object.fromEntries(p.sections.map(s=>[s.id,s.id+' · '+s.titleZh]))},skillSection)}</select></label>
      <label>考点<select id="skill-topic">${options({all:'全部考点',...Object.fromEntries(p.topics.filter(t=>skillSection==='all'||skillSection===t.sec).map(t=>[t.id,t.id+' · '+t.titleZh]))},skillTopic)}</select></label>
    </div>
    <div class="block">${group('skill-kind',skillLabels,skillKind,'tabs wraps','掌握程度')}</div>
    <div class="flex between wrap"><b>${n} 个细项</b><div class="actions">
      ${skillSection!=='all'||skillTopic!=='all'||skillKind!=='all'?btn('skill-clear','清除筛选','','text-btn'):''}
      ${n?btn('skill-mix',icon('play',15)+'练前 '+next+' 项','','btn primary'):''}
    </div></div>
    ${n?`<div class="list">${selected.slice(0,skillLimit).map(skillRow).join('')}</div>
      ${n>skillLimit?btn('skill-more','再显示 '+Math.min(24,n-skillLimit)+' 项','','btn full'):''}`:
      empty('check','这个范围暂时没有相应细项','试试其他程度或转换章节。',btn('skill-clear','查看全部'))}
    </section>`;
}
function skillRow(x){
  const {a,topic,name,kind,next}=x;
  const tone=kind==='weak'?'orange':kind==='retained'?'green':'';
  const facts=[a.weak?a.weak+' 题待巩固':'',a.first?'初答 '+a.firstOK+'/'+a.first:'',
    a.delayed?'隔日答对且有把握 '+a.delayedOK+'/'+a.delayed:'',
    x.fresh?'未见训练题 '+x.fresh:'训练题已见过'].filter(Boolean);
  if(next)facts.push(next.due<=m.today?'已到期':shortDay(next.due)+' 再练');
  if(x.check)facts.push('上次换情境'+(x.check.ok?'成功':'未通过'));
  const id=E.C[x.tag].bank[0];
  const action=x.transfer?'换情境试 1 题':a.due&&next?.lastDay!==m.today?'到期再练':x.fresh?'做 1 题':'重练 1 题';
  return `<article class="list-row skill-line">
    <div class="grow"><div class="flex wrap">${pill(skillLabels[kind],tone)}<span class="smalltxt">${topic} · ${esc(T[topic].titleZh)}</span></div>
      <h3>${esc(name)}</h3>
      <small>${facts.join(' · ')}</small></div>
    <div class="actions">${btn('skill-one',action,id,'btn small')}${link('lesson?id='+topic,'看考点')}</div>
    </article>`;
}
function practiseSkills(id){
  const single=id&&own(Q,id),k=single?Q[id].part:part;
  const rows=single?E.skillRows(m,k).filter(x=>x.tag===Q[id].tag):selectedSkills();
  launch(E.skillSet(m,rows),k,'skills');
}
