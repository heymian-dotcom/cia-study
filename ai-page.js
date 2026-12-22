// The AI pages: connect a key, explain a lesson aloud, interview practice, a listening
// set and a weekly diagnosis. They read the study progress and never write to it.
window.StudyAIPage=(()=>{
  'use strict';
  const A=StudyAI,T=StudyTutor,home='#/learn/ai';
  const {wrap,shape,text,field,show}=T;
  const icon=(...a)=>StudyBoard.icon(...a),arrow=()=>StudyBoard.arrow();
  const to=(what,more='')=>home+'?do='+what+more;
  const scenes=()=>window.__CIA_SCENES__||[];
  const flat=s=>StudyLanguage.fold(String(s)).normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,'');
  const fixed=s=>`<span lang="ja" data-script="fixed">${CIA.esc(s)}</span>`;
  const speaker=s=>StudyJapanese.say(s);
  const waiting=s=>`<p class="tutor-wait" role="status">${s}<i></i></p>`;
  const row=(href,ico,title,sub,done)=>`<a class="ai-row" href="${href}"><span class="tile-badge">${icon(done?'check':ico,20)}</span><span><b>${title}</b><small>${sub}</small></span>${arrow()}</a>`;
  let job=null;
  const stop=()=>{job?.abort();job=null;T.stopMic();};
  // Run one request for the page on screen. It ends when the learner leaves.
  async function run(C,el,work,fail){
    stop();
    const c=job=new AbortController(),mark=el.firstElementChild;
    const watch=setInterval(()=>{if(!mark?.isConnected||T.quiet(C))c.abort();},400);
    try{return await work(c.signal);}
    catch(e){if(e.kind!=='stopped'&&mark?.isConnected)fail(e);}
    finally{clearInterval(watch);if(job===c)job=null;}
  }
  const page=(title,lead,body,crumb=true)=>`<div class="ai-page fade-in"><div class="page-head"><div>
      ${crumb?`<div class="crumb"><a href="${home}">AI 老师</a> / <b>${title}</b></div>`:''}<h1>${title}</h1>${lead?`<p>${lead}</p>`:''}</div></div>${body}</div>`;

  // ---------- What to do today ----------
  function lessons(C){
    const log=T.log().explain;
    return Object.entries(C.state.lessonsDone).filter(([id])=>C.TOPIC_MAP[id]).map(([id,at])=>{
      const e=log[id],n=C.TOPIC_MAP[id].lesson.keyPoints.length;
      return {id,at:+at||0,told:e?.at||0,said:e?Object.values(e.marks||{}).filter(m=>m==='said').length:0,n};
    }).sort((a,b)=>b.at-a.at);
  }
  // Best is a lesson read before today, so that telling it is recall.
  function nextLesson(C){
    const all=lessons(C),today=C.todayStr(),fresh=all.filter(t=>!t.told);
    return fresh.find(t=>StudyProgress.day(t.at)<today)||fresh[0]||
      all.filter(t=>t.said<t.n&&StudyProgress.day(t.told)<today).sort((a,b)=>a.told-b.told)[0]||null;
  }
  function week(C){
    const from=StudyProgress.addDay(C.todayStr(),-6),out={from,answers:0,wrong:[],days:new Set()};
    for(const [id,rows] of Object.entries(C.state.journal||{})){
      const q=C.Q_MAP[id];
      if(!q||!T.open(C,id))continue;
      let miss=null;
      for(const r of rows)if(r[1]>=from&&r[2]>=0){
        out.answers++;out.days.add(r[1]);
        if(r[2]!==q.answer)miss=r;
      }
      if(miss)out.wrong.push({id,at:miss[0],choice:miss[2]});
    }
    out.wrong.sort((a,b)=>b.at-a.at);
    return out;
  }
  function today(C){
    if(!T.ready(C))return '';
    const v=T.log(),day=C.todayStr(),t=nextLesson(C),w=week(C),rows=[];
    const told=Object.entries(v.explain).find(([,e])=>StudyProgress.day(e.at)===day);
    if(told)rows.push(row(to('explain','&t='+told[0]),'spark','讲给我听',`今天讲过 ${told[0]}`,true));
    else if(t)rows.push(row(to('explain','&t='+t.id),'spark','讲给我听',`${t.id} ${C.esc(C.TOPIC_MAP[t.id].titleZh)} · 3 分钟`));
    if(A.sound()&&(w.wrong.length||t))rows.push(row(to('listen'),'play','今天的听练',v.heard===day?'今天听过了':'最近的错题和要点 · 约 8 分钟',v.heard===day));
    if(w.answers>=30&&w.wrong.length>=4&&(!v.week||StudyProgress.day(v.week.at)<=StudyProgress.addDay(day,-7)))rows.push(row(to('week'),'chart','这周的诊断',`${w.answers} 次作答，找出一个最该改的习惯`));
    return rows.length?`<section class="card ai-today"><div class="line-title"><h2>AI 老师</h2><a href="${home}">全部 <span aria-hidden="true" class="chev">›</span></a></div>${rows.join('')}</section>`:'';
  }

  // ---------- Connect ----------
  const guide={
    openai:`<ol><li>打开 <a href="https://platform.openai.com/settings/organization/projects" target="_blank" rel="noopener noreferrer">OpenAI 后台 ↗</a>，新建一个专用的 Project，例如 CIA。</li>
      <li>在这个 Project 的 Limits 设每月上限，并打开硬性限制。</li><li>在 <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer">API keys ↗</a> 为这个 Project 建立密钥，复制后贴在上面。</li></ol>`,
    claude:`<ol><li>打开 <a href="https://platform.claude.com/settings/workspaces" target="_blank" rel="noopener noreferrer">Claude 后台 ↗</a>，新建一个专用的 Workspace，设每月上限。</li>
      <li>在 <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener noreferrer">API keys ↗</a> 为这个 Workspace 建立密钥，复制后贴在上面。</li></ol>`
  };
  const uses={openai:'文字、听写和朗读都用它',claude:'文字讲解，并核对 OpenAI 的回答'};
  function connect(C,el){
    const card=h=>{
      const name=A.houses[h].name;
      return `<section class="card ai-key" data-house="${h}"><div class="line-title"><h2>${name}</h2><span class="badge ${A.has(h)?'ok':''}">${A.has(h)?'已接入':'未接入'}</span></div>
        <p class="muted">${uses[h]}</p>
        ${A.has(h)?`<div class="row"><code data-script="fixed">${C.esc(A.mask(h))}</code><button type="button" class="btn sm" data-drop="${h}">移除密钥</button></div>`:
        `<form data-join="${h}"><label for="key-${h}">API 密钥</label><input type="password" id="key-${h}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${h==='openai'?'sk-':'sk-ant-'}">
          <div class="row"><button class="btn primary">接入并测试</button></div></form><p class="ai-error" role="alert" hidden></p>
          <details class="skill-tip"><summary>怎样取得密钥</summary>${guide[h]}</details>`}</section>`;
    };
    el.innerHTML=`${card('openai')}${card('claude')}
      <section class="card ai-notes"><h2>密钥和资料</h2><ul>
        <li>密钥只存在这部设备，不会进入备份、Gist 同步或代码仓库。换设备要再贴一次。从主屏幕图标打开时，和 Safari 分开保存。</li>
        <li>只在你使用 AI 功能时，才会把当前的题目、精讲和你写的内容发给所选的公司。录音只用来转成文字。</li>
        <li>不要输入公司的机密资料或同事的个人资料。对方可能保留内容最多 30 天，用来防止滥用。</li>
        <li>朗读的声音由 AI 合成，不是真人。</li></ul></section>`;
    el.querySelectorAll('[data-join]').forEach(form=>form.onsubmit=async e=>{
      e.preventDefault();
      const h=form.dataset.join,input=form.querySelector('input'),b=form.querySelector('button'),error=form.parentElement.querySelector('.ai-error');
      if(b.disabled)return;
      error.hidden=true;b.disabled=true;b.textContent='正在测试…';
      try{
        await A.connect(h,input.value);
        input.value='';
        C.toast(A.houses[h].name+' 已接入');
        if(form.isConnected)C.rerender({preserveScroll:true});
      }catch(err){
        error.textContent=err.message;error.hidden=false;b.disabled=false;b.textContent='接入并测试';
      }
    });
    el.querySelectorAll('[data-drop]').forEach(b=>b.onclick=()=>{
      A.remove(b.dataset.drop);C.toast('已从这部设备移除密钥。如不再使用，请同时在后台停用。');C.rerender({preserveScroll:true});
    });
  }

  // ---------- The first page ----------
  function hub(C,el){
    const on=A.on(),v=T.log(),p=A.prefs(),w=week(C);
    // How the questions went that were talked through, the next time they were answered.
    const later=v.misses.map(m=>(C.state.journal?.[m.id]||[]).find(r=>r[0]>m.at&&r[1]>m.day)).map((r,i)=>r&&r[2]===C.Q_MAP[v.misses[i].id]?.answer?1:r?0:-1).filter(n=>n>=0);
    const seg=(name,list,now)=>`<div class="seg" role="group">${list.map(([k,label])=>`<button type="button" data-set="${name}" data-value="${k}" class="${k===now?'on':''}" aria-pressed="${k===now}">${label}</button>`).join('')}</div>`;
    el.innerHTML=page('AI 老师',on?'先让你自己想，再指出差在哪里。答案和解析以本站为准。':'接入你自己的 OpenAI 或 Claude 密钥后，就能用下面的功能。',`
      ${on?`<section class="card ai-tools">
        ${row(to('explain'),'spark','讲给我听','用自己的话讲一节，老师逐个要点核对')}
        ${A.sound()?row(to('listen'),'play','听练','错题和要点做成问答录音，通勤时先想再听答案'):''}
        ${row(to('scene'),'stack','审计访谈','AI 扮演被审部门，可用中文或日文，结束后点评')}
        ${row(to('week'),'chart','每周诊断',w.answers>=30?`近 7 天作答 ${w.answers} 次`:`近 7 天作答 ${w.answers} 次，满 30 次可用`)}</section>
      <section class="card ai-set"><h2>怎样帮你</h2>
        <div><h3>答错时先问你的理由</h3>${seg('ask',[[3,'每天 3 题'],[99,'每一题'],[0,'关闭']],p.ask)}
          <p class="muted">先不显示答案，给一个提示，让你再选一次。模块检测和模考不会这样做。</p></div>
        ${A.has('openai')&&A.has('claude')?`<div><h3>主要由谁讲解</h3>${seg('first',[['openai','OpenAI'],['claude','Claude']],p.first)}<p class="muted">另一位可以核对回答。</p></div>`:''}
        ${A.sound()?`<div><h3>朗读用的语言</h3>${seg('voice',[['yue','粤语'],['zh','普通话']],p.voice)}
          <div class="row"><button type="button" class="btn sm" id="ai-try">${icon('play',15)} 试听</button><span class="muted" id="ai-tried" role="status"></span></div></div>`:''}</section>
      ${later.length>=5?`<section class="card"><h2>有没有帮助</h2><p>和老师拆解过的题，隔天以后再做，${later.length} 题答对 ${later.filter(Boolean).length} 题。</p></section>`:''}
      ${v.doubts.length?`<details class="card method"><summary>AI 认为答案可能有疑问的题 · ${v.doubts.length}</summary><p class="muted">AI 也会看错。这些题仍以本站解析为准，可以把题号告诉维护者核对。</p>
        ${v.doubts.map(d=>`<p><b class="mono">${C.esc(d.id)}</b> ${C.esc(d.text)}</p>`).join('')}</details>`:''}`:
      `<section class="card ai-notes"><h2>可以做什么</h2><ul>
        <li><b>答错先想</b>　先说你为什么这样选，老师给一个提示，你再选一次，然后才看解析。</li>
        <li><b>讲给我听</b>　用自己的话讲一节，说话或打字都行。老师逐个要点告诉你讲到了什么、漏了什么。</li>
        <li><b>听练</b>　把最近的错题和要点做成问答录音，通勤时用。</li>
        <li><b>审计访谈</b>　AI 扮演被审部门的人，用中文或日文练习提问和取证。</li>
        <li><b>每周诊断</b>　从一周的错题里找出最该改的一个习惯。</li></ul></section>`}
      <div id="ai-connect"></div>`,false);
    connect(C,el.querySelector('#ai-connect'));
    el.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>{
      A.set({[b.dataset.set]:b.dataset.set==='ask'?+b.dataset.value:b.dataset.value});C.rerender({preserveScroll:true});
    });
    const test=el.querySelector('#ai-try');
    if(test)test.onclick=()=>{
      const say=el.querySelector('#ai-tried');
      prime();test.disabled=true;say.textContent='正在合成…';
      const lang=A.prefs().voice;
      run(C,el,async signal=>{
        const clip=await A.speak(StudyLanguage.text('内部审计要独立、客观，用证据说话。','hk'),{lang,signal});
        say.textContent='';test.disabled=false;
        await play(A.wav(clip.data,clip.rate)).catch(()=>{say.textContent='声音准备好了，请再按一次。';});
      },e=>{say.textContent=e.message;test.disabled=false;});
    };
  }

  // ---------- Explain a lesson ----------
  const told=new Map();
  const MARK={said:['说到了','ok'],partly:['说了一半','amber'],missing:['没提到',''],wrong:['说错了','bad']};
  function pickLesson(C,el){
    const all=lessons(C),next=nextLesson(C);
    el.innerHTML=page('讲给我听','选一节读过的精讲，不看原文，用自己的话讲出来。隔一天再讲，效果最好。',all.length?`<section class="card ai-tools">${
      [next,...all.filter(t=>t.id!==next?.id)].filter(Boolean).slice(0,40).map(t=>row(to('explain','&t='+t.id),'book',`${t.id} ${C.esc(C.TOPIC_MAP[t.id].titleZh)}`,
        t.told?`讲到 ${t.said} / ${t.n} 个要点 · ${StudyProgress.day(t.told).slice(5)}`:t.id===next?.id?'建议今天讲这一节':'还没讲过',t.told&&t.said===t.n)).join('')}</section>`:
      `<section class="card"><p>还没有读过的精讲。先读一节，明天再来讲。</p><a class="btn primary" href="${StudyPathView.home}">去学习路线</a></section>`);
  }
  function explain(C,el,id){
    const t=C.TOPIC_MAP[id];
    if(!t)return pickLesson(C,el);
    if(!told.has(id))told.set(id,{text:'',more:'',result:null,ask:null});
    const s=told.get(id),lang=C.state.settings.lang,en=lang==='en',points=t.lesson.keyPoints;
    const title=en?t.titleEn:t.titleZh;
    const draw=()=>explain(C,el,id);
    const good=s.result&&Object.values(s.result.marks).filter(m=>m==='said').length;
    el.innerHTML=page(`${id} ${C.esc(title)}`,'',s.result?`<section class="card tell-result"><h2>讲到 ${good} / ${points.length} 个要点</h2>
        <ul class="tell-points">${points.map((p,i)=>{
          const m=s.result.marks[i+1],r=s.result.points[i+1]||{},[name,tone]=MARK[m];
          return `<li class="${m}"><div class="row between"><span class="badge ${tone}">${name}</span>${m==='said'?'':`<button type="button" class="btn sm ghost" data-said="${i+1}">我说过这点</button>`}</div>
            <div>${StudyReader.pair(C,lang,p.zh,p.en)}</div>${r.quote?`<p class="tutor-mine" data-script="fixed">${C.esc(r.quote)}</p>`:''}${r.fix&&m!=='said'?`<div class="tutor-say">${show(C,r.fix)}</div>`:''}</li>`;
        }).join('')}</ul></section>
      ${s.ask?`<section class="card tutor"><h2>追问一题</h2><div class="tutor-say">${show(C,s.ask.question)}</div>
        ${s.ask.reply?`<p class="tutor-mine" data-script="fixed">${C.esc(s.more)}</p><div class="tutor-say">${show(C,s.ask.reply)}</div>`:
          s.busy?waiting('老师在听你的补充'):`<label for="tell-more">你的回答</label>${field('tell-more',s.more,'用一两句话补上',3,800)}<div class="row"><button type="button" class="btn primary" id="tell-add">回答</button></div>`}</section>`:''}
      <div class="row ai-end"><a class="btn" href="#/learn/${id}">回看这一节</a><a class="btn primary" href="${StudyPathView.lesson(id)}">做本节 7 题</a><button type="button" class="btn ghost" id="tell-again">再讲一次</button></div>`:
      `<section class="card tutor"><h2>不看精讲，用自己的话讲一遍</h2>
        <p>像跟同事说明那样，讲两三分钟：这一节讲什么，为什么重要，遇到实际情况怎样判断，哪里容易弄错。</p>
        ${s.busy?`<p class="tutor-mine" data-script="fixed">${C.esc(s.text)}</p>${waiting('老师在逐个要点核对')}<div class="row"><button type="button" class="btn ghost" id="tell-stop">停止</button></div>`:
        `<label for="tell-text">你的讲解</label>${field('tell-text',s.text,T.canHear()?'按右下角的麦克风说话，或直接打字。转成文字后可以修改。':'想到什么就写什么，不用排版。',9,5000)}
        <div class="row"><button type="button" class="btn primary" id="tell-done">讲完了，请老师核对</button></div>`}</section>`);
    const $=q=>el.querySelector(q);
    const store=()=>T.note(v=>{v.explain[id]={at:Date.now(),marks:s.result.marks};});
    if($('#tell-text'))$('#tell-text').oninput=e=>{s.text=e.target.value;};
    if($('#tell-more'))$('#tell-more').oninput=e=>{s.more=e.target.value;};
    const material=()=>({lesson:id+' '+t.titleZh+' / '+t.titleEn,points:points.map((p,i)=>({n:i+1,point:en?p.en:p.zh})),text:en?t.lesson.contentEn:t.lesson.content});
    if($('#tell-stop'))$('#tell-stop').onclick=stop;
    if($('#tell-done'))$('#tell-done').onclick=async()=>{
      if(flat(s.text).length<20){C.toast('再多讲几句，老师才能核对。');return;}
      s.busy=true;const said=s.text;
      const kinds=Object.keys(MARK);
      draw();
      await run(C,el,async signal=>{
        const {data}=await A.ask({level:'deep',signal,system:T.rules(C)+`
Task: the learner explained a lesson from memory. Compare it with every numbered point in "points", one by one. For each point give:
- "quote": the learner's own words that show it, copied exactly and at most 40 characters, or an empty string;
- "fix": for a point that is partly said, missing or wrong, one short sentence with what is lacking; otherwise an empty string;
- "mark": "said" if the idea is there in any wording, "partly" if an essential condition is lacking, "missing" if it does not appear, "wrong" if they said something that contradicts it. A list of keywords without the idea is "partly" at most.
Be fair: accept everyday words, Cantonese, English terms and slips of speech recognition.
Then choose the weakest important point and write one follow-up question about a concrete situation that lets the learner find it. Do not give the answer in the question. "about" is the number of that point.`,
          turns:[{role:'user',text:wrap('material',material())+'\n'+wrap('learner',said)}],
          ...shape({points:{type:'array',items:{type:'object',properties:{n:{type:'integer'},quote:text,fix:text,mark:{type:'string',enum:kinds}},required:['n','quote','fix','mark'],additionalProperties:false}},
            question:text,about:{type:'integer'}},'explanation'),
          check:d=>Array.isArray(d.points)&&points.every((_,i)=>d.points.filter(p=>p.n===i+1&&kinds.includes(p.mark)).length===1)});
        const all=flat(said);
        s.result={marks:{},points:{}};
        for(const p of data.points.filter(p=>p.n>=1&&p.n<=points.length)){
          // A quote must really stand in the explanation. Without one a point is not fully said.
          const real=p.quote&&flat(p.quote).length>1&&all.includes(flat(p.quote));
          s.result.points[p.n]={quote:real?p.quote:'',fix:p.fix};
          s.result.marks[p.n]=p.mark==='said'&&!real?'partly':p.mark;
        }
        s.ask=data.question?.trim()&&Object.values(s.result.marks).some(m=>m!=='said')?{question:data.question.trim(),n:data.about}:null;
        store();
      },e=>C.toast(e.message));
      s.busy=false;
      if(document.body.contains(el)&&C.getHash().includes('t='+id))draw();
    };
    el.querySelectorAll('[data-said]').forEach(b=>b.onclick=()=>{s.result.marks[b.dataset.said]='said';store();draw();});
    if($('#tell-add'))$('#tell-add').onclick=async()=>{
      if(flat(s.more).length<4){C.toast('先写一两句你的回答。');return;}
      s.busy=true;draw();
      await run(C,el,async signal=>{
        const {data}=await A.ask({signal,system:T.rules(C)+`
Task: you asked the learner a follow-up question about point ${s.ask.n} and they answered. In at most three short sentences say what in the answer is right, and add what is still lacking. "solid" is true if the point is now clear.`,
          turns:[{role:'user',text:wrap('material',material())+'\n'+wrap('question',s.ask.question)+'\n'+wrap('learner',s.more)}],
          ...shape({reply:text,solid:{type:'boolean'}},'reply'),check:d=>typeof d.reply==='string'&&d.reply.trim().length>3});
        s.ask.reply=data.reply.trim();
        if(data.solid&&s.result.marks[s.ask.n]&&s.result.marks[s.ask.n]!=='said'){s.result.marks[s.ask.n]='said';store();}
      },e=>C.toast(e.message));
      s.busy=false;
      if(C.getHash().includes('t='+id))draw();
    };
    if($('#tell-again'))$('#tell-again').onclick=()=>{told.delete(id);draw();window.scrollTo({top:0,behavior:'instant'});};
  }

  // ---------- Interview practice ----------
  const TURNS=8;
  let talk=null;
  function pickScene(C,el){
    // Choosing from the list starts anew once an interview has been marked.
    if(talk?.result)talk=null;
    const done=T.log().scenes;
    el.innerHTML=page('审计访谈','你是内部审计师，AI 扮演被审部门的人。对方不会主动说出全部事实，要靠你问出来。最多问 8 次，之后逐项点评。',
      `<section class="card ai-tools">${scenes().map(s=>{
        const last=done.filter(d=>d.id===s.id).at(-1);
        return row(to('scene','&s='+s.id),'stack',C.esc(s.title.zh),`${s.topic} · ${C.esc(s.role.zh)}${last?` · 上次 ${last.yes} / ${s.checks.length}`:''}`,last?.yes===s.checks.length);
      }).join('')}</section>`);
  }
  function scene(C,el,id){
    const s=scenes().find(x=>x.id===id);
    if(!s)return pickScene(C,el);
    if(talk?.id!==id)talk={id,lang:StudyJapanese.on(C)?talk?.lang||'zh':'zh',turns:[],draft:'',told:new Set(),result:null};
    const t=talk,jp=t.lang==='ja',draw=()=>scene(C,el,id),asked=t.turns.filter(m=>m.role==='user').length;
    const line=m=>m.role==='user'?`<p class="tutor-mine" data-script="fixed">${C.esc(m.text)}</p>`:
      `<div class="tutor-say">${jp?`<p>${fixed(m.text)} ${speaker(m.text)}</p><details class="skill-tip"><summary>假名和中文</summary>${m.kana?`<p>${fixed(m.kana)}</p>`:''}<p>${C.esc(m.zh||'')}</p></details>`:`<p>${C.esc(m.text)}</p>`}</div>`;
    const started=t.turns.length>0;
    const opening=()=>({role:'assistant',text:jp?s.opening.ja:s.opening.zh,zh:s.opening.zh,kana:''});
    const r=t.result,labels={yes:['做到了','ok'],partly:['做到一半','amber'],no:['没有做到','']};
    el.innerHTML=page(C.esc(s.title.zh),'',`<section class="card scene-info"><p><b>对方</b>　${C.esc(s.role.zh)}${jp?` · ${fixed(s.role.ja)}`:''}</p><p>${C.esc(s.setting.zh)}</p>
        <p><b>你的目标</b>　${C.esc(s.goal.zh)}</p>
        ${started?'':`${StudyJapanese.on(C)?`<div class="seg" role="group" aria-label="访谈语言"><button type="button" data-scene-lang="zh" class="${jp?'':'on'}" aria-pressed="${!jp}">中文</button><button type="button" data-scene-lang="ja" class="${jp?'on':''}" aria-pressed="${jp}">日文</button></div>`:''}
          <div class="row"><button type="button" class="btn primary" id="scene-start">开始访谈</button></div>`}
        ${jp&&!r?`<details class="skill-tip"><summary>可以这样说</summary><ul class="scene-phrases">${s.phrases.map(p=>`<li>${fixed(p.ja)} ${speaker(p.ja)}<small>${fixed(p.kana)}</small><small>${C.esc(p.zh)}</small></li>`).join('')}</ul></details>`:''}</section>
      ${started?`<section class="card tutor scene-log"><div id="scene-lines">${t.turns.map(line).join('')}${t.busy?waiting(t.busy):''}</div>
        ${r||t.busy?'':asked<TURNS?`<label for="scene-text">你说（还可以问 ${TURNS-asked} 次）</label>${field('scene-text',t.draft,jp?'用日文问。说不出来时，中文也可以。':'问一个具体的问题',2,600)}
          <div class="row"><button type="button" class="btn primary" id="scene-send">说出来</button><button type="button" class="btn ghost" id="scene-end">${asked<3?'结束访谈':'结束，看点评'}</button></div>`:
          `<div class="row"><button type="button" class="btn primary" id="scene-end">看点评</button></div>`}</section>`:''}
      ${r?`<section class="card tell-result"><h2>做到 ${r.checks.filter(c=>c.mark==='yes').length} / ${s.checks.length} 项</h2>
        <ul class="tell-points">${s.checks.map(c=>{
          const x=r.checks.find(v=>v.id===c.id),[name,tone]=labels[x.mark];
          return `<li class="${x.mark}"><span class="badge ${tone}">${name}</span><div>${C.esc(c.zh)}</div>${x.quote?`<p class="tutor-mine" data-script="fixed">${C.esc(x.quote)}</p>`:''}
            ${x.mark==='yes'?'':`<div class="tutor-say">${show(C,x.note)}</div><p class="muted">${C.esc(c.why)}</p>`}</li>`;
        }).join('')}</ul></section>
        ${s.hidden.some((_,i)=>!t.told.has(i+1))?`<section class="card"><h2>对方没有说出来的事</h2><ul class="tips">${s.hidden.map((h,i)=>t.told.has(i+1)?'':`<li>${C.esc(h.fact)}<br><span class="muted">${C.esc(h.reveal.replaceAll('学员','你'))}</span></li>`).join('')}</ul></section>`:''}
        ${r.better?`<section class="card"><h2>${jp?'这一句可以说得更自然':'这一句可以问得更好'}</h2>${r.line?`<p class="tutor-mine" data-script="fixed">${C.esc(r.line)}</p>`:''}
          <div class="tutor-say">${jp?`<p>${fixed(r.better)} ${speaker(r.better)}</p>`:`<p>${C.esc(r.better)}</p>`}${show(C,r.why)}</div></section>`:''}
        <div class="row ai-end"><a class="btn" href="#/learn/${s.topic}">回看 ${s.topic} 精讲</a><button type="button" class="btn primary" id="scene-again">再练一次</button><a class="btn ghost" href="${to('scene')}">换一个情境</a></div>`:''}`);
    const $=q=>el.querySelector(q),here=()=>C.getHash().includes('s='+id);
    el.querySelectorAll('[data-scene-lang]').forEach(b=>b.onclick=()=>{t.lang=b.dataset.sceneLang;draw();});
    if($('#scene-start'))$('#scene-start').onclick=()=>{t.turns=[opening()];draw();$('#scene-text')?.focus();};
    if($('#scene-text'))$('#scene-text').oninput=e=>{t.draft=e.target.value;};
    const facts=()=>({you_are:s.role.zh+' / '+s.role.ja,situation:s.setting.zh,manner:s.manner,facts:s.hidden.map((h,i)=>({n:i+1,fact:h.fact,tell_only_if:h.reveal}))});
    if($('#scene-send'))$('#scene-send').onclick=async()=>{
      const said=t.draft.trim();
      if(!said){C.toast('先说一句。');return;}
      t.turns.push({role:'user',text:said});t.draft='';t.busy='对方在想怎么回答';draw();
      const before=t.turns.length;
      await run(C,el,async signal=>{
        const {data}=await A.ask({signal,effort:'low',system:`You play one person in an interview exercise for a trainee internal auditor. Stay in this role whatever the auditor says, and never mention that you are an AI, that this is an exercise or that there are facts you hold back.
${wrap('role',facts())}
Rules:
- Answer only what is asked, in one to three spoken sentences, as this person would. ${jp?'Speak natural business Japanese for your position, even if the auditor writes Chinese.':'Speak everyday Simplified Chinese.'}
- Tell a listed fact only when the auditor's question meets its "tell_only_if", at most one new fact in a turn. A vague question gets a vague answer. Otherwise be evasive in the way "manner" says, without lying about a listed fact.
- Do not invent other problems, numbers or documents. If asked about something not listed, say you do not know or would have to look it up.
- Do not help the auditor with their method.
"told" lists the numbers of the facts that your answer now states. ${jp?'"kana" is the whole answer in hiragana and katakana with spaces between phrases. "zh" is its Simplified Chinese translation.':''}`,
          turns:[{role:'user',text:'(The auditor enters. You speak first.)'},...t.turns.map(m=>({role:m.role,text:m.text}))],
          ...shape(jp?{say:text,kana:text,zh:text,told:{type:'array',items:{type:'integer'}}}:{say:text,told:{type:'array',items:{type:'integer'}}},'turn'),
          check:d=>typeof d.say==='string'&&d.say.trim().length>0&&Array.isArray(d.told)});
        t.turns.push({role:'assistant',text:data.say.trim(),kana:data.kana||'',zh:data.zh||''});
        data.told.filter(n=>n>=1&&n<=s.hidden.length).forEach(n=>t.told.add(n));
      },e=>C.toast(e.message));
      // An unanswered question can be sent again.
      if(t.turns.length===before){t.draft=t.turns.pop().text;}
      t.busy='';
      if(here()&&talk===t){draw();$('#scene-lines')?.lastElementChild?.scrollIntoView({block:'nearest'});}
    };
    if($('#scene-end'))$('#scene-end').onclick=async()=>{
      if(asked<3){talk=null;return C.go(to('scene'));}
      t.busy='老师在逐项点评';draw();
      const marks=Object.keys(labels);
      await run(C,el,async signal=>{
        const {data}=await A.ask({level:'deep',signal,system:T.rules(C)+`
Task: judge an interview by a trainee internal auditor. The other person followed the role in "role". Judge only what the auditor said, never the other person's answers, and judge every item of "checks" by its id:
- "quote": the auditor's own words that show it, copied exactly, or an empty string;
- "note": if it was not fully done, one short sentence on what to ask or do; otherwise an empty string;
- "mark": "yes", "partly" or "no".
Then pick the auditor's one line that would gain most from a change: "line" is that line copied exactly, "better" is a better version ${jp?'in natural business Japanese for an internal auditor, without any tags,':'in Simplified Chinese,'} and "why" is one short sentence in Chinese${jp?' about the Japanese or the question. Do not mix the judgement of the Japanese into "checks"':''}.`,
          turns:[{role:'user',text:wrap('material',{role:facts(),goal:s.goal.zh,checks:s.checks.map(c=>({id:c.id,item:c.zh,why:c.why}))})+'\n'+wrap('interview',t.turns.map(m=>({[m.role==='user'?'auditor':'other']:m.text})))}],
          ...shape({checks:{type:'array',items:{type:'object',properties:{id:{type:'string',enum:s.checks.map(c=>c.id)},quote:text,note:text,mark:{type:'string',enum:marks}},required:['id','quote','note','mark'],additionalProperties:false}},line:text,better:text,why:text},'review'),
          check:d=>Array.isArray(d.checks)&&s.checks.every(c=>d.checks.filter(x=>x.id===c.id&&marks.includes(x.mark)).length===1)});
        const all=flat(t.turns.filter(m=>m.role==='user').map(m=>m.text).join(' '));
        const real=q=>q&&flat(q).length>1&&all.includes(flat(q));
        data.checks=data.checks.map(c=>({...c,quote:real(c.quote)?c.quote:'',mark:c.mark==='yes'&&!real(c.quote)?'partly':c.mark}));
        if(!real(data.line))data.line='';
        t.result=data;
        T.note(v=>{v.scenes.push({id,at:Date.now(),lang:t.lang,yes:data.checks.filter(c=>c.mark==='yes').length});});
      },e=>C.toast(e.message));
      t.busy='';
      if(here()&&talk===t)draw();
    };
    if($('#scene-again'))$('#scene-again').onclick=()=>{talk={id,lang:t.lang,turns:[],draft:'',told:new Set(),result:null};draw();window.scrollTo({top:0,behavior:'instant'});};
  }

  // ---------- The week ----------
  let thinking=false;
  function weekly(C,el){
    const w=week(C),v=T.log().week,draw=()=>weekly(C,el);
    const items=v?(v.items||[]).filter(id=>C.Q_MAP[id]):[],old=v&&StudyProgress.day(v.at)<=StudyProgress.addDay(C.todayStr(),-7);
    el.innerHTML=page('每周诊断','程序数题，AI 只负责找出错题之间的共同点。每周改一件事。',`
      <section class="card"><div class="signals"><div>近 7 天作答<b>${w.answers}</b><small>${w.days.size} 天有学习</small></div><div>答错的题<b>${w.wrong.length}</b><small>按题计算</small></div></div>
        ${thinking?waiting('老师在比较你的错题'):w.answers<30?'<p class="muted">满 30 次作答再看，结论才可靠。</p>':w.wrong.length<4?'<p class="muted">这周答错的题太少，看不出规律。继续按路线学习就好。</p>':
          `<div class="row"><button type="button" class="btn ${v&&!old?'':'primary'}" id="week-go">${v&&!old?'重新诊断':'开始诊断'}</button></div>`}</section>
      ${v&&!thinking?`<section class="card week-result"><small class="muted">${StudyProgress.day(v.at)} · 根据 ${v.wrong} 道错题</small><h2>错题的共同点</h2><div class="tutor-say">${show(C,v.pattern)}</div>
        <h2>这周只改一件事</h2><div class="tutor-say">${show(C,v.change)}</div>
        <h3>依据的题</h3><ul class="week-items">${items.map(id=>{const q=C.Q_MAP[id];return `<li><b class="mono">${id}</b> ${C.esc(C.state.settings.lang==='en'?q.conceptEn:q.concept)} <a href="#/learn/${q.topicId}">${q.topicId}</a></li>`;}).join('')}</ul>
        <div class="row"><button type="button" class="btn primary" id="week-set">做 7 题针对练习</button></div></section>`:''}`);
    const $=q=>el.querySelector(q);
    if($('#week-go'))$('#week-go').onclick=async()=>{
      thinking=true;draw();
      const said=new Map(T.log().misses.map(m=>[m.id,m]));
      const rows=w.wrong.slice(0,30).map(({id,choice})=>{
        const q=C.Q_MAP[id],m=said.get(id),r=m?.reason>=0?m.reason:C.state.qStats[id]?.reason;
        return {id,topic:q.topicId+' '+C.TOPIC_MAP[q.topicId].titleZh,question:q.stemZh,chose:q.options[choice].zh,right:q.options[q.answer].zh,why_wrong:q.whyWrongZh[choice],
          rule:C.OBJECTIVES[q.objectiveId]?.tip||'',cause_marked:StudyCoach.reasons[r]?.[0]||'',reason_given:m?.why||''};
      });
      await run(C,el,async signal=>{
        const {data}=await A.ask({level:'deep',signal,system:T.rules(C)+`
Task: these are the questions the learner got wrong this week, with their reasons where they gave them. Find the ONE habit of thinking that explains the most of them, for example mixing up who decides and who advises, or testing in the wrong direction. It must be a habit, not a topic list.
- "pattern": two or three short sentences that name the habit and show it in the learner's own choices.
- "change": one concrete thing to do on every question this week, in one sentence.
- "items": the ids that really show this habit, three to eight of them. Do not stretch it.
If there is no common habit, say so in "pattern", give the two most frequent separate causes, and list their ids.`,
          turns:[{role:'user',text:wrap('material',rows)}],
          ...shape({pattern:text,change:text,items:{type:'array',items:{type:'string',enum:rows.map(r=>r.id)}}},'week'),
          check:d=>typeof d.pattern==='string'&&d.pattern.trim()&&d.change?.trim()&&Array.isArray(d.items)&&d.items.some(id=>rows.some(r=>r.id===id))?true:false});
        T.note(v=>{v.week={at:Date.now(),wrong:rows.length,pattern:data.pattern.trim(),change:data.change.trim(),items:[...new Set(data.items)].filter(id=>rows.some(r=>r.id===id)).slice(0,8)};});
      },e=>C.toast(e.message));
      thinking=false;
      if(C.getHash().includes('do=week'))draw();
    };
    if($('#week-set'))$('#week-set').onclick=()=>{
      // New questions on the same decisions first; a sealed paper is never a source.
      const groups=[...new Set(items.map(id=>C.Q_MAP[id].decisionId))],seen=q=>!!(C.state.exposed[q]||C.state.qStats[q]?.attempts);
      const pools=groups.map(d=>C.shuffle(C.DECISIONS[d].base).sort((a,b)=>seen(a)-seen(b))),ids=[];
      for(let i=0;ids.length<7&&pools.some(p=>p[i]);i++)for(const p of pools)if(p[i]&&ids.length<7&&!ids.includes(p[i]))ids.push(p[i]);
      if(!ids.length)return;
      C.go('#/practice');
      C.startPractice(ids,'本周针对练习');
    };
  }

  // ---------- Listening ----------
  let audio=null;
  const silent=()=>URL.createObjectURL(A.wav(new Int16Array(2400),24000));
  // iOS lets a sound start later only on an element that already played in a tap.
  function prime(){
    audio||=new Audio();
    if(!audio.src){audio.src=silent();audio.play().catch(()=>{});}
  }
  function play(blob){
    audio||=new Audio();
    if(audio.src.startsWith('blob:'))URL.revokeObjectURL(audio.src);
    audio.src=URL.createObjectURL(blob);
    return audio.play();
  }
  // The recordings are large, so they live in a database of their own.
  const DB='cia-ai-audio';
  function db(work){
    return new Promise((done,fail)=>{
      const r=indexedDB.open(DB,1);
      r.onupgradeneeded=()=>r.result.createObjectStore('sets',{keyPath:'id'});
      r.onerror=()=>fail(r.error);
      r.onsuccess=()=>{
        const base=r.result,t=base.transaction('sets','readwrite'),q=work(t.objectStore('sets'));
        t.oncomplete=()=>{base.close();done(q?.result);};
        t.onerror=t.onabort=()=>{base.close();fail(t.error);};
      };
    });
  }
  const sets=()=>db(s=>s.getAll()).then(v=>(v||[]).sort((a,b)=>b.id-a.id)).catch(()=>[]);
  const alike=(a,b)=>{
    const pairs=s=>{const m=new Map();for(let i=0;i<s.length-1;i++){const k=s.slice(i,i+2);m.set(k,(m.get(k)||0)+1);}return m;};
    const x=flat(a),y=flat(b);
    if(x.length<2||y.length<2)return x===y?1:0;
    const p=pairs(x),q=pairs(y);
    let same=0;
    for(const [k,n] of p)same+=Math.min(n,q.get(k)||0);
    return 2*same/(x.length+y.length-2);
  };
  // What to listen to: recent misses, then the points of the latest lesson.
  function source(C){
    const en=C.state.settings.lang==='en',seen=new Set(),out=[];
    const recent=Object.entries(C.state.qStats).filter(([id,s])=>C.Q_MAP[id]&&T.open(C,id)&&s.lastAt&&(s.lastCorrect===false||s.uncertain)).sort((a,b)=>b[1].lastAt-a[1].lastAt);
    for(const [id] of recent){
      const q=C.Q_MAP[id];
      if(seen.has(q.decisionId)||out.length>=5)continue;
      seen.add(q.decisionId);
      const i=q.answer;
      out.push({id,situation:en?q.stemEn:q.stemZh,answer:en?q.options[i].en:q.options[i].zh,because:en?q.whyWrongEn[i]:q.whyWrongZh[i],rule:en?C.OBJECTIVES[q.objectiveId]?.tipEn:C.OBJECTIVES[q.objectiveId]?.tip});
    }
    const t=nextLesson(C)||lessons(C)[0];
    if(t)C.TOPIC_MAP[t.id].lesson.keyPoints.forEach((p,i)=>{if(out.length<10)out.push({id:t.id+' · '+(i+1),lesson:C.TOPIC_MAP[t.id].titleZh,point:en?p.en:p.zh});});
    return {items:out,topic:t?.id||(recent[0]&&C.Q_MAP[recent[0][0]].topicId)||''};
  }
  let making=null;
  async function make(C,el,draw){
    const {items,topic}=source(C),en=C.state.settings.lang==='en',lang=en?'en':A.prefs().voice;
    making={text:'正在写问答稿'};draw();
    await run(C,el,async signal=>{
      const {data}=await A.ask({level:'deep',signal,system:T.rules(C).replace(/- Put every Japanese word.*\n/,'- Do not use Japanese.\n')+`
Task: turn each item of the material into one spoken question and answer for listening on a train. Keep the order and use each id once.
- "ask": one open question that is clear by ear without seeing options, with the needed facts of the situation, at most 70 Chinese characters or 45 English words.
- "answer": the answer and the one reason that decides, at most 80 Chinese characters or 50 English words.
Use only what the item says. Write numbers and abbreviations so that they can be read aloud. No brackets, no lists.`,
        turns:[{role:'user',text:wrap('material',items)}],
        ...shape({lines:{type:'array',items:{type:'object',properties:{ask:text,answer:text,id:{type:'string',enum:items.map(i=>i.id)}},required:['ask','answer','id'],additionalProperties:false}}},'script'),
        check:d=>Array.isArray(d.lines)&&d.lines.length>=Math.min(3,items.length)&&d.lines.every(l=>l.ask?.trim()&&l.answer?.trim()&&items.some(i=>i.id===l.id))});
      const spoken=s=>lang==='yue'?StudyLanguage.text(s,'hk'):s;
      const lines=data.lines.slice(0,12).map(l=>({ask:l.ask.trim(),answer:l.answer.trim(),id:l.id,parts:[[spoken(l.ask.trim()),lang],[spoken(l.answer.trim()),lang]],gap:7}));
      if(StudyJapanese.on(C)&&!en)for(const e of T.words(C,topic).slice(0,3))
        lines.push({ask:`${e.zh}，日文怎么说？`,answer:e.ja,kana:e.kana,id:topic,ja:true,parts:[[spoken(`${e.zh}，日文怎麼說？`),lang],[e.ja,'ja']],gap:4,twice:true});
      const jobs=lines.flatMap(l=>l.parts.map((p,i)=>({l,i,p})));
      let done=0,dropped=0;
      making.text=`正在录音 0 / ${jobs.length}`;draw();
      // Two tries for a faithful reading. A line that is read differently is left out.
      async function one({l,i,p:[words,tongue]}){
        for(let n=0;n<2;n++){
          const clip=await A.speak(words,{lang:tongue,signal});
          if(alike(words,clip.said)>=(tongue==='ja'?.5:.7)){(l.clips||=[])[i]=clip;break;}
        }
        done++;
        if(making){making.text=`正在录音 ${done} / ${jobs.length}`;const n=el.querySelector('#listen-state');if(n)n.firstChild.data=making.text;}
      }
      const queue=[...jobs];
      await Promise.all([1,2,3].map(async()=>{while(queue.length)await one(queue.shift());}));
      const good=lines.filter(l=>l.clips?.[0]&&l.clips[1]);
      dropped=lines.length-good.length;
      if(!good.length)throw new Error('录音和文字对不上，没有保存。请稍后再试。');
      const rate=good[0].clips[0].rate,quietFor=s=>new Int16Array(Math.round(rate*s)),parts=[],script=[];
      let at=0;
      const add=x=>{parts.push(x);at+=x.length;};
      for(const l of good){
        const start=at/rate;
        add(l.clips[0].data);add(quietFor(l.gap));add(l.clips[1].data);
        if(l.twice){add(quietFor(1));add(l.clips[1].data);}
        add(quietFor(1.6));
        script.push({ask:l.ask,answer:l.answer,kana:l.kana||'',ja:!!l.ja,id:l.id,start});
      }
      const all=new Int16Array(at);
      let k=0;
      for(const x of parts){all.set(x,k);k+=x.length;}
      const set={id:Date.now(),day:C.todayStr(),seconds:Math.round(at/rate),lines:script,dropped,audio:A.wav(all,rate)};
      await db(s=>s.put(set)).catch(()=>{throw new Error('这部设备的储存空间不足，未能保存录音。');});
      // Keep the latest three.
      for(const old of (await sets()).slice(3))await db(s=>s.delete(old.id)).catch(()=>{});
      navigator.storage?.persist?.().catch(()=>{});
    },e=>C.toast(e.message));
    making=null;
    if(C.getHash().includes('do=listen'))draw();
  }
  async function listening(C,el){
    if(!A.sound()){el.innerHTML=page('听练','',`<section class="card"><p>朗读需要 OpenAI 密钥。</p><a class="btn primary" href="${home}">去接入</a></section>`);return;}
    const draw=()=>listening(C,el),all=making?[]:await sets();
    if(!C.getHash().includes('do=listen'))return;
    const now=all[0],{items}=source(C),time=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
    el.innerHTML=page('听练','先听问题，停顿时自己在心里回答，再听答案。内容来自你最近的错题和读过的精讲。',`
      <section class="card">${making?`<p class="tutor-wait" id="listen-state" role="status">${making.text}<i></i></p><p class="muted">需要一两分钟，请留在这一页。</p>`:
        items.length<3?'<p>先读一节精讲或做几道题，才有内容可以听。</p>':
        `<div class="row"><button type="button" class="btn ${now?.day===C.todayStr()?'':'primary'}" id="listen-make">${now?'做一份新的':'做今天的录音'}</button></div><p class="muted">做好后存在这部设备，没有网络也能听。声音由 AI 合成，不是真人。</p>`}</section>
      ${now?`<section class="card listen-set"><div class="line-title"><h2>${now.day}</h2><span class="muted">${time(now.seconds)}</span></div>
        <audio controls preload="metadata" id="listen-audio"></audio>
        <div class="seg" role="group" aria-label="速度">${[[.9,'慢'],[1,'标准'],[1.2,'快']].map(([v,n])=>`<button type="button" data-speed="${v}" class="${v===1?'on':''}" aria-pressed="${v===1}">${n}</button>`).join('')}</div>
        <ol class="listen-lines">${now.lines.map(l=>`<li><button type="button" class="btn sm ghost" data-from="${l.start}">${time(l.start)}</button><div><b>${C.esc(l.ask)}</b><p>${l.ja?fixed(l.answer)+(l.kana?` <small>${fixed(l.kana)}</small>`:''):C.esc(l.answer)}</p><small class="mono">${C.esc(l.id)}</small></div></li>`).join('')}</ol>
        ${now.dropped?`<p class="muted">有 ${now.dropped} 句读得和文字不同，已经略去。</p>`:''}
        ${all.length>1?`<p class="muted">${all.slice(1).map(s=>`<button type="button" class="btn sm" data-set-id="${s.id}">${s.day.slice(5)} 的录音</button>`).join(' ')}</p>`:''}</section>`:''}`);
    const $=q=>el.querySelector(q);
    if($('#listen-make'))$('#listen-make').onclick=()=>make(C,el,draw);
    const player=$('#listen-audio');
    if(!player)return;
    const load=s=>{if(player.dataset.url)URL.revokeObjectURL(player.dataset.url);player.src=player.dataset.url=URL.createObjectURL(s.audio);};
    load(now);
    player.onplay=()=>{
      try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch{}
      if(navigator.mediaSession&&window.MediaMetadata)navigator.mediaSession.metadata=new MediaMetadata({title:'CIA 听练 '+now.day,artist:'CIA 备考通',artwork:[{src:'./icon-512.png',sizes:'512x512',type:'image/png'}]});
      T.note(v=>{v.heard=C.todayStr();});
    };
    el.querySelectorAll('[data-speed]').forEach(b=>b.onclick=()=>{
      player.playbackRate=player.defaultPlaybackRate=+b.dataset.speed;
      el.querySelectorAll('[data-speed]').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b);});
    });
    el.querySelectorAll('[data-from]').forEach(b=>b.onclick=()=>{player.currentTime=+b.dataset.from;player.play().catch(()=>{});});
    el.querySelectorAll('[data-set-id]').forEach(b=>b.onclick=()=>{const s=all.find(x=>x.id===+b.dataset.setId);if(s){load(s);player.play().catch(()=>{});}});
  }

  function render(C,el,params){
    const what=params.get('do');
    if(!making)stop();
    if(!what||!A.on()||!['explain','scene','week','listen'].includes(what))return hub(C,el);
    if(what==='explain')return explain(C,el,params.get('t'));
    if(what==='scene')return scene(C,el,params.get('s'));
    if(what==='week')return weekly(C,el);
    listening(C,el);
  }
  function forget(){
    told.clear();talk=null;stop();
    try{indexedDB.deleteDatabase(DB);}catch{}
  }
  return {render,today,home,forget,lessons,nextLesson,week,alike,source};
})();
