// DOM tests run entirely in memory. No browser, network calls or authentication.
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),zlib=require('node:zlib'),path=require('node:path');
const {JSDOM,VirtualConsole}=require('jsdom');
const STORE='cia-study-v3',DRAFT='cia-study-current-v3';
const pages={};
function fixture(t,opt={}){
  const name=opt.name||'index.html';
  if(!pages[name]){
    const html=fs.readFileSync(path.join(__dirname,'../'+name),'utf8');
    const bank=JSON.parse(zlib.gunzipSync(Buffer.from(html.match(/id="dataset">([^<]+)<\/script>/)[1],'base64')));
    const source=html.split('<script>')[1].split('boot().catch')[0];
    pages[name]={bank,source,html:html.split('<script type="application/octet-stream"')[0]+'</body></html>'};
  }
  const {bank,source,html}=pages[name],errors=[];
  const vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.detail||e));
  const dom=new JSDOM(html,{url:'https://study.example/'+name+'#/'+(opt.route||'home'),virtualConsole:vc,runScripts:'outside-only'});
  const w=dom.window,d=w.document;
  const noop=()=>{};w.scrollBy=w.scrollTo=w.HTMLElement.prototype.scrollIntoView=noop;
  w.matchMedia=()=>({matches:true});w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  w.HTMLDialogElement.prototype.close=function(){this.open=false;};
  let time=Math.max(Date.now(),opt.draft?.updated||0);w.Date.now=()=>time;
  Object.defineProperty(d,'hidden',{configurable:true,value:false});
  const advance=n=>{time+=n*1000;};
  if(opt.store)w.localStorage.setItem(STORE,JSON.stringify(opt.store));
  if(opt.legacy)w.localStorage.setItem('cia_study_app_v1',JSON.stringify(opt.legacy));
  if(opt.draft)w.localStorage.setItem(DRAFT,JSON.stringify(opt.draft));
  if(opt.entries)for(const [k,v] of Object.entries(opt.entries))w.localStorage.setItem(k,v);
  t.after(()=>{w.close();if(errors.length)throw errors[0];});
  const $=sel=>d.querySelector(sel),all=sel=>Array.from(d.querySelectorAll(sel));
  const run=()=>JSON.parse(w.localStorage.getItem(DRAFT));
  const saved=()=>JSON.parse(w.localStorage.getItem(STORE));
  const check=()=>{if(errors.length)throw errors[0];};
  const click=(a,k)=>{
    const sel='[data-act="'+a+'"]'+(k===undefined?'':'[data-arg="'+k+'"]');
    const el=$(sel);assert.ok(el&&!el.disabled,'expected enabled '+sel+' on '+w.location.hash);
    el.click();check();
  };
  const nav=hash=>{
    w.history.replaceState(null,'','#/'+hash);w.dispatchEvent(new w.HashChangeEvent('hashchange'));check();
  };
  const form=(id)=>{
    const el=$('form[data-form="'+id+'"]');assert.ok(el,id+' form');
    el.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));check();
  };
  const select=(s,v)=>{const el=$(s);el.value=v;el.dispatchEvent(new w.Event('change',{bubbles:true}));check();};
  const bankCopy=JSON.parse(JSON.stringify(bank));w.payload=bankCopy;
  w.eval(source+'\nrunApp(window.payload);');check();
  const item=id=>bankCopy.questions.find(x=>x.id===id);
  function answer(correct=true){
    const r=run(),q=item(r.ids[r.index]);
    const i=r.orders[r.index].indexOf(String((q.answer+(correct?0:1))%4));advance(20);click('answer',i);
  }
  const input=(s,v)=>{const el=$(s);el.value=v;el.dispatchEvent(new w.Event('input',{bubbles:true}));check();};
  return {dom,w,d,$,all,click,nav,form,answer,run,saved,advance,select,input,check,item};
}
test('mixed seven, feedback, choices cannot be revised, cause, notes and correct shuffling',t=>{
  const {$,all,click,run,saved,answer,input,form,nav,w}=fixture(t);
  assert.match($('h1').textContent,/今日/);assert.equal(all('.course').length,3);
  click('daily',0);assert.equal(run().ids.length,7);assert.equal(all('button.choice').length,4);
  click('guess');click('mark');answer(true);
  assert.equal(all('button.choice').length,0);
  assert.ok($('#feedback.good'));assert.equal(all('.right-choice').length,1);
  click('note');input('textarea[name="note"]','<img src=x onerror=alert(1)>理解');form('note');
  assert.ok(!$('.personal-note img'));assert.match($('.personal-note').textContent,/onerror/);
  click('next');answer(false);assert.ok($('.you-chose'));
  click('cause',run().id+'_1_role');assert.equal(run().errors[1],'role');
  click('next');for(let i=2;i<7;i++){answer(true);click('next');}
  assert.equal(run(),null);assert.ok($('.result'));
  const id=Object.keys(saved().runs)[0],rec=saved().runs[id];
  assert.equal(rec.ids.length,7);assert.match($('.result-score').textContent,/86%/);
  click('check-report',id+'_weak');nav('check?id='+id);
  assert.ok($('#feedback'));assert.match($('.review-steps').textContent,/1 \/ 2/);
  click('check-next');assert.ok($('.wrong-choice'));
  nav('report?id='+id);click('new-cases');
  const v=run();assert.ok(v.ids.every(x=>!rec.ids.includes(x)));assert.equal(v.mode,'transfer');
  assert.equal(v.ids.length,2);assert.equal(new Set(v.ids.map(x=>x.split('-')[0])).size,new Set(rec.ids.slice(0,2).map(x=>x.split('-')[0])).size);
  assert.ok(w.location.hash.endsWith('run'));
});
test('drill resume keeps answer order and time, staged practice, ending a partial run',t=>{
  const one=fixture(t,{name:'zh-cn.html',route:'practice?mode=daily'});
  one.answer(false);one.click('next');one.click('session-lang','en');
  const draft=one.run();const two=fixture(t,{store:one.saved(),draft,route:'run'});
  assert.deepEqual(two.run().orders,draft.orders);assert.equal(two.run().index,1);
  assert.ok(!two.$('.trans'));two.click('prev');assert.ok(two.$('.wrong-choice'));
  two.click('next');two.click('leave');two.click('end');
  const saved=two.saved();assert.ok(saved.runs[draft.id].finish);
  two.nav('review');assert.equal(two.all('.review-row').length,1);
  two.click('review-start');assert.equal(two.run().ids.length,1);
});
test('timed flow keeps grading hidden, rewrites answers, marks questions, navigation, calculator and auto-submit',t=>{
  const f=fixture(t,{route:'exam?part=2'}),{click,answer,run,$,all,w}=f;
  click('exam-lang','en');click('begin-exam','2_quick');click('launch-exam','2_quick');
  assert.equal(run().ids.length,20);assert.equal(run().duration,1440);
  assert.equal(run().lang,'en');assert.ok(!$('.trans'));assert.ok(!$('.feedback'));
  answer(false);answer(true);assert.equal(all('button.choice').length,4);
  assert.ok(!$('.right-choice'));assert.ok(!$('.feedback'));
  click('flag');click('next');click('navigator');click('nav-filter','flag');
  assert.equal(all('.num').length,1);click('number',0);assert.ok($('.choice.picked'));
  click('calc');['4','÷','2','='].forEach(k=>click('calc-key',k));assert.equal($('#readout').textContent,'2');
  click('close');click('pad');f.input('#exam-pad','10 and 5');click('close');click('pad');assert.equal($('#exam-pad').value,'10 and 5');click('close');
  const d=run();const j=fixture(t,{store:f.saved(),draft:d,route:'home'});
  assert.equal(j.run().deadline,d.deadline);assert.equal(j.run().orders[0],d.orders[0]);assert.ok(j.$('#timer'));
  j.advance(1500);j.w.document.dispatchEvent(new j.w.Event('visibilitychange'));j.check();
  assert.equal(j.run(),null);assert.equal(j.saved().runs[d.id].finish,d.deadline);
  assert.match(j.$('.result-score').textContent,/5%/);assert.match(j.$('.result-score').textContent,/19/);
  j.nav('review');assert.equal(j.all('.review-row').length,19);
  assert.ok(w.location.hash.endsWith('run'));
});
test('opening a complete independent exam flags it as used and repeat attempts do not count as fresh',t=>{
  const u=fixture(t,{route:'exam?part=1'});if(!u.$('.sealed'))return t.skip('Development build without complete papers');
  const {click,run,saved,nav}=u;
  click('begin-exam','1_paper_A');click('launch-exam','1_paper_A');
  assert.equal(run().ids.length,125);assert.ok(run().seen.every(x=>!x));assert.ok(saved().used['1A']);
  const id=run().id;u.answer();click('submit');click('end');
  const s=saved();assert.equal(s.runs[id].form,'A');assert.ok(s.runs[id].finish);
  nav('exam?part=1');click('begin-exam','1_paper_A');click('launch-exam','1_paper_A');
  assert.ok(run().seen.every(Boolean));assert.equal(run().ids.length,125);
});
test('library renders every lesson, standards, frameworks and definitions, including “123.” paragraphs safely',t=>{
  const u=fixture(t,{route:'library'});
  const {click,nav,$,all,input}=u;
  const links=all('.lesson-entry');assert.equal(links.length,62);
  for(const a of links){
    nav(a.hash.slice(2));const id=new URL(a.href).hash.split('id=')[1],lesson=u.w.payload.lessons[id];
    const block=$('.key-lesson');
    assert.ok(block,id);assert.doesNotMatch($('.prose').textContent,/\[object Object\]|undefined|NaN|\*\*|<br\s*\/?>|###|\|---/,id);
    for(const table of all('.prose table'))for(const row of table.rows)
      assert.equal(row.cells.length,table.rows[0].cells.length,id+' table');
    assert.equal(all('.key-lesson>ul>li').length,lesson.keyPoints.length);
    assert.equal(all('.key-lesson [lang=en] li').length,lesson.keyPoints.length);
    for(const {zh,en} of lesson.keyPoints)for(const value of [zh,en])
      assert.ok(block.textContent.includes(value.replace(/[*`]/g,'').slice(0,10)),id+' key point '+value);
  }
  nav('library');click('lib-tab','standards');assert.equal(all('#lib-results details .standard-entry').length,52);
  assert.equal(all('#lib-results a[href*="#page="]').length,53);
  for(const k of Object.values(u.w.payload.gias.standards)){
    assert.ok(Number.isInteger(k.page)&&k.page>=17&&k.page<=114,k.id);
    assert.equal(k.reqZh.length,k.reqEn.length,k.id);
  }
  input('#lib-search','7.1');assert.match($('#lib-results').textContent,/7\.1/);input('#lib-search','');
  click('lib-tab','frameworks');assert.equal(all('#lib-results>details').length,8);
  click('lib-tab','terms');assert.ok(all('#lib-results>details').length>40);
  input('#lib-search','mandate');assert.match($('#lib-results').textContent,/mandate/i);
  nav('sources');assert.ok(all('.prose a[target="_blank"]').length>=11);
});
test('all filters, study plan editor and script-independent preferences',t=>{
  const u=fixture(t,{route:'practice'});
  const {nav,$,click,select,run,form,saved}=u;
  select('select[name=range]','2C');select('select[name=topic]','2C1');
  select('select[name=count]','7');select('select[name=lang]','zh');
  form('practice');assert.ok(run().ids.every(x=>x.startsWith('2C1-')));assert.equal(run().lang,'zh');
  click('leave');click('end');nav('plan');
  click('edit-plan');$('input[name=minutes]').value=45;
  $('input[name=done2]').checked=true;
  form('plan');assert.ok(saved().plans[2].done);assert.equal(saved().plans[0].minutes,45);
  nav('plan?tab=progress');assert.equal(u.all('.evidence').length,3);
  nav('settings');click('theme','dark');assert.equal(u.d.documentElement.dataset.theme,'dark');
  click('scale','large');click('part',3);assert.equal(saved().settings.part,3);
  nav('home');click('daily',3);assert.ok(run().ids.every(x=>x[0]==='3'));
});
test('WhatsApp preview shares only item and order, link reproduces exact choices and rejects a fabricated key',t=>{
  const f=fixture(t,{route:'settings'});
  f.click('share');const preview=f.$('#question-text').value;
  assert.match(preview,/order=/);assert.ok(!preview.includes('token='));
  assert.ok(f.$('a[href^="https://wa.me/"]'));
  const url=preview.split('\n').at(-1),hash=new URL(url).hash;
  const share=fixture(t,{route:hash.slice(2)});
  assert.equal(share.run().mode,'shared');assert.equal(share.run().ids.length,1);
  assert.equal(share.run().orders[0],hash.split('=').at(-1));
  for(const el of share.all('.choice-body>span:first-child'))assert.ok(preview.includes(el.textContent));
  const bad=fixture(t,{route:'practice?q=1A1-01&order=1233'});assert.ok(!bad.run());
  const reserved=fixture(t,{route:'practice?q=1A1-A01&order=0123'});assert.ok(!reserved.run());
});

test('WhatsApp 7 preserves language and permutations, accepts pasted answers, schedules guesses, no replay credit',t=>{
  const f=fixture(t,{route:'whatsapp'});
  const address=()=>new URL(f.w.location.href);
  const key=()=>new URLSearchParams(address().hash.split('?')[1]).get('set');
  const first=key();
  const entries=first.split('_').map(s=>s.split('.'));
  assert.equal(entries.length,7);assert.equal(new Set(entries.map(x=>x[0])).size,7);
  assert.equal(f.all('.packet-stem').length,7);
  assert.deepEqual([1,2,3].map(p=>entries.filter(x=>x[0][0]===String(p)).length),[3,2,2]);
  for(const [id,ord] of entries){
    assert.ok(!f.item(id).form);assert.ok(f.saved().opened[id]);assert.equal(new Set(ord).size,4);
  }
  f.click('packet-lang','en');assert.equal(first,key());
  const card=f.$('#share-text').value;
  assert.ok(!/token=|secret=|answers?=|&id=/.test(card));
  const shared=new URL(f.$('a[href^="https://wa.me/"]').href).searchParams.get('text').split('\n').at(-1);
  assert.equal(shared,address().href);assert.equal(card.split('\n').at(-1),shared);
  const g=fixture(t,{route:new URL(shared).hash.slice(2)});
  assert.equal(g.$('#share-text').value,card);
  const picks=entries.map(([id,order],i)=>{
    const q=g.item(id),block=g.all('.packet-stem')[i].textContent;
    assert.ok(card.includes(q.stemEn));
    const sorted=order.split('').map((idx,j)=>'ABCD'[j]+'. '+q.options[idx].en);
    assert.equal(block,[(i+1)+'. '+q.stemEn,...sorted].join('\n'));
    return 'ABCD'[order.indexOf(String((q.answer+(i===4?1:0))%4))]+(i===1?'?':'');
  });
  for(const bad of ['ABCD','aabbccde','ABCDABCX','AAAAABCD','1A 3A 2A 4A 5A 6A 7A','?abcdefg','A??BBBBBB']){
    g.input('#packet-input',bad);assert.ok(g.$('#packet-submit').disabled);
  }
  g.input('#packet-input',picks.map((s,i)=>(i+1)+' '+s).join('，').toLowerCase());
  assert.equal(g.$('#packet-submit').disabled,false);
  g.form('packet');assert.ok(g.$('.result'));assert.match(g.$('.result-score').textContent,/86%/);
  const [rec]=Object.values(g.saved().runs);
  assert.equal(rec.mode,'packet');assert.equal(rec.guesses[1],true);
  assert.ok(rec.seen.every(Boolean));assert.ok(rec.times.every(x=>!x));
  assert.equal(rec.lang,'en');assert.ok(rec.finish);assert.equal(g.run(),null);
  g.nav('review');assert.equal(g.all('.review-row').length,2);
  g.nav(new URL(shared).hash.slice(2));assert.ok(!g.$('#packet-submit'));assert.equal(Object.keys(g.saved().runs).length,1);
  g.nav('whatsapp');assert.notEqual(g.w.location.href,shared);
});
test('WhatsApp 7 rejects invalid, repeated and reserved IDs without marking them as seen',t=>{
  const u=fixture(t);
  const base=['1A1-01','1A2-01','1A3-01','1A4-01','1A5-01','1A6-01'].map(id=>id+'.0123').join('_');
  for(const bad of ['1A1-01.0123','1A1-A01.0123','1A7-01.1111','bad.0123','__proto__.0123','1A7-01.0123.more','']){
    u.nav('whatsapp?set='+base+'_'+bad);assert.ok(!u.$('#packet-input'));assert.ok(!u.saved()?.opened['1A1-A01']);
  }
  u.nav('whatsapp');const old=u.w.location.href;
  u.input('#packet-input','ＡＢ？ＣＤＢＡＣ');assert.equal(u.$('#packet-submit').disabled,false);
  u.click('packet-change');u.click('packet-confirm');assert.notEqual(u.w.location.href,old);
  assert.equal(u.$('#packet-input').value,'');
});

test('targeted drills from standards only use matching training questions, no decimal figures as links',t=>{
  const u=fixture(t,{route:'library'});
  u.click('lib-tab','standards');u.click('std-drill','15.2');
  const r=u.run();
  assert.equal(r.ids.length,7);
  for(const id of r.ids){
    const q=u.item(id);assert.ok(!q.form);assert.ok(q.ref.split(' ').includes('15.2'),id);
  }
  u.answer(false);u.click('std-pop','15.2');
  assert.match(u.$('#modal a').href,/#page=114$/);
  const b=fixture(t,{route:'practice?q=2B5-01&order=3021'});
  b.answer(false);assert.equal(b.all('[data-act=std-pop][data-arg="1.2"]').length,0);
});


test('both script editions search the Traditional syllabus, local terms and English, with direct sources',t=>{
  for(const name of ['index.html','zh-cn.html']){
    const f=fixture(t,{name,route:'library?type=guide'});
    const {click,input,nav,all,$,w,run}=f;
    assert.equal(w.payload.glossary.length,128);
    assert.equal(new Set(w.payload.glossary.flatMap(g=>g.ids)).size,62);
    for(const [term,result,source] of [
      ['風險胃納','Risk appetite','1-syllabus-cht.pdf#page=8'],
      ['风险偏好','Risk appetite','1-syllabus-cht.pdf#page=8'],
      ['Chief Audit Executive','稽核長','1-syllabus-cht.pdf#page=1'],
      ['專案工作程式','Engagement work program','2-syllabus-cht.pdf#page=4'],
      ['QAIP','品質確信與改進計畫','3-syllabus-cht.pdf#page=4']
    ]){
      input('#lib-search',term);
      assert.ok($('.vocab-row').textContent.includes(result));
      assert.ok($('.vocab-row a').href.endsWith(source));
    }
    input('#lib-search','稽核長');click('lib-tab','lessons');
    assert.ok(all('a.lesson-entry').some(a=>a.hash.endsWith('id=1A2')));
    click('lib-tab','standards');assert.ok(all('.standard-entry').length>1);
    click('lib-tab','terms');assert.match($('#lib-results').textContent,/稽核長/);
    nav('library?type=guide&q='+encodeURIComponent('走穿測試'));
    click('topic','2B1');assert.equal(run().ids.length,7);
    assert.ok(run().ids.every(x=>x.startsWith('2B1-')&&!f.item(x).form));
    assert.ok(!$('.vocab'));f.answer();assert.ok($('#feedback .vocab'));
  }
});
test('Traditional syllabus wording changes display only and persists across resume and scoring',t=>{
  const f=fixture(t,{route:'exam?part=1'});
  f.click('exam-lang','guide');assert.ok(f.$('.guide-note'));
  f.click('begin-exam','1_paper_A');f.click('launch-exam','1_paper_A');
  const ids=f.run().ids,i=ids.findIndex(id=>f.item(id).guide?.[0]?.includes('稽核長'));
  assert.ok(i>=0);
  f.click('navigator');f.click('number',i);
  const x=f.run(),q=f.item(ids[i]);
  assert.equal(x.lang,'guide');
  assert.equal(f.$('.stem').textContent,q.guide[0]);
  assert.ok(!f.$('.trans,.vocab,.feedback,.right-choice'));
  const g=fixture(t,{store:f.saved(),draft:x,route:'run'});
  assert.equal(g.$('.stem').textContent,q.guide[0]);
  g.all('.choice .choice-body').forEach((c,j)=>{
    const k=Number(x.orders[i][j]);
    assert.equal(c.textContent,q.guide[k+1]||q.options[k].zh);
  });
  g.answer();g.click('submit');g.click('end');
  assert.equal(g.saved().runs[x.id].lang,'guide');
  assert.equal(g.saved().runs[x.id].answers[i],q.answer);
});

test('delayed new scenarios are accessible from the plan and count separately from repeating the original',t=>{
  const {run,item,answer,click,nav,$,advance}=fixture(t,{route:'practice?mode=daily'});
  const original=run().ids[0],q=item(original);
  assert.ok(!$('.ref-line'));answer(false);
  assert.ok($('.ref-line').textContent.includes(q.concept));
  click('leave');click('end');nav('plan?tab=progress');
  assert.equal($('[data-act="pending"]'),null);
  advance(86400);nav('plan?tab=progress');click('pending');
  const r=run();assert.equal(r.mode,'transfer');assert.equal(r.ids.length,1);
  assert.notEqual(r.ids[0],original);assert.equal(item(r.ids[0]).concept,q.concept);
  answer();click('next');assert.match($('.result').textContent,/換情境再答/);
  nav('plan?tab=progress');assert.ok($('#content').textContent.includes(original+' → '+r.ids[0]));
});

test('full calendar tab renders six distinct mocks, excludes them from in-day goals and starts a daily set',t=>{
  const {click,all,run,$}=fixture(t,{route:'plan'});
  click('plan-tab','calendar');assert.equal(all('.week-line').length,16);
  assert.equal(all('.week-line a[href*="exam?part="]').length,6);
  assert.ok($('.weekly-list').textContent.includes('模擬卷'));
  click('daily',0);assert.equal(run().ids.length,7);
});

test('each of the nine sealed papers can be completed from the timer to feedback across display languages',t=>{
  const u=fixture(t),seen=new Set();
  for(const k of [1,2,3])for(const [f,lang] of [['A','zh'],['B','en'],['C','guide']]){
    u.nav('exam?part='+k);
    assert.equal(u.all('.sealed').length,3);
    const arg=k+'_paper_'+f;
    u.click('exam-lang',lang);u.click('begin-exam',arg);u.click('launch-exam',arg);
    const r=u.run(),n=k===1?125:100;
    assert.equal(r.lang,lang);assert.equal(r.duration,k===1?9000:7200);
    assert.ok(r.seen.every(x=>!x));
    for(let i=0;i<n;i++){
      const id=r.ids[i],q=u.item(id);
      assert.ok(!seen.has(id));seen.add(id);
      assert.equal(q.form,f);
      assert.equal(q.part,k);
      assert.equal(u.$('.stem').textContent,lang==='guide'?q.guide?.[0]||q.stemZh:lang==='en'?q.stemEn:q.stemZh);
      const expected=r.orders[i].indexOf(String(q.answer));
      const select=i%19?(expected):(expected+1)%4;
      u.advance(30);u.click('answer',select);
      assert.equal(u.all('button.choice[aria-pressed=true]').length,1);
      assert.ok(!u.$('#feedback,.right-choice,.wrong-choice'));
      if(i===0)u.click('flag');
      u.click('next');
    }
    assert.equal(u.all('.num.answered').length,n);
    u.click('nav-filter','flag');assert.equal(u.all('.num').length,1);
    u.click('number',0);
    u.answer(true);u.click('submit');u.click('end');
    const done=u.saved().runs[r.id],correct=n-Math.floor((n-1)/19);
    assert.equal(done.answers.filter((v,i)=>v===u.item(r.ids[i]).answer).length,correct);
    assert.equal(done.times.reduce((s,a)=>s+a,0),n*30+20);
    assert.equal(u.run(),null);
    assert.ok(u.$('.result-score').textContent.includes(correct+' / '+n));
    assert.ok(u.$('.result').textContent.includes('全卷初見'));
    assert.equal(u.all('.pace-row').length,5);
    u.click('check-report',r.id+'_weak');u.nav('check?id='+r.id);
    assert.ok(u.$('.wrong-choice,.you-chose'));assert.ok(u.$('.right-choice'));
    assert.equal(u.$('[data-act=share]'),null);
    u.click('check-filter','flag');assert.equal(u.all('.wrong-choice').length,0);
  }
  assert.equal(seen.size,975);
  assert.equal(Object.keys(u.saved().runs).length,9);
  u.nav('plan?tab=progress');
  assert.equal(u.all('.evidence').length,3);
  assert.equal(u.all('.evidence .list-row').length,6);
  u.nav('home');assert.ok(u.$('.hero a[href*="report?id="]'));
});


test('direct decision practice is filterable and uses a different scenario the next day',t=>{
  const u=fixture(t,{route:'skills'});
  assert.equal(u.all('.skill-line').length,24);
  u.click('skill-more');assert.equal(u.all('.skill-line').length,48);
  u.select('#skill-section','3D');u.select('#skill-topic','3D6');
  assert.ok(u.all('.skill-line').every(x=>x.textContent.includes('3D6')));
  assert.equal(u.all('.skill-line').length,4);
  u.click('skill-kind','untouched');u.click('skill-mix');
  let r=u.run();assert.equal(r.mode,'skills');assert.equal(r.ids.length,4);
  assert.equal(new Set(r.ids.map(id=>u.item(id).tag)).size,4);
  assert.ok(r.ids.every(id=>!u.item(id).form&&u.item(id).topicId==='3D6'));
  const original=r.ids[0];
  u.answer(false);u.click('leave');u.click('end');
  u.advance(86400);u.nav('skills?topic=3D6');
  u.click('skill-kind','weak');assert.equal(u.all('.skill-line').length,1);
  assert.match(u.$('.skill-line').textContent,/換情境/);
  u.click('skill-one');r=u.run();
  assert.equal(r.ids.length,1);assert.notEqual(r.ids[0],original);
  assert.equal(u.item(original).tag,u.item(r.ids[0]).tag);
  u.answer();u.click('next');assert.match(u.$('.result').textContent,/換情境再答/);
  u.nav('skills');u.click('part','1');assert.equal(u.$('#skill-section').value,'all');
  u.click('skill-mix');assert.equal(u.run().ids.length,7);
  assert.ok(u.run().ids.every(x=>x.startsWith('1')&&!u.item(x).form));
});


test('WhatsApp touch entry survives a reload, supports targeted edits and keeps solutions out of the exercise',t=>{
  const u=fixture(t,{route:'whatsapp'});
  const key='cia-study-whatsapp-v1-drafts';
  const shared=u.$('#share-text').value;
  u.input('#packet-input','private text that must not be stored');
  assert.ok(!u.w.localStorage.getItem(key).includes('private'));
  u.input('#packet-input','答案： 1) A 2. B');
  u.click('packet-key','?');u.click('packet-key','C');u.click('packet-key','D');
  assert.equal(u.$('#packet-input').value,'A B? C D');
  u.click('packet-key','del');u.click('packet-lang','en');
  const store=Object.fromEntries(Object.entries(u.w.localStorage));
  const w=fixture(t,{route:'whatsapp',entries:store});
  assert.equal(w.$('#packet-input').value,'A B? C');
  assert.ok(w.w.location.hash.endsWith('&lang=en'));
  for(const ch of 'DABC')w.click('packet-key',ch);
  assert.equal(w.$('#packet-submit').disabled,false);
  w.click('packet-index',1);w.click('packet-key','D');
  assert.equal(w.$('#packet-input').value,'A D? C D A B C');
  w.click('packet-index',1);w.click('packet-key','?');
  assert.equal(w.$('#packet-input').value,'A D C D A B C');
  w.click('packet-key','?');
  assert.equal(w.$('#packet-input').value,'A D C D A B C?');
  const clean=w.$('#share-text').value;
  assert.ok(!clean.includes('A D C D A B C?'));
  w.form('packet');
  assert.equal(w.w.localStorage.getItem(key),null);
  const [r]=Object.values(w.saved().runs);
  assert.equal(r.guesses[6],true);assert.equal(r.guesses[1],undefined);
  w.click('packet-report');
  const text=w.$('#question-text').value;
  for(const [i,id]of r.ids.entries()){
    const q=w.item(id);
    assert.ok(text.includes(q.stemEn));
    assert.ok(text.includes('答案 '+'ABCD'[r.orders[i].indexOf(String(q.answer))]));
    assert.ok(!shared.includes(q.explanationZh));assert.ok(!clean.includes(q.explanationZh));
  }
  assert.ok(!text.includes('token=')&&!text.includes('/whatsapp?set='));
});

