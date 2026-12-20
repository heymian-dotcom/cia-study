function illustration(){
  return `<svg aria-hidden="true" class="hero-art" viewBox="0 0 350 255" fill="none">
  <defs>
    <linearGradient id="fileFace" x1="20%" y1="5%" x2="100%" y2="100%"><stop stop-color="#fff"/><stop offset="1" stop-color="#dcf6e7"/></linearGradient>
    <linearGradient id="folder" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#5cd8b6"/><stop offset="1" stop-color="#168f83"/></linearGradient>
    <linearGradient id="pencil" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#ebffc6"/><stop offset=".55" stop-color="#c4ee86"/><stop offset=".56" stop-color="#a0cf59"/><stop offset="1" stop-color="#8dbd45"/></linearGradient>
  </defs>
  <g opacity=".46" stroke="#65d6b6">
    <circle cx="185" cy="139" r="133"/><circle cx="185" cy="139" r="156"/><circle cx="185" cy="139" r="180"/>
    <path stroke-dasharray="2 8" d="M34 171 276 19M97 239 307 93"/>
  </g>
  <path d="M21 208q70-27 143-23l131 15q32 8 0 15l-134 26-136-17q-17-5-4-16Z" fill="#062d2c" opacity=".42"/>
  <g transform="matrix(.98 .13 -.29 .9 113 11)">
    <rect y="12" x="-13" width="162" height="208" rx="14" fill="#00423f"/>
    <rect y="5" x="-13" width="162" height="208" rx="14" fill="url(#folder)"/>
    <rect y="6" x="-13" width="162" height="204" rx="14" stroke="#87ecd0"/>
    <rect y="20" width="137" height="180" rx="6" fill="#9adccc"/>
    <rect y="16" width="137" height="180" rx="6" fill="#c2e9da"/>
    <rect y="11" width="137" height="181" rx="6" fill="url(#fileFace)"/>
    <path d="M34 13Q34 5 43 5h9q3-13 16-13T84 5h10q8 0 8 8v13H34Z" fill="#063e3e"/>
    <path d="M40 19h55" stroke="#3d9384" stroke-width="4" stroke-linecap="round"/>
    <circle cx="68" cy="2" r="4" fill="#78dac0"/>
    <g stroke-linecap="round" stroke-width="5"><path d="M19 47h58" stroke="#187f72"/><path d="M19 59h97" stroke="#b7dcd1"/></g>
    ${[0,1,2].map(i=>`<g transform="translate(19 ${78+i*35})">
      <rect width="18" height="18" rx="4" fill="${i===2?'none':'#b7f17c'}" stroke="${i===2?'#80bfb2':'#b7f17c'}" stroke-width="2"/>
      ${i<2?'<path d="m4 8 4 5 9-12" stroke="#126f5c" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>':''}
      <path d="M29 4h${i===1?51:68}M29 15h${i===0?47:58}" stroke="#8fc6b8" stroke-width="5" stroke-linecap="round"/>
    </g>`).join('')}
  </g>
  <g transform="translate(284 80) rotate(37)">
    <rect x="-8" y="-6" width="20" height="125" rx="7" fill="#052d31" opacity=".19"/>
    <path d="m-10 114 10 25 10-25" fill="#f5dfb4"/><path d="m-4 129 4 10 4-10" fill="#123d3a"/>
    <rect x="-10" y="-10" width="20" height="125" rx="2" fill="url(#pencil)"/>
    <rect x="-10" y="-16" width="20" height="18" rx="5" fill="#edffbd"/><path d="M-10 0h20" stroke="#1d7c71" stroke-width="9"/>
  </g>
  <g transform="translate(63 160)"><circle r="30" fill="#12564e" opacity=".3" cy="5"/><circle r="29" fill="#cefa93" stroke="#e9ffc8" stroke-width="2"/><path d="m-11 0 8 8L12-9" stroke="#095951" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>
  <path d="m70 31 3 9 9 3-9 3-3 9-3-9-9-3 9-3Zm215 123 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" fill="#d4f998"/>
  <circle cx="260" cy="41" r="4" fill="#e2fceb"/><circle cx="26" cy="106" r="3" fill="#91dfbc"/>
  </svg>`;
}
function splitText(values){
  return Object.entries(values||{}).filter(([,n])=>n).map(([k,n])=>`P${k} · ${n} 题`).join('　');
}
function resumeLabel(){
  if(!draft)return '';
  const answered=draft.answers.filter(picked).length;
  return `${partLabel(draft.part)} · ${modeNames[draft.mode]}　${answered}/${draft.ids.length} 题${timed(draft)?' · '+clocks(E.remaining(draft)):''}`;
}
function resumeBand(){
  return draft?`<div class="resume-band">${icon('pen')}<div><b>有一组尚未完成</b><small>${resumeLabel()}</small></div>${btn('resume','继续作答','','btn small primary')}</div>`:'';
}
function ring(k,n){
  const progress=clamp(ratio(k,n)*100,0,100);
  return `<div class="ring"><svg width="86" height="86" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--line)" stroke-width="8"/><circle cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="${progress} 100" stroke-linecap="round" fill="none" stroke="var(--accent)" stroke-width="8" transform="rotate(-90 50 50)"/></svg><span><b>${k}</b>/${n}</span></div>`;
}
function progressWeek(){
  const days=[];
  for(let i=-6;i<=0;i++){
    const d=add(m.today,i);
    const n=part?m.activity[d]?.[part]?.n||0:Object.values(m.activity[d]||{}).reduce((a,b)=>a+b.n,0);
    days.push(`<div class="daybubble ${i?'':'today'}"><span>${i?weekNames[weekday(d)]:'今'}</span><i class="${n?'complete':''}" aria-label="${dayText(d)}答了 ${n} 题">${n?icon('check',16):new Date(d+'T12:00:00').getDate()}</i></div>`);
  }
  return `<div class="week-mini" aria-label="过去七天">${days.join('')}</div>`;
}
function trackCard(k){
  const sub=P[k],a=m.byPart[k],coverage=sub.topics.length-a.uncovered;
  const day=state.plans[k].exam,days=day?span(m.today,day):null;
  const when=state.plans[k].done?'已完成':days===null?'':days===0?'今天考试':days>0?'还有 '+days+' 天':'考期已过';
  return `<section class="panel course tone-${k}">
    <div class="course-head"><span class="part-no">Part ${k}</span>${when?pill(when):`<span>${sub.questions} 题 · ${sub.minutes} 分钟</span>`}</div>
    <h3>${sub.titleZh}</h3><div class="flex between smalltxt"><span>已练考点</span><b>${coverage} / ${sub.topics.length}</b></div>
    ${meter(coverage,sub.topics.length)}
    <div class="course-results"><span>首次答对 <b>${pct(a.firstOK,a.first)}</b></span><span>待巩固 <b>${a.weak}</b></span></div>
    <div class="actions">${btn('daily','练 7 题',k,'btn small')}${link('exam?part='+k,'限时模考')}</div>
  </section>`;
}
function sectionBars(k,extra=false){
  return `<div class="section-grid">${P[k].sections.map(s=>{
    const a=m.bySec[s.id];
    return `<div class="section-row"><div class="flex between"><b>${sectionLabel(s)}</b>${pill('占 '+s.weight+'%')}</div>
      <div class="flex between smalltxt"><span>初答 ${a.first? a.firstOK+'/'+a.first:'未开始'}　到期 ${a.due}</span><span>已练 ${s.topics.length-a.uncovered}/${s.topics.length} 考点</span></div>
      ${meter(s.topics.length-a.uncovered,s.topics.length)}
      ${extra?`<div class="actions">${btn('topic','专项练习',s.id,'btn small')}${link('library?section='+s.id,'看考点')}</div>`:''}</div>`;
  }).join('')}</div>`;
}
function todaySchedule(){
  const d=plan.week[0],rest=d.type==='rest',slot=d.type==='mock',k=d.part||part;
  const done=plan.todayGoal>0&&plan.act>=plan.todayGoal;
  const task=d.type==='completed'?'模考已交卷':d.type==='exam'?'今天考试':rest?'休息日':
    slot?'全卷演练':done?'今日目标已完成':d.type==='post'?'复盘模考':stageNames[plan.stage];
  const detail=slot?`Part ${k} · ${P[k].minutes} 分钟`:d.type==='completed'?`Part ${k} · 今日不加练`:
    d.type==='exam'?`Part ${k} · 按预约时间应考`:rest?'不设目标，可以自由练习':plan.act+' 题已答 · '+plan.plan.minutes+' 分钟预算';
  const indicator=plan.todayGoal?ring(plan.act,plan.todayGoal):
    `<span class="stamp">${icon(d.type==='exam'?'exam':'plan',25)}</span>`;
  return `<section class="panel today-panel">${panelHead('今日进度',link('plan','学习计划'))}
    <div class="goal-overview">${indicator}<div><b>${task}</b><span>${detail}</span></div></div>
    ${progressWeek()}</section>`;
}
function home(){
  const open=!!draft,goal=plan.todayGoal>0&&plan.act>=plan.todayGoal;
  const t=plan.week[0],mk=t.type==='mock',k=t.part||part;
  const examDay=t.type==='exam',reflect=t.reportId&&['completed','post'].includes(t.type);
  const nextPaper=plan.reserved.find(v=>v.d===m.today);
  const label=nextPaper&&(E.forms.includes(nextPaper.supply)?'卷 '+nextPaper.supply:nextPaper.supply==='pool'?'训练全卷':'重练');
  const reason=plan.due.length?`有 ${plan.due.length} 题到期，交错温习薄弱判断与新情境`:
    part?'按考纲比重选题，优先练未覆盖的考点':splitText(plan.split);
  const headline=open?'继续上次的练习':examDay?'今天，专心应考':mk?'今天，模拟实战':
    reflect?'先检讨模考表现':goal?'再来一组 7 题':t.type==='rest'?'自由练习 7 题':'今天，先做 7 题';
  const minutes=plan.roundMins;
  const caption=open?resumeLabel():examDay?`Part ${k} · 确认时间、地点及证件，今天不另排题量。`:
    mk?`Part ${k} · ${label} · ${P[k].questions} 题 · ${P[k].minutes} 分钟`:
    reflect?`Part ${k} · 先看错漏和标记，再决定要补哪一章。`:reason;
  const primary=open?btn('resume',icon('play',18)+'继续作答','','btn lime'):
    examDay?link('sources',icon('book',17)+'查看考生手册','btn lime'):
    reflect?link('report?id='+t.reportId,icon('chart',17)+'看模考报告','btn lime'):
    mk?link('exam?part='+k,icon('exam',18)+'选择试卷','btn lime'):btn('daily',icon('play',18)+'开始 7 题',part,'btn lime');
  const head=dayText(m.today)+'　星期'+weekNames[weekday(m.today)];
  return `${title('今日练习',head,menuParts())}
    <div class="home-grid">
    <section class="hero">${illustration()}<div class="hero-inner">
    <div class="hero-overline">${icon('stack',17)} ${partLabel(open?draft.part:part)} <i></i> ${open?'可继续作答':examDay?'考试日':reflect?'模考复盘':mk?'限时模考':'约 '+minutes+' 分钟'}</div>
    <h2>${headline}</h2><p>${caption}</p>
    <div class="actions">${primary}${link('practice','自选练习','on-dark')}</div></div></section>${todaySchedule()}</div>
    ${plan.stage==='ended'||(!part&&!examDay&&plan.missed)?`<div class="notice">${icon('plan')}<span>${plan.stage==='ended'?'计划已到期，请更新考期或学习周期。':'目前日程未能容纳全部独立模考。'}</span>${link('plan','调整计划')}</div>`:''}
    <div class="shortcut-row">
      ${link('review',`<span class="stamp warm">${icon('review',22)}</span><div><b>错题巩固</b><small>${stats.weak} 题待巩固 · ${stats.due} 题到期</small></div>`,'shortcut')}
      ${link('exam'+(part?'?part='+part:''),`<span class="stamp lilac">${icon('clock',22)}</span><div><b>限时短测</b><small>${part?P[part].questions/5+' 题 · '+P[part].minutes/5+' 分钟':'20 或 25 题 · 交卷看解析'}</small></div>`,'shortcut')}
      ${link('whatsapp',`<span class="stamp">${icon('chat',22)}</span><div><b>WhatsApp 7 题</b><small>传给自己练习 · 贴上答案批改</small></div>`,'shortcut')}
    </div>
    <section class="block">${panelHead(part?p.titleZh:'三科进度',link('plan?tab=progress','学习报告'))}
    ${part?`<div class="panel">${sectionBars(part,true)}</div>`:`<div class="three">${parts.map(x=>trackCard(x.part)).join('')}</div>`}</section>
    ${historyPanel(3)}`;
}
function historyPanel(n=8,tests=false,k=part){
  const records=(tests?m.mock:m.runs).filter(r=>r.finish&&(!k||r.part===k||!tests&&r.ids.some(id=>Q[id].part===k)));
  if(!records.length)return '';
  return `<section class="panel block">${panelHead(tests?'限时记录':'最近练习',records.length>n?link('history','全部记录'):'')}
    <div class="list">${records.slice(0,n).map(r=>{
      const a=E.report(r).all;
      return link('report?id='+r.id,`<span class="stamp">${icon(timed(r)?'clock':'pen')}</span><div class="grow"><b>${partLabel(r.part)} · ${modeNames[r.mode]}${r.form?' '+r.form:''}</b><small>${shortDay(date(r.finish))}　${timeText(r.finish)} · ${a.unseen} 道初见</small></div>
        <div class="right"><b>${a.ok}/${a.n}</b><small>${pct(a.ok,a.n)}</small></div>`,'list-row');
    }).join('')}</div></section>`;
}
