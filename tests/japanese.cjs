'use strict';
// Japanese terms in the browser: the characters stay Japanese, nothing touches the exam records.
const assert=require('node:assert/strict');
const {withSite}=require('./support.cjs');

withSite(async(browser,site)=>{
  const ctx=await browser.newContext({serviceWorkers:'block',locale:'zh-HK',viewport:{width:440,height:956},isMobile:true,hasTouch:true});
  const p=await ctx.newPage();
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>{throw e;});
  // Record what would be read aloud.
  await p.addInitScript(()=>{
    window.spoken=[];
    class U{constructor(t){this.text=t;}}
    Object.defineProperty(window,'SpeechSynthesisUtterance',{value:U,configurable:true});
    Object.defineProperty(window,'speechSynthesis',{value:{voices:[{lang:'ja-JP',name:'t'}],getVoices(){return this.voices;},cancel(){},speak(u){window.spoken.push([u.text,u.lang]);}},configurable:true});
  });
  await p.goto(site.base+'#/home');
  await p.waitForSelector('#begin-today');
  const go=async h=>{await p.evaluate(h=>CIA.go('#/'+h),h);await p.waitForSelector('#view h1, #q-next, .set-result, .test-room',{state:'attached'});};
  const state=()=>p.evaluate(()=>JSON.stringify({...CIA.state,meta:0}));
  // Every marked word on the page must be one of the words in the data, character for character.
  const pure=label=>p.evaluate(label=>{
    const {list}=StudyJapanese.all(),D=CIA_JA;
    const known=new Set([...list.flatMap(e=>[e.ja,e.kana,...[...(e.tip+(e.compare||'')).matchAll(/「([^」]+)」/g)].map(m=>m[1])]),
      ...D.talk.trim().split('\n').flatMap(l=>l.split('|').slice(0,2)),...['standards','principles','domains'].flatMap(k=>Object.values(D[k]).map(v=>v[0]))]);
    const nodes=[...document.querySelectorAll('[lang=ja][data-script=fixed]:not(a)')],bad=nodes.map(n=>n.textContent).filter(t=>!known.has(t));
    if(bad.length)throw Error(label+': '+bad.slice(0,3).join(' / '));
    return nodes.length;
  },label);

  assert.equal(await p.locator('.ja-today li').count(),3);
  assert.ok(await pure('home')>=3);
  const first=await p.locator('.ja-today .ja-word b').first().innerText();
  await p.locator('.ja-today .ja-say').first().click();
  assert.deepEqual(await p.evaluate(()=>window.spoken),[[first,'ja-JP']]);
  // Switching the Chinese script leaves the Japanese alone.
  for(const script of ['cn','outline','hk']){
    await p.locator('#mob-lang').click();
    await p.locator('[data-script='+script+']').first().click();
    await p.locator('#lang-close').click();
    assert.equal(await p.locator('.ja-today .ja-word b').first().innerText(),first,script);
    for(const h of ['learn/guide?part=1&tab=ja','learn/guide?part=1&tab=terms','learn/1A1','home']){await go(h);assert.ok(await pure(script+' '+h)>0,h);}
  }
  console.log('OK daily words, reading aloud and three Chinese scripts');

  // Search by Japanese, reading, Chinese in both scripts, English and item.
  await go('learn/guide?part=1&tab=ja');
  const search=p.locator('#ja-search'),rows=p.locator('.ja-row');
  const all=await rows.count();
  assert.ok(all>=174);
  for(const [q,want] of [['内部監査基本規程','内部監査基本規程'],['きてい','内部監査基本規程'],['风险偏好','リスク選好'],['風險偏好','リスク選好'],['risk appetite','リスク選好'],['1C5','リスク許容度'],['ごびゅう','重大な誤謬および脱漏'],
    ['稽核長','内部監査部門長'],['風險胃納','リスク選好'],['委外','アウトソーシング'],['ＣＡＥ','内部監査部門長'],['ＩＴ全般統制','IT全般統制'],
    ['リスクマネジメント','リスク・マネジメントのフレームワーク'],['ﾘｽｸ選好','リスク選好'],['Internal audit engagement','個々の内部監査業務']]){
    await search.fill(q);
    assert.ok(await p.locator('[data-ja="'+want+'"]').count()===1,q);
    assert.ok(await rows.count()<all/3,q);
  }
  await search.fill('監査役');
  assert.equal(await rows.first().getAttribute('data-ja'),'監査役');
  await search.fill('IT');
  assert.deepEqual(await rows.evaluateAll(n=>n.map(e=>e.dataset.ja).sort()),['IT全般統制','IT業務処理統制','情報セキュリティ']);
  for(const odd of ['zzzz','(',')','[a','\\','*+?'])
    {await search.fill(odd);assert.ok(await rows.count()<all,odd);}
  await p.locator('[data-ja-mode=talk]').click();
  await search.fill('ごかくにんください');
  assert.ok(await rows.count()>0);
  await p.locator('[data-ja-mode=all]').click();
  await search.fill('');
  for(const mode of ['exam','work','talk','all']){
    await p.locator('[data-ja-mode='+mode+']').click();
    assert.ok(await rows.count()>0,mode);
    assert.equal(await p.locator('#ja-quiz').isVisible(),mode!=='talk');
    await pure(mode);
  }
  assert.equal(await rows.count(),all);

  // Seven questions. A wrong word comes back, and the exam records do not change.
  const before=await state();
  await p.evaluate(()=>localStorage.setItem('cia_ja_v1','{broken'));
  await p.locator('#ja-quiz').click();
  const missed=[];
  assert.equal(await p.locator('#tabbar').isVisible(),false);
  for(let i=0;i<9;i++){
    await p.waitForSelector('[data-ja-opt]');
    await p.waitForTimeout(460);
    const right=await p.evaluate(()=>{
      const ja=document.querySelector('.ja-ask [lang=ja]').textContent,e=StudyJapanese.all().list.filter(e=>e.ja===ja);
      const texts=[...document.querySelectorAll('[data-ja-opt] .en')].map(n=>n.textContent);
      return texts.findIndex(t=>e.some(e=>e.en===t));
    });
    assert.ok(right>=0);
    const word=await p.locator('.ja-ask [lang=ja]').innerText();
    const wrong=i===1||i===4;
    if(wrong)missed.push(word);
    if(i>=7)assert.equal(word,missed[i-7]);
    await p.locator('[data-ja-opt="'+(wrong?(right+1)%4:right)+'"]').click();
    assert.equal(await p.locator('.opt.right').count(),1);
    assert.equal(await p.locator('.ja-verdict.'+(wrong?'bad':'ok')).count(),1);
    await pure('quiz');
    if(wrong)assert.match(await p.locator('.ja-verdict').innerText(),/末尾會再出現/);
    // The verdict and the button are on the screen without scrolling.
    const at=async s=>{const b=await p.locator(s).boundingBox();return [b.y,b.y+b.height];};
    const [,said]=await at('.ja-verdict'),[top,end]=await at('#ja-next');
    assert.ok(said<=top+1&&end<=956,JSON.stringify([said,top,end]));
    if(i===3){await go('home');await go('learn/guide?part=1&tab=ja');}
    await p.locator('#ja-next').click();
  }
  assert.match(await p.locator('#ja-result h2').innerText(),/5 \/ 7/);
  assert.deepEqual((await p.locator('#ja-result .ja-word b').allInnerTexts()).sort(),missed.slice().sort());
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('cia_ja_v1')).missed.sort()),missed.slice().sort());
  // "All" opens the list, not the old result. The tab does the same.
  await go('home');
  await p.locator('.ja-today .line-title a').click();
  await p.waitForSelector('.ja-row');
  assert.equal(await rows.count(),all);
  await search.fill('りんぎ');
  await go('learn/1C5');
  await p.locator('.ja-lesson summary').click();
  await p.locator('.ja-lesson>.btn').click();
  await p.waitForSelector('.ja-row');
  assert.equal(await search.inputValue(),'');
  assert.equal(await rows.count(),all);
  assert.ok(!(await p.evaluate(()=>location.hash)).includes('open'));
  // Two taps on "next" in the same place never answer the following question.
  await p.locator('#ja-quiz').click();
  for(let i=0;i<4;i++){
    await p.waitForTimeout(460);
    await p.locator('[data-ja-opt="'+i+'"]').click();
    const b=await p.locator('#ja-next').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
    await p.touchscreen.tap(x,y);await p.touchscreen.tap(x,y);
    await p.waitForTimeout(80);
    assert.equal(await p.locator('.ja-verdict').count(),0);
  }
  await p.locator('#ja-stop').click();
  // At the end of a set the tab bar returns under the finger. It must not react.
  await p.locator('#ja-quiz').click();
  for(let i=0;i<30&&!await p.locator('#ja-result').count();i++){
    await p.waitForTimeout(460);
    await p.evaluate(()=>{const ja=document.querySelector('.ja-ask [lang=ja]').textContent,ens=StudyJapanese.all().list.filter(e=>e.ja===ja).map(e=>e.en);
      [...document.querySelectorAll('[data-ja-opt]')].find(b=>ens.includes(b.querySelector('.en').textContent)).click();});
    const b=await p.locator('#ja-next').boundingBox(),x=b.x+b.width*.3,y=b.y+b.height/2;
    for(let n=0;n<4;n++){await p.touchscreen.tap(x,y);await p.waitForTimeout(120);}
  }
  assert.equal(await p.locator('#ja-result').count(),1);
  assert.match(await p.evaluate(()=>location.hash),/tab=ja/);
  await p.waitForTimeout(460);
  await p.locator('#ja-back').click();
  // At the limit of repeats the text no longer promises another one.
  await p.locator('#ja-quiz').click();
  let turns=0;
  for(;turns<30&&!await p.locator('#ja-result').count();turns++){
    const wrong=await p.evaluate(()=>{const ja=document.querySelector('.ja-ask [lang=ja]').textContent,ens=StudyJapanese.all().list.filter(e=>e.ja===ja).map(e=>e.en);
      const t=[...document.querySelectorAll('[data-ja-opt] .en')].map(n=>n.textContent);const i=t.findIndex(t=>!ens.includes(t));document.querySelector('[data-ja-opt="'+i+'"]').click();return i;});
    assert.ok(wrong>=0);
    if(turns===20)assert.ok(!/再出現/.test(await p.locator('.ja-verdict').innerText()));
    await p.evaluate(()=>document.querySelector('#ja-next').click());
  }
  assert.equal(turns,21);
  assert.equal(await p.locator('#tabbar').isVisible(),true);
  await p.locator('#ja-again').click();
  await p.waitForSelector('[data-ja-opt]');
  await p.locator('#ja-stop').click();
  assert.equal(await rows.count(),all);
  assert.equal(await state(),before,'the quiz changed the exam records');
  // Starting over also forgets the words to repeat.
  assert.ok(await p.evaluate(()=>!!localStorage.getItem('cia_ja_v1')));
  await p.evaluate(()=>StudyJapanese.forget());
  assert.equal(await p.evaluate(()=>localStorage.getItem('cia_ja_v1')),null);
  console.log('OK search, ranges, seven questions and untouched exam records');

  // Standards, lessons and feedback.
  await p.locator('#mob-gias').click();
  await p.locator('#gias-search').fill('專案督導主管');
  await p.waitForTimeout(250);
  assert.equal(await p.locator('.modal [data-ref-id="12.3"]').count(),1);
  await p.locator('#gias-search').fill('内部監査基本規程');
  await p.waitForTimeout(250);
  assert.equal(await p.locator('.modal [data-ref-id="6.2"]').count(),1);
  assert.match(await p.locator('.modal [data-ref-id="6.2"] .std-title-ja').innerText(),/^内部監査基本規程$/);
  assert.match(await p.locator('.modal [data-ref-id="6.2"] .std-original a[lang=ja]').getAttribute('href'),/standards-japanese\.pdf#page=40$/);
  await pure('standards');
  await p.locator('#close-gias').click();
  await go('learn/1C5');
  await p.locator('.ja-lesson summary').click();
  const open=()=>p.locator('.ja-lesson').evaluate(n=>n.open);
  assert.equal(await open(),true);
  await p.locator('.ja-lesson .ja-say').first().click();
  assert.equal(await open(),true,'the speaker closed the list');
  await go('practice?mode=path&step=lesson&topic=1C5');
  await p.waitForSelector('[data-opt]');
  assert.equal(await p.locator('.ja-word').count(),0,'Japanese before the answer');
  await p.locator('[data-opt="0"]').click();
  await p.waitForSelector('.explain');
  assert.equal(await p.locator('.ja-note').count(),1);
  await pure('feedback');
  await p.locator('#q-save').click();
  await p.waitForSelector('#begin-today');
  // None in a running mock.
  await go('practice?mode=mock&part=1&paper=sprint');
  await p.locator('#start-mock').click();
  await p.waitForSelector('.test-room');
  assert.equal(await p.locator('.ja-word,.ja-note,.std-title-ja').count(),0);
  await p.evaluate(()=>CIA.clearStudySessions?.());
  await p.goto(site.base+'#/home');await p.reload();await p.waitForSelector('#view h1');
  console.log('OK standards, lesson, feedback and none during a mock');

  await go('learn/exam?at=japan');
  await p.waitForSelector('#guide-japan');
  assert.match(await p.locator('#guide-japan').innerText(),/日本内部監査協会[\s\S]*在留カード/);
  assert.ok(await p.locator('#guide-japan li').count()>=8);
  // The switch hides it everywhere, survives a reload and can be turned back on.
  await p.locator('#mob-lang').click();
  await p.locator('[data-japanese=off]').click();
  assert.equal(await p.locator('[data-japanese=off]').getAttribute('aria-pressed'),'true');
  await p.locator('#lang-close').click();
  await p.reload();await p.waitForSelector('#view h1');
  assert.equal(await p.evaluate(()=>CIA.state.settings.ja),'off');
  for(const h of ['home','learn','learn/1C5','learn/guide?part=1&tab=terms','learn/exam','plan'])
    {await go(h);assert.equal(await p.locator('.ja-word,.ja-today,.ja-lesson,[lang=ja],#guide-japan').count(),0,h);}
  // Words that are not shown give no results either.
  await go('learn/guide?part=1&tab=terms');
  for(const [word,n] of [['監査',0],['上申',0],['稽核',1]]){
    await p.locator('#term-search').fill(word);
    assert.equal(!!await p.locator('[data-term]').count(),!!n,word);
  }
  await go('home');
  await p.locator('.prefs-link').click();
  assert.equal(await p.locator('.preferences a[href*="tab=ja"]').count(),0);
  await p.locator('#prefs-close').click();
  await go('learn/guide?part=1&tab=ja');
  assert.equal(await p.locator('[lang=ja]').count(),0);
  await p.locator('#ja-show').click();
  await p.waitForSelector('.ja-row');
  assert.equal(await p.evaluate(()=>CIA.state.settings.ja),'on');
  await go('home');
  assert.equal(await p.locator('.ja-today li').count(),3);
  // Two devices: an older version drops these choices but keeps the time stamps.
  const kept=await p.evaluate(()=>{
    const full=JSON.parse(JSON.stringify(CIA.state));
    full.settings={...full.settings,ja:'off',path:'fast'};full.meta={...full.meta,settingsAt:5000,planAt:5000,updatedAt:9000,resetAt:0};
    full.plan.routes={1:{start:'2027-01-04',exam:'',minutes:25,days:[1,2],updated:4000,weeks:6,retake:{date:'2026-12-19',sections:['1A']}}};
    const old=JSON.parse(JSON.stringify(full));
    delete old.settings.ja;delete old.settings.path;delete old.plan.routes[1].retake;
    const pick=s=>[s.settings.ja,s.settings.path,s.plan.routes[1].retake?.date];
    const later=JSON.parse(JSON.stringify(old));later.meta.settingsAt=8000;later.plan.routes[1].updated=8000;later.settings.lang='zh';
    const chosen=JSON.parse(JSON.stringify(full));chosen.settings.ja='on';chosen.settings.path='all';chosen.meta.settingsAt=9000;
    const m=CIA.mergeStates;
    // A reset on the older device does not bring the hidden words back.
    const gone=JSON.parse(JSON.stringify(old));gone.meta.resetAt=99000;gone.meta.updatedAt=99000;
    if(m(full,gone).settings.ja!=='off'||m(gone,full).settings.ja!=='off')throw new Error('reset lost the choice');
    return {tie:[pick(m(full,old)),pick(m(old,full))],later:[pick(m(full,later)),pick(m(later,full)),m(full,later).settings.lang],chosen:[pick(m(full,chosen)),pick(m(chosen,full))]};
  });
  assert.deepEqual(kept,{tie:[['off','fast','2026-12-19'],['off','fast','2026-12-19']],later:[['off','fast','2026-12-19'],['off','fast','2026-12-19'],'zh'],
    chosen:[['on','all','2026-12-19'],['on','all','2026-12-19']]});
  console.log('OK turning Japanese off and on, and two devices with different versions');

  for(const [w,scale] of [[320,'normal'],[375,'xl'],[430,'normal'],[768,'normal'],[1024,'normal'],[1366,'large']]){
    await p.setViewportSize({width:w,height:900});
    await p.evaluate(s=>{CIA.state.settings.scale=s;CIA.applyTheme();},scale);
    for(const h of ['home','learn','learn/guide?part=1&tab=ja','learn/guide?part=1&tab=terms','learn/1A5','learn/exam']){
      await go(h);
      await p.evaluate(()=>document.querySelectorAll('.ja-lesson').forEach(d=>d.open=true));
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),h+' @ '+w);
    }
    await go('learn/guide?part=1&tab=ja');
    await p.locator('#ja-quiz').click();
    await p.waitForSelector('[data-ja-opt]');
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'quiz @ '+w);
    await p.locator('#ja-stop').click();
  }
  // Without speech in the browser there is simply no button.
  const plain=await browser.newContext({serviceWorkers:'block',locale:'zh-HK',viewport:{width:440,height:900}}),q=await plain.newPage();
  await q.addInitScript(()=>{Object.defineProperty(window,'speechSynthesis',{value:undefined});});
  await q.goto(site.base+'#/home');await q.waitForSelector('.ja-today');
  assert.equal(await q.locator('.ja-say').count(),0);
  assert.equal(await q.locator('.ja-today li').count(),3);
  // On a computer, a tablet or a turned phone the verdict and the button come into view.
  await p.evaluate(()=>{CIA.state.settings.scale='normal';CIA.applyTheme();});
  for(const [width,height] of [[1366,768],[1024,768],[956,440]]){
    await p.setViewportSize({width,height});
    await go('learn/guide?part=1&tab=ja&open=1');
    await p.locator('#ja-quiz').click();
    for(let i=0;i<4;i++){
      await p.waitForSelector('[data-ja-opt]:not([disabled])');
      await p.evaluate(i=>document.querySelector('[data-ja-opt="'+i+'"]').click(),i);
      const [top,end]=await p.evaluate(()=>[document.querySelector('.ja-verdict').getBoundingClientRect().top,document.querySelector('#ja-next').getBoundingClientRect().bottom]);
      assert.ok(top>60&&end<=height,[width,height,top,end].join(' '));
      await p.evaluate(()=>document.querySelector('#ja-next').click());
    }
    await p.evaluate(()=>document.querySelector('#ja-stop').click());
  }
  console.log('OK every width, larger text and a browser without speech');
}).catch(error=>{console.error(error);process.exit(1);});
