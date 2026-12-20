const G=DATA.gias,terms=DATA.terms;
let libType='lessons',libSearch='',libSection='all',libLimit=45;
const refMatch=x=>{
  const quoted=String(x||'').replace(/(\d{1,2})\.(\d)[–-]\1\.(\d)/g,(_,n,lo,hi)=>
    Object.keys(G.standards).filter(k=>k.startsWith(n+'.')&&+k.split('.')[1]>=+lo&&+k.split('.')[1]<=+hi).join(' '));
  return [...new Set((quoted.match(/\b\d{1,2}\.\d+\b/g)||[]).filter(k=>own(G.standards,k)))];
};
// Use explicit references only. A figure such as 7.2 in a calculation is not a standard.
const refsFor=q=>refMatch(q.ref);
const standardBank=Object.fromEntries(Object.keys(G.standards).map(k=>[k,[]]));
for(const id of P[0].bank)for(const k of refsFor(Q[id]))standardBank[k].push(id);
function standardSet(n){
  return (standardBank[n]||[]).filter(id=>libSection==='all'||Q[id].sec===libSection);
}
function standardDrill(n){
  const ids=E.shuffle(standardSet(n)).sort((a,b)=>Number(!!m.seen[a])-Number(!!m.seen[b])||
    (m.items[a]?.lastAt||0)-(m.items[b]?.lastAt||0)).slice(0,7);
  const k=ids.length&&ids.every(id=>Q[id].part===Q[ids[0]].part)?Q[ids[0]].part:0;
  launch(ids,k,'topic');
}
const refFramework={'Three Lines':'THREE_LINES','Glossary':'GLOSSARY','Topical Requirements':'IPPF_2024',
  'COSO ERM':'COSO_ERM','ISO 31000':'ISO_31000','COSO IC':'COSO_IC','COSO 2013':'COSO_IC','Fraud triangle':'ACFE_FRAUD'};
function frameworkText(v){
  return `<div class="prose"><p>${esc(v.summaryZh)}</p><p class="muted" lang="en">${esc(v.summaryEn)}</p>
    ${v.sections.map(s=>`<h3>${esc(s.headingZh)}</h3>${s.items.map(it=>`<p>${inlineMd(it.zh)}<span class="trans" lang="en">${inlineMd(it.en)}</span></p>`).join('')}`).join('')}
    ${v.id==='IPPF_2024'?outside(official.topical,'IIA 专题要求及生效日期'):''}</div>`;
}
function purposeText(){
  const v=G.domains[0].purpose;
  return `<div class="prose"><p>${esc(v.statementZh)}</p><p lang="en">${esc(v.statementEn)}</p>${listing(v.enhancesZh)}${listing(v.effectiveZh)}
    ${outside(official.gias+'#page=15','IIA 领域一原文')}</div>`;
}
function frameworkBtn(q){
  if(q.ref==='Domain I')return btn('domain-pop','GIAS 领域一','','text-btn');
  const f=G.frameworks[refFramework[q.ref]];
  return f?btn('framework-pop',esc(f.badge||q.ref),f.id,'text-btn'):'';
}
function listing(items,tag='ul'){
  return `<${tag} class="simple-list">${items.map(x=>`<li>${inlineMd(x).replace(/\n\s*-?\s*/g,'<br>')}</li>`).join('')}</${tag}>`;
}
function standardText(v,practice=false){
  const count=practice?Math.min(7,standardSet(v.id).length):0;
  return `<div class="prose standard-entry"><p class="eyebrow">GIAS ${v.id} · ${v.titleEn}</p><h3>${v.titleZh}</h3>${listing(v.reqZh)}
    <details><summary>English</summary>${listing(v.reqEn)}</details>
    ${v.examNote?`<div class="tip">${esc(v.examNote)}</div>`:''}
    <p class="muted">研习摘要，具体要求以准则原文为准。</p><div class="actions">
    ${outside(official.gias+'#page='+v.page,'IIA 原文 · 第 '+v.page+' 页')}
    ${count?btn('std-drill','练习 '+count+' 题',v.id,'btn small'):''}</div></div>`;
}
function lessonSummary(id,full=false){
  const d=DATA.lessons[id],t=T[id],refs=refMatch(d.standardsRef);
  return `<div class="prose"><p class="muted">${t.titleEn}</p>
    ${!full?`<h3>${t.titleZh}</h3>`:''}
    <div class="key-lesson"><h3>判断要点</h3>${listing(d.keyPoints.map(k=>k.zh))}
      <details ${state.settings.lang==='en'?'open':''}><summary>English · Key points</summary>
      <div lang="en">${listing(d.keyPoints.map(k=>k.en))}</div></details></div>
    ${full?renderMd(d.content):''}
    <details ${full?'open':''}><summary>作答提示</summary>${listing(d.examTips)}</details>
    <details><summary>大纲涵盖范围</summary>${listing(t.scope)}</details>
    <p class="muted">参考　${esc(d.standardsRef)}</p>
    ${refs.length?`<div class="actions">${refs.map(k=>btn('std-pop','GIAS '+k,k,'btn small')).join('')}</div>`:''}
    </div>`;
}
function lessonPage(id){
  if(!own(T,id))return missing();
  const t=T[id],done=state.lessons[id]?.value;
  return `<div class="reading">${title(t.titleZh,id+' · '+P[t.part].titleZh,link('library?section='+t.sec,'教材目录','btn small'))}
    <div class="actions lesson-tools">${btn('topic','做相关题目',id,'btn primary')}${btn('studied',done?icon('check',17)+'已读':'标记已读',id,'btn',`aria-pressed="${!!done}"`)}</div>
    <article class="panel">${lessonSummary(id,true)}</article>
    <div class="actions block">${btn('topic','练习这个考点',id,'btn primary')}${link('library?section='+t.sec,'返回目录','btn')}</div></div>`;
}
function libraryPage(params){
  const s=params.get('section');
  if(s&&own(S,s)){libType='lessons';libSection=s;libSearch='';}
  return `${title('教材与准则','按需要查考点，随时返回做题',link('sources','学习依据','btn small'))}
    <div class="actions lib-search">
    <label class="search-box">${icon('search',19)}<input type="search" id="lib-search" value="${esc(libSearch)}" placeholder="搜寻考点、准则编号、中英文词汇" aria-label="搜寻教材"></label>
    <select id="lib-section" aria-label="章节">${options({all:'三科全部章节',...Object.fromEntries(Object.values(S).map(x=>[x.id,x.id+' '+x.titleZh]))},libSection)}</select></div>
    ${group('lib-tab',{lessons:'62 个考点',standards:'GIAS 准则',terms:'中英词汇',frameworks:'框架'},libType,'tabs wraps','教材类别')}
    <div class="panel" id="lib-results">${libraryResults()}</div>`;
}
function libraryResults(){
  const key=libSearch.trim().toLowerCase(),find=(...s)=>!key||s.join(' ').toLowerCase().includes(key);
  const matches=t=>libSection==='all'||libSection===t.sec;
  let results=[];
  if(libType==='lessons'){
    for(const s of Object.values(S)){
      const list=s.topics.filter(t=>matches(t)&&find(t.id,t.titleZh,t.titleEn,s.titleZh,DATA.lessons[t.id].content,t.scope.join(' ')));
      if(!list.length)continue;
      results.push(`<section class="lib-section"><h3>${sectionLabel(s)}　${pill('占 '+s.weight+'%')}</h3>
        <div class="list">${list.map(t=>{
          const a=m.byTopic[t.id];
          return `<div class="list-row"><a class="grow lesson-entry" href="#/lesson?id=${t.id}"><b>${state.lessons[t.id]?.value?icon('check',16):''}${t.id} · ${esc(t.titleZh)}</b>
            <small>${esc(t.titleEn)}</small><small>已练 ${a.bankSeen}/${t.bank.length} 题 · 初答 ${pct(a.firstOK,a.first)}</small></a>
            ${btn('topic','练习',t.id,'btn small')}</div>`;
        }).join('')}</div></section>`);
    }
  }
  if(libType==='standards'){
    const map=new Set((S[libSection]?.topics||[]).flatMap(t=>refMatch(DATA.lessons[t.id].standardsRef)));
    const purpose=G.domains[0].purpose;
    if((libSection==='all'||libSection==='1A')&&find('Domain I',purpose.statementZh,purpose.statementEn,'内部审计的目的')){
      results.push(`<details><summary>领域一 · 内部审计的目的</summary>${purposeText()}</details>`);
    }
    for(const pr of G.principles){
      const vs=pr.standards.map(k=>G.standards[k]).filter(v=>(libSection==='all'||map.has(v.id))&&find(pr.titleZh,pr.titleEn,v.id,v.titleZh,v.titleEn,v.reqZh.join(' '),v.reqEn.join(' ')));
      if(vs.length)results.push(`<section class="lib-section"><h3>${pr.titleZh}</h3>
        <p class="muted">${esc(pr.statementZh)}</p>
        ${vs.map(v=>`<details><summary>${v.id}　${v.titleZh} · ${v.titleEn}</summary>${standardText(v,true)}</details>`).join('')}</section>`);
    }
  }
  if(libType==='terms'){
    const aliases=[
      ['内部审计','內部稽核','Internal audit'],['首席审计执行官','稽核長','Chief audit executive (CAE)'],
      ['确认服务','確信服務','Assurance services'],['咨询服务','諮詢服務','Advisory services'],
      ['内部审计章程','內部稽核規程','Internal audit charter'],['内部审计授权','內部稽核權責','Internal audit mandate'],
      ['高级管理层','管理高層','Senior management'],['审计业务','稽核專案','Engagement'],
      ['职业审慎','應有專業注意','Due professional care'],['风险偏好','風險胃納','Risk appetite']];
    const local=aliases.filter(v=>find(...v));
    if(local.length)results.push(`<details open><summary>常用译名与繁体大纲用词</summary><div class="tbl"><table><thead><tr><th>常用译名</th><th>繁体用词</th><th>English</th></tr></thead><tbody>${local.map(a=>'<tr>'+a.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table></div></details>`);
    for(const v of terms){
      if(!matches(T[v.topicId])||!find(v.frontZh,v.frontEn,v.backZh,v.backEn))continue;
      results.push(`<details><summary>${esc(v.frontZh)} · ${esc(v.frontEn)}</summary><p>${esc(v.backZh)}</p><p class="muted" lang="en">${esc(v.backEn)}</p>
        <div class="actions">${link('lesson?id='+v.topicId,'查看教材')}${btn('topic','相关练习',v.topicId,'btn small')}</div></details>`);
    }
  }
  if(libType==='frameworks'){
    for(const v of Object.values(G.frameworks)){
      if(!find(v.titleZh,v.titleEn,v.summaryZh,v.summaryEn,JSON.stringify(v.sections)))continue;
      results.push(`<details><summary>${esc(v.titleZh)}</summary>${frameworkText(v)}</details>`);
    }
  }
  return results.length?results.slice(0,libLimit).join('')+(results.length>libLimit?btn('lib-more','显示更多','','btn full'):''):
    empty('search','找不到相符内容','试试较短的词语、准则编号或其他分类。',btn('clear-search','清除筛选'));
}
function updateLibrary(){
  const e=$('#lib-results');if(e)e.innerHTML=libraryResults();
  if($('#lib-section'))$('#lib-section').disabled=libType==='frameworks';
}
