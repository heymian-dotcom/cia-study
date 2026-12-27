// What the two tutors do together: new questions that one writes and the other solves
// without seeing the key, and the review of a finished mock paper. Both are kept in a
// store of their own. They never enter the study record, a backup or the sync.
window.StudyAITeam=(()=>{
  'use strict';
  const A=StudyAI,T=StudyTutor,KEY='cia_ai_team_v1',L=['A','B','C','D'];
  const {wrap,shape,text,show}=T;
  const str=v=>typeof v==='string'?v:'',ids=v=>(Array.isArray(v)?v:[]).filter(x=>typeof x==='string'&&/^[\w-]{3,24}$/.test(x));
  const two=()=>A.has('openai')&&A.has('claude');
  const name=h=>A.houses[h]?.name||'AI';

  // ---------- Store ----------
  function item(v){
    const four=Array.isArray(v?.options)&&v.options.length===4&&v.options.every(o=>str(o?.zh)&&str(o?.en)&&str(o?.why));
    if(!four||!str(v.zh)||!str(v.en)||!ids([v.src])[0]||!str(v.id)||![0,1,2,3].includes(v.answer))return null;
    return {id:v.id,src:v.src,at:+v.at||0,zh:v.zh,en:v.en,answer:v.answer,options:v.options.map(o=>({zh:o.zh,en:o.en,why:o.why})),
      by:v.by==='openai'?'openai':'claude',choice:[0,1,2,3].includes(v.choice)?v.choice:-1};
  }
  function plan(v){
    const gaps=(Array.isArray(v?.gaps)?v.gaps:[]).filter(g=>str(g?.title)&&str(g?.why)).map(g=>({title:g.title,why:g.why,items:ids(g.items),both:g.both===true})),days=(Array.isArray(v?.days)?v.days:[]).filter(str);
    return gaps.length&&days.length?{at:+v.at||0,by:ids(v.by),gaps,days}:null;
  }
  function load(){
    let v;try{v=JSON.parse(localStorage.getItem(KEY));}catch{}
    const mock={};
    if(v?.mock&&typeof v.mock==='object')for(const [k,x] of Object.entries(v.mock)){const p=plan(x);if(p)mock[k]=p;}
    return {fresh:(Array.isArray(v?.fresh)?v.fresh:[]).map(item).filter(Boolean),mock};
  }
  function change(f){
    const v=load();f(v);
    // Unanswered questions stay; of the answered ones the last thirty.
    const done=v.fresh.filter(q=>q.choice>=0).slice(-30);
    v.fresh=v.fresh.filter(q=>q.choice<0||done.includes(q)).slice(-45);
    v.mock=Object.fromEntries(Object.entries(v.mock).sort((a,b)=>b[1].at-a[1].at).slice(0,9));
    try{localStorage.setItem(KEY,JSON.stringify(v));return true;}catch{return false;}
  }

  // ---------- Work that goes on while the learner does something else ----------
  // One job of a kind at a time. A paper, a lock or a reload ends it.
  const jobs=new Map(),failed=new Map();
  let redraw=()=>{};
  async function start(C,key,first,work){
    if(jobs.has(key))return;
    const c=new AbortController(),j={text:first,stop:()=>c.abort()};
    jobs.set(key,j);failed.delete(key);redraw(C);
    try{
      const done=await work(c.signal,v=>{j.text=v;const n=document.querySelector(`[data-job="${CSS.escape(key)}"] span`);if(n)n.textContent=StudyLanguage.text(v);});
      if(done&&!document.querySelector(`[data-team="${CSS.escape(key)}"]`)&&!T.quiet(C))C.toast(done);
    }catch(e){if(e.kind!=='stopped')failed.set(key,e.message);}
    finally{jobs.delete(key);redraw(C);}
  }
  const state=(C,key)=>jobs.has(key)?`<div data-job="${C.esc(key)}"><p class="tutor-wait" role="status"><span>${C.esc(jobs.get(key).text)}</span><i></i></p>
      <p class="muted">可以先去学习，不用留在这一页，但不要关闭应用或切换到其他应用太久。</p>
      <div class="row"><button type="button" class="btn ghost" data-job-stop>停止</button></div></div>`:
    failed.has(key)?`<p class="ai-error" role="alert">${C.esc(failed.get(key))}</p>`:'';

  // ---------- New questions ----------
  // One of each decision that went wrong, the latest first, and none used lately.
  function sources(C){
    const used=new Set(load().fresh.slice(-18).map(q=>q.src)),seen=new Set(),out=[];
    const rows=Object.entries(C.state.journal||{}).map(([id,r])=>({id,miss:[...r].reverse().find(x=>x[2]>=0&&x[2]!==C.Q_MAP[id]?.answer)})).filter(x=>x.miss&&C.Q_MAP[x.id]&&T.open(C,x.id)).sort((a,b)=>b.miss[0]-a.miss[0]);
    for(const pass of [false,true])for(const {id} of rows){
      const d=C.Q_MAP[id].decisionId||id;
      if(seen.has(d)||!pass&&used.has(id))continue;
      seen.add(d);out.push(id);
    }
    return out;
  }
  const good=d=>{
    const o=d.options;
    return Array.isArray(o)&&o.length===4&&o.every(x=>['zh','en','why'].every(k=>typeof x?.[k]==='string'&&x[k].trim()))&&
      new Set(o.map(x=>x.zh.trim())).size===4&&new Set(o.map(x=>x.en.trim().toLowerCase())).size===4&&
      L.includes(d.correct)&&str(d.stem_zh).trim().length>20&&str(d.stem_en).trim().length>40;
  };
  async function write(C,src,signal,material=T.facts(C,src)){
    const q=C.Q_MAP[src],t=C.TOPIC_MAP[q.topicId],author='claude',solver='openai';
    const {data,by}=await A.ask({by:author,level:'deep',signal,system:`You write questions for the Certified Internal Auditor (CIA) exam: 2025 syllabus, Global Internal Audit Standards 2024.
The text in <material> is proofread and decides. Take every rule from it and name a Standard number only if it stands there.
Task: the learner got the question in <material> wrong. Write ONE new multiple-choice question that tests the same decision in a clearly different case: another industry, other people, other facts. Knowing the old question by heart must not help.
- If learner_chose is present, test the distinction between that option and the best option. Use one distractor based on that mistake. Do not assume the learner's motives or reveal which option that is.
- Write like the exam: a short case that holds every fact needed, then one direct question. No "all of the above", no negative wording, no trick.
- Exactly one option is best by the material. The other three are mistakes a prepared candidate would really make, and each fails for a reason that can be named.
- The four options have about the same length, form and tone.
- "stem_zh" and the "zh" options are Simplified Chinese, "stem_en" and the "en" options are natural exam English. Both say exactly the same.
- "why" says in one or two short sentences of ${C.state.settings.lang==='en'?'English':'Simplified Chinese'} why that option is best or where it fails in this case. Never refer to an option by its letter.
- Check your own question once more before you answer.`,turns:[{role:'user',text:wrap('material',material)}],
      ...shape({stem_zh:text,stem_en:text,options:{type:'array',items:{type:'object',properties:{zh:text,en:text,why:text},required:['zh','en','why'],additionalProperties:false}},correct:{type:'string',enum:L}},'new_question'),check:good});
    if(by!==author||!two()||!T.ready(C)||!T.open(C,src)||signal.aborted)return null;
    // The place of the right option is left to chance, not to the author.
    const order=C.shuffle([0,1,2,3]),options=order.map(i=>data.options[i]),answer=order.indexOf(L.indexOf(data.correct));
    const test=await A.ask({by:solver,level:'deep',signal,system:`You are a strict examiner for the Certified Internal Auditor (CIA) exam: 2025 syllabus, Global Internal Audit Standards 2024. A new practice question is checked before a learner sees it.
Task: solve the question in <question> on your own, from its facts and the lesson in <material>.
- "answer": the letter of the single best option, or "none" if no option or more than one can be defended.
- "sound": true only if exactly one option is best, the case holds every fact needed, the Chinese and the English say the same, and nothing contradicts the lesson or the Standards.
- "note": one short sentence with the reason.`,turns:[{role:'user',text:wrap('material',{lesson:t.id+' '+t.titleZh+' / '+t.titleEn,lesson_points:t.lesson.keyPoints.map(p=>p.zh+' / '+p.en),standards:material.standards})+'\n'+
        wrap('question',{zh:data.stem_zh,en:data.stem_en,options:Object.fromEntries(options.map((o,i)=>[L[i],o.zh+' / '+o.en]))})}],
      ...shape({answer:{type:'string',enum:[...L,'none']},sound:{type:'boolean'},note:text},'blind_test'),check:d=>typeof d.sound==='boolean'});
    // Without two different tutors there was no check.
    if(test.by!==solver||signal.aborted||test.data.answer!==L[answer]||!test.data.sound)return null;
    return {id:'F'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),src,at:Date.now(),zh:data.stem_zh.trim(),en:data.stem_en.trim(),options,answer,by:author,choice:-1};
  }
  function brew(C){
    const list=sources(C).slice(0,3);
    if(!list.length||!two())return;
    start(C,'fresh',`正在出题，共 ${list.length} 题`,async(signal,tell)=>{
      let made=0,over=0,error;
      const step=()=>tell(`正在出题和核对：完成 ${over} / ${list.length}`);
      await Promise.all(list.map(async src=>{
        try{
          for(let n=0;n<2;n++){
            const q=await write(C,src,signal);
            if(!q)continue;
            if(!change(v=>v.fresh.push(q)))throw new Error('这部设备的储存空间不足，未能保存新题。');
            made++;break;
          }
        }catch(e){error=e;}
        over++;step();redraw(C);
      }));
      if(!made)throw error||new Error('两位老师对这几题的意见不一致，所以没有留下。请再试一次。');
      return `${made} 道新题准备好了`;
    });
  }
  const both=(C,zh,en)=>C.state.settings.lang==='en'?C.esc(en):C.esc(zh)+(C.state.settings.lang==='zh'?'':`<span class="en" lang="en">${C.esc(en)}</span>`);
  // Share the same options and answer key between the queue and a one-off drill.
  function question(C,q){
    const over=q.choice>=0,en=C.state.settings.lang==='en';
    return `<div class="qstem">${both(C,q.zh,q.en)}</div>
      <div class="opts" role="group" aria-label="${en?'Options':'选项'}">${q.options.map((o,i)=>`<button type="button" class="opt ${over?i===q.answer?'right locked':i===q.choice?'wrong locked':'locked':''}" ${over?'disabled':`data-pick="${i}"`}><span class="L">${L[i]}</span><span class="ot">${both(C,o.zh,o.en)}</span></button>`).join('')}</div>
      ${over?`<h2 tabindex="-1" class="fresh-result">${q.choice===q.answer?(en?'Correct':'答对了'):(en?'Answer: ':'答案是 ')+L[q.answer]}</h2><ul class="fresh-why">${q.options.map((o,i)=>`<li><b>${L[i]}</b> ${C.esc(o.why)}</li>`).join('')}</ul>`:''}`;
  }

  // Only a deliberate tap creates a question. Keep it with the conversation so that
  // switching views or opening the same sheet twice does not issue another request.
  function drill(C,el,src,t){
    const say=(zh,en)=>T.say(C,zh,en);
    const redraw=()=>{
      if(!el.isConnected)return;
      const q=t.quiz;
      el.innerHTML=q?`<div class="fresh-q"><small class="muted">${say('Claude 出题 · OpenAI 独立试答一致','Written by Claude · Independently solved by OpenAI')}</small>${question(C,q)}</div>`:
        `<div class="drill-intro">
          <h3>${say('换个情境，你还会选吗？','Can you apply the same rule?')}</h3>
          <p>${say('用刚才的考点再练一题。只在这次对话里保留，不计入成绩。','One ungraded question about the same concept, kept in this conversation only.')}</p>
          <div class="drill-step">${StudyBoard.icon('pen')}<div><strong>Claude</strong>${say('根据你选错的选项和教材，编写新案例。','Uses your choice and the lesson to write a new case.')}</div></div>
          <div class="drill-step">${StudyBoard.icon('review')}<div><strong>OpenAI</strong>${say('不看答案独立作答。答案一致、题意清楚才会显示。','Solves it without the key. Only clear questions with matching answers are shown.')}</div></div>
          ${t.making?`<p class="tutor-wait" role="status">${say('正在出题和核对','Writing and checking')}<i></i></p><button type="button" class="btn" data-cancel>${say('停止','Stop')}</button>`:
          `${t.problem?`<p class="ai-error" role="alert">${C.esc(t.problem)}</p>`:''}
          <button type="button" class="btn primary" data-make>${say('出一道新题','Make one question')}</button>
          <small class="muted">${say('将调用两家 API，分别计费','Uses both APIs, billed separately')}</small>`}
        </div>`;
      el.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{
        if(q.choice>=0)return;
        q.choice=+b.dataset.pick;redraw();
        const result=el.querySelector('.fresh-result');
        result.focus({preventScroll:true});result.scrollIntoView({block:'start',behavior:'instant'});
      });
      const cancel=el.querySelector('[data-cancel]'),make=el.querySelector('[data-make]');
      if(cancel)cancel.onclick=()=>t.making?.abort();
      if(make)make.onclick=async()=>{
        if(t.making||t.quiz)return;
        if(!T.ready(C)||!two()||!T.open(C,src)){
          t.problem=say('请先登录并接入两家 API。','Log in and connect both APIs first.');redraw();return;
        }
        const c=t.making=new AbortController();
        t.problem='';redraw();
        try{
          const made=await write(C,src,c.signal,t.material);
          if(c.signal.aborted)return;
          if(made)t.quiz=made;
          else t.problem=say('未通过独立核对，已舍弃这道题。','This question failed the independent check and was discarded.');
        }catch(e){if(e.kind!=='stopped')t.problem=e.message;}
        finally{t.making=null;t.refreshDrill?.();}
      };
    };
    t.refreshDrill=redraw;redraw();
  }
  let shown='';
  function fresh(C,el,ui){
    const v=load(),wait=v.fresh.filter(q=>q.choice<0),done=v.fresh.filter(q=>q.choice>=0),busy=jobs.has('fresh');
    const q=v.fresh.find(x=>x.id===shown&&x.choice>=0)||wait[0],over=q&&q.choice>=0,src=q&&C.Q_MAP[q.src],right=done.filter(x=>x.choice===x.answer).length;
    const none=!sources(C).length;
    el.innerHTML=ui.page('弱点新题',`Claude 按你错过的考点出全新的情境题，OpenAI 不看答案自己做一次。两边一致才留下。`,`<div data-team="fresh">
      ${q?`<section class="card fresh-q"><small class="muted">AI 出题 · ${over?'已作答':`还有 ${wait.length} 题`}</small>
        ${question(C,q)}
        ${over?`<p class="muted">考点：<a href="#/learn/${src?.topicId||''}">${src?src.topicId+' '+C.esc(C.TOPIC_MAP[src.topicId].titleZh):''}</a>。这题不计入掌握度和成绩。</p>
          <div class="row"><button type="button" class="btn primary" id="fresh-next">${wait.length?'下一题':'完成'}</button><button type="button" class="btn ghost" id="fresh-drop">这题有问题，删掉</button></div>`:''}</section>`:''}
      ${q&&!busy&&!failed.has('fresh')&&(wait.length>1||!over)?'':`<section class="card">${!q&&!busy?`<h2>${done.length?'做完了':'准备第一组'}</h2>`:''}${state(C,'fresh')}
        ${busy?'':!two()?'<p>要同时接入 OpenAI 和 Claude，才能一位出题、一位核对。</p><a class="btn primary" href="#/learn/ai">去接入</a>':none?'<p>还没有答错的题。先做几组练习，再回来。</p><a class="btn primary" href="#/practice">去刷题</a>':
          '<p class="muted">每组 3 题，可能要几分钟。没有通过核对的题会丢掉，所以有时少于 3 题。</p><button type="button" class="btn primary" id="fresh-make">出 3 道新题</button>'}</section>`}
      ${done.length?`<p class="muted">最近的新题：${done.length} 题答对 ${right} 题。</p>`:''}</div>`);
    const $=s=>el.querySelector(s);
    const again=to=>{fresh(C,el,ui);ui.land(el,to);};
    el.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{shown=q.id;change(v=>{const x=v.fresh.find(x=>x.id===q.id);if(x)x.choice=+b.dataset.pick;});again('.fresh-result');$('.fresh-result')?.scrollIntoView({block:'nearest',behavior:'instant'});});
    const next=()=>{shown='';fresh(C,el,ui);window.scrollTo({top:0,behavior:'instant'});ui.land(el,'h1');};
    if($('#fresh-next'))$('#fresh-next').onclick=next;
    if($('#fresh-drop'))$('#fresh-drop').onclick=()=>{change(v=>{v.fresh=v.fresh.filter(x=>x.id!==q.id);});C.toast('已删掉');next();};
    if($('#fresh-make'))$('#fresh-make').onclick=()=>brew(C);
    if($('[data-job-stop]'))$('[data-job-stop]').onclick=()=>jobs.get('fresh')?.stop();
  }

  // ---------- After a mock paper ----------
  const papers=C=>(C.state.mockHistory||[]).filter(r=>Array.isArray(r.detail?.qids)&&r.detail.qids.length&&r.detail.qids.every(id=>C.Q_MAP[id])&&typeof r.id==='string');
  function rows(C,r){
    const d=r.detail;
    return d.qids.map((id,i)=>({id,q:C.Q_MAP[id],pick:d.answers?.[i],guess:!!d.doubts?.[i],sec:d.spent?.[i]||0})).filter(x=>x.pick!==x.q.answer||x.guess).slice(0,80).map(({id,q,pick,guess,sec})=>({
      id,topic:q.topicId+' '+C.TOPIC_MAP[q.topicId].titleZh,question:q.stemZh,chose:Number.isInteger(pick)?q.options[pick].zh:'(blank)',right:q.options[q.answer].zh,
      why_wrong:Number.isInteger(pick)&&pick!==q.answer?q.whyWrongZh[pick]:'',result:pick===q.answer?'right, but marked unsure':'wrong',seconds:Math.round(sec)}));
  }
  const gap=list=>({type:'object',properties:{title:text,why:text,items:{type:'array',items:{type:'string',enum:list}}},required:['title','why','items'],additionalProperties:false});
  function study(C,r){
    const key='mock:'+r.id,list=rows(C,r),known=list.map(x=>x.id),n=r.detail.qids.length;
    const facts={part:r.part,questions:n,right:r.detail.qids.filter((id,i)=>r.detail.answers?.[i]===C.Q_MAP[id].answer).length,needs_work:list};
    start(C,key,two()?'两位老师正在各自分析这份卷':'老师正在分析这份卷',async(signal,tell)=>{
      const one=by=>A.ask({by,level:'deep',signal,system:T.rules(C)+`
Task: <material> holds every question of one finished mock paper that the learner got wrong or was unsure of. Find the three gaps that cost the most marks and can be closed by study. A gap is a decision or a distinction that goes wrong several times, not the name of a chapter.
- "title": the gap in one short phrase. "why": two short sentences that show it in the learner's own choices. "items": the ids that really show it, the clearest first.
If the seconds or the blanks show a problem of time, that may be one of the gaps.`,turns:[{role:'user',text:wrap('material',facts)}],
        ...shape({gaps:{type:'array',items:gap(known)}},'gaps'),check:d=>Array.isArray(d.gaps)&&d.gaps.length>0&&d.gaps.every(g=>str(g.title).trim()&&str(g.why).trim())});
      const got=await Promise.allSettled((two()?['openai','claude']:[A.first()]).map(one)),ok=got.filter(x=>x.status==='fulfilled').map(x=>x.value);
      if(!ok.length)throw got[0].reason;
      tell('正在合并成一份计划');
      const {data}=await A.ask({level:'deep',signal,system:T.rules(C)+`
Task: ${ok.length>1?'two tutors analysed the same mock paper without seeing each other\'s work. Merge their findings in <findings>':'<findings> holds an analysis of the mock paper'} into the three gaps to close first, checked against <material>. Drop what the questions do not support.
- "gaps": at most three, the most costly first. "both" is true only if ${ok.length>1?'both tutors found this gap':'never, so always false'}.
- "days": a plan for the next seven days, exactly seven entries of one sentence each, without the number of the day. Use only what this app has: read a lesson (name its code, such as 1C5), sets of 7 questions, review of wrong answers, telling a lesson aloud. The learner likes sets of 7 and does not use flashcards. No new full paper before day seven.`,
        turns:[{role:'user',text:wrap('material',facts)+'\n'+wrap('findings',ok.map(x=>({tutor:name(x.by),gaps:x.data.gaps})))}],
        ...shape({gaps:{type:'array',items:{...gap(known),properties:{...gap(known).properties,both:{type:'boolean'}},required:['title','why','items','both']}},days:{type:'array',items:text}},'plan'),
        check:d=>Array.isArray(d.gaps)&&d.gaps.length>0&&Array.isArray(d.days)&&d.days.length===7&&!!plan(d)});
      const by=[...new Set(ok.map(x=>x.by))];
      if(!change(v=>{v.mock[r.id]={at:Date.now(),by,days:data.days,gaps:data.gaps.slice(0,3).map(g=>({...g,both:by.length>1&&g.both===true,items:[...new Set(g.items)].filter(id=>known.includes(id)).slice(0,8)}))};}))throw new Error('这部设备的储存空间不足，未能保存总检讨。');
      return '模考总检讨准备好了';
    });
  }
  function mock(C,el,ui,id){
    const all=papers(C),r=all.find(x=>x.id===id),title=x=>`Part ${x.part} · ${Exam.modeName[x.mode]||'模考'}`;
    if(!r){
      el.innerHTML=ui.page('模考总检讨','选一份已交卷的模考。两位老师各自分析错题，再合并成接下来一周的计划。',all.length?`<section class="card ai-tools">${all.slice(0,12).map(x=>ui.row(ui.to('mock','&r='+encodeURIComponent(x.id)),'chart',C.esc(title(x)),C.esc(String(x.date||''))+(load().mock[x.id]?' · 已有总检讨':''),!!load().mock[x.id])).join('')}</section>`:
        '<section class="card"><p>还没有已交卷的模考。</p><a class="btn primary" href="#/practice?mode=mock">去模考</a></section>');
      return;
    }
    const key='mock:'+r.id,v=load().mock[r.id],list=rows(C,r),busy=jobs.has(key);
    el.innerHTML=ui.page('模考总检讨',C.esc(title(r)+' · '+(r.date||'')),`<div data-team="${C.esc(key)}">
      ${v&&!busy?`<section class="card team-plan"><small class="muted">${v.by.map(name).join(' 和 ')} 分析</small><h2 tabindex="-1">最该补的地方</h2>
        <ol class="team-gaps">${v.gaps.map(g=>`<li><b>${C.esc(g.title)}</b>${g.both?' <span class="badge ok">两位都指出</span>':''}<div class="tutor-say">${show(C,g.why)}</div>
          <p class="muted">${g.items.filter(id=>C.Q_MAP[id]).map(id=>`<a href="#/learn/${C.Q_MAP[id].topicId}">${C.Q_MAP[id].topicId}</a>`).filter((x,i,a)=>a.indexOf(x)===i).join('　')}</p></li>`).join('')}</ol>
        <div class="row"><button type="button" class="btn primary" id="team-set">做 7 题针对练习</button></div></section>
        <section class="card"><h2>接下来七天</h2><ol class="team-days">${v.days.map(d=>`<li>${show(C,d)}</li>`).join('')}</ol></section>`:''}
      <section class="card">${state(C,key)}${busy?'':list.length<4?'<p>这份卷的错题和不确定的题太少，不需要总检讨。</p>':`<p class="muted">会看 ${list.length} 道答错或不确定的题，可能要几分钟。</p><button type="button" class="btn ${v?'':'primary'}" id="team-go">${v?'重新分析':'开始分析'}</button>`}</section></div>`);
    const $=s=>el.querySelector(s);
    if($('#team-go'))$('#team-go').onclick=()=>study(C,r);
    if($('[data-job-stop]'))$('[data-job-stop]').onclick=()=>jobs.get(key)?.stop();
    if($('#team-set'))$('#team-set').onclick=()=>ui.targeted(C,v.gaps.flatMap(g=>g.items),'模考针对练习');
  }

  const waiting=()=>load().fresh.filter(q=>q.choice<0).length;
  function forget(){for(const j of jobs.values())j.stop();failed.clear();shown='';try{localStorage.removeItem(KEY);}catch{}}
  return {fresh,drill,mock,papers,waiting,two,forget,onchange(f){redraw=f;},busy:k=>jobs.has(k)};
})();
