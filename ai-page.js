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
  let job=null,problem=null,route='';
  const stop=()=>{job?.abort();job=null;T.stopMic();};
  // Run one request for the page at this address. A redraw of the same page, for a new
  // language or a progress line, does not end it; leaving the page or a paper does.
  // The controller is closed at the end, so nothing of the job can go on by itself.
  async function run(C,work){
    stop();problem=null;
    const at=C.getHash(),c=job=new AbortController(),same=()=>C.getHash()===at,here=()=>same()&&!T.quiet(C);
    const watch=setInterval(()=>{if(!here())c.abort();},300);
    try{await work(c.signal);return true;}
    catch(e){
      if(same()&&T.quiet(C))problem={at,text:new A.AIError('exam').message};
      else if(e.kind!=='stopped'&&same())problem={at,text:e.message,shut:['locked','setup'].includes(e.kind)};
      return false;
    }
    finally{clearInterval(watch);c.abort();if(job===c)job=null;}
  }
  // An answer may come after the lock has closed. Then the login stands here, or is put
  // here, and a password that is half typed stays.
  function shown(C){
    if(A.on())return true;
    if(C.getHash().startsWith(home)&&!document.querySelector('.ai-gate'))C.rerender({preserveScroll:true});
    return false;
  }
  // The reason stays beside the button until the next try.
  // One about the lock is over once the learner has logged in.
  const trouble=C=>problem?.at===C.getHash()&&!(problem.shut&&A.on())?`<p class="ai-error" role="alert">${C.esc(problem.text)}</p>`:'';
  // A quote must really stand in what was said. It may be joined from several places.
  const plain=v=>String(v||'').replace(/<\/?ja>/g,'').trim();
  const stands=(q,all)=>{
    const parts=plain(q).split(/…+|\.{3,}|\n/).map(flat).filter(Boolean);
    return parts.join('').length>1&&parts.every(p=>all.includes(p));
  };
  const land=(el,q)=>{const n=el.querySelector(q);if(n){if(!/^(BUTTON|A|INPUT|TEXTAREA)$/.test(n.tagName))n.tabIndex=-1;n.focus({preventScroll:true});}};
  // A redraw removes the control that had the focus. Go to the first of these that is there.
  const settle=(el,...where)=>{
    const q=where.find(q=>el.querySelector(q));
    if(!q)return;
    if(!document.activeElement||document.activeElement===document.body)land(el,q);
    // What has just arrived must not stand behind the tab bar.
    if(/error|reply/.test(q))el.querySelector(q).scrollIntoView({block:'nearest',behavior:'instant'});
  };
  const page=(title,lead,body,crumb=true)=>`<div class="ai-page fade-in"><div class="page-head"><div>
      ${crumb?`<div class="crumb"><a href="${home}">AI 老师</a> / <b>${title}</b></div>`:''}<h1>${title}</h1>${lead?`<p>${lead}</p>`:''}</div></div>${body}</div>`;

  // ---------- What to do today ----------
  const count=(marks,kind)=>Object.values(marks||{}).filter(m=>m===kind).length;
  function lessons(C){
    const log=T.log().explain;
    return Object.entries(C.state.lessonsDone).filter(([id])=>C.TOPIC_MAP[id]).map(([id,at])=>{
      const e=log[id],n=C.TOPIC_MAP[id].lesson.keyPoints.length;
      return {id,at:+at||0,told:e?.at||0,said:count(e?.marks,'said'),partly:count(e?.marks,'partly'),n};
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
    if(!T.quiet(C)&&(A.lock.state()==='locked'||A.lock.state()==='new'&&A.lock.waiting().length))
      return `<section class="card ai-today"><div class="line-title"><h2>AI 老师</h2></div>${A.lock.state()==='locked'?row(home,'lock','登录后使用','已上锁，要用密码'+(A.lock.info().mode==='password'?'':'和 passkey')):
        row(home,'lock','先设定登录','设好后，只有你能用这部设备上的密钥')}</section>`;
    if(!T.ready(C))return '';
    const v=T.log(),day=C.todayStr(),t=nextLesson(C),w=week(C),rows=[];
    const told=Object.entries(v.explain).find(([,e])=>StudyProgress.day(e.at)===day);
    if(told)rows.push(row(to('explain','&t='+told[0]),'spark','讲给我听',`今天讲过 ${told[0]}`,true));
    else if(t)rows.push(row(to('explain','&t='+t.id),'spark','讲给我听',`${t.id} ${C.esc(C.TOPIC_MAP[t.id].titleZh)} · 3 分钟`));
    if(A.sound()&&(w.wrong.length||t))rows.push(row(to('listen'),'play','今天的听练',v.heard===day?'今天听过了':'最近的错题和要点 · 约 8 分钟',v.heard===day));
    if(StudyAITeam.waiting())rows.push(row(to('fresh'),'spark','弱点新题',`${StudyAITeam.waiting()} 题等你做`));
    if(w.answers>=30&&w.wrong.length>=4&&(!v.week||StudyProgress.day(v.week.at)<=StudyProgress.addDay(day,-7)))rows.push(row(to('week'),'chart','这周的诊断',`${w.answers} 次作答，找出一个最该改的习惯`));
    return rows.length?`<section class="card ai-today"><div class="line-title"><h2>AI 老师</h2><a href="${home}">全部 <span aria-hidden="true" class="chev">›</span></a></div>${rows.join('')}</section>`:'';
  }

  // ---------- Log in ----------
  // "passkey" is one that has been created but not yet tried, "redo" a login that
  // is to be replaced once the old one has been passed.
  let passkey=null,redo=false;
  // No hint for password managers: a password saved beside the passkey would open with
  // the same passcode, and then there is only one lock.
  const field2=(id,label)=>`<label for="${id}">${label}</label><input type="password" id="${id}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="128">`;
  // The same login on another device: its record is brought over as a text.
  const joinForm=()=>redo?'':`<details class="skill-tip" id="gate-other"><summary>已在另一部设备设好？用登录码登录</summary>
        <p>在那部设备打开 AI 老师，到最底“登录和上锁”按“加到另一部设备”，复制登录码，再贴到这里。密码和 passkey 用回同一个。</p>
        <form id="gate-join" autocomplete="off"><label for="gate-code">登录码</label><textarea id="gate-code" rows="3" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="CIA1."></textarea>
        ${field2('gate-join-word','密码')}<div class="row"><button class="btn primary">用 passkey 登录</button></div></form></details>`;
  function gate(){
    const state=A.lock.state(),info=A.lock.info(),kept=A.lock.waiting().map(h=>A.houses[h].name).join('、');
    if(state==='locked')return `<section class="card ai-key ai-gate"><h2>登录</h2>
      ${redo?'<p>先用现在的登录方式确认是你本人，再设新的。</p>':''}
      <form id="gate-in" autocomplete="off">${field2('gate-word','密码')}
        <label class="ai-show"><input type="checkbox" id="gate-show"> 显示密码</label>
        <div class="row"><button class="btn primary">${info.mode==='password'?'登录':'用 passkey 登录'}</button>${redo?'<button type="button" class="btn ghost" id="gate-back">不改了</button>':''}</div></form>
      ${joinForm()}
      <p class="ai-error" role="alert" hidden></p>
      <details class="skill-tip"><summary>忘记密码，或 passkey 不见了</summary>
        <p>没有人能替你解开。重设会删除这部设备上的密钥和登录设定，之后要在后台建立一条新密钥再贴一次，旧的那条记得停用。学习进度、笔记和 AI 的记录都会保留。</p>
        <div class="row"><button type="button" class="btn sm" id="gate-drop">重设登录</button></div></details></section>`;
    if(passkey)return `<section class="card ai-key ai-gate"><h2>再登录一次作确认</h2>
      <p>passkey 已经建立。现在用它登录一次，确认能解开，然后才会加密保存。</p>
      <div class="row"><button type="button" class="btn primary" id="gate-try">用 passkey 确认</button><button type="button" class="btn ghost" id="gate-over">重来</button></div>
      <p class="ai-error" role="alert" hidden></p></section>`;
    return `<section class="card ai-key ai-gate"><h2>${redo?'设新的登录方式':'设定登录'}</h2>
      <p>密钥会在这部设备上加密。登录要密码，再加 passkey（Face ID、指纹或设备密码），两样齐全才能解开。登录后一段时间没有操作，就会自动上锁。</p>
      ${kept?`<p>你已接入的 ${kept} 密钥会一起加密，不用再贴。它之前没有加密存放，设好后建议到后台换一条新的。</p>`:''}
      <form id="gate-make" autocomplete="off">${field2('gate-new',`密码（至少 ${A.lock.SHORTEST} 个字符）`)}${field2('gate-again','再输入一次')}
        <label class="ai-show"><input type="checkbox" id="gate-show"> 显示密码</label>
        <div class="row"><button class="btn primary">建立 passkey</button><button type="button" class="btn" id="gate-plain" ${A.lock.fits()?'hidden':''}>只用密码</button>${redo?'<button type="button" class="btn ghost" id="gate-back">不改了</button>':''}</div></form>
      ${joinForm()}
      <p class="ai-error" role="alert" hidden></p>
      <p class="ai-warn" id="gate-weak" ${A.lock.fits()?'hidden':''}>真的用不到 passkey，才选“只用密码”。那样只有一重保护。</p>
      <p class="muted">请自己记住密码，不要让手机保存。保存了，知道手机密码的人就能同时拿到两样。</p>
      <p class="muted">应用不会把密码传到任何地方，也没有人能帮你找回。忘记了就要重设，并换一条新密钥，学习进度不受影响。</p></section>`;
  }
  function bindGate(C,el){
    const $=q=>el.querySelector(q),error=$('.ai-gate .ai-error');
    if(!$('.ai-gate'))return;
    const show=$('#gate-show');
    if(show)show.onchange=()=>el.querySelectorAll('.ai-gate input:not([type=checkbox])').forEach(i=>{i.type=show.checked?'text':'password';});
    // Nothing may be awaited before the passkey is called, or Safari refuses it.
    const step=async(b,busy,job,done)=>{
      if(b.disabled)return;
      const name=b.textContent;
      error.hidden=true;b.disabled=true;b.textContent=busy;
      try{await job();}
      catch(e){
        // Locked meanwhile, or set up in another tab: nothing was written, the login is next.
        if(e.kind==='closed'){passkey=null;C.toast('没有保存。已经有一个登录，请先用它登录。');if(C.getHash().startsWith(home))C.rerender({preserveScroll:true});return;}
        if(!b.isConnected){if(C.getHash()===home)C.toast(e.message);return;}
        error.textContent=e.message;error.hidden=false;b.disabled=false;b.textContent=name;
        if(['unfit','cancel'].includes(e.kind)&&$('#gate-plain'))$('#gate-plain').hidden=$('#gate-weak').hidden=false;
        if(e.kind==='password')$('#gate-word')?.select();
        error.scrollIntoView({block:'nearest',behavior:'instant'});
        return;
      }
      done();
      if(!C.getHash().startsWith(home))return;
      C.rerender({preserveScroll:true});
      window.scrollTo({top:0,behavior:'instant'});land(document,'.ai-page h1');
    };
    const former=redo&&A.lock.info()?.name;
    const old=name=>name?`旧的 passkey“${name}”已经没用，可以在系统的密码设置里删除。`:'';
    const ready=()=>{redo=false;passkey=null;C.toast('已登录');};
    const made=()=>{redo=false;passkey=null;C.toast((A.lock.info().mode==='password'?'登录已设好，但只有密码这一重保护。':'登录已设好。')+(former?old(former):A.on()?'':'可以接入密钥了。'));};
    if($('#gate-in'))$('#gate-in').onsubmit=e=>{
      e.preventDefault();
      const input=$('#gate-word');
      if(!input.value){input.focus();return;}
      step(e.target.querySelector('button'),'正在登录…',()=>A.lock.open(input.value),()=>{if(!redo)ready();});
    };
    if($('#gate-join'))$('#gate-join').onsubmit=e=>{
      e.preventDefault();
      const code=$('#gate-code'),input=$('#gate-join-word');
      if(!code.value.trim()||!input.value){(code.value.trim()?input:code).focus();return;}
      step(e.target.querySelector('button'),'正在登录…',()=>A.lock.join(code.value,input.value),()=>{
        ready();
        const token=A.lock.token();
        if(token&&!C.getSyncInfo().enabled)C.enableGitHubSync(token).then(r=>{if(!r?.ok)C.toast('已登录，但学习进度未能同步。请到“学习报告与备份”检查。');}).catch(()=>C.toast('已登录，但学习进度未能同步。请到“学习报告与备份”检查。'));
      });
    };
    const chosen=()=>{
      const a=$('#gate-new'),b=$('#gate-again');
      if(!a.value||a.value&&!b.value){
        const first=!a.value;
        error.textContent=first?`请先输入密码，至少 ${A.lock.SHORTEST} 个字符。`:'请再输入一次密码。';error.hidden=false;(first?a:b).focus();
        return '';
      }
      if(a.value===b.value)return a.value;
      error.textContent='两次输入的密码不一样。';error.hidden=false;b.focus();
      return '';
    };
    if($('#gate-make'))$('#gate-make').onsubmit=e=>{
      e.preventDefault();
      const word=chosen();
      if(word)step(e.target.querySelector('button'),'正在建立…',async()=>{passkey=await A.lock.make(word);},()=>{});
    };
    if($('#gate-plain'))$('#gate-plain').onclick=e=>{const word=chosen();if(word)step(e.currentTarget,'正在加密…',()=>A.lock.plain(word),made);};
    if($('#gate-try'))$('#gate-try').onclick=e=>step(e.currentTarget,'正在确认…',()=>A.lock.finish(passkey),made);
    if($('#gate-over'))$('#gate-over').onclick=()=>{C.toast(old(passkey.name));passkey=null;C.rerender({preserveScroll:true});land(document,'.ai-gate h2');};
    if($('#gate-back'))$('#gate-back').onclick=()=>{redo=false;passkey=null;C.rerender({preserveScroll:true});land(document,'.ai-page h1');};
    if($('#gate-drop'))$('#gate-drop').onclick=e=>{
      const b=e.currentTarget;
      if(!b.dataset.sure){b.dataset.sure='1';b.textContent='确定删除密钥？再按一次';return;}
      const gone=A.lock.info()?.name;
      redo=false;passkey=null;A.lock.drop();C.toast('已重设。旧密钥请到后台停用。'+old(gone));
      C.rerender({preserveScroll:true});land(document,'.ai-gate h2');
    };
  }
  const modes={both:['密码 + passkey','密码和 passkey 一起加密，缺一样都解不开。'],
    gate:['密码 + passkey 确认','这部设备的 passkey 不能参与加密，所以密钥由密码加密，passkey 只多做一次确认。'],
    password:['只有密码','这里只用密码加密，没有第二重保护。换到支持 passkey 的设备或浏览器后可以重新设定。']};
  function guardCard(C,seg){
    const info=A.lock.info(),[name,note]=modes[info.mode];
    return `<section class="card ai-set ai-guard"><div class="line-title"><h2>登录和上锁</h2><span class="badge ${info.mode==='both'?'ok':'amber'}">${name}</span></div>
      <p class="muted">${note}${info.name?` 现在用的 passkey：<span data-script="fixed">${C.esc(info.name)}</span>`:''}</p>
      <div><h3>多久没有操作就上锁</h3>${seg('minutes',A.lock.MINUTES.map(n=>[n,n<60?n+' 分钟':n/60+' 小时']),info.minutes)}
        <p class="muted">${A.lock.mobile()?'完全关闭应用后，也要重新登录。':'在电脑上，重新载入页面后也要重新登录。'}</p></div>
      <div class="row"><button type="button" class="btn" id="gate-shut">现在上锁</button><button type="button" class="btn ghost" id="gate-change">更改密码或 passkey</button></div>
      <div><h3>在另一部设备使用</h3>${info.mode==='both'?`<p class="muted">把加密的登录码带到另一部设备，用同一个密码和 passkey 登录，就能用同一条密钥，不用再贴。${C.getSyncInfo().enabled?'学习进度的同步也会一起设好。':'现在没有打开学习进度同步。想一起带过去，请先在“学习报告与备份”打开。'}</p>
        <div class="row"><button type="button" class="btn" id="gate-share">加到另一部设备</button></div>
        <div id="gate-shared" hidden><textarea id="gate-text" class="ai-code" rows="4" readonly aria-label="登录码"></textarea>
          <div class="row"><button type="button" class="btn primary" id="gate-copy">复制登录码</button></div>
          <p class="muted">两部设备要用同一个 Apple 账号，并打开 iCloud 密码同步。单有登录码解不开，但用完请删除，不要公开。以后换了密钥或密码，要重新复制一次。</p></div>`:
        '<p class="muted">只有“密码 + passkey”一起加密时，才可以安全地带到另一部设备。</p>'}</div></section>`;
  }

  // ---------- Connect ----------
  const guide={
    openai:`<ol><li>打开 <a href="https://platform.openai.com/settings/organization/projects" target="_blank" rel="noopener noreferrer">OpenAI 后台 ↗</a>，新建一个专用的 Project，例如 CIA。</li>
      <li>在这个 Project 的 Limits 设置预算提醒。预算提醒不会自动停止计费。</li><li>在 <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer">API keys ↗</a> 为这个 Project 建立密钥，复制后贴在上面。</li></ol>`,
    claude:`<ol><li>打开 <a href="https://platform.claude.com/settings/workspaces" target="_blank" rel="noopener noreferrer">Claude 后台 ↗</a>，新建一个专用的 Workspace，设每月上限。</li>
      <li>在 <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener noreferrer">API keys ↗</a> 为这个 Workspace 建立密钥，复制后贴在上面。</li></ol>`
  };
  const uses={openai:'可讲解或核对，也负责听写、朗读和独立试答新题',claude:'可讲解或核对，也负责按错题编写新情境'};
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
        <li>密钥加密后只存在这部设备，不会进入备份、Gist 同步或代码仓库。别人打开这个网站，看不到也用不到你的密钥。</li>
        <li>换设备要再设一次登录、再贴一次密钥。从主屏幕图标打开时，和 Safari 分开保存。</li>
        <li>问老师时会发送相关教材和本次对话。核对时，另一家公司也会收到这些内容。录音由 OpenAI 转成文字。</li>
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
        if(C.getHash()===home||form.isConnected){
          // The other card keeps a pasted key and a test that is still running.
          const rest=[...document.querySelectorAll('[data-join]')].find(f=>f.dataset.join!==h)?.closest('[data-house]');
          C.rerender({preserveScroll:true});
          if(rest)document.querySelector(`[data-house="${rest.dataset.house}"]`)?.replaceWith(rest);
          land(document,`[data-house="${h}"] h2`);
        }
      }catch(err){
        // The learner may have left the page while the key was tested.
        if(!form.isConnected)C.toast(err.message);
        error.textContent=err.message;error.hidden=false;b.disabled=false;b.textContent='接入并测试';
      }
    });
    el.querySelectorAll('[data-drop]').forEach(b=>b.onclick=async()=>{
      try{await A.remove(b.dataset.drop);}catch(e){C.toast(e.message);return;}
      C.toast('已从这部设备移除密钥。如不再使用，请同时在后台停用。');C.rerender({preserveScroll:true});
    });
  }

  // ---------- The first page ----------
  function hub(C,el){
    const open=A.lock.state()==='open'&&!redo,on=open&&A.on(),v=T.log(),p=A.prefs(),w=week(C);
    // How the questions went that were talked through, the next time they were answered.
    const later=v.misses.map(m=>(C.state.journal?.[m.id]||[]).find(r=>r[0]>m.at&&r[1]>m.day)).map((r,i)=>r&&r[2]===C.Q_MAP[v.misses[i].id]?.answer?1:r?0:-1).filter(n=>n>=0);
    const seg=(name,list,now)=>`<div class="seg" role="group">${list.map(([k,label])=>`<button type="button" data-set="${name}" data-value="${k}" class="${k===now?'on':''}" aria-pressed="${k===now}">${label}</button>`).join('')}</div>`;
    el.innerHTML=page('AI 老师',on?(StudyAITeam.two()?'做完一题，按「问老师」拆解选项。答错了，还可以换个情境再练一次。':'做题时可以直接问老师，答案以本站解析为准。'):A.lock.state()==='locked'?'已上锁。登录后可以继续使用。':open?'接入你自己的 OpenAI 或 Claude 密钥后，就能用下面的功能。':'先设好只有你能用的登录，再接入你自己的 OpenAI 或 Claude 密钥。',`
      ${open?'':gate()}
      ${on?`<section class="card ai-tools">
        ${row(to('explain'),'spark','讲给我听','用自己的话讲一节，老师逐个要点核对')}
        ${A.sound()?row(to('listen'),'play','听练','错题和要点做成问答录音，通勤时先想再听答案'):''}
        ${row(to('scene'),'stack','审计访谈',StudyJapanese.on(C)?'AI 扮演被审部门，可用中文或日文，结束后点评':'AI 扮演被审部门，结束后点评')}
        ${A.has('claude')||StudyAITeam.waiting()?row(to('fresh'),'spark','弱点新题',StudyAITeam.busy('fresh')?'正在出题':StudyAITeam.waiting()?`${StudyAITeam.waiting()} 题等你做`:'一位出题，另一位不看答案先做一次'):''}
        ${StudyAITeam.papers(C).length?row(to('mock'),'goal','模考总检讨','找出最该补的地方，排好接下来七天'):''}
        ${row(to('week'),'chart','每周诊断',w.answers>=30?`近 7 天作答 ${w.answers} 次`:`近 7 天作答 ${w.answers} 次，满 30 次可用`)}</section>
      <section class="card ai-set"><h2>怎样帮你</h2>
        <div><h3>答错时先问你的理由</h3>${seg('ask',[[3,'每天 3 题'],[99,'每一题'],[0,'关闭']],p.ask)}
          <p class="muted">先不显示答案，给一个提示，让你再选一次。模块检测和模考不会这样做。</p></div>
        ${A.has('openai')&&A.has('claude')?`<div><h3>谁来讲解</h3>${seg('first',[['openai','OpenAI'],['claude','Claude']],p.first)}</div>
          <div><h3>${A.houses[A.other(A.first())].name} 什么时候核对</h3>
            ${seg('review',[['focus','重点核对'],['all','每次核对']],p.review)}
            <p class="muted">${p.review==='focus'?'自动核对错题点评和每道错题的第一次提问。其他回答可手动核对，减少 API 调用。':'自动核对错题点评和每次提问，两家都会收到对话内容并分别计费。'}</p></div>`:''}
        ${A.sound()?`<div><h3>朗读用的语言</h3>${seg('voice',[['yue','粤语'],['zh','普通话']],p.voice)}
          <div class="row"><button type="button" class="btn sm" id="ai-try">${icon('play',15)} 试听</button><span class="muted" id="ai-tried" role="status"></span></div></div>`:''}</section>
      ${later.length>=5?`<section class="card"><h2>有没有帮助</h2><p>和老师拆解过的题，隔天以后再做，${later.length} 题答对 ${later.filter(Boolean).length} 题。</p></section>`:''}
      ${v.doubts.length?`<details class="card method"><summary>AI 认为答案可能有疑问的题 · ${v.doubts.length}</summary><p class="muted">AI 也会看错。这些题仍以本站解析为准，可以把题号告诉维护者核对。</p>
        ${v.doubts.map(d=>`<div><b class="mono">${C.esc(d.id)}</b> ${show(C,d.text)}</div>`).join('')}</details>`:''}`:A.lock.state()==='locked'||redo?'':
      `<section class="card ai-notes"><h2>可以做什么</h2><ul>
        <li><b>答错先想</b>　先说你为什么这样选，老师给一个提示，你再选一次，然后才看解析。</li>
        <li><b>讲给我听</b>　用自己的话讲一节，说话或打字都行。老师逐个要点告诉你讲到了什么、漏了什么。</li>
        <li><b>听练</b>　把最近的错题和要点做成问答录音，通勤时用。</li>
        <li><b>审计访谈</b>　AI 扮演被审部门的人，用中文或日文练习提问和取证。</li>
        <li><b>每周诊断</b>　从一周的错题里找出最该改的一个习惯。</li>
        <li><b>弱点新题和双重核对</b>　同时接入 OpenAI 和 Claude 后，一位出题或讲解，另一位核对。</li></ul></section>`}
      ${open?`<div id="ai-connect"></div>${guardCard(C,seg)}`:''}`,false);
    if(open)connect(C,el.querySelector('#ai-connect'));else bindGate(C,el);
    if(open){
      const share=el.querySelector('#gate-share'),out=el.querySelector('#gate-text');
      if(share){
        share.onclick=async()=>{
          let token='';
          try{const v=JSON.parse(localStorage.getItem('cia_study_sync_v1'));if(v?.enabled&&v.provider!=='netlify'&&typeof v.token==='string')token=v.token;}catch{}
          try{out.value=await A.lock.code(token);el.querySelector('#gate-shared').hidden=false;el.querySelector('#gate-shared').scrollIntoView({block:'nearest',behavior:'instant'});}
          catch(e){C.toast(e.message);}
        };
        el.querySelector('#gate-copy').onclick=async()=>{
          try{await navigator.clipboard.writeText(out.value);C.toast('已复制登录码');}
          catch{out.focus();out.select();C.toast('请长按选取，再复制。');}
        };
      }
      el.querySelector('#gate-shut').onclick=()=>{T.saveDraft();A.lock.shut();C.toast('已上锁');};
      el.querySelector('#gate-change').onclick=()=>{T.saveDraft();redo=true;passkey=null;A.lock.shut();};
    }
    el.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>{
      if(b.dataset.set==='minutes')A.lock.setMinutes(+b.dataset.value);
      else A.set({[b.dataset.set]:b.dataset.set==='ask'?+b.dataset.value:b.dataset.value});C.rerender({preserveScroll:true});
      land(document,`[data-set="${b.dataset.set}"][data-value="${b.dataset.value}"]`);
    });
    const test=el.querySelector('#ai-try');
    if(test)test.onclick=()=>{
      const say=el.querySelector('#ai-tried');
      prime();test.disabled=true;say.textContent='正在合成…';
      const lang=A.prefs().voice;
      run(C,async signal=>{
        const clip=await A.speak(StudyLanguage.text('内部审计要独立、客观，用证据说话。','hk'),{lang,signal});
        say.textContent='';
        await play(A.wav(clip.data,clip.rate)).catch(()=>{say.textContent='声音准备好了，请再按一次。';});
      }).then(ok=>{test.disabled=false;if(!ok)say.textContent=problem?.text||'';problem=null;});
    };
  }

  // ---------- Explain a lesson ----------
  const told=new Map();
  const MARK={said:['说到了','ok'],partly:['说了一半','amber'],missing:['没提到',''],wrong:['说错了','bad']};
  function pickLesson(C,el){
    const all=lessons(C),next=nextLesson(C);
    el.innerHTML=page('讲给我听','选一节读过的精讲，不看原文，用自己的话讲出来。隔一天再讲，效果最好。',all.length?`<section class="card ai-tools">${
      [next,...all.filter(t=>t.id!==next?.id)].filter(Boolean).slice(0,40).map(t=>row(to('explain','&t='+t.id),'book',`${t.id} ${C.esc(C.TOPIC_MAP[t.id].titleZh)}`,
        t.told?`${t.n} 个要点，说到 ${t.said}${t.partly?'，说了一半 '+t.partly:''} · ${StudyProgress.day(t.told).slice(5)}`:t.id===next?.id?'建议今天讲这一节':'还没讲过',t.told&&t.said===t.n)).join('')}</section>`:
      `<section class="card"><p>还没有读过的精讲。先读一节，明天再来讲。</p><a class="btn primary" href="${StudyPathView.home}">去学习路线</a></section>`);
  }
  function explain(C,el,id){
    const t=Object.hasOwn(C.TOPIC_MAP,id)&&C.TOPIC_MAP[id];
    if(!t)return pickLesson(C,el);
    if(!told.has(id))told.set(id,{text:'',more:'',result:null,ask:null});
    const s=told.get(id),lang=C.state.settings.lang,en=lang==='en',points=t.lesson.keyPoints;
    const title=en?t.titleEn:t.titleZh;
    const draw=()=>shown(C)&&explain(C,el,id);
    const kinds=Object.keys(MARK),tally=s.result&&kinds.filter(k=>k==='said'||count(s.result.marks,k)).map(k=>MARK[k][0]+' '+count(s.result.marks,k)).join('，');
    // The point of the follow-up question stays closed until it has been answered.
    const asked=s.ask&&!s.ask.reply?s.ask.n:0;
    el.innerHTML=page(`${id} ${C.esc(title)}`,'',s.result?`<section class="card tell-result"><h2>${points.length} 个要点：${tally}</h2>
        <ul class="tell-points">${points.map((p,i)=>{
          const m=s.result.marks[i+1],r=s.result.points[i+1]||{},[name,tone]=MARK[m],shut=i+1===asked&&m!=='said';
          return `<li class="${m}"><div class="row between"><span class="badge ${tone}">${name}</span>${m==='said'?'':`<button type="button" class="btn sm ghost" data-said="${i+1}">我说过这点</button>`}</div>
            ${shut?'<div class="muted">先回答下面的追问，再看这一点。</div>':`<div>${StudyReader.pair(C,lang,p.zh,p.en)}</div>`}${r.quote?`<p class="tutor-mine" data-script="fixed">${C.esc(r.quote)}</p>`:''}${r.fix&&m!=='said'&&!shut?`<div class="tutor-say">${show(C,r.fix)}</div>`:''}</li>`;
        }).join('')}</ul></section>
      ${s.ask?`<section class="card tutor"><h2>追问一题</h2><div class="tutor-say">${show(C,s.ask.question)}</div>
        ${s.ask.reply?`<p class="tutor-mine" data-script="fixed">${C.esc(s.more)}</p>${s.ask.was&&s.ask.fix?`<p class="muted">第一次你说：“<span data-script="fixed">${C.esc(s.ask.was)}</span>”</p><div class="tutor-say">${show(C,s.ask.fix)}</div>`:''}<div class="tutor-say" id="tell-reply">${show(C,s.ask.reply)}</div>`:
          s.busy?waiting('老师在听你的补充'):`<label for="tell-more">你的回答</label>${field('tell-more',s.more,'用一两句话补上',3,800,id)}${trouble(C)}<div class="row"><button type="button" class="btn primary" id="tell-add">回答</button></div>`}</section>`:''}
      <div class="row ai-end"><a class="btn" href="#/learn/${id}">回看这一节</a><a class="btn primary" href="${StudyPathView.lesson(id)}">做本节 7 题</a><button type="button" class="btn ghost" id="tell-again">再讲一次</button></div>`:
      `<section class="card tutor"><h2>不看精讲，用自己的话讲一遍</h2>
        <p>像跟同事说明那样，讲两三分钟：这一节讲什么，为什么重要，遇到实际情况怎样判断，哪里容易弄错。</p>
        ${s.busy?`${waiting('老师在逐个要点核对')}<div class="row"><button type="button" class="btn ghost" id="tell-stop">停止</button></div><p class="tutor-mine" data-script="fixed">${C.esc(s.text)}</p>`:
        `<label for="tell-text">你的讲解</label>${field('tell-text',s.text,T.canHear()?'按右下角的麦克风说话，或直接打字。转成文字后可以修改。':'想到什么就写什么，不用排版。',9,5000,id)}
        ${trouble(C)}
        <div class="row"><button type="button" class="btn primary" id="tell-done">讲完了，请老师核对</button></div>`}</section>`);
    const $=q=>el.querySelector(q);
    const store=()=>T.note(v=>{v.explain[id]={at:Date.now(),marks:s.result.marks};});
    if($('#tell-text'))$('#tell-text').oninput=e=>{s.text=e.target.value;T.later();};
    if($('#tell-more'))$('#tell-more').oninput=e=>{s.more=e.target.value;T.later();};
    const material=()=>({lesson:id+' '+t.titleZh+' / '+t.titleEn,points:points.map((p,i)=>({n:i+1,point:en?p.en:p.zh})),text:en?t.lesson.contentEn:t.lesson.content});
    if($('#tell-stop'))$('#tell-stop').onclick=stop;
    if($('#tell-done'))$('#tell-done').onclick=async()=>{
      if(s.busy||!await T.heard($('#tell-done')))return;
      if(flat(s.text).length<20){C.toast('再多讲几句，老师才能核对。');return;}
      s.busy=true;const said=s.text;
      const done=T.sent(id);draw();settle(el,'.tutor-wait');window.scrollTo({top:0,behavior:'instant'});
      const ok=await run(C,async signal=>{
        const {data}=await A.ask({level:'deep',signal,system:T.rules(C)+`
Task: the learner explained a lesson from memory. Compare it with every numbered point in "points", one by one. For each point give:
- "quote": one unbroken stretch of the learner's own words that shows it, copied with its slips, without tags or an ellipsis, at most 40 Chinese characters or 15 English words, or an empty string. If the idea is spread out, take the clearest part and still give the mark that the whole deserves;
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
          const real=stands(p.quote,all),unsure=p.mark==='said'&&!real;
          s.result.points[p.n]={quote:real?plain(p.quote):'',fix:unsure?'没有在你的话里找到对应的原话。如果你说过，按“我说过这点”。':p.fix};
          s.result.marks[p.n]=unsure?'partly':p.mark;
        }
        s.ask=data.question?.trim()&&s.result.marks[data.about]&&s.result.marks[data.about]!=='said'?{question:data.question.trim(),n:data.about}:null;
        done();store();
      });
      s.busy=false;T.saveDraft();
      if(C.getHash().includes('t='+id)){draw();if(ok){window.scrollTo({top:0,behavior:'instant'});land(el,'.tell-result h2');}else settle(el,'.ai-error','h1');}
    };
    el.querySelectorAll('[data-said]').forEach(b=>b.onclick=()=>{
      const n=b.dataset.said;
      // A wrong sentence is no proof of the point.
      if(s.result.marks[n]==='wrong')s.result.points[n].quote='';
      s.result.marks[n]='said';store();T.saveDraft();draw();settle(el,`.tell-points>li:nth-child(${n})`);
    });
    if($('#tell-add'))$('#tell-add').onclick=async()=>{
      if(s.busy||!await T.heard($('#tell-add')))return;
      if(flat(s.more).length<4){C.toast('先写一两句你的回答。');return;}
      const old=s.result.points[s.ask.n]||{},first=s.result.marks[s.ask.n]==='wrong'||s.result.marks[s.ask.n]==='partly'?old.quote:'';
      const done=T.sent(id);
      s.busy=true;draw();settle(el,'.tutor-wait');
      await run(C,async signal=>{
        const {data}=await A.ask({signal,system:T.rules(C)+`
Task: you asked the learner a follow-up question about point ${s.ask.n} and they answered. "first" is what they said about it before, "now" is the answer. In at most three short sentences say what in the answer is right, and add what is still lacking. If nothing in the answer is right, say so instead of looking for something right. "solid" is true only if the answer applies the point to the situation in the question. Repeating the rule is not enough.`,
          turns:[{role:'user',text:wrap('material',material())+'\n'+wrap('question',s.ask.question)+'\n'+wrap('learner',{first,now:s.more})}],
          ...shape({reply:text,solid:{type:'boolean'}},'reply'),check:d=>typeof d.reply==='string'&&d.reply.trim().length>3});
        done();s.ask.reply=data.reply.trim();
        // The point now rests on the new answer. What was wrong before stays in sight.
        if(data.solid&&s.result.marks[s.ask.n]&&s.result.marks[s.ask.n]!=='said'){s.ask.was=first;s.ask.fix=old.fix||'';s.result.points[s.ask.n]={quote:plain(s.more).slice(0,120),fix:''};s.result.marks[s.ask.n]='said';store();}
      });
      s.busy=false;T.saveDraft();
      if(C.getHash().includes('t='+id)){draw();settle(el,'.ai-error','#tell-reply');}
    };
    if($('#tell-again'))$('#tell-again').onclick=()=>{told.delete(id);T.saveDraft();draw();settle(el,'h1');window.scrollTo({top:0,behavior:'instant'});};
  }

  // ---------- Interview practice ----------
  const TURNS=8;
  const open=new Map();
  let tongue='zh';
  const begin=()=>({lang:tongue,turns:[],draft:'',told:new Set(),result:null});
  function pickScene(C,el){
    // Choosing from the list starts anew once an interview has been marked.
    for(const [id,t] of open)if(t.result||!t.turns.length)open.delete(id);
    const done=T.log().scenes;
    el.innerHTML=page('审计访谈','你是内部审计师，AI 扮演被审部门的人。对方不会主动说出全部事实，要靠你问出来。最多问 8 次，之后逐项点评。',
      `<section class="card ai-tools">${scenes().map(s=>{
        const last=done.filter(d=>d.id===s.id).at(-1);
        return row(to('scene','&s='+s.id),'stack',C.esc(s.title.zh),`${s.topic} · ${C.esc(s.role.zh)}${open.has(s.id)?' · 进行中':last?` · 上次 ${last.yes} / ${s.checks.length}`:''}`,last?.yes===s.checks.length);
      }).join('')}</section>`);
  }
  function scene(C,el,id){
    const s=scenes().find(x=>x.id===id);
    if(!s)return pickScene(C,el);
    if(!open.has(id))open.set(id,begin());
    const t=open.get(id);
    // Before the first question the language follows the setting.
    if(!t.turns.length&&!StudyJapanese.on(C))t.lang='zh';
    const jp=t.lang==='ja',draw=()=>shown(C)&&scene(C,el,id),asked=t.turns.filter(m=>m.role==='user').length;
    const line=m=>m.role==='user'?`<p class="tutor-mine" data-script="fixed">${C.esc(m.text)}</p>`:
      `<div class="tutor-say">${jp?`<p>${fixed(m.text)} ${speaker(m.text)}</p><details class="skill-tip"><summary>${m.kana?'假名和中文':'中文'}</summary>${m.kana?`<p>${fixed(m.kana)}</p>`:''}<p>${C.esc(m.zh||'')}</p></details>`:`<p>${C.esc(m.text)}</p>`}</div>`;
    const started=t.turns.length>0;
    const opening=()=>({role:'assistant',text:jp?s.opening.ja:s.opening.zh,zh:s.opening.zh,kana:s.opening.kana||''});
    const r=t.result,labels={yes:['做到了','ok'],partly:['做到一半','amber'],no:['没有做到','']};
    el.innerHTML=page(C.esc(s.title.zh),'',`<section class="card scene-info"><p><b>对方</b>　${C.esc(s.role.zh)}${jp?` · ${fixed(s.role.ja)}`:''}</p><p>${C.esc(s.setting.zh)}</p>
        <p><b>你的目标</b>　${C.esc(s.goal.zh)}</p>
        ${started?'':`${StudyJapanese.on(C)?`<div class="seg" role="group" aria-label="访谈语言"><button type="button" data-scene-lang="zh" class="${jp?'':'on'}" aria-pressed="${!jp}">中文</button><button type="button" data-scene-lang="ja" class="${jp?'on':''}" aria-pressed="${jp}">日文</button></div>`:''}
          <div class="row"><button type="button" class="btn primary" id="scene-start">开始访谈</button></div>`}
        ${jp&&!r?`<details class="skill-tip"><summary>可以这样说</summary><ul class="scene-phrases">${s.phrases.map(p=>`<li>${fixed(p.ja)} ${speaker(p.ja)}<small>${fixed(p.kana)}</small><small>${C.esc(p.zh)}</small></li>`).join('')}</ul></details>`:''}</section>
      ${started?`<section class="card tutor scene-log"><div id="scene-lines">${t.turns.map(line).join('')}${t.busy?waiting(t.busy):''}</div>
        ${r||t.busy?'':asked<TURNS?`<label for="scene-text">你说（还可以问 ${TURNS-asked} 次）</label>${field('scene-text',t.draft,jp?'用日文问。说不出来时，中文也可以。':'问一个具体的问题',2,600,'s'+id)}
          ${trouble(C)}
          <div class="row"><button type="button" class="btn primary" id="scene-send">说出来</button><button type="button" class="btn ghost" id="scene-end">${asked<3?'结束访谈':'结束，看点评'}</button></div>`:
          `${trouble(C)}<div class="row"><button type="button" class="btn primary" id="scene-end">看点评</button></div>`}</section>`:''}
      ${r?`<section class="card tell-result">${r.by?`<small class="muted">由 ${A.houses[r.by].name} 点评</small>`:''}<h2>做到 ${r.checks.filter(c=>c.mark==='yes').length} / ${s.checks.length} 项</h2>
        <ul class="tell-points">${s.checks.map(c=>{
          const x=r.checks.find(v=>v.id===c.id),[name,tone]=labels[x.mark];
          return `<li class="${x.mark}"><span class="badge ${tone}">${name}</span><div>${C.esc(c.zh)}</div>${x.quote?`<p class="tutor-mine" data-script="fixed">${C.esc(x.quote)}</p>`:''}
            ${x.mark==='yes'?'':`<div class="tutor-say">${show(C,x.note)}</div><p class="muted">${C.esc(c.why)}</p>`}</li>`;
        }).join('')}</ul></section>
        ${s.hidden.some((_,i)=>!t.told.has(i+1))?`<section class="card"><h2>对方没有说出来的事</h2><ul class="tips">${s.hidden.map((h,i)=>t.told.has(i+1)?'':`<li>${C.esc(h.fact.replaceAll('学员','你'))}<br><span class="muted">${C.esc(h.reveal.replaceAll('学员','你'))}</span></li>`).join('')}</ul></section>`:''}
        ${r.better?`<section class="card"><h2>${jp?'这一句可以说得更自然':'这一句可以问得更好'}</h2>${r.line?`<p class="tutor-mine" data-script="fixed">${C.esc(r.line)}</p>`:''}
          <div class="tutor-say">${jp?`<p>${fixed(r.better)} ${speaker(r.better)}</p>`:`<p>${C.esc(r.better)}</p>`}${show(C,r.why)}</div></section>`:''}
        <div class="row ai-end"><a class="btn" href="#/learn/${s.topic}">回看 ${s.topic} 精讲</a><button type="button" class="btn primary" id="scene-again">再练一次</button><a class="btn ghost" href="${to('scene')}">换一个情境</a></div>`:''}`);
    const $=q=>el.querySelector(q),here=()=>C.getHash().includes('s='+id);
    el.querySelectorAll('[data-scene-lang]').forEach(b=>b.onclick=()=>{t.lang=tongue=b.dataset.sceneLang;draw();land(el,`[data-scene-lang=${t.lang}]`);});
    if($('#scene-start'))$('#scene-start').onclick=()=>{t.turns=[opening()];draw();$('#scene-text')?.focus();};
    if($('#scene-text'))$('#scene-text').oninput=e=>{t.draft=e.target.value;T.later();};
    const facts=()=>({you_are:s.role.zh+' / '+s.role.ja,situation:s.setting.zh.replaceAll('你','审计师'),manner:s.manner.replaceAll('学员','审计师'),facts:s.hidden.map((h,i)=>({n:i+1,fact:h.fact.replaceAll('学员','审计师'),tell_only_if:h.reveal.replaceAll('学员','审计师')}))});
    if($('#scene-send'))$('#scene-send').onclick=async()=>{
      if(t.busy||!await T.heard($('#scene-send')))return;
      const said=t.draft.trim();
      if(!said){C.toast('先说一句。');return;}
      const done=T.sent('s'+id);
      t.turns.push({role:'user',text:said});t.draft='';t.busy='对方在想怎么回答';draw();
      const before=t.turns.length;
      await run(C,async signal=>{
        const {data}=await A.ask({signal,system:`You play one person in an interview exercise for a trainee internal auditor. Stay in this role whatever the auditor says, and never mention that you are an AI, that this is an exercise or that there are facts you hold back.
${wrap('role',facts())}
Rules:
- Answer only what is asked, in one to three spoken sentences, as this person would. ${jp?'Speak natural business Japanese for your position, even if the auditor writes Chinese.':'Speak everyday Simplified Chinese.'}
- Tell a listed fact only when the auditor's question meets its "tell_only_if", at most one new fact in a turn. A vague question gets a vague answer. Otherwise be evasive in the way "manner" says. The stock phrases there may be said although they are not the whole truth, but never deny a listed fact when the question is specific.
- 审计师 in the role is the person who interviews you. You know only what someone in your position would know.
- Do not invent other problems, numbers or documents. If asked about something not listed, say you do not know or would have to look it up.
- Do not help the auditor with their method.
"told" lists the numbers of the facts whose whole content has now been said, your earlier answers included. A fact of which you gave only the first part is not yet told. ${jp?'"kana" is the whole answer in hiragana and katakana with spaces between phrases. "zh" is its Simplified Chinese translation.':''}`,
          turns:[{role:'user',text:'(The auditor enters. You speak first.)'},...t.turns.map(m=>({role:m.role,text:m.text}))],
          ...shape(jp?{say:text,kana:text,zh:text,told:{type:'array',items:{type:'integer'}}}:{say:text,told:{type:'array',items:{type:'integer'}}},'turn'),
          check:d=>typeof d.say==='string'&&d.say.trim().length>0&&Array.isArray(d.told)});
        done();
        t.turns.push({role:'assistant',text:data.say.trim(),kana:data.kana||'',zh:data.zh||''});
        data.told.filter(n=>n>=1&&n<=s.hidden.length).forEach(n=>t.told.add(n));
      });
      // An unanswered question can be sent again.
      if(t.turns.length===before){t.draft=t.turns.pop().text;}
      t.busy='';
      T.saveDraft();
      if(here()&&open.get(id)===t){
        draw();
        // Show the reply and, if there is room, the whole form above the tab bar.
        const reply=$('#scene-lines')?.lastElementChild,foot=($('#scene-send')||$('#scene-end'))?.getBoundingClientRect();
        if(reply&&foot){
          const bar=document.getElementById('tabbar')?.getBoundingClientRect(),low=bar?.height&&bar.top>innerHeight/2?bar.top:innerHeight,top=document.querySelector('.site-head')?.offsetHeight||0;
          window.scrollBy({top:Math.min(foot.bottom-low+14,reply.getBoundingClientRect().top-top-12),behavior:'instant'});
        }
        land(el,'#scene-lines>:last-child');
      }
    };
    if($('#scene-end'))$('#scene-end').onclick=async()=>{
      if(t.busy||!await T.heard($('#scene-end')))return;
      const asked=t.turns.filter(m=>m.role==='user').length;
      if(asked<3){open.delete(id);T.saveDraft();return C.go(to('scene'));}
      // The last line counts, also when it was only typed.
      if(t.draft.trim()&&asked<TURNS){t.turns.push({role:'user',text:t.draft.trim()});t.draft='';}
      const done=T.sent('s'+id);
      t.busy='老师在逐项点评';draw();
      const marks=Object.keys(labels);
      const ok=await run(C,async signal=>{
        const {data,by}=await A.askOther({level:'deep',signal,system:T.rules(C)+`
Task: judge an interview by a trainee internal auditor. The other person followed the role in "role". Judge only what the auditor said, never the other person's answers, and judge every item of "checks" by its id:
- "quote": one unbroken stretch of the auditor's own words that shows it, copied from one place without tags, also when it is Japanese, or an empty string. If the item was done over several questions, copy the most telling one and still give the mark that the whole deserves;
- "note": if it was not fully done, one short sentence on what to ask or do; otherwise an empty string;
- "mark": "yes", "partly" or "no".
Then pick the auditor's one line that would gain most from a change: "line" is that line copied without tags, "better" is a better version ${jp?'in natural business Japanese for an internal auditor, without any tags,':'in Simplified Chinese,'} and "why" is one short sentence in Chinese${jp?' about the Japanese or the question. This one field may comment on the Japanese; everything else judges only the interview':''}.`,
          turns:[{role:'user',text:wrap('material',{role:facts(),goal:s.goal.zh,checks:s.checks.map(c=>({id:c.id,item:c.zh,why:c.why}))})+'\n'+wrap('interview',t.turns.map(m=>({[m.role==='user'?'auditor':'other']:m.text})))}],
          ...shape({checks:{type:'array',items:{type:'object',properties:{id:{type:'string',enum:s.checks.map(c=>c.id)},quote:text,note:text,mark:{type:'string',enum:marks}},required:['id','quote','note','mark'],additionalProperties:false}},line:text,better:text,why:text},'review'),
          check:d=>Array.isArray(d.checks)&&s.checks.every(c=>d.checks.filter(x=>x.id===c.id&&marks.includes(x.mark)).length===1)});
        const all=flat(t.turns.filter(m=>m.role==='user').map(m=>m.text).join(' '));
        data.checks=data.checks.map(c=>{
          const real=stands(c.quote,all),unsure=c.mark==='yes'&&!real;
          return {id:c.id,quote:real?plain(c.quote):'',mark:unsure?'partly':c.mark,note:unsure?'没有找到对应的原话，请自己对照上面的对话。':c.note};
        });
        data.line=stands(data.line,all)?plain(data.line):'';data.better=plain(data.better);
        done();data.by=by;t.result=data;
        T.note(v=>{v.scenes.push({id,at:Date.now(),lang:t.lang,yes:data.checks.filter(c=>c.mark==='yes').length});});
      });
      t.busy='';T.saveDraft();
      if(here()&&open.get(id)===t){draw();if(!ok)settle(el,'.ai-error','h1');if(ok){$('.tell-result')?.scrollIntoView({block:'start',behavior:'instant'});land(el,'.tell-result h2');}}
    };
    if($('#scene-again'))$('#scene-again').onclick=()=>{T.sent('s'+id)();open.set(id,{...begin(),lang:t.lang});T.saveDraft();draw();settle(el,'h1');window.scrollTo({top:0,behavior:'instant'});};
  }

  // ---------- The week ----------
  let thinking=false;
  // New questions on the same decisions first; a sealed paper is never a source.
  function targeted(C,items,title){
    const groups=[...new Set(items.filter(id=>C.Q_MAP[id]&&C.DECISIONS[C.Q_MAP[id].decisionId]).map(id=>C.Q_MAP[id].decisionId))],seen=q=>!!(C.state.exposed[q]||C.state.qStats[q]?.attempts);
    const pools=groups.map(d=>C.shuffle(C.DECISIONS[d].base).sort((a,b)=>seen(a)-seen(b))),ids=[];
    for(let i=0;ids.length<7&&pools.some(p=>p[i]);i++)for(const p of pools)if(p[i]&&ids.length<7&&!ids.includes(p[i]))ids.push(p[i]);
    if(!ids.length)return C.toast('没有可用的练习题');
    C.go('#/practice');
    C.startPractice(ids,title);
  }
  function weekly(C,el){
    const w=week(C),v=T.log().week,draw=()=>shown(C)&&weekly(C,el);
    const items=v?v.items.filter(id=>Object.hasOwn(C.Q_MAP,id)):[],old=v&&StudyProgress.day(v.at)<=StudyProgress.addDay(C.todayStr(),-7);
    el.innerHTML=page('每周诊断','程序数题，AI 只负责找出错题之间的共同点。每周改一件事。',`
      <section class="card"><div class="signals"><div>近 7 天作答<b>${w.answers}</b><small>${w.days.size} 天有学习</small></div><div>答错的题<b>${w.wrong.length}</b><small>按题计算</small></div></div>
        ${thinking?waiting('老师在比较你的错题'):w.answers<30?'<p class="muted">满 30 次作答再看，结论才可靠。</p>':w.wrong.length<4?'<p class="muted">这周答错的题太少，看不出规律。继续按路线学习就好。</p>':
          `${trouble(C)}<div class="row"><button type="button" class="btn ${v&&!old?'':'primary'}" id="week-go">${v&&!old?'重新诊断':'开始诊断'}</button></div>`}</section>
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
          rule:C.OBJECTIVES[q.objectiveId]?.tip||'',cause_marked:StudyCoach.reasons[r]?.[0]||''};
      });
      const own=Object.fromEntries(rows.map(x=>[x.id,said.get(x.id)?.why||'']).filter(([,v])=>v));
      const ok=await run(C,async signal=>{
        const {data}=await A.ask({level:'deep',signal,system:T.rules(C)+`
Task: these are the questions the learner got wrong this week. <learner> holds the reasons they gave, by question id. Find the ONE habit of thinking that explains the most of them, for example mixing up who decides and who advises, or testing in the wrong direction. It must be a habit, not a topic list.
- "pattern": two or three short sentences that name the habit and show it in the learner's own choices.
- "change": one concrete thing to do on every question this week, in one sentence.
- "items": the ids that really show this habit, three to eight of them. Do not stretch it.
If there is no common habit, say so in "pattern", give the two most frequent separate causes, and list their ids.`,
          turns:[{role:'user',text:wrap('material',rows)+'\n'+wrap('learner',own)}],
          ...shape({pattern:text,change:text,items:{type:'array',items:{type:'string',enum:rows.map(r=>r.id)}}},'week'),
          check:d=>typeof d.pattern==='string'&&d.pattern.trim()&&d.change?.trim()&&Array.isArray(d.items)&&d.items.some(id=>rows.some(r=>r.id===id))?true:false});
        T.note(v=>{v.week={at:Date.now(),wrong:rows.length,pattern:data.pattern.trim(),change:data.change.trim(),items:[...new Set(data.items)].filter(id=>rows.some(r=>r.id===id)).slice(0,8)};});
      });
      thinking=false;
      if(C.getHash().includes('do=week')){draw();if(ok)land(el,'.week-result h2');else settle(el,'.ai-error','h1');}
    };
    if($('#week-set'))$('#week-set').onclick=()=>targeted(C,items,'本周针对练习');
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
        const base=r.result;
        let t,q;
        try{t=base.transaction('sets','readwrite');q=work(t.objectStore('sets'));}catch(e){base.close();return fail(e);}
        t.oncomplete=()=>{base.close();done(q?.result);};
        t.onerror=t.onabort=()=>{base.close();fail(t.error);};
      };
    });
  }
  // A set that could not be stored can still be heard during this visit.
  let loose=null;
  const sets=()=>db(s=>s.getAll()).catch(()=>[]).then(v=>[...(loose?[loose]:[]),...(v||[]).filter(x=>x.audio&&Array.isArray(x.lines))].sort((a,b)=>b.id-a.id));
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
  // Which set is open and where it stands, so that a redraw of the page goes on from there.
  let making=null,heard=null;
  async function make(C,el,draw){
    const {items,topic}=source(C),en=C.state.settings.lang==='en',lang=en?'en':A.prefs().voice;
    // Only the words of the progress line change; the page itself stays.
    const tell=v=>{
      if(!making)return;
      making.text=v;
      const n=document.querySelector('#listen-state');
      if(n)n.firstChild.data=v;
    };
    making={text:'正在写问答稿'};draw();
    let made=0;
    await run(C,async signal=>{
      // Find out before anything is paid for whether the recording can be kept.
      await db(s=>s.put({id:0})).then(()=>db(s=>s.delete(0))).catch(()=>{throw new Error('这部设备现在不能存放录音。请确认不是无痕浏览，并留出储存空间。');});
      const {data}=await A.ask({level:'deep',signal,system:T.rules(C).replace(/- Put every Japanese word.*\n/,'- Do not use Japanese.\n').replace(/- Write in .*\n/,en?'- Write in plain English.\n':'- Write in Simplified Chinese. Say an English term only if the item needs it, right after the Chinese one.\n')+`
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
      let broken=null;
      tell(`正在录音 0 / ${jobs.length}`);
      // Two tries for a faithful reading. A line that is read differently is left out.
      async function one({l,i,p:[words,tongue]}){
        for(let n=0;n<2;n++){
          const clip=await A.speak(words,{lang:tongue,signal});
          if(alike(words,clip.said)>=(tongue==='ja'?.5:.7)){(l.clips||=[])[i]=clip;break;}
        }
        tell(`正在录音 ${++done} / ${jobs.length}`);
      }
      const queue=[...jobs];
      // After a failure no further line is ordered, and what is ready is kept.
      await Promise.all([1,2,3].map(async()=>{
        while(queue.length)try{await one(queue.shift());}catch(e){broken||=e;queue.length=0;}
      }));
      if(broken?.kind==='stopped'||broken?.kind==='exam')throw broken;
      const good=lines.filter(l=>l.clips?.[0]&&l.clips[1]);
      dropped=broken?0:lines.length-good.length;
      if(broken&&good.length<3)throw broken;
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
      const set={id:Date.now(),day:C.todayStr(),seconds:Math.round(at/rate),lines:script,dropped,short:broken?broken.message:'',audio:A.wav(all,rate)};
      loose=null;made=set.id;
      await db(s=>s.put(set)).catch(()=>{loose=set;C.toast('没能存下这份录音，关闭应用前都可以听。');});
      // Keep the latest three.
      for(const old of (await sets()).filter(x=>x!==loose).slice(3))await db(s=>s.delete(old.id)).catch(()=>{});
      navigator.storage?.persist?.().catch(()=>{});
    });
    making=null;
    if(made)heard={id:made,at:0,rate:1,on:false};
    if(C.getHash().includes('do=listen')){await draw();settle(el,'.ai-error',made?'.listen-set h2':'h1');}
  }
  async function listening(C,el){
    if(!A.sound()){el.innerHTML=page('听练','',`<section class="card"><p>朗读需要 OpenAI 密钥。</p><a class="btn primary" href="${home}">去接入</a></section>`);return;}
    const draw=()=>shown(C)&&listening(C,el),all=making?[]:await sets();
    if(!C.getHash().includes('do=listen'))return;
    const now=all.find(x=>x.id===heard?.id)||all[0],{items}=source(C),time=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
    // Only a redraw of this page plays on. After any other page the learner presses play.
    if(heard&&!document.getElementById('listen-audio'))heard.on=false;
    if(now&&heard?.id!==now.id)heard={id:now.id,at:0,rate:1,on:false};
    const twice=all.some((x,i)=>all.some((y,k)=>i!==k&&x.day===y.day)),name=x=>x.day.slice(5)+(twice?' '+new Date(x.id).toTimeString().slice(0,5):'');
    el.innerHTML=page('听练','先听问题，停顿时自己在心里回答，再听答案。内容来自你最近的错题和读过的精讲。',`
      <section class="card">${making?`<p class="tutor-wait" id="listen-state" role="status">${making.text}<i></i></p><p class="muted">需要一两分钟，请留在这一页。</p>`:
        trouble(C)+(items.length<3?'<p>先读一节精讲或做几道题，才有内容可以听。</p>':
        `<div class="row"><button type="button" class="btn ${all[0]?.day===C.todayStr()?'':'primary'}" id="listen-make">${all.length?'做一份新的':'做今天的录音'}</button></div><p class="muted">做好后存在这部设备，没有网络也能听。声音由 AI 合成，不是真人。</p>`)}</section>
      ${now?`<section class="card listen-set"><div class="line-title"><h2>${now.day.slice(0,5)}${name(now)}</h2><span class="muted">${time(now.seconds)}</span></div>
        <audio controls preload="metadata" id="listen-audio"></audio>
        <div class="seg" role="group" aria-label="速度">${[[.9,'慢'],[1,'标准'],[1.2,'快']].map(([v,n])=>`<button type="button" data-speed="${v}" class="${v===heard.rate?'on':''}" aria-pressed="${v===heard.rate}">${n}</button>`).join('')}</div>
        <ol class="listen-lines">${now.lines.map(l=>`<li><button type="button" class="btn sm ghost" data-from="${l.start}">${time(l.start)}</button><div><b>${C.esc(l.ask)}</b><p>${l.ja?fixed(l.answer)+(l.kana?` <small>${fixed(l.kana)}</small>`:''):C.esc(l.answer)}</p><small class="mono">${C.esc(l.id)}</small></div></li>`).join('')}</ol>
        ${now.short?`<p class="muted">中途断开，只做好前面 ${now.lines.length} 句。${C.esc(now.short)}</p>`:''}${now.dropped?`<p class="muted">有 ${now.dropped} 句读得和文字不同，已经略去。</p>`:''}
        ${all.length>1?`<p class="muted">${all.filter(x=>x!==now).map(x=>`<button type="button" class="btn sm" data-set-id="${x.id}">${name(x)} 的录音</button>`).join(' ')}</p>`:''}</section>`:''}`);
    const $=q=>el.querySelector(q);
    if($('#listen-make'))$('#listen-make').onclick=()=>make(C,el,draw);
    const player=$('#listen-audio');
    if(!player)return;
    for(const u of urls.splice(0))URL.revokeObjectURL(u);
    urls.push(URL.createObjectURL(now.audio));
    player.src=urls[0];
    player.playbackRate=player.defaultPlaybackRate=heard.rate;
    const mine=heard,start=(at,on)=>{
      const go=()=>{if(at)player.currentTime=at;if(on)player.play().catch(()=>{});};
      if(player.readyState>0)go();else player.addEventListener('loadedmetadata',go,{once:true});
    };
    if(mine.at||mine.on)start(mine.at,mine.on);
    // Listening is use: the lock must not stop it in the middle.
    player.ontimeupdate=()=>{if(player.isConnected&&player.currentTime)mine.at=player.currentTime;if(!player.paused)A.lock.touch();};
    player.onpause=()=>{if(player.isConnected||!C.getHash().includes('do=listen'))mine.on=false;};
    player.onended=()=>{mine.at=0;mine.on=false;};
    player.onplay=()=>{
      mine.on=true;
      try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch{}
      const say=v=>StudyLanguage.text(v);
      if(navigator.mediaSession&&window.MediaMetadata)navigator.mediaSession.metadata=new MediaMetadata({title:say('CIA 听练 ')+now.day,artist:say('CIA 备考通'),artwork:[{src:'./icon-512.png',sizes:'512x512',type:'image/png'}]});
      T.note(v=>{v.heard=C.todayStr();});
    };
    el.querySelectorAll('[data-speed]').forEach(b=>b.onclick=()=>{
      mine.rate=player.playbackRate=player.defaultPlaybackRate=+b.dataset.speed;
      el.querySelectorAll('[data-speed]').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b);});
    });
    el.querySelectorAll('[data-from]').forEach(b=>b.onclick=()=>{
      // Note the place at once: the player reports it only a few times a second.
      mine.at=player.currentTime=+b.dataset.from;player.play().catch(()=>{});
    });
    el.querySelectorAll('[data-set-id]').forEach(b=>b.onclick=()=>{heard={id:+b.dataset.setId,at:0,rate:mine.rate,on:true};draw();});
  }
  const urls=[];

  function render(C,el,params){
    const what=params.get('do'),at=C.getHash();
    // A new page ends what the last one was doing. A redraw for a new language does not.
    if(at!==route){
      if(!making)stop();
      problem=null;if(heard)heard.on=false;
    }
    // Opened anew, also after a page outside this one, and not only drawn again.
    if(at!==route||!el.querySelector('.ai-page')){
      passkey=null;redo=false;
      // A finished result is for its own day. After that the exercise starts empty,
      // or the answers would be read just before they are to be recalled.
      const log=T.log(),old=x=>x&&StudyProgress.day(x.at)<C.todayStr();
      for(const [id,s] of told)if(s.result&&old(log.explain[id]))told.delete(id);
      for(const [id,t] of open)if(t.result&&old(log.scenes.filter(d=>d.id===id).at(-1)))open.delete(id);
    }
    route=at;
    if(!what||!A.on()||!['explain','scene','week','listen','fresh','mock'].includes(what))return hub(C,el);
    if(what==='explain')return explain(C,el,params.get('t'));
    if(what==='scene')return scene(C,el,params.get('s'));
    if(what==='week')return weekly(C,el);
    const ui={page,row,to,land,targeted};
    if(what==='fresh')return StudyAITeam.fresh(C,el,ui);
    if(what==='mock')return StudyAITeam.mock(C,el,ui,params.get('r'));
    listening(C,el);
  }
  // Take up what was unfinished before a reload. Every value is checked.
  function init(C){
    // A result that has come redraws its own page only.
    StudyAITeam.onchange(()=>{if(/do=(fresh|mock)/.test(C.getHash())&&!T.quiet(C)&&!document.querySelector('.ai-gate'))C.rerender({preserveScroll:true});});
    // Locked by time, by hand or in another tab: show the login where the tutor stood.
    A.lock.watch(why=>{
      if(why==='open')return;
      // What is being said is kept as a recording and can be turned into text after the login.
      T.stopMic(false);T.saveDraft();
      setTimeout(()=>{
        // A redraw after a request may have put the login there already.
        if(['late','shut'].includes(why)&&document.querySelector('#gate-in'))return;
        const h=C.getHash();if(h.startsWith(home)||h.startsWith('#/home'))C.rerender({preserveScroll:!h.startsWith(home)});if(h.startsWith(home))land(document,'.ai-page h1');},0);
    });
    const str=v=>typeof v==='string'?v:'',obj=v=>v&&typeof v==='object'?v:{};
    const lessons=T.draft('told',()=>[...told].filter(([,s])=>s.text||s.result).slice(-20).map(([id,s])=>[id,{text:s.text,more:s.more,result:s.result,ask:s.ask}]),7);
    for(const [id,e] of lessons){
      const v=obj(e);
      if(!Object.hasOwn(C.TOPIC_MAP,id))continue;
      const n=C.TOPIC_MAP[id].lesson.keyPoints.length,r=obj(v.result),marks=obj(r.marks),points=obj(r.points),a=obj(v.ask),nums=Array.from({length:n},(_,i)=>i+1);
      told.set(id,{text:str(v.text),more:str(v.more),
        result:nums.every(k=>Object.hasOwn(MARK,marks[k]))?{marks:Object.fromEntries(nums.map(k=>[k,marks[k]])),points:Object.fromEntries(nums.map(k=>[k,{quote:str(obj(points[k]).quote),fix:str(obj(points[k]).fix)}]))}:null,
        ask:str(a.question)&&nums.includes(a.n)?{question:a.question,n:a.n,...(str(a.reply)?{reply:a.reply,was:str(a.was),fix:str(a.fix)}:{})}:null});
    }
    const talks=T.draft('talks',()=>[...open].filter(([,t])=>t.turns.length).map(([id,t])=>[id,{lang:t.lang,turns:t.turns,draft:t.draft,told:[...t.told],result:t.result}]),7);
    for(const [id,x] of talks){
      const t=obj(x),s=scenes().find(v=>v.id===id);
      if(!s||!Array.isArray(t.turns))continue;
      const turns=t.turns.filter(m=>['user','assistant'].includes(m?.role)&&str(m.text)).map(m=>({role:m.role,text:m.text,kana:str(m.kana),zh:str(m.zh)}));
      let draft=str(t.draft);
      const v=obj(t.result),marked=(Array.isArray(v.checks)?v.checks:[]).filter(c=>['yes','partly','no'].includes(c?.mark)).map(c=>({id:c.id,mark:c.mark,quote:str(c.quote),note:str(c.note)}));
      const result=s.checks.every(c=>marked.some(x=>x.id===c.id))?{checks:marked,line:str(v.line),better:str(v.better),why:str(v.why),by:Object.hasOwn(A.houses,v.by)?v.by:''}:null;
      if(!result&&turns.at(-1)?.role==='user')draft=[turns.pop().text,draft].filter(Boolean).join('\n');
      if(turns.length)open.set(s.id,{lang:t.lang==='ja'?'ja':'zh',turns,draft,told:new Set((Array.isArray(t.told)?t.told:[]).filter(n=>n>=1&&n<=s.hidden.length)),result});
    }
  }
  function forget(){
    told.clear();open.clear();loose=null;heard=null;stop();StudyAITeam.forget();
    try{indexedDB.deleteDatabase(DB);}catch{}
  }
  return {render,today,home,init,forget,lessons,nextLesson,week,alike,source,stands};
})();
