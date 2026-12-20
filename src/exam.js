const examPart=()=>[1,2,3].includes(+route().params.get('part'))?+route().params.get('part'):part||state.settings.examPart||1;
function examChoices(k){
  return group('exam-part',{1:'Part 1',2:'Part 2',3:'Part 3'},k,'seg','考试科目');
}
function formsAvailable(k){
  return E.forms.filter(form=>E.paperIds(k,form).length===P[k].questions);
}
function exam(){
  const k=examPart(),sub=P[k],unseen=E.newPaperCount(m,k),forms=formsAvailable(k),cut=state.settings.examLang;
  const target=E.allocate(k,sub.questions);
  const fullUses=m.mock.filter(r=>r.part===k&&r.mode==='paper');
  return `${title('限时模考','按科独立计时 · 交卷后看解析',examChoices(k))}${resumeBand()}
    <section class="exam-header panel">
    <div class="flex between wrap">
    <div><p class="eyebrow">Part ${k} · ${sub.titleEn}</p><h2>${sub.titleZh}</h2></div>
    <div class="actions"><span class="smalltxt">考试语言</span>${group('exam-lang',examLanguages,cut,'seg','考试语言')}</div></div>
    ${cut==='guide'?'<p class="guide-note">题目和选项会套用繁体大纲的常见译名，例如「稽核長」。译名供练习，实际试卷用字可能有别。</p>':''}
    <div class="exam-blueprint">
      <div class="row-stats">${valuePair(sub.questions,'道单选题')}${valuePair(sub.minutes,'分钟')}${valuePair('72 秒','平均每题')}</div>
      <div><div class="stacked-bar">${sub.sections.map(s=>`<i style="width:${s.weight}%">${s.weight}%</i>`).join('')}</div>
      <div class="legend">${sub.sections.map(s=>`<span>${s.id} · ${target[s.id]} 题</span>`).join('')}</div></div>
    </div>
    <details><summary>考纲分布与计时规则</summary>
      ${sub.sections.map(s=>`<p>${sectionLabel(s)}　${s.weight}% · 约 ${target[s.id]} 题</p>`).join('')}
      <p>本程序用最大余数法按大纲权重分配整数题数，每题选一个最佳答案。答错不倒扣，漏答按零分处理，休息和切换页面仍然计时。四舍五入后的分布及界面可能与考场不同。</p>
      <p>模拟练习采用原始答对率，无法直接换算 IIA 的 250–750 量表分数。考试以官方结果为准。</p>
      ${link('sources','官方考纲与考试手册')}</details>
    </section>
    <section class="block">${panelHead('练习模式',pill('可重复使用'))}
      <div class="duo">
      <article class="panel test-mode"><div class="flex between"><span class="stamp lilac">${icon('clock',24)}</span>${pill('短测')}</div>
      <h3>${sub.questions/5} 题 · ${sub.minutes/5} 分钟</h3><p>用五分之一卷练速度。优先抽未见题，短测成绩单独记录。</p>
      ${btn('begin-exam','开始短测',k+'_quick','btn primary')}</article>
      <article class="panel test-mode"><div class="flex between"><span class="stamp">${icon('exam',24)}</span>${pill('训练全卷')}</div>
      <h3>${sub.questions} 题 · ${sub.minutes} 分钟</h3><p>按大纲从训练题抽卷。当前最多可配 ${unseen} 道初见题，${sub.questions-unseen} 道见过的题目。</p>
      ${btn('begin-exam','开始训练全卷',k+'_full','btn')}</article></div>
    </section>
    ${forms.length?`<section class="block">${panelHead('独立模拟卷',pill(icon('lock',14)+' 开卷前独立保留','green'))}
    <p class="muted">未开卷的题目不会加入日常练习或 WhatsApp。交卷后，错漏题会进入复习。建议把最后一份留作补强后的检验。</p>
    <div class="${forms.length===3?'three':'duo'}">${forms.map(f=>{
      const used=state.used[k+f],prev=fullUses.filter(r=>r.form===f),first=prev.at(-1);
      const started=draft?.form===f&&draft.part===k;
      return `<article class="panel test-mode sealed">
        <div class="flex between"><h3>${partLabel(k)} · 模拟卷 ${f}</h3>${pill(started?'进行中':used?'已开卷':'未开卷',used?'':'green')}</div>
        <p>${sub.questions} 题 · ${sub.minutes} 分钟<br>${first?('首次交卷 '+E.report(first).all.ok+'/'+sub.questions+'，重做只供练习。'):used?'已开启过，只作重练记录。':'建议预留完整时段。第一次开卷可检验陌生情境下的表现。'}</p>
        <div class="actions">${started?btn('resume','继续测验','','btn primary'):btn('begin-exam',used?'重新练习':'选择这份卷',k+'_paper_'+f,'btn '+(used?'':'primary'))}${first?link('report?id='+first.id,'回看首卷'):''}</div>
      </article>`;
    }).join('')}</div></section>`:''}
    ${historyPanel(6,true,k)}`;
}
function confirmExam(arg){
  const [a,mode,form]=arg.split('_'),k=+a,sub=P[k],short=mode==='quick';
  const count=short?sub.questions/5:sub.questions,min=count*72/60;
  if(!sub||!['quick','full','paper'].includes(mode))return;
  const used=mode==='paper'&&state.used[k+form];
  pop('准备开始 · '+partLabel(k),`<p><b>${modeNames[mode]} ${form||''}</b> · ${examLanguages[state.settings.examLang]} · ${count} 题 · ${min} 分钟</p>
    <ul class="simple-list"><li>按下开始后连续计时。离开、休息或刷新不会暂停。</li>
    <li>每题只选一个答案，可标记和修改，交卷后才会显示正确答案。</li>
    <li>答错不倒扣，时间到会按当前作答交卷。建议作答一半时检查时间。</li></ul>
    ${mode==='paper'?hint(used?'本卷已开过，重做不计为初见全卷。':'这份卷只在首次打开时计为初见。请独立完成，期间不要查阅笔记。','warn'):''}
    ${warning?hint(esc(warning),'warn'):''}
    <div class="actions">${btn('launch-exam',icon('play',16)+'开始计时',arg,'btn primary')}${btn('close','暂不开卷')}</div>`);
}
function launchExam(arg){
  const [k,mode,f='']=arg.split('_');
  if(!['quick','full','paper'].includes(mode)||![1,2,3].includes(+k))return;
  launch(E.mockSet(+k,mode,m,f),+k,mode,{form:f});
}
function breakdown(r,rpt){
  return `<div class="section-grid">${P[r.part].sections.filter(s=>rpt.section[s.id]).map(s=>{
    const x=rpt.section[s.id];
    return `<div class="section-row"><div class="flex between"><b>${sectionLabel(s)}</b>${pill(pct(x.ok,x.n),x.ok/x.n<.7?'orange':'green')}</div>
      ${meter(x.ok,x.n)}
      <div class="flex between smalltxt"><span>答对 ${x.ok}/${x.n}　漏答 ${x.blank}</span>
      <span>${r.mode==='packet'?'未计时':'平均 '+Math.round(x.sec/x.n)+' 秒'}</span></div>
      <div class="actions">${btn('topic','练这一章',s.id,'text-btn')}${link('library?section='+s.id,'复习考点')}</div>
    </div>`;
  }).join('')}</div>`;
}
function troubleIds(r){
  return r.ids.filter((id,i)=>(picked(r.answers[i])||timed(r))&&(r.answers[i]!==Q[id].answer||r.guesses[i]));
}
function reportPage(id){
  const r=own(m.byRun,id)&&m.byRun[id];
  if(!r?.finish)return missing();
  const rpt=E.report(r),a=rpt.all,exam=timed(r);
  const focus=troubleIds(r),weak=Object.entries(rpt.topic).filter(([,x])=>x.n>x.ok||x.unsure).sort(([,a],[,b])=>(b.n-b.ok+b.unsure)-(a.n-a.ok+a.unsure))[0]?.[0];
  const duration=exam?Math.floor((r.finish-r.start)/1000):Math.round(a.sec);
  const elapsed=exam&&duration>=r.duration;
  const label=modeNames[r.mode]+(r.form?' '+r.form:'');
  // The recommendation below only uses unseen training cases.
  const fact=exam?elapsed?'时间到，已交卷':'已交卷':'已完成';
  const fresh=a.n===a.unseen,desc=exam?(r.mode==='quick'?'短测':fresh?'全卷初见':'包含见过的题'):'第 '+dayText(date(r.finish))+' 组';
  const cand=E.variants(m,focus,r.ids);
  const checks=m.checks.filter(x=>x.run===r.id);
  const skill=focus.find(k=>Q[k].topicId===weak);
  const due=focus.map(id=>m.items[id]?.due).filter(Boolean).sort()[0];
  return `${title(exam?'模考报告':'本组小结',partLabel(r.part)+' · '+label+'　'+shortDay(date(r.finish))+' '+timeText(r.finish),
    link(exam?'exam?part='+r.part:'home',exam?'返回模考':'返回今日','btn small'))}
    <section class="panel result">
      <div class="result-score"><div><span class="eyebrow">${fact}${exam?' · '+desc:''}</span>
        <h2>${pct(a.ok,a.n)} <small>答对 ${a.ok} / ${a.n}</small></h2></div>
        <div class="row-stats">${valuePair(r.mode==='packet'?'—':clocks(duration),'作答用时')+valuePair(rpt.wrong.length,'答错')+valuePair(a.blank,'漏答')+valuePair(exam?a.flagged:a.unsure,exam?'标记':'估中')}</div></div>
      <div class="result-bar">${meter(a.ok,a.n)}</div>
      <p>初见题 ${a.unseen?`答对 ${a.freshOK}/${a.unseen}（${pct(a.freshOK,a.unseen)}）`:'暂无'}　·　见过的题 ${a.n>a.unseen?`答对 ${a.ok-a.freshOK}/${a.n-a.unseen}`:'无'}
      ${exam?'　·　超过 90 秒 '+a.slow+' 题':''}</p>
      ${checks.length?`<p>隔日换情境再答 · 有把握答对 ${checks.filter(x=>x.ok).length}/${checks.length}　${link('plan?tab=progress','看学习报告')}</p>`:''}
      ${exam?hint('答对率仅作练习反馈。IIA 的 600 合格分是量表分数，无法用本卷百分比直接换算。'):''}
    </section>
    <section class="panel next-study block">
      ${panelHead(weak?'先补这个考点':'下一步',weak?pill(weak):'')}
      <h3>${skill?esc(Q[skill].concept):exam?'检查不确定的判断':'保持间隔，再练新情境'}</h3>
      <p>${focus.length?`本组有 ${focus.length} 题需要再看。${due?'最早复习时间为 '+(due<=m.today?'今天':dayText(due))+'。':''}${cand.length?'可先用不同情境检查理解。':'可先检查错因，隔日再答。'}`:'即使全对，也要隔日再答才可确认记得。'}</p>
      <div class="actions">
      ${focus.length?btn('check-report','检讨 '+focus.length+' 题',id+'_weak','btn primary'):''}
      ${cand.length?btn('new-cases','同考点新题 '+cand.length+' 题',id,'btn'):''}
      ${btn('check-report','逐题解析',id+'_all','btn')}
      ${exam?link('plan?tab=progress','学习报告','text-btn'):r.mode==='packet'?
        btn('packet-report','复制本组解析',r.id,'btn')+link('whatsapp','下一组 WhatsApp 7 题','btn'):btn('again','再做 7 题',id,focus.length?'btn':'btn primary')}
      </div>
    </section>
    <section class="panel block">${panelHead('分章表现')}${breakdown(r,rpt)}</section>
    ${exam?`<section class="panel block">${panelHead('作答节奏')}
      <p>本卷平均 ${Math.round(duration/a.n)} 秒一题。按整卷时限，平均每题可用 72 秒。</p>
      <div class="pace-chart">${[0,1,2,3,4].map(j=>{
        const len=a.n/5,from=j*len,to=from+len;
        const sec=Math.round(r.times.slice(from,to).reduce((a,v)=>a+v,0)/len);
        return `<div class="pace-row"><span>${from+1}–${to}</span>${meter(sec,144,sec>72?'slow':'')}<b>${sec} 秒</b></div>`;
      }).join('')}</div><p class="muted">按题号分组，显示每题平均停留时间。切换页面或刷新期间，整卷计时继续，单题停留时间可能不完整。</p>
    </section>`:''}`;
}
function reportIndices(r,kind){
  return r.ids.map((id,i)=>i).filter(i=>{
    if(!picked(r.answers[i])&&!timed(r))return false;
    if(kind==='weak')return r.answers[i]!==Q[r.ids[i]].answer||r.guesses[i];
    if(kind==='flag')return r.flags[i];
    if(kind==='slow')return r.times[i]>90;
    if(kind==='blank')return !picked(r.answers[i]);
    return true;
  });
}
function checkPage(id){
  const r=own(state.runs,id)&&state.runs[id];if(!r?.finish)return missing();
  const choices=timed(r)?{all:'全部',weak:'错漏',flag:'标记',slow:'超过 90 秒',blank:'未答'}:{all:'全部',weak:'答错或估中'};
  if(!own(choices,nowReview))nowReview='all';
  const idx=reportIndices(r,nowReview),n=idx.length;
  summaryIndex=clamp(summaryIndex,0,Math.max(0,n-1));
  const i=idx[summaryIndex],q=Q[r.ids[i]];
  const filters=Object.fromEntries(Object.entries(choices).map(([key,name])=>[key,name+' '+reportIndices(r,key).length]));
  return `<div class="reading">
    ${title('逐题解析',partLabel(r.part)+' · '+modeNames[r.mode],link('report?id='+r.id,'返回报告','btn small'))}
    ${group('check-filter',filters,nowReview,'tabs wraps','检讨范围')}
    ${n?`<div class="actions review-steps"><span>${summaryIndex+1} / ${n}</span>${btn('check-prev','上一题','','btn small',summaryIndex?'':'disabled')}
      ${summaryIndex<n-1?btn('check-next','下一题','','btn small primary'):link('report?id='+r.id,'完成检讨','btn small primary')}</div>
      <div class="flex between wrap"><span class="muted">第 ${i+1} 题 · ${q.id} · ${Math.round(r.times[i])} 秒</span>${markBtn(q.id)}</div>
      ${choicesHTML(r,i,true,state.settings.lang)}${correction(r,i,true)}
      ${summaryIndex<n-1?btn('check-next','下一题','','btn primary full'):link('report?id='+r.id,'完成检讨','btn primary full')}`:
    empty('check','没有符合的题目','可以改选其他检讨范围。')}
  </div>`;
}
