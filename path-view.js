// The learning route on screen: the next step, the route page, the primers and
// the exam guide. The rules are in path.js. Nothing here decides progress.
window.StudyPathView=(()=>{
  'use strict';
  const R=StudyPath,K=StudyCalendar,P=StudyProgress,G=window.__CIA_PATH__;
  const home='#/plan?tab=path';
  const stages=['入门','学懂','贯通','模考','应考'];
  const stageHelp=['读四篇背景短文','逐节读精讲、练题，再过模块检测','诊断漏洞，练考试节奏','用全新整卷检验','定考期，保持手感'];
  const lesson=id=>'#/practice?mode=path&step=lesson&topic='+id;
  const check=id=>'#/practice?mode=path&step=check&section='+id;
  const mock=(k,mode)=>'#/practice?mode=mock&part='+k+'&paper='+mode;
  const report=id=>'#/practice?report='+encodeURIComponent(id);
  const about=n=>'约 '+Math.round(n)+' 分钟';
  const reads=(C,id)=>!!C.state.lessonsDone[id];

  // The words for one step. "brief" is short enough for a button.
  function describe(C,a,I){
    const T=C.TOPIC_MAP[a.topic],S=C.SECTION_MAP[a.section],p=C.PART_MAP[a.part];
    const part=p?'Part '+a.part:'',time=a.cost?' · '+about(a.cost):'';
    switch(a.type){
      case 'review':return {kicker:'复习'+time,title:'先复习 '+a.n+' 题',brief:'复习 '+a.n+' 题',
        sub:'到期的错题和没把握的题，先自己重答一次。',href:'#/review?path=1',button:'开始复习'};
      case 'primer':{
        const i=R.CORE.indexOf(a.primer),name=G.primers[a.primer].titleZh;
        return {kicker:(i<0?'先补背景':'入门 '+(i+1)+' / '+R.CORE.length)+time,title:name,brief:'读「'+name+'」',
          sub:i<0?'接下来的 '+a.why+' 会用到，先花几分钟读懂。':'不需要任何基础。读完有 4 道小题自查。',
          href:'#/learn/'+a.primer,button:'开始阅读'};
      }
      case 'read':return {kicker:part+' · 学懂'+time,title:a.topic+' '+T.titleZh,brief:'读 '+a.topic+' 精讲',
        sub:{practised:'这一节你已经练过。读一遍精讲，把知识连起来。',repair:'模块检测在这一节失分，先读精讲再练。'}[a.why]||
          '先读精讲，弄懂概念和例子，再做 7 题。',href:'#/learn/'+a.topic,button:'读精讲'};
      case 'set':{
        const n=Math.max(7,I.topics.find(t=>t.id===a.topic)?.missing||0);
        return {kicker:part+' · '+(a.why==='weak'?'补弱':'学懂')+time,title:'练 '+a.topic+' · '+n+' 题',brief:'练 '+a.topic,
          sub:T.titleZh+'。'+({repair:'模块检测在这一节失分，换题再练。',weak:'这里还不稳，换题再练。'}[a.why]||
            '有把握答对 5 题，本节就算练好。'),href:lesson(a.topic),button:'开始练习'};
      }
      case 'check':return {kicker:part+' · '+(a.why==='spare'?'模考':'学懂')+time,title:a.section+' 模块检测',brief:a.section+' 模块检测',
        sub:I.mods[a.section].size+' 题。'+({early:'这个模块你已练过大部分。先检测，通过后不用逐节重读。',
          again:'弱项已经补过，再测一次。',spare:'新试卷已用完，用检测确认弱项已补好。'}[a.why]||
          S.titleZh+'各节都会考到，答对八成算通过。'),href:check(a.section),button:'开始检测'};
      case 'mix':return {kicker:'综合'+time,title:'综合练习 7 题',brief:'综合练习 7 题',
        sub:'把学过的考点混在一起，练习分辨每题在考什么。',href:'#/practice?mode=path&step=mix',button:'开始 7 题'};
      case 'diagnose':return {kicker:part+' · 贯通'+time,title:'考点诊断 '+p.topicIds.length+' 题',brief:part+' 考点诊断',
        sub:'每个考点一题。学完全科后，用它找出漏洞。',href:mock(a.part,'T'),button:'查看诊断'};
      case 'sprint':return {kicker:part+' · 考试节奏',title:'限时短测 25 题',brief:part+' 限时短测',
        sub:'30 分钟内做完。有把握答对 '+R.rule.sprint+' 题算达标。',href:mock(a.part,'sprint'),button:'查看短测'};
      case 'paper':return {kicker:part+' · 模考',title:'模拟卷 '+a.mode,brief:'模拟卷 '+a.mode,
        sub:p.questions+' 题 · '+p.minutes+' 分钟。留一段不受打扰的时间。',href:mock(a.part,a.mode),button:'查看试卷'};
      case 'sat':return {kicker:part+' · 模考',title:'模拟卷 '+a.mode+' 已做完',brief:'看成绩',
        sub:'今天先休息，明天再逐题复盘。',href:report(a.id),button:'看成绩'};
      case 'debrief':return {kicker:part+' · 复盘',title:'复盘模拟卷 '+a.mode,brief:'复盘模拟卷 '+a.mode,
        sub:'先看答错和猜对的题，记下错因，再换题练。',href:report(a.id),button:'打开报告'};
      case 'exam':return {kicker:'考试日',title:'今天考 '+a.parts.map(k=>'Part '+k).join('、'),brief:'考试当天清单',
        sub:'今天不排练习。带好证件，提早到考场。',href:'#/learn/exam?at=day',button:'看当天清单'};
      case 'waiting':return {kicker:'考后',title:'等 '+I.waiting.map(x=>'Part '+x.k).join('、')+' 成绩',brief:'登记考试结果',
        sub:'正式成绩一般在考试日起三周内公布。收到后在这里登记。',href:home,button:'登记结果'};
      case 'finished':return {kicker:'已通过',title:I.focus?'Part '+I.focus+' 已通过':'三科都已通过',brief:'看考后事项',
        sub:'接着核对工作经验和发证手续。',href:'#/learn/exam?at=after',button:'看考后事项'};
      default:{
        const more=I.more&&describe(C,I.more,I);
        return {kicker:'今日学习',title:'今天的学习已完成',brief:'回到今日',
          sub:more?'还有时间的话，可以接着做「'+more.brief+'」。':'明天再继续。',
          href:more?more.href:StudySeven.practiceLink(I.focus),button:more?'再学一步':'再练 7 题'};
      }
    }
  }

  // ---------- Home ----------
  function ticks(C,I){
    const r=I.review,open=r.ids.length,rest=I.lastMix&&K.span(I.lastMix,I.today)<4;
    const rows=[
      ['复习',!open,open?(r.done?'还有 ':'')+open+' 题':r.done?r.done+' 题':'没有到期题'],
      ['学习',I.learned,I.learned?'已学':I.step?describe(C,I.step,I).brief:'今天不排新内容'],
      ['综合',I.mixed>0,I.mixed?'已练':I.open.length<3?'学过 3 节后开始':rest?'可选':'7 题'],
    ];
    return `<ul class="day-ticks">${rows.map(([name,on,text])=>`<li class="${on?'on':''}" aria-label="${name} · ${on?'已完成':C.esc(text)}">
      <span class="tick" aria-hidden="true">${on?StudyBoard.icon('check',15):''}</span>
      <b>${name}</b><small>${C.esc(text)}</small></li>`).join('')}</ul>`;
  }
  // The part being studied now. A review may cover several, so look past it.
  const partOf=a=>a&&(+(a.topic||a.section||'')[0]||a.part);
  const lead=I=>I.live.find(x=>x.k===partOf(I.now))||I.live.find(x=>x.k===partOf(I.step))||I.live[0];
  const readIn=(C,x)=>x.p.topicIds.filter(id=>reads(C,id)).length;
  const moved=x=>x.mods.filter(m=>m.moved).length;
  function strip(C,I,target){
    const x=lead(I);
    if(!x)return '';
    const now=x.stage;
    return `<section class="card route-strip">
      <div class="line-title"><h2>学习路线 · Part ${x.k}</h2>${target}</div>
      <ol class="route-steps">${stages.map((name,i)=>`<li class="${i<now?'done':i===now?'now':''}" ${i===now?'aria-current="step"':''}>
        <span>${i<now?StudyBoard.icon('check',14):i+1}</span><b>${name}</b></li>`).join('')}</ol>
      <div class="line-title"><p>${stageHelp[now]}。精讲 ${readIn(C,x)} / ${x.p.topicIds.length} 节，模块 ${moved(x)} / ${x.mods.length} 个已过。</p>
        <a href="${home}">看完整路线 ${StudyBoard.arrow()}</a></div>
    </section>`;
  }
  function notice(C,I){
    if(!I.waiting.length||I.now.type==='waiting')return '';
    return `<a class="resume-line route-notice" href="${home}"><span>${I.waiting.map(x=>'Part '+x.k).join('、')} 已考，等成绩
      <small>收到结果后登记，路线会接着安排</small></span><b>登记结果 ${C.IC.arrowR}</b></a>`;
  }

  // ---------- After a set, a check or a report ----------
  function after(C,s){
    const I=R.build(C),paper=s.kind==='mock';
    if(paper&&['sat','debrief','waiting','exam','finished','done'].includes(I.now.type))return '';
    const d=describe(C,I.now,I),end=I.now.type==='done';
    return `<a class="btn primary" id="path-next" href="${end?'#/home':d.href}">${end?'今天已学完 · 回到今日':'下一步：'+C.esc(d.brief)} ${C.IC.arrowR}</a>`;
  }
  function outcome(C,s,confident,total){
    const id=/^[SG](\d[A-D]\d?)-/.exec(s.id)?.[1];
    if(!id)return '';
    const I=R.build(C);
    let text='',good=false;
    if(s.id[0]==='G'&&I.mods[id]){
      const m=I.mods[id],need=Math.ceil(total*R.rule.pass/100),c=m.checks.at(-1);
      good=m.passed;
      const weak=c?Object.keys(c.miss).sort((a,b)=>c.miss[b]-c.miss[a]).slice(0,2):[];
      text=good?id+' 模块检测已通过，可以进入下一个模块。':
        m.moved?'第二次检测已记录。先往下学，弱项会继续排进练习。':
        !c?'这次检测没有做完，不计入结果。':
        '离通过还差 '+(need-confident)+' 题。先补 '+weak.join('、')+'，再测一次。';
    }else if(C.TOPIC_MAP[id]){
      const t=I.topics.find(x=>x.id===id);
      good=t.done;
      text=good?id+' 已学完。':t.practised?'练习已达标。读一遍 '+id+' 精讲，这一节就学完了。':
        t.missing?'还有 '+t.missing+' 个细项没练到，再练一组。':'有把握答对 5 题，本节才算练好。换题再练一组。';
    }
    return text&&`<p class="route-outcome ${good?'good':''}" id="route-outcome">${text}</p>`;
  }

  // ---------- Route page ----------
  function cells(C,I,x){
    const p=x.p,core=I.primers.filter(q=>R.CORE.includes(q.id)&&q.read).length;
    const all=x.done?5:x.stage;
    const rows=[
      core===R.CORE.length?'四篇已读':I.primed?'已有基础，可随时补读':core+' / '+R.CORE.length+' 篇已读',
      `精讲 ${readIn(C,x)} / ${p.topicIds.length} 节 · 模块 ${moved(x)} / ${x.mods.length}`,
      (x.probe?'诊断已做':'诊断未做')+' · 短测达标 '+Math.min(2,x.good)+' / 2',
      x.spare&&!x.ready?'新卷已用完，改用模块检测和短测':`新卷达标 ${Math.min(x.target,x.papers.eligible)} / ${x.target}`,
      x.done?'已通过':x.stage===4?'已达本站目标，可以应考':'达到前面的目标后应考',
    ];
    return rows.map((text,i)=>({text,state:i<all?'done':i===all?'now':'',name:stages[i]}));
  }
  function partCard(C,I,x,open){
    const date=x.done?'已通过':x.waiting?'等成绩':x.date?'考期 '+x.date:'未定考期';
    return `<details class="card route-part p${x.k}" ${open?'open':''}>
      <summary><span class="part-label">Part ${x.k}</span><b>${C.esc(x.p.titleZh)}</b><small>${date}</small></summary>
      <ol class="route-list">${cells(C,I,x).map((c,i)=>`<li class="${c.state}">
        <span aria-hidden="true">${c.state==='done'?StudyBoard.icon('check',14):i+1}</span>
        <div><b>${c.name}</b><small>${c.text}</small></div></li>`).join('')}</ol></details>`;
  }
  function pace(C,I,f){
    if(!I.live.length)return '';
    const lines=[],late=f.late;
    lines.push(`按每周 ${f.days} 天、每天 ${f.minutes} 分钟，准备好${I.live.length>1?' '+I.live.length+' 科':' Part '+I.live[0].k}大约还要 <b>${f.weeks} 至 ${f.most} 周</b>。`);
    if(I.minutes<f.minutes)lines.push(`复习加学一节约需 ${f.minutes} 分钟，每天 ${I.minutes} 分钟不够完成一步，所以按 ${f.minutes} 分钟估算。`);
    const warn=late.map(r=>`Part ${r.k} 的考期 ${r.date} 偏紧，按现在的进度约 ${r.finish} 才准备好。可以增加每天的时间，或改后考期。`);
    const plan=K.config(C,I.focus,I.today);
    if(!late.length&&!I.live.some(x=>x.date)&&f.finish>plan.end)
      warn.push(`目前的计划到 ${plan.end} 为止，不够学完${I.live.length>1?'三科':'全科'}。${I.live.length>1?'可以延长备考周数，再把各科考期错开五周左右，学完一科考一科。':'可以延长备考周数或增加每天的时间。'}`);
    return `<p>${lines.join('')}</p>${warn.map(t=>`<p class="warning">${t}</p>`).join('')}
      <p class="tiny">这是按剩余工作量作的粗略估计。达标只是练习目标，不能换算成官方分数，也不保证通过。</p>
      <a class="btn sm" href="#/plan">调整时间和考期</a>`;
  }
  const topicState={done:['已学完','ok'],set:['已读，待练','amber'],read:['已练，待读','amber'],new:['未学','']};
  function moduleRow(C,I,m,current){
    const S=C.SECTION_MAP[m.id],guide=G.modules[m.id],lang=C.state.settings.lang;
    const both=v=>StudyReader.pair(C,lang,...v);
    const [text,kind]=m.passed?['已通过','ok']:m.moved?['先往下学，继续补弱','amber']:
      m.done===m.topics.length?['待检测','pri']:m.done?[`已学 ${m.done} / ${m.topics.length} 节`,'pri']:m.topics.some(t=>t.state!=='new')?['已开始','pri']:['未开始',''];
    const c=m.checks.at(-1);
    return `<details class="route-module" data-module="${m.id}" ${current?'open':''}>
      <summary><span class="tag p${S.part}">${m.id}</span><b>${C.esc(S.titleZh)}</b><span class="badge ${kind}">${text}</span></summary>
      <p>${both(guide.why)}</p>
      <h4>学完后你应该能够</h4>
      <ul>${guide.focus.map(v=>`<li>${both(v)}</li>`).join('')}</ul>
      <div class="route-topics">${m.topics.map(t=>{
        const [label,tone]=topicState[t.state];
        return `<a href="#/learn/${t.id}"><b>${t.id}</b><span>${C.esc(C.TOPIC_MAP[t.id].titleZh)}</span><small class="${tone}">${label}</small></a>`;
      }).join('')}</div>
      <div class="row"><a class="btn sm" href="${check(m.id)}">${c?'再做模块检测':m.done===m.topics.length?'做模块检测':'已经会了？直接检测'} · ${m.size} 题</a>
        <small>${c?`上次有把握答对 ${c.ok} / ${c.n}。`:''}${m.passed?'':'答对八成算通过，可以跳到下一个模块。'}</small></div>
    </details>`;
  }
  function results(C,I){
    const waiting=I.waiting,open=I.parts.filter(x=>!x.done);
    if(!open.length)return '';
    const x=waiting[0]||open[0];
    const box=k=>I.parts[k-1].p.sections.map(s=>`<label class="done-check"><input type="checkbox" name="weak" value="${s.id}">${s.id} ${C.esc(s.titleZh)}</label>`).join('');
    const form=`<form id="result-form">
      <div class="plan-fields">
        <label class="field">科目<select id="result-part">${open.map(y=>`<option value="${y.k}" ${y===x?'selected':''}>Part ${y.k} ${C.esc(y.p.titleZh)}</option>`).join('')}</select></label>
        <label class="field">考试日期<input type="date" id="result-date" max="${I.today}" value="${x.waiting?x.date:I.today}"></label>
      </div>
      <fieldset><legend>没有通过时，勾选成绩报告列出要加强的领域</legend><div id="result-weak">${box(x.k)}</div></fieldset>
      <div class="row"><button type="button" class="btn primary" id="result-pass">通过了</button>
        <button type="button" class="btn" id="result-again">没有通过，重新安排</button></div>
      <p class="tiny">登记后，作答记录和旧成绩都会保留。没有通过的科目最早可在考试日 30 天后重考。</p>
    </form>`;
    return waiting.length?`<section class="card route-result"><h2>${waiting.map(y=>'Part '+y.k).join('、')} 已考，等成绩</h2>
      <p>正式成绩一般在考试日起三周内公布。等成绩时可以先学下一科。</p>${form}</section>`:
      `<details class="card method route-result"><summary>登记正式考试结果</summary>${form}</details>`;
  }
  function draw(C,el){
    const I=R.build(C),f=R.forecast(C,I),d=describe(C,I.now,I),x=lead(I);
    const passed=Object.values(I.mods).filter(m=>m.passed).length;
    const history=I.attempted>=50;
    const narrow=matchMedia('(max-width:740px)').matches;
    const placed=I.attempted||I.lessons.length?
      `已按你的记录定位：做过 ${I.attempted} 道练习题，读过 ${I.lessons.length} / ${C.TOPICS.length} 节精讲，通过 ${passed} / ${R.ORDER.length} 个模块检测。`:
      '从零开始：先读四篇入门，再逐节学、逐节练，学完一科做整卷，最后应考。';
    const names=I.live.map(y=>'Part '+y.k);
    const order=[...I.order,...R.ORDER.filter(id=>!I.order.includes(id))];
    const current=I.order.find(id=>!I.mods[id].moved);
    const register=results(C,I),urgent=I.waiting.length>0;
    el.innerHTML=`<div class="route-page stack">
      ${urgent?register:''}
      <section class="card route-head">
        <span class="eyebrow">从零基础到通过考试</span>
        <h2>${C.esc(d.title)}</h2>
        <p>${C.esc(d.sub)}</p>
        <div class="row"><a class="btn primary" id="route-now" href="${d.href}">${d.button} ${C.IC.arrowR}</a>
          <a class="btn" href="#/learn/exam">报名与考试指南</a></div>
        <hr class="sep">
        <p>${placed}${names.length>1?'学习次序是 '+names.join('、')+'，定了考期的科目排在前面。':''}</p>
        ${history?`<div class="route-mode" role="group" aria-label="选择学习方式">
          <button type="button" data-path="" aria-pressed="${!I.fast}"><b>每节精讲都读</b><small>做过的题照样算数，没读过的精讲仍会排入。想把知识连成体系，选这个。</small></button>
          <button type="button" data-path="fast" aria-pressed="${I.fast}"><b>按记录加速</b><small>已经练熟的考点不再排精讲。练过大部分的模块先检测，通过就往下走。</small></button>
        </div>`:''}
        ${pace(C,I,f)}
      </section>
      <div class="route-parts">${I.parts.map(y=>partCard(C,I,y,!narrow||y===x)).join('')}</div>
      <section class="card"><h2>入门与背景</h2>
        <p class="tiny">前四篇在开始时读。后四篇会在用到的那一节之前出现，也可以先读。</p>
        <div class="route-topics">${primerRows(C)}</div>
        ${I.primed?'':'<button class="btn sm" id="skip-primers">这些我都懂，跳过入门</button>'}
      </section>
      <section class="card"><h2>模块次序</h2>
        <p class="tiny">次序按知识的先后安排，和考纲编号不同。先学治理、风险与控制，再学内部审计怎样工作。</p>
        ${order.map(id=>moduleRow(C,I,I.mods[id],id===current)).join('')}
      </section>
      <details class="card method route-rules"><summary>每个阶段怎样算完成？</summary>
        <p>学懂：读过精讲，每个考纲细项至少练过一题，并在一组 7 题里有把握答对 5 题。整个模块隔天检测，答对八成算通过。第二次检测后可以先往下学，弱项继续补。</p>
        <p>贯通：做一次考点诊断，再在不同日子完成两次达标的 25 题限时短测。</p>
        <p>模考：两套全新整卷各有把握答对八成，各模块七成。没有新卷时，用模块检测和短测代替。</p>
        <p>每天的次序是复习、学习、综合。路线里的练习不会用到模拟卷的题。</p>
      </details>
      ${urgent?'':register}
    </div>`;
    bind(C,el,I);
  }
  function bind(C,el,I){
    const $=id=>el.querySelector('#'+id),again=()=>{const y=scrollY;draw(C,el);scrollTo(0,y);};
    el.querySelectorAll('[data-path]').forEach(b=>b.onclick=()=>{
      if(b.getAttribute('aria-pressed')==='true')return;
      if(b.dataset.path)C.state.settings.path='fast';
      else delete C.state.settings.path;
      C.touchSettings();C.saveState();again();
      el.querySelector('[data-path="'+b.dataset.path+'"]')?.focus({preventScroll:true});
    });
    if($('skip-primers'))$('skip-primers').onclick=()=>{skip(C);again();};
    if(!$('result-form'))return;
    $('result-form').onsubmit=e=>e.preventDefault();
    const x=()=>I.parts[+$('result-part').value-1];
    $('result-part').onchange=()=>{
      $('result-weak').innerHTML=x().p.sections.map(s=>`<label class="done-check"><input type="checkbox" name="weak" value="${s.id}">${s.id} ${C.esc(s.titleZh)}</label>`).join('');
      if(x().waiting)$('result-date').value=x().date;
    };
    $('result-pass').onclick=()=>{
      const k=x().k;
      K.set(C,k,{done:true,retake:null},false);again();scrollTo(0,0);
      C.toast('恭喜！Part '+k+' 已标记通过。');
    };
    $('result-again').onclick=()=>{
      const date=$('result-date').value,k=x().k;
      if(!P.validDay(date)||date>I.today){C.toast('请填写正确的考试日期。');$('result-date').focus();return;}
      const sections=[...el.querySelectorAll('[name=weak]:checked')].map(b=>b.value);
      K.set(C,k,{done:false,exam:'',start:I.today,weeks:6,retake:{date,sections}},false);again();scrollTo(0,0);
      C.toast('已重新安排 Part '+k+'。最早可在 '+P.addDay(date,30)+' 重考。');
    };
  }

  // ---------- Primers ----------
  function primerRows(C){
    return R.PRIMERS.map(id=>{
      const p=G.primers[id],read=reads(C,id);
      return `<a href="#/learn/${id}" data-primer="${id}"><b>${id}</b><span>${C.esc(p.titleZh)}</span><small class="${read?'ok':''}">${read?'已读':R.CORE.includes(id)?'先读':'用到时读'}</small></a>`;
    }).join('');
  }
  function shelf(C){
    return `<details class="card method route-shelf"><summary>零基础入门 · 8 篇短文，及报名与考试指南</summary>
      <div class="route-topics">${primerRows(C)}
        <a href="#/learn/exam"><b>指南</b><span>报名、约考、考试当天和考后手续</span><small></small></a></div></details>`;
  }
  // Background to read before a lesson that takes it for granted.
  function background(C,id){
    const need=(R.NEEDS[id]||[]).filter(n=>!reads(C,n));
    if(!need.length)return '';
    const en=C.state.settings.lang==='en';
    return `<p class="route-need">${en?'Background for this lesson: ':'本节会用到的背景：'}${need.map(n=>
      `<a href="#/learn/${n}">${C.esc(en?G.primers[n].titleEn:G.primers[n].titleZh)}</a>`).join(en?', ':'、')}</p>`;
  }
  function page(C,{crumb,title,links,body,foot,action,lang}){
    const en=lang==='en',jump=en?'Jump to section':'跳到段落';
    return `<div class="lesson reading"><aside class="reading-aside"><div class="reading-tools">
        <select id="reading-jump" aria-label="${jump}"><option value="">${jump}</option>
          ${links.map(([id,v])=>`<option value="${id}">${C.esc(v)}</option>`).join('')}</select>
        <nav aria-label="${jump}">${links.map(([id,v],i)=>`<button type="button" data-reading="${id}"><small>${String(i+1).padStart(2,'0')}</small>${C.esc(v)}</button>`).join('')}</nav>
        ${action}</div></aside>
      <div class="reading-main"><header tabindex="-1" id="reading-top"><div class="crumb">${crumb}</div><h1>${title}</h1></header>
        ${body}${foot}</div></div>`;
  }
  const skippable=(C,id)=>R.CORE.includes(id)&&R.CORE.some(x=>x!==id&&!reads(C,x));
  function skip(C){
    const now=Date.now();
    for(const id of R.CORE)C.state.lessonsDone[id]||=now;
    C.saveState();C.toast('已跳过入门。四篇短文随时可以重读。');
  }
  const picks={};
  function primer(C,el,id){
    const p=G.primers[id],lang=C.state.settings.lang,en=lang==='en',say=(zh,e)=>en?e:zh;
    const both=v=>StudyReader.pair(C,lang,...v),done=reads(C,id);
    const {body,links}=StudyReader.article(C,p,lang),chosen=picks[id]||={};
    const label=say('想一想','Check yourself');
    const quiz=p.check.map((c,i)=>{
      const pick=chosen[i],answered=pick!==undefined;
      return `<div class="self-check" data-check="${i}" data-passage id="check-${i}"><p><b>${i+1}. ${both(c.q)}</b></p>
        <div class="opts" role="group" aria-label="${label} ${i+1}">${c.options.map((o,j)=>`<button type="button" class="opt ${answered?'locked '+(j===c.answer?'right':j===pick?'wrong':'dim'):''}"
          data-self="${j}" ${answered?'disabled':''} aria-pressed="${j===pick}"><span class="L">${'ABC'[j]}</span><span class="ot">${both(o)}</span></button>`).join('')}</div>
        ${answered?`<p class="self-why" role="status"><b>${pick===c.answer?say('答对了。','Correct. '):say('再看看。','Not quite. ')}</b>${both(c.why)}</p>`:''}</div>`;
    }).join('');
    el.innerHTML=page(C,{lang,title:both([p.titleZh,p.titleEn]),
      crumb:`<a href="${home}">${say('学习路线','Learning route')}</a> / <b>${id}</b> ${R.CORE.includes(id)?say('入门','Start here'):say('背景','Background')}`,
      links:[...links,['self-checks',label]],
      action:`<a class="btn" href="#/learn/exam">${say('考试指南','Exam guide')}</a>${C.studyReturnLink?.()||''}`,
      body:`<article class="card md" aria-label="${say('正文','Text')}">${body}</article>
        <section class="card quiz" id="self-checks" tabindex="-1"><h2>${label}</h2>
          <p class="tiny">${say('四道小题只用来自查，不记入成绩。','Four short questions for you only. They are not recorded.')}</p>${quiz}</section>`,
      foot:`<div class="row between reading-end"><div class="row">
        <button class="btn primary" id="finish-primer">${done?say('继续下一步','Next step'):say('读完，继续','Done, continue')}</button>
        ${done?`<button class="btn" id="unread-primer">${C.IC.check} ${say('已读 · 取消','Read · Undo')}</button>`:''}
        ${!done&&skippable(C,id)?`<button class="btn" id="skip-primers">${say('四篇都懂，跳过入门','I know all four. Skip')}</button>`:''}</div>
        <a class="btn sm" href="${home}">${say('学习路线','Learning route')}</a></div>`});
    StudyReader.connect(el);
    el.querySelectorAll('[data-self]').forEach(b=>b.onclick=()=>{
      const i=+b.closest('[data-check]').dataset.check;
      chosen[i]=+b.dataset.self;
      const y=scrollY;
      primer(C,el,id);scrollTo(0,y);
      const why=el.querySelector('[data-check="'+i+'"] .self-why');
      why.tabIndex=-1;why.focus({preventScroll:true});
    });
    el.querySelector('#finish-primer').onclick=()=>{
      if(!reads(C,id)){
        C.state.lessonsDone[id]=Date.now();
        C.logActivity('lessons',1);
      }
      const I=R.build(C);
      // Go straight on to more reading. Anything else starts from the home page.
      C.go(['primer','read'].includes(I.now.type)?describe(C,I.now,I).href:'#/home');
    };
    const pass=el.querySelector('#skip-primers');
    if(pass)pass.onclick=()=>{skip(C);C.go('#/home');};
    const undo=el.querySelector('#unread-primer');
    if(undo)undo.onclick=()=>{
      delete C.state.lessonsDone[id];
      C.markRemoved('lessons',id);C.saveState();
      C.rerender({preserveScroll:true});
    };
  }

  // ---------- Exam guide ----------
  function guide(C,el,params){
    const lang=C.state.settings.lang,en=lang==='en',say=(zh,e)=>en?e:zh;
    const both=v=>StudyReader.pair(C,lang,...v);
    const official=url=>`<a class="source" href="${C.esc(url)}" target="_blank" rel="noopener noreferrer">${say('IIA 官网','IIA website')} ↗</a>`;
    el.innerHTML=page(C,{lang,title:both(['报名与考试指南','Applying for and taking the exam']),
      crumb:`<a href="${home}">${say('学习路线','Learning route')}</a> / <b>${say('考试指南','Exam guide')}</b>`,
      links:G.exam.map(g=>['guide-'+g.id,en?g.title[1]:g.title[0]]),
      action:`<a class="btn" href="#/plan">${say('设定考期','Set exam dates')}</a>${C.studyReturnLink?.()||''}`,
      body:G.exam.map(g=>`<section class="card md exam-guide" id="guide-${g.id}" tabindex="-1"><h2><span>${both(g.title)}</span></h2>
        <ul>${g.items.map((v,i)=>`<li data-passage id="guide-${g.id}-${i}">${both(v)}${v[2]?official(v[2]):''}</li>`).join('')}</ul></section>`).join(''),
      foot:`<div class="row reading-end"><a class="btn" href="${home}">${say('回到学习路线','Back to the route')}</a></div>`});
    StudyReader.connect(el);
    const at=params.get('at');
    if(G.exam.some(g=>g.id===at)){
      C.replaceHash('#/learn/exam');
      requestAnimationFrame(()=>document.getElementById('guide-'+at)?.scrollIntoView({block:'start',behavior:'instant'}));
    }
  }
  return {home,lesson,check,stages,describe,ticks,strip,notice,after,outcome,draw,shelf,background,primer,guide,moved,readIn};
})();
