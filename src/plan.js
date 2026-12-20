function planDialog(){
  const settings=state.plans[part],today=m.today;
  pop(part?'设定 Part '+part+' 计划':'设定三科计划',`<form data-form="plan" class="form-stack">
    <p>${part?'在单科模式下按以下时间安排。独立考期会同步到三科计划。':'每天的时间由三科共用。系统会避开休息日，按各科日期分别安排模考。'}</p>
    <div class="form-grid">
      <label>每天可用分钟<input type="number" name="minutes" required min="5" max="240" step="1" value="${settings.minutes}"></label>
      <label>未定考期时的周数<input type="number" name="weeks" required min="1" max="52" value="${settings.weeks}"></label>
    </div>
    <fieldset><legend>每周温习日</legend><div class="week-picker">${weekNames.slice(1).map((v,i)=>
      `<label><input type="checkbox" name="days" value="${i+1}" ${settings.days.includes(i+1)?'checked':''}><span>${v}</span></label>`).join('')}</div></fieldset>
    <h3>考试日期</h3>
    ${(part?[p]:parts).map(x=>{
      const s=state.plans[x.part];
      return `<div class="date-row"><label>Part ${x.part} · ${x.titleZh}<input type="date" name="exam${x.part}" value="${s.exam}" max="${add(today,730)}"></label>
      <label class="check-row"><input type="checkbox" name="done${x.part}" ${s.done?'checked':''}>已完成</label></div>`;
    }).join('')}
    <p class="muted">考期可以留空，计划按上面的周数估算。已完成或考期已过的科目会离开三科日常抽题。选择重新起算不会清除作答记录。</p>
    <label class="check-row"><input type="checkbox" name="restart" ${plan.daysLeft<=0?'checked':''}>未定考期的科目从今天重新起算</label>
    <div id="form-error" role="alert"></div>
    <button class="btn primary" type="submit">储存并重新排期</button>
    </form>`);
}
function savePlan(f){
  const days=f.getAll('days').map(Number);
  if(!days.length){$('#form-error').textContent='请选至少一天。';return;}
  const now=Date.now(),base={days,minutes:+f.get('minutes'),weeks:+f.get('weeks'),updated:now};
  const targets=part?[part]:[0,1,2,3];
  for(const k of targets){
    const old=state.plans[k];
    const start=f.has('restart')?m.today:old.start;
    state.plans[k]=R.plan({...old,...base,start,exam:f.get('exam'+k)||'',done:f.has('done'+k)},m.today);
  }
  save();closePop();render();say('已更新计划，答题记录不变');
}
function agendaRow(v,i){
  const k=v.part||part,day=i===0?'今天':i===1?'明天':'周'+weekNames[weekday(v.d)],s=S[v.sec];
  const names={
    exam:partLabel(k)+' 考试日',end:'本阶段结束',after:'计划外日期',rest:'休息日',
    mock:partLabel(k)+' · 全卷模考',completed:partLabel(k)+' · 已交卷',light:'考前轻练',post:partLabel(k)+' · 检讨模考错因',
    due:'到期题优先',domain:'集中练习 '+s?.id,daily:'一组 7 题',joint:'三科交错练习'
  };
  const copy={
    exam:'以预约确认信为准，带齐规定证件。',end:'检视学习报告，决定下一阶段。',after:'可更新考期，再安排新一轮。',
    rest:'按需要自由加练。',completed:'先看报告，标记要跟进的判断。',mock:'另留 '+(P[k]?.minutes||'')+' 分钟，完成后再看解析。',light:'重温常错判断，避免临时大量开新题。',
    post:'先处理错题及漏答，试用新情境核对。',due:v.load+' 题到期，分组重做。',domain:esc(s?.titleZh),
    daily:part?'优先 '+esc(s?.titleZh):splitText(v.split),joint:splitText(v.split)
  };
  let action='';
  if(v.reportId&&['completed','post'].includes(v.type))action=link('report?id='+v.reportId,'看报告','btn small');
  else if(v.type==='mock')action=link('exam?part='+k,'选卷','btn small');
  else if(v.type==='domain')action=btn('topic','练这一章',v.sec,'btn small');
  else if(['post','due'].includes(v.type))action=link('review','看错题','btn small');
  else if(i===0&&['light','daily','joint','rest'].includes(v.type))action=btn('daily','做 7 题',part,'btn small');
  return `<div class="list-row agenda-row ${i?'':'today'}">
    <div class="day-box"><b>${day}</b><small>${shortDay(v.d)}</small></div>
    <div class="grow"><b>${names[v.type]}</b><small>${copy[v.type]}${v.load&&v.type!=='due'?' · '+v.load+' 题到期':''}</small></div>
    ${action}</div>`;
}
function scheduleInfo(){
  const missing=plan.missed;
  const shortage=Math.max(0,plan.required-plan.available,plan.short?.missing||0);
  const appointments=plan.reserved;
  const repeat=appointments.some(a=>a.supply==='repeat'),pool=appointments.some(a=>a.supply==='pool');
  const gap=plan.reinforced-plan.available;
  const time=appointments.reduce((n,a)=>n+P[a.part].minutes,0);
  return `<section class="panel">
    ${panelHead('时间够用吗？')}
    <div class="row-stats">${valuePair(plan.available,'可安排题次')+valuePair(plan.required,'最低题次')+valuePair(plan.reinforced,'连同重练')}</div>
    <p>按目前练习速度，一组约 ${plan.roundMins} 分钟。${plan.limit<7?'一天可先做 '+plan.limit+' 题，再从断点继续。':'普通学习日约 '+plan.rounds+' 组。'}</p>
    ${shortage?hint((plan.short?.missing>0?'到 Part '+plan.short.part+' 的预计期限，':'')+'至少还差 '+shortage+' 题次。建议增加每次时长或每周温习日。','warn'):''}
    ${!shortage&&gap>0?hint('预留隔日重练后，时间预算还差约 '+gap+' 题次。可增加温习日或每天时间。','warn'):''}
    ${missing?hint('仍有 '+missing+' 场全卷未能排入。请另留完整时段，或调整日程。','warn'):''}
    <details><summary>估算方法</summary><p>以实际学习日扣除模考日，按答题均时及每题约 35 秒检讨估算容量。资料未足时用每题 72 秒。当前最低量按各章至少一轮考纲配额、未答过的判断细项及已排期的复习题估算。「连同重练」再为每个未答过的细项预留两次隔日复习，为尚未成功重练的排期题预留多一次。不包括未来新增的错误或模考检讨。题次够用也要有足够日数安排间隔。</p></details>
  </section>
  <section class="panel">
    ${panelHead('全卷模考日',pill(appointments.length+' 场'))}
    ${appointments.length?`<p class="muted">模考日另需合共 ${Math.floor(time/60)} 小时${time%60?' '+time%60+' 分钟':''}，不会塞进日常温习时间。</p>
    <div class="list">${appointments.map(a=>link('exam?part='+a.part,`<b>${dayText(a.d)}</b><span>Part ${a.part} · ${a.supply==='repeat'?'重练':a.supply==='pool'?'训练卷':'卷 '+a.supply} · ${P[a.part].minutes} 分钟</span>`,'list-row between')).join('')}</div>`:
    '<p>暂无已排期模考。可以在模考页自行选择时间。</p>'}
    ${repeat?hint('重练可练节奏，不计入初见全卷。','warn'):''}
    ${plan.limited.length?hint(plan.limited.map(v=>'Part '+v.part).join('、')+' 的余下新卷安排不足以满足两次初见目标。先补弱章，再用未做过的练习检查理解。不要用重做的分数代替。','warn'):''}
    ${pool?'<p class="muted">训练卷按当前题库估算，开卷前会再核对初见题数量。</p>':''}
    <details><summary>模考安排规则</summary><p>以到期前约 33 天和 14 天为起点，按可用日调整。避开已填报的考试日及前一天。同一科至少相隔 5 天，不同科至少隔一天。交卷后根据分章表现、漏答及初见记录重新安排。需要补练时，尽量留到考前约 22 天及 8 天，用新情境再检查。每科考前 45 天最多自动安排三场初见全卷。</p></details>
  </section>`;
}
function planPage(tab='schedule'){
  const a=tab==='progress',full=tab==='calendar',b=plan.plan;
  const desc=part&&b.exam?'考试 '+dayText(b.exam,true):'暂定 '+b.weeks+' 周';
  return `${title('学习计划','根据每次作答重新分配',menuParts())}
    ${group('plan-tab',{schedule:'未来 7 天',calendar:'完整周程',progress:'学习报告'},a?'progress':full?'calendar':'schedule','tabs','学习计划页面')}
    ${a?progressPage():full?calendarPage():`<section class="panel plan-summary">
    <div class="flex between wrap"><div><div class="eyebrow">${partLabel(part)} · ${desc}</div>
    <h2>${stageNames[plan.stage]}${!part&&plan.focus?' · Part '+plan.focus.part+' 优先':''}</h2></div>
    ${btn('edit-plan',icon('settings',17)+'调整计划','','btn primary')}</div>
    <div class="row-stats">${valuePair(b.minutes+' 分钟',part?'每日时间':'每日三科合计')+valuePair(b.days.length+' 天','每周温习')+valuePair(plan.dates.length+' 天','余下温习日')+valuePair(plan.due.length+' 题','现在到期')}</div>
    ${b.updated?'':hint('尚未设定个人考期，现按临时计划安排。可以分别填写三个考试日期。')}
    ${plan.stage==='ended'?hint('当前计划已结束。重新设定目标日期，或勾选从今天重新起算。','warn'):''}</section>
    <div class="columns block"><section class="panel">${panelHead('未来 7 天',pill('每日更新'))}
      <div class="list">${plan.week.map(agendaRow).join('')}</div>
      <p class="muted">日程随作答更新，日期按这部装置的时区计算。提前练习会计入今天的进度。</p>
    </section><div class="stack">${scheduleInfo()}</div></div>`}`;
}
function evidenceCard(k){
  const v=part?plan:plan.per[k-1],a=m.byPart[k],r=v.evidence[1],fresh=v.recent;
  const desc=[
    ['接触全部考点',v.coverage+' / '+P[k].topics.length+' 个考点已答过题目'],
    ['隔日到期再答',`近 28 天答对且有把握 ${r.score}/${r.total}，目标至少 ${r.min} 题次，答对率达 80%`],
    ['两次初见全卷',`近 45 天最近两次各达 80% 且无漏答，已达标 ${v.evidence[2].score}/2`],
    ['每章都有表现',v.weakSections.length?'仍有章节低于 70%　'+v.weakSections.map(s=>s.id).join('、'):fresh.length<2?'需有两次初见全卷，各章均达 70%。目前 '+fresh.length+' 次。':'两次初见全卷各章均达 70%']
  ];
  return `<article class="panel evidence tone-${k}"><div class="flex between wrap"><span class="part-no">Part ${k}</span>${pill(v.ready?'达到本应用练习目标':v.evidence.filter(e=>e.met).length+' / 4 项达到目标',v.ready?'green':'')}</div>
    <h3>${P[k].titleZh}</h3>
    <div class="row-stats">${valuePair(pct(a.firstOK,a.first),'初答 '+a.first+' 题')+valuePair(pct(r.score,r.total),'隔日再答')+valuePair(a.stable,'已巩固')}</div>
    <div class="checks">${v.evidence.map((e,i)=>`<div class="check-item ${e.met?'met':''}"><i>${e.met?icon('check',16):''}</i><div><b>${desc[i][0]}</b><small>${desc[i][1]}</small></div></div>`).join('')}</div>
    ${fresh.length?`<div class="list">${fresh.map(x=>link('report?id='+x.r.id,`<span>${shortDay(date(x.r.finish))} · ${modeNames[x.r.mode]} ${x.r.form}</span><b>${x.all.ok}/${x.all.n}</b>`,'list-row between')).join('')}</div>`:''}
    <div class="actions">${v.weakSections.length?btn('topic','补强 '+v.weakSections[0].id,v.weakSections[0].id,'btn small primary'):btn('daily','练 7 题',k,'btn small')}${link('exam?part='+k,'限时模考','text-btn')}</div>
  </article>`;
}
function transferPanel(){
  const tr=E.transferStats(m,part),last=tr.rows.slice(-5).reverse();
  return `<section class="panel block">
    ${panelHead('换情境再答',pill('近 28 天'))}
    <div class="row-stats">
      ${valuePair(stats.decisions+' / '+p.tags.length,'累计触及细项')}
      ${valuePair(tr.n?tr.ok+' / '+tr.n:'—','有把握答对')}
      ${valuePair(tr.available.length,'可换新题验证')}
    </div>
    <p>答错、估中或漏答后，隔天起用同一细项的另一道新题检查理解。只计另一组首次遇到的新题，估中不计入有把握答对。</p>
    ${last.length?`<div class="list">${last.map(x=>link('report?id='+x.run,
      `<div class="grow"><b>${esc(Q[x.id].concept)}</b><small>${shortDay(x.day)}　${x.from} → ${x.id}</small></div>${pill(x.ok?'有把握答对':'需要再试',x.ok?'green':'orange')}`,'list-row')).join('')}</div>`:
      '<p class="muted">尚未有符合条件的新题记录。即日重做原题不计入。</p>'}
    <div class="actions">${tr.available.length?btn('pending','换情境做 '+Math.min(tr.available.length,ROUND)+' 题',part,'btn primary'):btn('daily','做一组 7 题',part,'btn small')}${link('skills','查看细项与专练','btn')}${link('review','看错因')}</div>
  </section>`;
}
function progressPage(){
  const days=Array.from({length:14},(_,i)=>add(m.today,i-13));
  const ns=days.map(d=>part?m.activity[d]?.[part]?.n||0:Object.values(m.activity[d]||{}).reduce((s,x)=>s+x.n,0));
  const top=Math.max(...ns,1);
  return `<section class="panel">
    ${panelHead('过去 14 天',pill(ns.filter(Boolean).length+' 天有练习','green'))}
    <div class="activity">${days.map((d,i)=>`<div><b>${ns[i]||''}</b><div class="activity-bar"><i style="height:${ns[i]/top*100}%"></i></div><small>${i===13?'今':+d.slice(-2)}</small></div>`).join('')}</div>
    <p>共作答 ${ns.reduce((a,b)=>a+b,0)} 次。累计已练 ${stats.bankSeen} / ${p.bank.length} 道训练题。${state.baseline?'历史版本未逐次保存日期，活动图只计新版。':''}</p></section>
    ${transferPanel()}
    <section class="block">
      ${panelHead('考前检查',btn('method','指标说明','','text-btn'))}
      ${hint('以下是练习目标，用来找出下一步要补的地方。IIA 没有公布原始答对率与量表分数的转换，不能据此估计合格机会。')}
      <div class="${part?'':'three'} block">${(part?[p]:parts).map(x=>evidenceCard(x.part)).join('')}</div>
    </section>
    <section class="block panel">${panelHead('各章覆盖与初答表现')}${sectionBars(part,true)}</section>
    ${historyPanel(8)}`;
}

function calendarPage(){
  const weeks=E.studyWeeks(state,m,part,plan);
  if(!weeks.length)return empty('plan','当前没有待排的温习日','可以重新设定周期，已完成的练习都会保留。',btn('edit-plan','调整计划','','btn primary'));
  const all=weeks.reduce((n,w)=>n+w.n,0),time=plan.reserved.reduce((n,a)=>n+P[a.part].minutes,0);
  return `<section class="panel">
    ${panelHead('由今天到目标日',btn('edit-plan','调整计划','','btn small'))}
    <div class="row-stats">${valuePair(all,'日常练习题次')+valuePair(plan.reserved.length,'建议模考场次')+valuePair((time/60).toFixed(time%60?1:0)+' 小时','另留模考时间')}</div>
    <p>每行从所列日期起计最多 7 天。分科题量按当前进度估算，做题后会更新。全卷模考和已填报的考试日不另加日常题量。</p>
    <div class="weekly-list">${weeks.map((v,i)=>{
      const events=[
        ...v.mocks.map(x=>({d:x.d,text:partLabel(x.part)+' · '+(x.supply==='pool'?'训练全卷':x.supply==='repeat'?'重练全卷':'模拟卷 '+x.supply)+' · '+P[x.part].minutes+' 分钟',page:'exam?part='+x.part})),
        ...v.follow.map(x=>({d:x.d,text:partLabel(x.part)+' · 复核错漏',page:'review'})),
        ...v.exams.map(x=>({d:x.end,text:partLabel(x.part)+' · 考试日',exam:true}))
      ].sort((a,b)=>a.d.localeCompare(b.d));
      return `<article class="week-line">
        <div><b>${!i?'本周':'第 '+(i+1)+' 周'}</b><small>${shortDay(v.first)}${v.first===v.last?'':'–'+shortDay(v.last)}</small></div>
        <div class="grow"><strong>${v.n?'温习 '+v.days+' 天 · '+v.n+' 题次':'不另排练习'}</strong>
          ${v.n&&!part?`<small>${splitText(v.focus)}</small>`:''}
          ${events.map(x=>x.exam?`<div class="week-exam">${dayText(x.d)}　${x.text}</div>`:link(x.page,dayText(x.d)+'　'+x.text,'week-link')).join('')}
        </div>
        ${!i&&v.n&&!['mock','completed','exam'].includes(plan.week[0].type)?btn('daily',plan.studiedToday?'开始 7 题':'自选 7 题',part,'btn small'):''}
      </article>`;
    }).join('')}</div>
  </section>`;
}
