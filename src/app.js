const tabs={home:['今日','home'],practice:['刷题','pen'],exam:['模考','exam'],review:['错题','review'],plan:['计划','plan']};
function shell(page,html){
  const active=({whatsapp:'practice',skills:'practice',lesson:'library',history:'plan',sources:'library',report:'practice',check:'practice'})[page]||page;
  return `<header class="bar"><div class="bar-inner">
    ${link('home',logo()+'<span>CIA <b>备考通</b></span>','brand')}
    <nav class="main-nav" aria-label="主要功能">${Object.entries(tabs).map(([k,[s,i]])=>
      `<a href="#/${k}" ${active===k?'aria-current="page"':''}>${icon(i,20)}<span>${s}</span></a>`).join('')}</nav>
    <div class="bar-tools"><a class="tool-link ${active==='library'?'on':''}" href="#/library" aria-label="教材与搜寻">${icon('book')}<span>教材</span></a>
    <a class="ib ${active==='settings'?'on':''}" href="#/settings" aria-label="设置">${icon('settings',21)}</a></div>
  </div></header>
  <main id="content" tabindex="-1"><div id="status-warning" role="alert">${esc(warning)}</div>${html}</main>
  <footer><span>CIA 备考通 · 2025 考纲</span><div class="actions">${link('sources','学习依据')}${link('settings','进度备份')}</div></footer>`;
}
function missing(){return empty('info','找不到这项记录','请返回主页，或检查备份档。',link('home','返回今日','btn primary'));}
function render(reset=true){
  if(taken)return;
  const {path,params}=route();
  if(changed){
    const v=L(STORE);
    if(v)try{state=R.merge(state,R.read(JSON.parse(v)));lastStored=v;applyTheme();}catch{storageWarning();}
    changed=false;
  }
  if(expire())return;
  if(timed(draft)&&path!=='run')return go('run',true);
  if(path==='run'&&!draft)return go('home',true);
  if(path!=='run'&&entered)stopClock();
  refresh();
  document.body.classList.toggle('in-run',path==='run');
  if(path==='run'){redrawQuestion(reset);return;}
  if(path==='practice'&&(params.has('q')||params.get('mode')==='daily')){
    const id=params.get('q'),order=params.get('order');
    if(!id&&draft)return go('run',true);
    if(draft?.mode==='shared'&&draft.ids[0]===id&&draft.orders[0]===order)return go('run',true);
    if(id&&(!own(Q,id)||Q[id].form||!E.choiceOrder(order))){say('题目链接无效');return go('practice',true);}
    if(!id)return startDay(part);
    if(draft){history.replaceState(null,'','#/practice');app.innerHTML=shell('practice',practice());}
    return launch([id],Q[id].part,'shared',{order});
  }
  let html;
  switch(path){
    case 'home':html=home();break;
    case 'practice':html=practice();break;
    case 'skills':html=skillPage(params);break;
    case 'whatsapp':html=packetPage(params);break;
    case 'exam':html=exam();break;
    case 'review':html=review();break;
    case 'plan':html=planPage(params.get('tab'));break;
    case 'settings':html=settingsPage();break;
    case 'sources':html=sourcePage();break;
    case 'library':
      if(['terms','guide','standards','lessons','frameworks'].includes(params.get('type'))){
        libType=params.get('type');libSection='all';libSearch=params.get('q')||'';libLimit=45;
      }
      html=libraryPage(params);break;
    case 'lesson':html=lessonPage(params.get('id'));break;
    case 'report':html=reportPage(params.get('id'));break;
    case 'check':html=checkPage(params.get('id'));break;
    case 'history':html=title('练习记录','包括本机已交卷及已结束的练习',menuParts())+
      (historyPanel(1000)||empty('pen','还没有完成的记录','完成一组练习后，可以在这里逐题检讨。',link('practice','开始练习','btn')));break;
    default:html=missing();
  }
  const y=scrollY;
  app.innerHTML=shell(path,html);
  if(path==='whatsapp')showPacketInput();
  if(path==='practice')updatePool($('form[data-form="practice"]'));
  if(path==='library'&&$('#lib-section'))$('#lib-section').disabled=libType==='frameworks';
  if(reset){scrollTo(0,0);$('#content')?.focus({preventScroll:true});}
  else scrollTo(0,y);
}
function selectPart(k){
  setSettings({part:k});scope=reason='all';reviewCount=30;libSection='all';resetSkills();render(false);
}
function changeScript(v){
  if(v===script||!['hk','cn'].includes(v))return;
  const target=v==='hk'?'zh-hk.html':'zh-cn.html';
  if(document.documentElement.dataset.standalone==='yes'){
    return say('请打开完整离线包内的 '+target);
  }
  location.href='./'+target+location.hash;
}
function selectedTopic(id){
  const t=own(T,id)?T[id]:S[id];if(!t)return;
  const ids=E.shuffle(t.bank).sort((a,b)=>Number(!!m.seen[a])-Number(!!m.seen[b])||(m.items[a]?.lastAt||0)-(m.items[b]?.lastAt||0));
  launch(ids.slice(0,7),t.part,'topic');
}
function resetLib(){
  libLimit=45;
  history.replaceState(null,'','#/library');render(false);
}
function act(kind,arg,el){
  if(taken&&kind!=='reload')return location.reload();
  if(expire())return;
  const [a,b,c]=arg.split('_');
  switch(kind){
    case 'close':closePop();break;
    case 'reload':location.reload();break;
    case 'part':selectPart(+arg);break;
    case 'set-lang':setSettings({lang:arg});render(false);break;
    case 'scale':setSettings({scale:arg});render(false);break;
    case 'theme':setSettings({theme:arg});render(false);break;
    case 'exam-lang':setSettings({examLang:arg});render(false);break;
    case 'script':changeScript(arg);break;
    case 'edit-plan':planDialog();break;
    case 'plan-tab':go('plan?tab='+arg,true);break;
    case 'method':methodDialog();break;
    case 'daily':closePop();startDay(+arg);break;
    case 'again':{
      const r=state.runs[arg];startDay(r.part,r.ids);break;
    }
    case 'topic':selectedTopic(arg);break;
    case 'skill-kind':skillKind=arg;skillLimit=24;render(false);break;
    case 'skill-clear':resetSkills();render(false);break;
    case 'skill-more':skillLimit+=24;render(false);break;
    case 'skill-mix':practiseSkills('');break;
    case 'skill-one':practiseSkills(arg);break;
    case 'single':launch([arg],Q[arg].part,'mistakes');break;
    case 'transfer':transfer([...new Set([...E.pendingChecks(m,+arg),...E.reviewOrder(m,+arg,'trouble')])],+arg);break;
    case 'variant-one':transfer([arg],Q[arg].part);break;
    case 'pending':transfer(E.pendingChecks(m,+arg),+arg);break;
    case 'related':closePop();launch(b.split(',').filter(id=>own(Q,id)&&!Q[id].form&&!m.seen[id]),+a,'topic');break;
    case 'do-due':launch(E.reviewOrder(m,+arg).slice(0,7),+arg,'recall');break;
    case 'review-filter':filter=arg;reason='all';reviewCount=30;render(false);break;
    case 'review-more':reviewCount+=30;render(false);break;
    case 'variant-filter':transfer(reviewPool(),part);break;
    case 'review-start':launch(reviewPool().slice(0,7),part,filter==='due'?'recall':'mistakes');break;
    case 'resume':go('run',true);break;
    case 'replace':swapRun();break;
    case 'mark':tickMark(arg,el);if(route().path==='review'&&filter==='star')render(false);break;
    case 'note':noteEditor(arg);break;
    case 'explain':showExplanation(arg);break;
    case 'answer':choose(+arg);break;
    case 'flag':toggleRun('flags');break;
    case 'guess':toggleRun('guesses');break;
    case 'cause':changeError(draft?.id===a?draft:state.runs[a],+b,c);break;
    case 'session-lang':draft.lang=arg;commitDraft();redrawQuestion(false);break;
    case 'prev':moveTo(draft.index-1);break;
    case 'next':moveTo(draft.index+1);break;
    case 'leave':leaveRun();break;
    case 'pause':pauseRun();break;
    case 'end':finishRun();break;
    case 'exam-part':
      setSettings({examPart:+arg});go('exam?part='+arg,true);break;
    case 'begin-exam':confirmExam(arg);break;
    case 'launch-exam':launchExam(arg);break;
    case 'number':moveTo(+arg);break;
    case 'navigator':navFilter='all';showNavigator();break;
    case 'nav-filter':navFilter=arg;showNavigator();break;
    case 'submit':confirmSubmit();break;
    case 'calc':calculator();break;
    case 'calc-key':calcKey(arg);break;
    case 'pad':pad();break;
    case 'check-report':summaryIndex=0;nowReview=b;go('check?id='+a);break;
    case 'check-filter':summaryIndex=0;nowReview=arg;render();break;
    case 'check-next':summaryIndex++;render();break;
    case 'check-prev':summaryIndex--;render();break;
    case 'new-cases':{
      const r=state.runs[arg];transfer(troubleIds(r),r.part,r.ids);break;
    }
    case 'studied':stampKV('lessons',arg,!state.lessons[arg]?.value);render(false);break;
    case 'learn-pop':pop('考点 '+arg,lessonSummary(arg),'wide');break;
    case 'std-pop':pop('准则摘要',standardText(G.standards[arg]),'wide');break;
    case 'domain-pop':pop('领域一 · 内部审计的目的',purposeText(),'wide');break;
    case 'std-drill':standardDrill(arg);break;
    case 'framework-pop':pop(esc(G.frameworks[arg].titleZh),frameworkText(G.frameworks[arg]),'wide');break;
    case 'lib-tab':libType=arg;resetLib();break;
    case 'lib-more':libLimit+=60;updateLibrary();break;
    case 'clear-search':libSearch='';libSection='all';resetLib();break;
    case 'share':shareQuestion(a,b);break;
    case 'packet-lang':
      if(['zh','en'].includes(arg)&&readSet(packetNow)){
        packetLanguage=arg;
        history.replaceState(null,'','#/whatsapp?set='+packetNow+'&lang='+arg);render(false);
      }
      break;
    case 'packet-send':sendPacket();break;
    case 'packet-key':packetKey(arg);break;
    case 'packet-index':packetCursor=packetCursor===+arg?-1:+arg;showPacketInput();break;
    case 'packet-report':packetReport(arg);break;
    case 'packet-change':
      if(packetInput.trim())pop('换一组练习？','<p>这组尚未批改的答案会清除。</p><div class="actions">'+btn('close','继续作答')+btn('packet-confirm','换题','','btn primary')+'</div>');
      else changePacket();
      break;
    case 'packet-confirm':changePacket();break;
    case 'shared':launch([a],Q[a].part,'shared',{order:b});break;
    case 'copy':{
      const box=(modal.open&&$('#question-text',modal))||$('#share-text');
      if(!box)break;
      const fallback=()=>{const wrap=box.closest('details');if(wrap)wrap.open=true;box.focus();box.select();try{say(document.execCommand('copy')?'已复制':'已选取，请手动复制');}catch{say('已选取，请手动复制');}};
      if(navigator.clipboard?.writeText)navigator.clipboard.writeText(box.value).then(()=>say('已复制')).catch(fallback);
      else fallback();break;
    }
    case 'export':exportFile();break;
    case 'raw':download('CIA-unread-'+date()+'.json',lastStored||L(LEGACY));break;
    case 'import':$('#import-file').click();break;
    case 'merge':mergeFile();break;
    case 'sync':syncDialog();break;
    case 'sync-now':doSync(connection);break;
    case 'sync-end':if(connection)connection.cancelled=true;disconnect();break;
  }
}
document.addEventListener('click',e=>{
  const nav=e.target.closest('a');
  if(nav&&nav.getAttribute('href')==='#content'){
    e.preventDefault();$('#content')?.focus();return;
  }
  if(nav?.getAttribute('href')?.startsWith('#/')){
    if(timed(draft)){e.preventDefault();return;}
    if(modal.open)closePop();
    if(location.hash===nav.getAttribute('href')){e.preventDefault();render();}
    return;
  }
  const el=e.target.closest('button[data-act]');
  if(el&&!el.disabled){e.preventDefault();act(el.dataset.act,el.dataset.arg||'',el);}
});
document.addEventListener('submit',e=>{
  const form=e.target,f=new FormData(form);
  e.preventDefault();
  switch(form.dataset.form){
    case 'practice':launch(customPool(form).slice(0,+f.get('count')),part,'custom',{lang:f.get('lang')});break;
    case 'plan':savePlan(f);break;
    case 'packet':gradePacket();break;
    case 'note':stampKV('notes',f.get('id'),f.get('note').trim());closePop();render(false);say('已储存笔记');break;
    case 'sync':doSync({id:f.get('gist').trim(),token:f.get('token').trim(),auto:f.has('auto')});break;
  }
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.form?.dataset.form==='practice'){
    if(el.name==='range')el.form.elements.topic.innerHTML=topicOptions(el.value);
    updatePool(el.form);
  }
  if(el.id==='import-file'){importFile(el.files?.[0]);el.value='';}
  if(el.id==='skill-section'){skillSection=el.value;skillTopic='all';skillLimit=24;render(false);}
  if(el.id==='skill-topic'){skillTopic=el.value;skillLimit=24;render(false);}
  if(el.id==='rev-scope'){scope=el.value;reviewCount=30;render(false);}
  if(el.id==='rev-reason'){reason=el.value;reviewCount=30;render(false);}
  if(el.id==='lib-section'){libSection=el.value;resetLib();}
});
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.id==='lib-search'){
    libSearch=el.value;libLimit=45;updateLibrary();
  }
  if(el.id==='exam-pad')examPad=el.value;
  if(el.id==='packet-input'){packetCursor=-1;showPacketInput();}
});
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||e.isComposing||e.repeat||e.target.closest('input,textarea,select,summary'))return;
  if(modal.open){
    if($('#readout')){
      const k=({Enter:'=',Backspace:'⌫','-':'−','*':'×','/':'÷'})[e.key]||e.key;
      if(/^[\d.+×÷−=⌫%]$/.test(k)){e.preventDefault();calcKey(k);}
    }
    return;
  }
  if(!draft||route().path!=='run'||taken)return;
  const k=e.key.toLowerCase();
  if(/^[abcd1234]$/.test(k)){
    e.preventDefault();choose(/[1-4]/.test(k)?+k-1:ABC.indexOf(k.toUpperCase()));return;
  }
  if(k==='f'&&timed(draft)){e.preventDefault();toggleRun('flags');}
  if(k==='arrowleft'){e.preventDefault();moveTo(draft.index-1);}
  if((k==='arrowright'||k==='enter'&&!e.target.closest('button,a'))&&(timed(draft)||picked(draft.answers[draft.index]))){
    e.preventDefault();moveTo(draft.index+1);
  }
});
window.addEventListener('hashchange',()=>{closePop();render();});
window.addEventListener('pagehide',()=>{if(draft&&!taken)stopClock();});
window.addEventListener('pageshow',e=>{if(e.persisted)render(false);});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(draft&&!taken)stopClock();return;}
  if(expire())return;
  if(draft&&route().path==='run'){uiTime=entered=Date.now();updateTime();}
  else if(!modal.open&&(changed||m.today!==date()))render(false);
});
window.addEventListener('online',syncLater);
load();applyTheme();render();
setInterval(updateTime,500);
if('serviceWorker' in navigator&&location.protocol!=='file:'&&!document.documentElement.dataset.standalone){
  navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
