// Japanese terms beside the Chinese and English, for study and for work in Japan.
// Practice here is separate from the exam records: it never touches answers or progress.
(function(root){
  'use strict';
  const D=root.CIA_JA;
  const lines=s=>s.trim()?s.trim().split('\n').map(l=>l.split('|')):[];
  const GIAS='https://www.theiia.org/globalassets/site/standards/editable-versions/global-internal-audit-standards-japanese.pdf';
  const labels={gov:'公司机构与审批',jsox:'内部控制报告（J-SOX）',flow:'审计流程与方法',cia:'在日本报考'};
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // Entries are joined once. The same Japanese word may serve several items.
  let book;
  function all(){
    if(book)return book;
    const zh=new Map(root.StudyTerms.rows.map(r=>[r.id+'|'+r.en,r])),byRow=new Map(),byWord=new Map(),list=[];
    const add=(ja,e)=>{
      const old=byWord.get(e.kind+ja);
      if(old){
        old.topics=[...new Set([...old.topics,...e.topics])];old.items.push(e.items[0]);
        old.names[e.items[0]]=[e.zh,e.en];old.find+=' '+e.find;
        old.tip||=e.tip;
        return old;
      }
      e.names={[e.items[0]]:[e.zh,e.en]};
      byWord.set(e.kind+ja,e);list.push(e);
      return e;
    };
    for(const [id,en,ja,kana,at,tip,name] of lines(D.terms)){
      const r=zh.get(id+'|'+en);
      byRow.set(id+'|'+en,add(ja,{kind:'exam',items:[id],topics:r.topics.slice(),part:+id[0],en,zh:name||r.local,ja,kana:kana||'',at:at||id,tip:tip||'',find:[name||r.local,en,r.official,r.alias].join(' ')}));
    }
    for(const [id,en,name,ja,kana,at,tip] of lines(D.extra))
      add(ja,{kind:'exam',items:[id],topics:[id.slice(0,3)],part:+id[0],en,zh:name,ja,kana,at:at||id,tip:tip||'',find:name+' '+en});
    for(const [group,en,name,ja,kana,tip,compare,source] of lines(D.work))
      add(ja,{kind:'work',group,items:[group],topics:[],part:0,en,zh:name,ja,kana,at:'',tip:tip||'',compare:compare||'',source:source||'',find:name+' '+en});
    list.forEach((e,i)=>{e.key=i;});
    return book={list,byRow};
  }
  const on=C=>C.state.settings.ja!=='off';
  const shown=()=>!root.CIA?.state||on(root.CIA);
  const fixed=(s,tag='span',cls='')=>`<${tag} lang="ja" data-script="fixed"${cls?` class="${cls}"`:''}>${esc(s)}</${tag}>`;
  const canSpeak=()=>typeof root.speechSynthesis==='object'&&typeof root.SpeechSynthesisUtterance==='function';
  const speaker='<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.5a8 8 0 0 1 0 11"/></svg>';
  const say=s=>canSpeak()?`<button type="button" class="ja-say" data-say="${esc(s)}" aria-label="播放日文读音" title="播放日文读音">${speaker}</button>`:'';
  const word=e=>`<span class="ja-word">${fixed(e.ja,'b')}${e.kana?fixed(e.kana,'small'):''}</span>`;
  // iOS reads aloud only right after a tap, so this stays inside the click.
  let speech;
  function speak(s){
    const S=root.speechSynthesis,voices=S.getVoices(),voice=voices.find(v=>/^ja/i.test(v.lang));
    if(voices.length&&!voice){root.CIA?.toast('这部设备没有日文语音，可在系统设置里下载。');return;}
    speech=new root.SpeechSynthesisUtterance(s);
    speech.lang='ja-JP';speech.rate=.9;
    if(voice)speech.voice=voice;
    S.cancel();S.speak(speech);
  }
  function source(e){
    if(!e.at||e.at==='*')return e.source?`<a class="term-source" href="${esc(e.source)}" target="_blank" rel="noopener noreferrer">资料来源 ↗</a>`:'';
    if(e.at[0]==='g')return `<a class="term-source" href="${GIAS}#page=${e.at.slice(1)}" target="_blank" rel="noopener noreferrer">IIA · 准则日文版 p. ${e.at.slice(1)} ↗</a>`;
    const p=root.Objectives.syllabusPages(e.at).find(v=>v.edition==='ja');
    return `<a class="term-source" href="${p.href}" target="_blank" rel="noopener noreferrer">IIA · Part ${e.at[0]} 日文考纲 p. ${p.page} ↗</a>`;
  }
  // "open" shows the full list, without an earlier search or a finished quiz.
  const path=(part=1)=>'#/learn/guide?part='+part+'&tab=ja&open=1';

  // ---------- Beside other content ----------
  const row=r=>all().byRow.get(r.id+'|'+r.en);
  const line=(C,r)=>{
    const e=on(C)&&row(r);
    return e?`<span class="ja-line">${word(e)}${say(e.ja)}</span>`:'';
  };
  // For searching: the word and its reading.
  const reading=r=>{const e=row(r);return e?e.ja+' '+e.kana:'';};
  const words=id=>!shown()?'':all().list.filter(e=>e.topics.includes(id)||e.items.includes(id)).map(e=>e.ja+' '+e.kana).join(' ');
  const items=(list,id)=>`<ul class="ja-list">${list.map(e=>{
    const [zh,en]=e.names[id]||[e.zh,e.en];
    return `<li>${word(e)}<span class="ja-mean">${esc(zh)}<small lang="en">${esc(en)}</small></span>${say(e.ja)}</li>`;
  }).join('')}</ul>`;
  const label=(C,zh,en)=>C.state.settings.lang==='en'?en:zh;
  const at=(id,max)=>{
    const {list}=all(),own=list.filter(e=>e.items.includes(id));
    return (own.length?own:list.filter(e=>e.kind==='exam'&&e.topics.includes(id.slice(0,3)))).slice(0,max);
  };
  function note(C,id){
    const list=on(C)?at(id,5):[];
    return list.length?`<details class="skill-tip ja-note"><summary>${label(C,'日文用语','Japanese terms')} · ${list.length}</summary>${items(list,id)}</details>`:'';
  }
  function lesson(C,t){
    const list=on(C)?all().list.filter(e=>e.kind==='exam'&&e.topics.includes(t.id)):[];
    return list.length?`<details class="ja-lesson"><summary>${label(C,'本节日文','Japanese terms in this lesson')} · ${list.length}</summary>${items(list)}
      <a class="btn sm" href="${path(t.part)}">${label(C,'全部日文用语','All Japanese terms')}</a></details>`:'';
  }
  // Three words a day: two of the topic being studied and one from the office.
  function daily(day,topic,part){
    const {list}=all(),n=Math.floor(Date.parse(day+'T00:00:00Z')/864e5);
    const exam=list.filter(e=>e.kind==='exam'),work=list.filter(e=>e.kind==='work'&&e.group!=='cia');
    const near=[e=>topic&&e.topics.includes(topic),e=>topic&&e.topics.some(id=>id.startsWith(topic.slice(0,2))),e=>e.part===part,()=>true];
    const pool=near.map(f=>exam.filter(f)).find(a=>a.length>=4)||exam;
    const pick=(a,k)=>a[(((n+k)%a.length)+a.length)%a.length];
    const two=[pick(pool,n),pick(pool,n+1)];
    return work.length?[...two,pick(work,0)]:[...two,pick(pool,n+2)];
  }
  function today(C,I){
    if(!on(C))return '';
    const a=I.step||I.now||{},topic=a.topic||a.section||'',part=I.live[0]?.k||1;
    return `<section class="card ja-today"><div class="line-title"><h2>今日日文</h2><a href="${path(+topic[0]||part)}">全部 <span aria-hidden="true" class="chev">›</span></a></div>
      ${items(daily(I.today,topic,part))}</section>`;
  }
  // Official titles of the Standards.
  const title=(kind,id)=>!shown()?'':D[kind]?.[id]?.[0]||'';
  const heading=(C,kind,id)=>on(C)&&title(kind,id)?fixed(title(kind,id),'div','std-title-ja'):'';
  const page=(C,id)=>on(C)&&D.standards[id]?{label:'日本語',page:D.standards[id][1],url:GIAS}:null;

  // ---------- The page ----------
  const key='cia_ja_v1';
  // Words to repeat, on this device only. A damaged or blocked store means none.
  function missed(){
    try{
      const v=JSON.parse(root.localStorage.getItem(key));
      return Array.isArray(v?.missed)?v.missed.filter(s=>typeof s==='string'):[];
    }catch{return [];}
  }
  function remember(list){try{root.localStorage.setItem(key,JSON.stringify({missed:list.slice(-200)}));}catch{}}
  function forget(){memory.quiz=null;try{root.localStorage.removeItem(key);}catch{}}
  const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  const near=(a,b)=>a.includes(b)||b.includes(a);
  // Words that mean nearly the same never stand in one question.
  const alike=[['往査','実地監査','実地調査'],['レッドフラッグ','危険信号'],['ヒアリング','質問','インタビュー'],
    ['最終的なコミュニケーション','監査報告書'],['指摘事項','発見事項'],['改善提案','改善のための提言'],
    ['改善措置の計画','改善計画書','是正措置','回答書'],['監査講評会','イグジット・コンファレンス'],['年度監査計画','内部監査の計画','リスク・ベースの監査計画'],
    ['外部監査人','会計監査人'],['内部通報制度','内部通報ホットライン'],['監査委員会','監査等委員会','監査役会'],['照合','証憑突合'],
    ['分析的レビュー','分析的手続'],['運用の有効性','運用状況の評価'],['コントロールの整備状況','整備状況の評価','整備状況の妥当性'],
    ['稟議','決裁'],['レビューの対象となる活動','被監査部門'],['証拠','証憑'],['フォローアップ','フォローアップ監査'],['上申','上申のプロセス']];
  const twins=(a,b)=>alike.some(g=>g.includes(a.ja)&&g.includes(b.ja));
  function question(e){
    const {list}=all();
    const other=list.filter(o=>o!==e&&!near(o.zh,e.zh)&&!near(o.en.toLowerCase(),e.en.toLowerCase())&&!near(o.ja,e.ja)&&!twins(o,e));
    const wrong=[];
    for(const o of [...mix(other.filter(o=>o.kind===e.kind&&(o.part===e.part||o.group===e.group))),...mix(other)]){
      if(wrong.length===3)break;
      if(!wrong.includes(o)&&wrong.every(w=>!near(w.zh,o.zh)))wrong.push(o);
    }
    return {e,options:mix([e,...wrong]),chosen:-1};
  }
  function begin(pool){
    const again=missed(),first=mix(pool.filter(e=>again.includes(e.ja))).slice(0,4);
    const rest=mix(pool.filter(e=>!first.includes(e)));
    const set=mix([...first,...rest].slice(0,7));
    return {queue:set.map(question),idx:0,total:set.length,right:0,miss:[]};
  }
  // Short Latin words match whole words, as on the terms page. For the rest, spaces
  // and the middle dot do not count, so リスクマネジメント finds リスク・マネジメント.
  function finder(raw){
    const {fold}=root.StudyLanguage,tidy=s=>fold(s.normalize('NFKC')),bare=s=>s.replace(/[\s・]/g,'');
    const tests=tidy(raw).split(/\s+/).filter(Boolean).map(t=>{
      if(/^[a-z]{1,3}$/.test(t)){
        const whole=new RegExp('\\b'+t+'\\b');
        return h=>whole.test(h.words);
      }
      const a=bare(t),b=bare(root.StudyTerms.common(t));
      return h=>h.text.includes(a)||h.text.includes(b);
    });
    return parts=>{
      const all=parts.map(tidy),h={words:all.join(' '),text:all.map(bare).join('|')};
      return tests.every(f=>f(h));
    };
  }
  const memory={mode:'all',query:'',quiz:null};
  const modes=[['all','全部'],['exam','考纲'],['work','日本公司'],['talk','常用句']];
  const scope=()=>all().list.filter(e=>memory.mode==='all'||memory.mode==='talk'||e.kind===memory.mode);
  function render(C,panel,open){
    if(!on(C)){
      panel.innerHTML='<section class="card"><p>日文用语已关闭。</p><button class="btn primary" id="ja-show">显示日文用语</button></section>';
      panel.querySelector('#ja-show').onclick=()=>{
        C.state.settings.ja='on';C.touchSettings();C.saveState();C.rerender();
      };
      return;
    }
    if(open){Object.assign(memory,{mode:'all',query:'',quiz:null});C.replaceHash(open);}
    if(memory.quiz)return quiz(C,panel);
    panel.innerHTML=`<section class="card ja-page">
      <div class="seg" role="group" aria-label="范围">${modes.map(([k,name])=>`<button data-ja-mode="${k}" aria-pressed="${k===memory.mode}" class="${k===memory.mode?'on':''}">${name}</button>`).join('')}</div>
      <div class="row filters"><input type="search" class="search-input" id="ja-search" aria-label="搜索日文用语" placeholder="日文、假名、中文、英文或考点" value="${esc(memory.query)}">
        <button class="btn primary" id="ja-quiz">自测 7 题</button></div>
      <p class="muted" id="ja-count" role="status"></p>
      <div id="ja-rows"></div>
    </section>`;
    const input=panel.querySelector('#ja-search');
    function update(){
      const talk=memory.mode==='talk',hit=finder(input.value);
      memory.query=input.value;
      const list=talk?lines(D.talk).filter(v=>hit(v)):scope().filter(e=>hit([e.ja,e.kana,e.find,e.tip,e.compare||'',...e.topics,...e.items]));
      // The word itself comes before entries that only mention it.
      if(!talk&&input.value.trim())list.sort((a,b)=>hit([b.ja,b.kana,b.find])-hit([a.ja,a.kana,a.find]));
      panel.querySelector('#ja-count').textContent=(talk?'句子 ':'用语 ')+list.length+(talk?' 句':' 条')+
        (memory.mode==='work'||talk?'。日本实务用语，不属于 CIA 考试范围。':'');
      panel.querySelector('#ja-rows').innerHTML=(talk?list.map(([ja,kana,zh,when])=>`<article class="ja-row ja-talk">
          <div class="ja-top">${word({ja,kana})}${say(ja)}</div><p>${esc(zh)}</p><span class="muted">${esc(when)}</span></article>`):
        list.map(e=>`<article class="ja-row" data-ja="${esc(e.ja)}">
          <div class="ja-top">${word(e)}${say(e.ja)}</div>
          <p>${esc(e.zh)} <span lang="en">${esc(e.en)}</span></p>
          ${e.tip?`<p class="ja-tip">${mark(e.tip)}</p>`:''}${e.compare?`<p class="ja-tip"><b>注意</b> ${mark(e.compare)}</p>`:''}
          <div class="row">${e.kind==='work'?`<span class="badge">${labels[e.group]||'日本公司'}</span>`:e.topics.slice(0,3).map(id=>`<a class="tag p${id[0]}" href="#/learn/${id}">${id}</a>`).join('')}
            ${e.at==='*'?'<span class="muted">按考纲措辞整理</span>':source(e)}</div>
        </article>`)).join('')||'<p class="muted">没有匹配的内容。试试其他关键词或范围。</p>';
      panel.querySelector('#ja-quiz').hidden=talk;
    }
    input.oninput=update;
    panel.querySelectorAll('[data-ja-mode]').forEach(b=>b.onclick=()=>{
      memory.mode=b.dataset.jaMode;
      panel.querySelectorAll('[data-ja-mode]').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',String(x===b));});
      update();
    });
    panel.querySelector('#ja-quiz').onclick=()=>{memory.quiz=begin(scope());quiz(C,panel);root.scrollTo({top:0,behavior:'instant'});};
    update();
  }
  // In a note, 「」 always holds Japanese. It keeps its own characters.
  const mark=s=>s.split(/「([^」]+)」/).map((v,i)=>i%2?'「'+fixed(v)+'」':esc(v)).join('');
  function quiz(C,panel){
    const s=memory.quiz,q=s.queue[s.idx];
    const leave=()=>{memory.quiz=null;render(C,panel);};
    if(!q){
      const list=[...new Set(s.miss)];
      panel.innerHTML=`<section class="card ja-quiz" id="ja-result"><h2 tabindex="-1">首次答对 ${s.right} / ${s.total}</h2>
        <p class="muted">${list.length?'下面的词以后会优先出现。':'这一组全部答对。'}自测不计入考试进度。</p>
        ${list.length?items(list):''}
        <div class="row"><button class="btn primary" id="ja-again">再测 7 题</button><button class="btn" id="ja-back">回到用语表</button></div></section>`;
      panel.querySelector('#ja-again').onclick=()=>{memory.quiz=begin(scope());quiz(C,panel);};
      panel.querySelector('#ja-back').onclick=leave;
      panel.querySelector('h2').focus({preventScroll:true});
      return;
    }
    const done=q.chosen>=0,ok=done&&q.options[q.chosen]===q.e;
    panel.innerHTML=`<section class="card ja-quiz" data-running>
      <div class="row between"><span class="muted">${s.idx<s.total?`第 ${s.idx+1} / ${s.total} 题`:'再答一次'}</span><button class="btn sm ghost" id="ja-stop">结束</button></div>
      <h2 class="ja-ask" tabindex="-1">${fixed(q.e.ja)}${say(q.e.ja)}</h2>
      ${done&&q.e.kana?`<p class="ja-kana">${fixed(q.e.kana)}</p>`:''}
      <div class="opts">${q.options.map((o,i)=>`<button class="opt ${done?(o===q.e?'right':i===q.chosen?'wrong':'dim'):''}" data-ja-opt="${i}" ${done?'disabled':''}>
        <span class="L">${'ABCD'[i]}</span><span class="ot">${esc(o.zh)}<span class="en" lang="en">${esc(o.en)}</span></span></button>`).join('')}</div>
      <div role="status">${done?`<p class="ja-verdict ${ok?'ok':'bad'}">${ok?'答对了':'这个词是「'+esc(q.e.zh)+'」'+(q.again?'，本组末尾会再出现':'')}</p>${q.e.tip?`<p class="ja-tip">${mark(q.e.tip)}</p>`:''}`:''}</div>
      ${done?`<div class="ja-foot"><button class="btn primary" id="ja-next">${s.idx===s.queue.length-1?'看结果':'下一题'}</button></div>`:''}
    </section>`;
    panel.querySelector('#ja-stop').onclick=leave;
    panel.querySelectorAll('[data-ja-opt]').forEach(b=>b.onclick=()=>{
      if(q.chosen>=0)return;
      q.chosen=+b.dataset.jaOpt;
      const good=q.options[q.chosen]===q.e,known=missed().filter(w=>w!==q.e.ja);
      if(s.idx<s.total){
        if(good){s.right++;remember(known);}
        else{s.miss.push(q.e);remember([...known,q.e.ja]);}
      }
      q.again=!good&&s.queue.length<s.total*3;
      if(q.again)s.queue.push(question(q.e));
      quiz(C,panel);
      panel.querySelector('#ja-next').focus({preventScroll:true});
      // Show the verdict and the button, also on a low window or a turned phone.
      const said=panel.querySelector('[role=status]').getBoundingClientRect(),foot=panel.querySelector('.ja-foot').getBoundingClientRect();
      const under=Math.max(said.bottom-foot.top+24,foot.bottom-root.innerHeight+24);
      if(under>24)root.scrollBy({top:under,behavior:'instant'});
    });
    const next=panel.querySelector('#ja-next');
    if(next)next.onclick=()=>{s.idx++;quiz(C,panel);panel.querySelector('.ja-ask')?.focus({preventScroll:true});root.scrollTo({top:0,behavior:'instant'});};
  }
  if(root.document)root.document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-say]');
    if(!b)return;
    // The button may stand in a summary or a link. It must only read aloud.
    e.preventDefault();e.stopPropagation();
    speak(b.dataset.say);
  },true);
  const api={all,on,shown,say,line,reading,words,note,lesson,today,daily,heading,title,page,render,path,question,begin,forget,mark,GIAS};
  if(typeof module!=='undefined')module.exports=api;
  root.StudyJapanese=api;
})(typeof window==='undefined'?globalThis:window);
