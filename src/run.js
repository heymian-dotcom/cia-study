let nextRun=null,entered=0,navFilter='all',nowReview='all',summaryIndex=0;
let busy=false,examPad='',uiTime=0;
function launch(ids,k,mode='daily',opts={}){
  if(!ids.length)return say('没有符合条件的题目');
  if(taken)return location.reload();
  if(draft){
    const active=timed(draft);
    nextRun={ids,k,mode,opts};
    pop('还有一组未完成',`<p>${resumeLabel()}</p>
    <p>${active?'限时测验仍在计时，请先完成或交卷。':'可以继续刚才的一组，或保留已答记录后开始新一组。'}</p>
    <div class="actions">${btn('resume','继续原有练习','','btn primary')}${active?'':btn('replace','保留记录并开新组')}</div>`);
    return;
  }
  const engineOpts={seen:m.seen,lang:timed({mode})?state.settings.examLang:state.settings.lang,...opts};
  draft=E.makeRun(ids,k,mode,engineOpts);
  if(opts.order&&E.choiceOrder(opts.order))draft.orders[0]=opts.order;
  if(draft.form){
    const key=k+draft.form;
    if(state.used[key])draft.seen.fill(true);
    state.used[key] ||= draft.start;
  }
  state.opened[ids[0]] ||= draft.start;
  examPad='';navFilter='all';nextRun=null;entered=0;
  saveDraft();save();go('run',true);
}
function startDay(k,avoid=[]){launch(E.sessionSet(state,m,k,avoid),k);}
function runElapsed(){
  if(!draft||!entered||!uiTime)return;
  const now=Date.now(),i=draft.index,limit=timed(draft)?Math.min(draft.deadline,now):now;
  const delta=Math.max(0,(limit-entered)/1000);
  if(timed(draft)||!picked(draft.answers[i]))draft.times[i]+=timed(draft)?delta:Math.min(delta,600);
  entered=now;draft.updated=now;
}
function stopClock(){
  runElapsed();entered=0;uiTime=0;
  if(draft)saveDraft();
}
function expire(){
  if(!draft||!timed(draft)||busy||taken||E.remaining(draft)>0)return false;
  closePop();finishRun(true,true);return true;
}
function finishRun(show=true,timeout=false){
  if(!draft||busy||taken)return;
  busy=true;stopClock();
  const r=draft,isMock=timed(r);
  const hasAnswers=r.answers.some(picked);
  r.finish=isMock?Math.min(Date.now(),r.deadline):Date.now();
  r.updated=Date.now();
  if(isMock||hasAnswers)state.runs[r.id]=r;
  for(let i=0;i<r.ids.length;i++){
    if(r.visited[i]||isMock)state.opened[r.ids[i]] ||= r.finish;
  }
  const saved=save();draft=null;examPad='';entered=0;
  if(saved)saveDraft();
  busy=false;refresh();
  if(show){closePop();go(isMock||hasAnswers?'report?id='+r.id:'home',true);}
  if(timeout)say('时间到，已自动交卷。漏答计入总题数。');
}
function swapRun(){
  const pending=nextRun;
  if(!pending||timed(draft))return;
  finishRun(false);
  launch(pending.ids,pending.k,pending.mode,pending.opts);
}
function leaveRun(){
  if(!draft)return go('home',true);
  if(timed(draft))return confirmSubmit();
  const answered=draft.answers.filter(picked).length;
  pop('暂时离开练习',`<p>已答 ${answered} / ${draft.ids.length} 题。可以稍后继续这一组。</p>
    <div class="actions">${btn('pause','保存并离开','','btn primary')}${btn('end',answered?'结束并看小结':'结束这组')}</div>`);
}
function pauseRun(){
  if(!draft||timed(draft))return;
  stopClock();
  if(draft.answers.some(picked)){state.runs[draft.id]=clone(draft);save();}
  closePop();go('home',true);
}
function commitDraft(){
  draft.updated=Date.now();
  if(!timed(draft)&&draft.answers.some(picked)){
    state.runs[draft.id]=clone(draft);save();
  }
  saveDraft();
}
function choose(idx){
  if(!draft||taken||busy||expire()||!picked(idx))return;
  const r=draft,i=r.index;
  if(!timed(r)&&picked(r.answers[i]))return;
  runElapsed();
  r.answers[i]=Number(r.orders[i][idx]);r.at[i]=Date.now();
  commitDraft();
  if(timed(r)){
    $$('.choice').forEach((el,j)=>{
      el.setAttribute('aria-pressed',String(idx===j));
      el.classList.toggle('picked',idx===j);
      $('.choice-status',el).innerHTML=idx===j?icon('check',18):'';
    });
    updateCounter();return;
  }
  const anchor=$('.choices')?.getBoundingClientRect().top;
  redrawQuestion(false);
  if(anchor!=null)window.scrollBy(0,($('.choices')?.getBoundingClientRect().top||0)-anchor);
  const feedback=$('#feedback');
  if(feedback){
    feedback.focus({preventScroll:true});
    const y=feedback.getBoundingClientRect().top;
    if(y>innerHeight*.58||y<70)feedback.scrollIntoView({block:'start',behavior:motion()});
  }
}
function motion(){return window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';}
function moveTo(i){
  if(!draft||taken||expire()||!Number.isInteger(i))return;
  const r=draft;
  if(i>=r.ids.length){
    if(!timed(r)&&r.answers.every(picked))return finishRun();
    return timed(r)?showNavigator():say('请先完成本题');
  }
  if(i<0||(!timed(r)&&i>r.index&&!picked(r.answers[r.index])))return;
  runElapsed();r.index=i;
  if(!r.visited[i]&&state.opened[r.ids[i]])r.seen[i]=true;
  r.visited[i]=true;state.opened[r.ids[i]] ||= Date.now();
  closePop();commitDraft();redrawQuestion(true);
}
function toggleRun(key){
  if(!draft||expire()||taken)return;
  const i=draft.index;
  if(draft[key][i])delete draft[key][i];else draft[key][i]=true;
  if(key==='guesses'&&!draft[key][i]&&draft.errors[i]==='guess')delete draft.errors[i];
  commitDraft();redrawQuestion(false);
}
function phrase(zh,en,lang,traditional){
  if(lang==='guide')return `<span lang="zh-Hant">${esc(traditional||zh)}</span>`;
  return (lang!=='en'?`<span>${esc(zh)}</span>`:'')+(lang!=='zh'?`<span lang="en" class="${lang==='both'?'trans':''}">${esc(en)}</span>`:'');
}
function choicesHTML(r,i,read=false,lang=r.lang) {
  const id=r.ids[i],q=Q[id],selected=r.answers[i],decision=picked(selected);
  const revealed=read||!timed(r)&&decision;
  const field=`<div class="stem">${phrase(q.stemZh,q.stemEn,lang,q.guide?.[0])}</div>`;
  return field+`<div class="choices" role="group" aria-label="选一个最佳答案">${[...r.orders[i]].map((num,j)=>{
    const idx=+num,o=q.options[idx],sel=selected===idx;
    const path=revealed?(q.answer===idx?'right-choice':sel?'wrong-choice':'dim-choice'):sel?'picked':'';
    const label=revealed?(q.answer===idx?'正确答案':sel?'你的答案':''):sel?'已选':'';
    const tag=revealed?'div':'button';
    return `<${tag} class="choice ${path}" ${revealed?'':`data-act="answer" data-arg="${j}" type="button" aria-pressed="${sel}"`}>
      <span class="choice-key">${ABC[j]}</span><span class="choice-body">${phrase(o.zh,o.en,lang,q.guide?.[idx+1])}</span>
      <span class="choice-status" aria-label="${label}">${label?icon(path==='wrong-choice'?'close':'check',19):''}</span>
      </${tag}>`;
  }).join('')}</div>`;
}
function optionLetter(r,i,k){return ABC[r.orders[i].indexOf(String(k))]||'—';}
function changeError(r,i,key) {
  if(!r||!R.errors.includes(key))return;
  if(r.errors[i]===key)delete r.errors[i];
  else r.errors[i]=key;
  r.updated=Date.now();
  if(r===draft)commitDraft();else save();
  if(r===draft)redrawQuestion(false);else render(false);
}
function correction(r,i,editable=false,allowShare=true){
  const id=r.ids[i],q=Q[id],pick=r.answers[i],ok=q.answer===pick,skipped=!picked(pick),order=r.orders[i];
  const chosen=optionLetter(r,i,pick),correct=optionLetter(r,i,q.answer),frag=E.itemLabel(q.explanationZh,order);
  const why=k=>E.cleanWhy(q.whyWrongZh[k],k,order);
  const tag=ok?r.guesses[i]?'答对了，稍后再试':'答对了':skipped?'未作答':'这题答错了';
  const explain=skipped?'':!ok?`<div class="you-chose"><b>为什么 ${chosen} 不合适？</b><p>${esc(why(pick))}</p></div>`:'';
  const others=[...order].map(Number).filter(k=>k!==q.answer&&k!==pick);
  const stds=refsFor(q);
  const errors=editable&&(!ok||r.guesses[i])?`<div class="diagnose"><span>${ok?'哪里没把握？':'记录错因'}<small>（可选）</small></span>
    <div class="chips">${R.errors.slice(3).map(key=>btn('cause',typeNames[key],r.id+'_'+i+'_'+key,'chip',`aria-pressed="${key===r.errors[i]}"`)).join('')}</div>${r.errors[i]?`<p>${reasonTips[r.errors[i]]||''}</p>`:''}</div>`:'';
  const note=state.notes[id]?.value;
  return `<section class="feedback ${ok?'good':'bad'}" id="feedback" tabindex="-1" aria-live="polite">
    <h3>${icon(ok?'check':'info',22)} ${tag}　<span>答案 ${correct}</span></h3>
    <p>${esc(frag)}</p>${explain}
    <details><summary>逐项排除 ${others.map(k=>optionLetter(r,i,k)).join('、')}</summary>
    ${others.map(k=>`<p><b>${optionLetter(r,i,k)}　</b>${esc(why(k))}</p>`).join('')}</details>
    ${errors}
    ${studyTerms(q.topicId,q)}
    <div class="ref-line"><span>${q.topicId} · ${esc(q.concept)}</span>
      <div class="actions">${btn('learn-pop',icon('book',16)+'看考点',q.topicId,'text-btn')}
        ${stds.map(n=>btn('std-pop','GIAS '+n,n,'text-btn')).join('')}${frameworkBtn(q)}
        ${btn('note',icon('note',16)+(note?'改笔记':'记笔记'),id,'text-btn')}
        ${allowShare&&!q.form?btn('share',icon('chat',16)+'分享',id+'_'+order,'text-btn'):''}</div></div>
    ${note?`<div class="personal-note">${esc(note)}</div>`:''}
  </section>`;
}
function showExplanation(id){
  if(!own(Q,id)||Q[id].form&&!m.items[id])return;
  state.opened[id] ||= Date.now();save();refresh();
  const r=E.makeRun([id],Q[id].part,'custom',{lang:state.settings.lang});
  r.answers[0]=m.items[id]?.lastPick??null;
  pop('题目解析 · '+id,choicesHTML(r,0,true)+correction(r,0,false,false),'wide');
}
function studyHeader(r){
  const i=r.index,n=r.ids.length,exam=timed(r);
  return `<div class="runner-top"><div class="runner-top-inner">
    ${exam?`<b class="exam-brand">${logo()}<span>Part ${r.part} · ${modeNames[r.mode]} ${r.form}</span></b>`:btn('leave',icon('close',19)+'<span>暂离</span>','','btn small ghost')}
    <div class="run-progress">${exam?`<span class="timer" role="timer" id="timer">${icon('clock',19)}<b>${clocks(E.remaining(r))}</b></span>`:
       `<b>${i+1} / ${n}</b>${meter(i+(picked(r.answers[i])?1:0),n)}`}</div>
    <div class="actions">${exam?btn('submit','交卷','','btn small primary'):group('session-lang',{zh:'中',en:'EN',both:'双语'},r.lang,'seg compact','题目语言')}</div>
  </div></div>`;
}
function taskPage(){
  const r=draft,i=r.index,n=r.ids.length,q=Q[r.ids[i]],sel=r.answers[i],exam=timed(r),answered=picked(sel),end=i===n-1;
  const flag=`<span>${r.flags[i]?'已标记':'标记'}</span>`;
  const tools=exam?`${ib('calc','calc','计算器')}${ib('pad','note','草稿纸')}${btn('flag',icon('flag',17)+flag,'','btn small ghost '+(r.flags[i]?'flagged':''),`aria-pressed="${!!r.flags[i]}"`)}`:
    `${btn('guess',icon('help',17)+(r.guesses[i]?'已标为没把握':'没把握'),'','btn small ghost '+(r.guesses[i]?'flagged':''),`aria-pressed="${!!r.guesses[i]}"`)}${markBtn(q.id)}`;
  const top=exam?`<div class="q-num">${r.lang==='en'?'Question '+(i+1)+' of '+n:'第 '+(i+1)+' 题，共 '+n+' 题'}</div>`:
    `<div class="actions">${pill('Part '+q.part,'tone-'+q.part)}<span class="muted">${q.id}</span>${r.seen[i]?pill('重练'):''}</div>`;
  const nxt=exam?(end?'检查试卷':'下一题'):(end?'看本组小结':'下一题');
  return `${studyHeader(r)}
    <main class="runner-main" id="content" tabindex="-1">
    ${warning?hint(esc(warning),'warn'):''}
    <div class="q-header">${top}<div class="actions run-tools">${tools}</div></div>
    <article class="question" aria-label="第 ${i+1} 题">${choicesHTML(r,i)}</article>
    ${!exam&&answered?correction(r,i,true):''}
    </main>
    <div class="runner-foot"><div class="runner-foot-inner">
    ${btn('prev','上一题','','btn',i?'':'disabled')}
    ${exam?btn('navigator',icon('grid',18)+'<span id="answered-count">已答 '+r.answers.filter(picked).length+'/'+n+'</span>','','btn ghost'):
      `<span class="muted key-hint">A–D 选答 · Enter 继续</span>`}
    ${btn('next',nxt,'','btn primary',!exam&&!answered?'disabled':'')}
    </div></div>`;
}
function updateCounter(){
  const el=$('#answered-count');
  if(el&&draft)el.textContent='已答 '+draft.answers.filter(picked).length+'/'+draft.ids.length;
}
function redrawQuestion(reset=true){
  if(!draft)return;
  const y=window.scrollY,focus=document.activeElement?.dataset?.act;
  if(entered)runElapsed();
  app.innerHTML=taskPage();entered=Date.now();uiTime=entered;
  if(reset){window.scrollTo(0,0);$('#content').focus({preventScroll:true});}
  else {
    window.scrollTo(0,y);
    if(['guess','flag'].includes(focus))$('[data-act="'+focus+'"]')?.focus({preventScroll:true});
  }
  updateTime();
}
function updateTime(){
  if(!draft||taken)return;
  if(expire())return;
  if(timed(draft)){
    const left=E.remaining(draft);
    for(const el of $$('.timer')){
      const b=$('b',el);if(b)b.textContent=clocks(left);
      el.classList.toggle('urgent',left<=300);
    }
    const step=$('#pace'),n=draft.answers.filter(picked).length;
    if(step)step.textContent=n===draft.ids.length?'已全部作答，可复查标记。':'平均每道未答题还有 '+Math.floor(left/(draft.ids.length-n))+' 秒。';
  }
  if(entered&&Date.now()-uiTime>12000){
    runElapsed();saveDraft();uiTime=Date.now();
  }
}
function showNavigator(){
  if(!draft||!timed(draft)||expire())return;
  const r=draft,n=r.ids.length,blank=n-r.answers.filter(picked).length,flagged=Object.keys(r.flags).length;
  const counts={all:'全部 '+n,blank:'未答 '+blank,flag:'标记 '+flagged};
  const nums=r.ids.map((_,i)=>i).filter(i=>navFilter==='all'||(navFilter==='blank'?!picked(r.answers[i]):r.flags[i]));
  pop('检查试卷',`<div class="flex between wrap"><span class="timer">${icon('clock',18)}<b>${clocks(E.remaining(r))}</b></span><span id="pace" class="smalltxt"></span></div>
    ${group('nav-filter',counts,navFilter,'tabs','试题筛选')}
    <div class="num-board">${nums.map(i=>btn('number',String(i+1)+(r.flags[i]?icon('flag',12):''),i,'num '+(picked(r.answers[i])?'answered ':'')+(i===r.index?'cur ':'')+(r.flags[i]?'tagged':''),
      `aria-label="第 ${i+1} 题，${picked(r.answers[i])?'已答':'未答'}${r.flags[i]?'，已标记':''}"`)).join('')}</div>
    ${!nums.length?'<p>这组没有题目。</p>':''}
    <p class="muted">填色代表已答，旗号代表待复查。可点题号返回修改答案。</p>
    <div class="actions sticky-bar">${btn('close','继续答题')}${btn('submit','确认交卷','','btn primary')}</div>`,'wide');
  updateTime();
}
function confirmSubmit(){
  if(!draft||!timed(draft)||expire())return;
  const n=draft.answers.filter(a=>!picked(a)).length,flags=Object.keys(draft.flags).length;
  pop('确认结束测验？',`<p>还有 <strong>${n} 题未答</strong>，${flags} 题已标记。交卷后不能修改。</p>
    ${n?hint('答错不倒扣。余下时间内，建议先完成所有题目。','warn'):''}
    <p class="timer">${icon('clock')} <b>${clocks(E.remaining(draft))}</b></p>
    <div class="actions">${btn('nav-filter',n?'检查未答题':'检查试卷',n?'blank':'all')}${btn('end','交卷并看报告','','btn primary')}</div>`);
}
function pad(){
  pop('草稿纸',`<p>本页草稿不会上传，交卷或刷新后清除。</p>
    <textarea id="exam-pad" aria-label="草稿纸" rows="10" maxlength="6000">${esc(examPad)}</textarea>${btn('close','返回测验','','btn primary')}`);
  $('#exam-pad').focus();
}
let calcVal='0',acc=0,op='',freshNum=true;
function calculator(){
  pop('计算器',`<output id="readout">${esc(calcVal)}</output>
    <div class="calculator">${['C','±','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','⌫','='].map(s=>btn('calc-key',s,s,'btn '+(s==='='?'primary':''))).join('')}</div>`,'compact-modal');
}
function calcKey(k){
  if(k==='C'){calcVal='0';op='';acc=0;freshNum=true;}
  else if(/^[0-9.]$/.test(k)){
    if(freshNum||calcVal==='错误'){calcVal='0';freshNum=false;}
    if(k==='.'&&!calcVal.includes('.'))calcVal+='.';
    else if(k!=='.'&&calcVal.length<16)calcVal=calcVal==='0'?k:calcVal+k;
  }else if(k==='⌫'){calcVal=calcVal.slice(0,-1)||'0';if(calcVal==='-')calcVal='0';}
  else if(k==='±')calcVal=String(-Number(calcVal));
  else if(k==='%')calcVal=String(Number(calcVal)/100);
  else{
    const v=Number(calcVal);
    if(op&&!freshNum){
      const result=op==='+'?acc+v:op==='−'?acc-v:op==='×'?acc*v:acc/v;
      calcVal=Number.isFinite(result)?String(+result.toPrecision(12)):'错误';
    }
    acc=Number(calcVal)||0;op=k==='='?'':k;freshNum=true;
  }
  $('#readout').textContent=calcVal;
}
