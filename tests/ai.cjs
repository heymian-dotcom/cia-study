// The AI features against a stand-in for both services. SUITE runs one group.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {serve}=require('./support.cjs'),{mock,KEYS,joined,sealed}=require('./ai-mock.cjs');
const groups={
  // Without a key nothing changes; the key never leaves its own store.
  async connect({page,go,p,api,keys}){
    await keys(null);
    assert.equal(api.log.length,0);
    const quiet=async()=>assert.equal(await p.locator('.ask-tutor,.ai-today,.tutor,[data-ask-lesson]').count(),0);
    for(const h of ['home','learn/1C5','review'])await go(h).then(quiet);
    await page.drill('1C5',2);await page.miss();
    assert.equal(await p.locator('.explain').count(),1);await quiet();
    assert.equal(api.log.length,0,'a request without a key');
    await go('learn');await p.locator('.ai-link').click();
    // The login comes first. This address has no passkeys, so a password must do.
    assert.equal(await p.locator('[data-join]').count(),0);
    const word=async(a,b=a)=>{await p.locator('#gate-new').fill(a);await p.locator('#gate-again').fill(b);};
    await word('kabutocho-2027','kabutocho-2028');await p.locator('#gate-make .primary').click();assert.match(await p.locator('.ai-error:visible').innerText(),/不一樣/);
    assert.equal(await p.locator('#gate-plain').isVisible(),false);
    await word('kabutocho-2027');await p.locator('#gate-make .primary').click();await p.waitForSelector('#gate-plain:visible');
    await p.locator('#gate-plain').click();await p.waitForSelector('#key-openai');
    await p.locator('#key-openai').fill('sk');await p.locator('[data-join=openai] button').click();
    assert.match(await p.locator('.ai-error:visible').innerText(),/密鑰/);
    assert.equal(api.log.length,0);
    api.fail.push({status:401,body:{error:{code:'invalid_api_key',message:'x'}}});
    await p.locator('#key-openai').fill(KEYS.openai);await p.locator('[data-join=openai] button').click();
    await p.waitForFunction(()=>/不接受/.test(document.querySelector('.ai-error:not([hidden])')?.textContent||''));
    assert.ok(!(await p.evaluate(()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage))).includes('sk-'));
    await p.locator('[data-join=openai] button').click();await p.waitForSelector('[data-drop=openai]');
    await p.locator('#key-claude').fill(KEYS.claude);await p.locator('[data-join=claude] button').click();await p.waitForSelector('[data-drop=claude]');
    // The page, the study state, an export and the sync payload are free of both keys.
    const secret=[KEYS.openai,KEYS.claude].map(k=>k.slice(12,30));
    const found=await p.evaluate(secret=>{
      const hits=[],look=(name,v)=>{if(secret.some(s=>String(v).includes(s)))hits.push(name);};
      look('page',document.documentElement.outerHTML);look('state',JSON.stringify(CIA.state));look('normal',JSON.stringify(CIA.normalizeState(CIA.state)));
      for(const k of Object.keys(localStorage))look(k,localStorage[k]);
      return hits;
    },secret);
    assert.deepEqual(found,[]);
    await go('plan?tab=stats');
    const [file]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>document.getElementById('exp-json').click())]);
    const text=require('node:fs').readFileSync(await file.path(),'utf8');
    assert.ok(text.includes('qStats')&&!secret.some(s=>text.includes(s)));
    for(const r of api.log)assert.ok(!r.raw.includes('sk-'));
    // Both keys may be tested at the same time.
    await go('learn/ai');for(const h of ['openai','claude'])await p.locator('[data-drop='+h+']').click();
    api.delay=400;
    await p.locator('#key-openai').fill(KEYS.openai);await p.locator('#key-claude').fill(KEYS.claude);
    await p.locator('[data-join=openai] button').click();await p.waitForTimeout(120);await p.locator('[data-join=claude] button').click();
    await p.waitForFunction(()=>document.querySelectorAll('[data-drop]').length===2);
    // A key pasted while the other one is tested stays in its field.
    for(const h of ['openai','claude'])await p.locator('[data-drop='+h+']').click();
    await p.locator('#key-openai').fill(KEYS.openai);await p.locator('[data-join=openai] button').click();await p.locator('#key-claude').fill(KEYS.claude);
    await p.waitForSelector('[data-drop=openai]');assert.equal(await p.locator('#key-claude').inputValue(),KEYS.claude);
    await p.locator('[data-join=claude] button').click();await p.waitForSelector('[data-drop=claude]');
    // The card shows the truth when the page was drawn anew, or left, during the test.
    for(const leave of [false,true]){
      await p.locator('[data-drop=openai]').click();await p.locator('#key-openai').fill(KEYS.openai);await p.locator('[data-join=openai] button').click();await p.waitForTimeout(80);
      if(leave){await go('home');await go('learn/ai');}else await p.evaluate(()=>CIA.rerender({preserveScroll:true}));
      await p.waitForSelector('[data-drop=openai]');await p.waitForTimeout(300);assert.equal(await p.locator('[data-drop]').count(),2,'left '+leave);
    }
    api.delay=0;
    // A reset clears what the tutor knows about the learner, not the key.
    await p.evaluate(()=>{StudyTutor.note(v=>{v.misses.push({id:'1A1-01',day:'2026-01-01',at:1,why:'x',reason:0,second:0});});CIA.resetAllState();});
    assert.deepEqual(await p.evaluate(()=>[localStorage.getItem('cia_ai_log_v1'),StudyAI.on()]),[null,true]);
    await go('learn/ai');
    await p.locator('[data-drop=openai]').click();await p.locator('[data-drop=claude]').click();
    await p.waitForFunction(()=>!document.querySelector('[data-drop]'));
    assert.ok(!(await p.evaluate(()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage))).includes('sk-'));
  },
  // Reason, hint, second try, comment. The study record counts the first answer only.
  async hold({page,go,p,api,keys}){
    await keys(['openai']);
    await page.drill('2A3',6);
    const {id,right}=await page.miss();
    await p.waitForSelector('.tutor');
    const hidden=async()=>{
      assert.equal(await p.locator('.explain,.skill-note,.opt.right,.term-note,[data-reason]').count(),0);
      assert.ok(await p.locator('#q-next').isDisabled());
      assert.ok(!(await p.locator('.tutor').innerText()).includes(right.zh));
    };
    await hidden();
    // Before the hint, typing without a click in the field chooses and saves nothing.
    const kept=await p.evaluate(()=>JSON.stringify(CIA.state.bookmarks));await p.keyboard.type('because');await hidden();
    assert.equal(await p.evaluate(()=>JSON.stringify(CIA.state.bookmarks)),kept);
    const before=await p.evaluate(id=>JSON.stringify([CIA.state.qStats[id],CIA.state.journal[id],CIA.state.wrongSrs[id]]),id);
    await p.keyboard.press('Enter');await hidden();
    await p.locator('[data-tutor-hint]').click();
    assert.equal(api.log.length,0,'a hint without a reason');
    // Typing keeps the letters: no shortcut answers or bookmarks.
    await p.locator('#tutor-why').pressSequentially('abs 我以为 ERP 都查得到');
    await p.locator('[data-tutor-hint]').click();
    await p.waitForSelector('.tutor .tutor-say');await hidden();
    assert.match(await p.locator('.tutor-mine').innerText(),/^abs 我以为 ERP 都查得到$/);
    const sent=api.log[0].body;
    assert.ok(sent.input[0].content.includes('我以为')&&sent.input[0].content.includes('"correct"'));
    await p.waitForTimeout(470);
    await p.locator('[data-try]').first().click();
    await p.waitForSelector('.explain');await p.waitForSelector('.tutor.after .tutor-say');
    assert.equal(await p.locator('.opt.right').count(),1);
    const after=await p.evaluate(id=>JSON.stringify([CIA.state.qStats[id],CIA.state.journal[id],CIA.state.wrongSrs[id]]),id);
    assert.equal(after,before,'the second try changed the record');
    await p.locator('#tutor-rule').fill('先看清单从哪里来');await p.locator('[data-tutor-keep]').click();
    assert.equal(await p.evaluate(id=>CIA.state.notes[id].value,id),'先看清单从哪里来');
    assert.equal(await p.locator('textarea[data-note]').inputValue(),'先看清单从哪里来');
    // Redrawing keeps the comment and asks nothing again.
    const n=api.log.length;
    await p.locator('#q-bm').click();assert.equal(await p.locator('.tutor.after .tutor-say').count(),1);assert.equal(api.log.length,n);
    // A hint that gives the answer away is replaced by the rule of the lesson.
    for(const say of ['答案其实是 B，对吗？','想想这个：'+'#RIGHT#']){
      await p.locator('#q-next').click();await p.waitForTimeout(470);
      const m=await page.miss();
      api.reply.hint={question:say.replace('#RIGHT#',m.right.zh),gives_away:false};const n=api.log.length;
      await p.locator('[data-tutor-reason="3"]').click();
      await p.locator('[data-tutor-hint]').click();await p.waitForSelector('.tutor .tutor-say');
      const shown=await p.locator('.tutor .tutor-say').innerText();
      assert.ok(!shown.includes('答案其實')&&!shown.includes('想想這個'),shown);
      assert.equal(api.log.length,n+2,'a revealing hint is asked for once more');
      assert.equal(shown,await p.evaluate(()=>StudyLanguage.text(StudyCoach.reasons[3][1])));
      assert.equal(await p.evaluate(id=>CIA.state.qStats[id].reason,m.id),3);
      await p.locator('[data-tutor-pass]').click();await p.waitForSelector('.explain');
    }
    delete api.reply.hint;
    // Every spare hint and every rule of the leak check, over the whole bank.
    const bank=await p.evaluate(()=>{
      const out={spare:[],own:[],article:0};
      for(const q of CIA.QUESTIONS.filter(q=>!q.form)){
        const s={id:q.id,order:[0,1,2,3],chosen:(q.answer+1)%4,reason:-1};
        for(const lang of ['zh','en']){CIA.state.settings.lang=lang;const h=StudyTutor.spare(CIA,s);if(StudyTutor.leaks(CIA,s,h))out.spare.push(q.id+lang);}
        CIA.state.settings.lang='bilingual';
        const flat=v=>' '+v.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' ',en=q.options[q.answer].en;
        if(!StudyTutor.leaks(CIA,s,'想想：'+q.options[q.answer].zh)||!flat(q.stemEn).includes(flat(en))&&!StudyTutor.leaks(CIA,s,'Could it be: '+en+'?'))out.own.push(q.id);
        if(StudyTutor.leaks(CIA,s,'你的答案是怎样算出来的？'))out.article++;
        if(StudyTutor.leaks(CIA,s,'A manager signed this. What does that prove?'))out.article++;
      }
      return out;
    });
    assert.deepEqual([bank.spare,bank.own],[[],[]]);assert.ok(bank.article<8,'the English article is no option: '+bank.article);
    // Three a day, then the usual explanation at once.
    await p.locator('#q-next').click();await p.waitForTimeout(470);await page.miss();
    assert.equal(await p.locator('.explain').count(),1);assert.equal(await p.locator('.tutor').count(),0);
    // "Every question" holds again, a module check never does, and "off" is off.
    await p.evaluate(()=>StudyAI.set({ask:99}));
    await p.locator('#q-next').click();await p.waitForTimeout(470);
    api.fail.push({abort:true},{abort:true},{abort:true});
    await page.miss();await p.locator('#tutor-why').fill('猜的');await p.locator('[data-tutor-hint]').click();
    await p.waitForSelector('.tutor .tutor-say');
    // The letters choose again, and the record keeps the first answer.
    assert.equal(await p.locator('[data-try]').count(),3);
    assert.match(await p.locator('.tutor').innerText(),/連不上 OpenAI/);
    api.fail.length=0;
    await p.waitForTimeout(470);
    const key='abcd'[+await p.locator('[data-try]').first().getAttribute('data-try')],marks=await p.evaluate(()=>JSON.stringify(CIA.state.bookmarks));
    await p.locator('.tutor-title').click();await p.keyboard.press(key);await p.waitForSelector('.explain');
    assert.equal(await p.evaluate(()=>JSON.stringify(CIA.state.bookmarks)),marks);
    await page.drill('1C2',2,'G1C-');await page.miss();
    assert.equal(await p.locator('.tutor').count(),0,'help in a module check');
    await p.evaluate(()=>StudyAI.set({ask:0}));
    await page.drill('1C3',2);await page.miss();assert.equal(await p.locator('.tutor').count(),0);
    // The review round works the same way and rates only after the answer is shown.
    await p.evaluate(()=>{StudyAI.set({ask:99});CIA.go('#/review');});
    await p.locator('#review-seven').click();await p.waitForSelector('[data-ropt]');
    await page.miss('ropt');
    if(await p.locator('.tutor').count()){
      assert.equal(await p.locator('[data-rrate],.explain').count(),0);
      await p.locator('[data-tutor-pass]').click();
    }
    await p.waitForSelector('[data-rrate]');
    await p.locator('[data-rrate="0"]').click();await p.waitForSelector('[data-ropt]:not([disabled])');
  },
  // The sheet: text only, six questions, a second opinion, and it stops when closed.
  async sheet({page,go,p,api,keys}){
    await keys(['openai','claude']);
    await p.evaluate(()=>StudyAI.set({ask:0}));
    await page.drill('1C5',2);await page.miss();
    await p.locator('.practice-remedy [data-ask-tutor]').click();
    await p.locator('[data-start="0"]').click();
    await p.waitForSelector('#ask-log .tutor-say ol');
    assert.equal(await p.locator('#ask-log [lang=ja][data-script=fixed]').innerText(),'網羅性');
    assert.match(await p.locator('#ask-log .tutor-mine').innerText(),/為什麼/);
    await p.waitForSelector('.tutor-check.bad');
    assert.deepEqual([...new Set(api.log.map(r=>r.house))],['openai','claude']);
    api.reply['']='<img src=x onerror="window.hacked=1"><script>window.hacked=1</script>[x](javascript:alert(1)) 好';
    await p.locator('#ask-text').fill('<b>内审</b> 是什么');await p.locator('#ask-send').click();
    await p.waitForFunction(()=>document.querySelectorAll('#ask-log .tutor-say').length===2&&!document.querySelector('#ask-log .tutor-wait'));
    assert.equal(await p.locator('#ask-log :is(img,script,a,b:not(.tutor-check b))').count(),0);
    assert.equal(await p.evaluate(()=>window.hacked),undefined);
    assert.match(await p.locator('#ask-log .tutor-mine').last().innerText(),/^<b>内审<\/b> 是什么$/);
    delete api.reply[''];
    // A failed question comes back into the field and does not use up a turn.
    api.fail.push({status:401,body:{error:{code:'invalid_api_key',message:'x'}}});
    await p.locator('#ask-text').fill('再问');await p.locator('#ask-send').click();
    await p.waitForFunction(()=>document.querySelector('#ask-text').value==='再问');
    for(let i=0;i<4;i++){await p.locator('#ask-text').fill('问 '+i);await p.locator('#ask-send').click();
      await p.waitForFunction(n=>document.querySelectorAll('#ask-log .tutor-say').length===n&&!document.querySelector('#ask-log .tutor-wait'),i+3);}
    assert.equal(await p.locator('#ask-form').isVisible(),false);
    await p.locator('#ask-close').click();
    // Closing ends a running answer.
    await go('learn/1C5');await p.locator('[data-ask-lesson]').click();
    api.delay=1500;await p.locator('#ask-text').fill('慢');await p.locator('#ask-send').click();await p.waitForTimeout(150);
    await p.keyboard.press('Escape');await p.waitForTimeout(1900);api.delay=0;
    assert.equal(await p.locator('#ask-log').count(),0);
    // The question is not lost: it waits in the field.
    await p.locator('[data-ask-lesson]').click();assert.equal(await p.locator('#ask-log .tutor-say').count(),0);
    assert.equal(await p.locator('#ask-text').inputValue(),'慢');
  },
  // No help, no request and no sealed text while a paper is running, in any tab.
  async exam({page,go,p,api,keys,ctx,base}){
    await keys(['openai']);
    const sealed=await p.evaluate(()=>CIA.QUESTIONS.filter(q=>q.form).map(q=>[q.id,q.stemEn.slice(0,60)]));
    const w=await ctx.newPage();await w.goto(base+'#/learn/ai?do=explain&t=1A1');await w.waitForSelector('#tell-text');
    await w.locator('#tell-text').fill('这一节讲内部审计怎样看风险，先看目标，再看会出什么问题。');
    await go('practice?mode=mock&part=1&paper=T');await p.locator('#start-mock').click();await p.waitForSelector('#m-next');
    const none=async t=>assert.equal(await t.locator('.ask-tutor,.tutor,.ai-today,[data-mic]').count(),0);
    await p.locator('[data-mopt="1"]').click();await none(p);
    const q=await ctx.newPage();await q.goto(base+'#/home');await q.waitForTimeout(600);
    await q.evaluate(()=>StudyTutor.ask(CIA,'1A1','q:x',{},['x']));
    await none(q);assert.equal(await q.locator('#ask-log').count(),0);
    // A page that was open before the paper started may not send either.
    for(const job of [()=>StudyAI.ask({system:'x',turns:[{role:'user',text:'x'}]}),()=>StudyAI.speak('x'),()=>StudyAI.hear(new Blob(['x']))])
      assert.equal(await q.evaluate(f=>eval('('+f+')')().then(()=>'sent',e=>e.kind),job.toString()),'exam');
    await q.close();
    await p.reload();await p.waitForSelector('#m-next');await none(p);
    assert.equal(api.log.length,0,'a request during a paper');
    // The AI page that was open explains itself instead of doing nothing.
    await w.locator('#tell-done').click();
    await w.waitForFunction(()=>/模考進行中/.test(document.querySelector('.ai-error')?.textContent||''));await w.close();
    assert.equal(api.log.length,0);
    // An abandoned paper stays sealed; the week and the recording leave it out.
    const seen=await p.evaluate(()=>Object.keys(CIA.state.exposed).filter(id=>CIA.Q_MAP[id].form));
    assert.ok(seen.length>0);
    assert.equal(await p.evaluate(id=>StudyTutor.button(CIA,id,{}),seen[0]),'');
    await p.evaluate(()=>{localStorage.removeItem('cia_exam_v2');});await p.reload();await p.waitForSelector('#view h1');
    assert.equal(await p.evaluate(id=>StudyTutor.open(CIA,id)||StudyTutor.button(CIA,id,{})!=='',seen[0]),false);
    await page.misses(12);
    await go('learn/ai?do=week');await p.locator('#week-go').click();await p.waitForSelector('.week-result');
    await go('learn/ai?do=listen');await p.locator('#listen-make').click();await p.waitForSelector('#listen-audio',{timeout:20000});
    const all=api.log.map(r=>r.raw).join('\n');
    for(const [id,stem] of sealed)assert.ok(!all.includes(JSON.stringify(stem).slice(1,-1))&&!all.includes('"'+id+'"'),id+' left the device unsat');
  },
  // Explain a lesson, the week, and no change to the study state.
  async tell({page,go,p,api,keys,base}){
    await keys(['openai']);
    await go('learn/ai?do=explain');await p.locator('.ai-row').first().click();
    await p.locator('#tell-text').fill('太短');await p.locator('#tell-done').click();assert.equal(api.log.length,0);
    const state=()=>p.evaluate(()=>{const {meta,...s}=CIA.state;return JSON.stringify(s);}),before=await state();
    const said='这一节讲内部审计怎样看风险，先看目标，再看会出什么问题，最后决定资源放在哪里。';
    // A claim without a real quotation counts as half said at most.
    const point=(n,quote,mark)=>({n,quote,fix:mark==='said'?'':'补一句。',mark});
    api.reply.explanation=r=>{const n=JSON.parse(r.turns[0].text.match(/<material>\n(.*)\n/)[1]).points.length;
      return {points:Array.from({length:n},(_,i)=>i===0?point(1,'先看目标','said'):i===1?point(2,'学员从来没有说过这一句','said'):point(i+1,i===2?'最后决定资源放在哪里':'',i===2?'wrong':'missing')),question:'遇到目标不清楚怎么办？',about:3};};
    await p.locator('#tell-text').fill(said);await p.locator('#tell-done').click();
    await p.waitForSelector('.tell-result');
    assert.deepEqual(await p.locator('.tell-points>li').evaluateAll(n=>n.slice(0,3).map(e=>e.className)),['said','partly','wrong']);
    const head=()=>p.locator('.tell-result h2').innerText();
    assert.match(await head(),/到了 1，/);
    // The point of the follow-up question stays closed until it is answered.
    const third=await p.evaluate(()=>StudyLanguage.text(CIA.TOPIC_MAP[/t=(\w+)/.exec(CIA.getHash())[1]].lesson.keyPoints[2].zh));
    const closed=async()=>!(await p.locator('.tell-points>li').nth(2).innerText()).includes(third);
    assert.ok(await closed());
    await p.locator('[data-said="2"]').click();assert.match(await head(),/到了 2，/);
    // A reload loses neither the result nor the half-written reply.
    await p.locator('#tell-more').fill('先跟管理层');await p.reload();await p.waitForSelector('.tell-result');
    assert.equal(await p.locator('#tell-more').inputValue(),'先跟管理层');assert.match(await head(),/到了 2，/);assert.ok(await closed());
    await p.locator('#tell-more').fill('先跟管理层把目标说清楚');await p.locator('#tell-add').click();
    await p.waitForFunction(()=>/到了 3/.test(document.querySelector('.tell-result h2').textContent));
    assert.equal(await closed(),false);
    // The corrected point rests on the new answer, and the wrong sentence is no proof.
    assert.match(await p.locator('.tell-points>li').nth(2).innerText(),/先跟管理层把目标说清楚/);
    assert.match(await p.locator('.tutor').last().innerText(),/第一次你[說説]：“最后决定资源放在哪里”\s+補一句。/);
    assert.equal(await state(),before,'explaining changed the study record');
    assert.equal((await p.evaluate(()=>Object.values(StudyTutor.log().explain).length)),1);
    // A text left in the evening is there in the morning, a held answer is not.
    await p.locator('#tell-again').click();await p.locator('#tell-text').fill('昨晚写到这里');await p.evaluate(()=>StudyTutor.saveDraft());
    const at=await p.evaluate(()=>CIA.getHash().slice(2)),shift=n=>p.evaluate(n=>{
      const v=JSON.parse(localStorage.cia_ai_draft_v1);
      for(const e of Object.values(v)){const d=new Date(e.day+'T12:00:00');d.setDate(d.getDate()-n);e.day=d.toISOString().slice(0,10);}
      localStorage.cia_ai_draft_v1=JSON.stringify(v);
    },n);
    for(const [days,text] of [[1,'昨晚写到这里'],[9,'']]){
      // A picture of the same site: the app is closed, its storage is not.
      await p.goto(base+'icon-192.png');await shift(days);
      await p.goto(base+'#/home');await p.waitForSelector('.today-view');await go(at);
      assert.equal(await p.locator('#tell-text').inputValue(),text,days+' days');
      assert.equal(await p.evaluate(()=>(localStorage.cia_ai_draft_v1||'').includes('昨晚写到这里')),!!text,'an old draft stays on the device');
    }
    // An answer that skips a point is asked for once more and then refused.
    api.reply.explanation={points:[],question:'',about:0};const n=api.log.length;
    await p.locator('#tell-text').fill(said);await p.locator('#tell-done').click();
    await p.waitForSelector('#tell-text');assert.equal(api.log.length,n+2);assert.equal(await p.locator('#tell-text').inputValue(),said);
    assert.match(await p.locator('.ai-error').innerText(),/不完整/);
    delete api.reply.explanation;
    // Leaving the page ends the request.
    api.delay=1200;await p.locator('#tell-done').click();await p.waitForTimeout(100);await go('home');await p.waitForTimeout(1500);api.delay=0;
    assert.equal(await p.locator('.tell-result').count(),0);
    await page.misses(8);
    await go('learn/ai?do=week');await p.locator('#week-go').click();await p.waitForSelector('.week-result');
    await p.locator('#week-set').click();await p.waitForSelector('[data-opt]');
    const ids=await p.evaluate(()=>JSON.parse(localStorage.cia_practice_v1).qids);
    assert.ok(ids.length>0&&ids.length<=7);assert.ok(await p.evaluate(ids=>ids.every(id=>!CIA.Q_MAP[id].form),ids));
  },
  // The interview in both languages: fixed facts stay hidden until they are asked for.
  async scene({go,p,api,keys}){
    await keys(['openai']);
    for(const lang of ['zh','ja']){
      await go('learn/ai?do=scene');await p.locator('.ai-row').nth(1).click();
      await p.locator('[data-scene-lang='+lang+']').click();
      const facts=await p.evaluate(()=>window.__CIA_SCENES__[1].hidden.map(h=>StudyLanguage.text(h.fact)));
      await p.locator('#scene-start').click();
      await p.locator('#scene-end').click();await p.waitForFunction(()=>document.querySelectorAll('.ai-row').length===8);
      await p.locator('.ai-row').nth(1).click();
      if(lang==='ja')await p.locator('[data-scene-lang=ja]').click();
      await p.locator('#scene-start').click();
      if(lang==='ja')assert.equal(await p.locator('#scene-lines details [lang=ja]').count(),1,'the reading of the first line');
      // Looking at another interview keeps this one.
      await p.locator('#scene-text').fill('先问一句');await p.locator('#scene-send').click();await p.waitForFunction(()=>document.querySelectorAll('#scene-lines>.tutor-say').length===2);
      await go('learn/ai?do=scene&s=S3');await go('learn/ai?do=scene');assert.match(await p.locator('.ai-row').nth(1).innerText(),/進行中/);
      await p.locator('.ai-row').nth(1).click();assert.equal(await p.locator('#scene-lines>.tutor-say').count(),2);
      for(let i=1;i<7;i++){
        // The talk goes on after a reload.
        if(i===4){await p.reload();await p.waitForSelector('#scene-text');assert.equal(await p.locator('#scene-lines>.tutor-say').count(),5);}
        for(const f of facts)assert.ok(!(await p.locator('#view').innerText()).includes(f));
        if(i===2){api.fail.push({status:401,body:{error:{message:'x'}}});await p.locator('#scene-text').fill('再说一次');await p.locator('#scene-send').click();
          await p.waitForFunction(()=>document.querySelector('#scene-text')?.value==='再说一次');}
        await p.locator('#scene-text').fill('第 '+i+' 问');await p.locator('#scene-send').click();
        await p.waitForFunction(n=>document.querySelectorAll('#scene-lines>.tutor-say').length===n,i+2);
      }
      // The last line counts, also when it was only typed.
      await p.locator('#scene-text').fill('最后请给我看批准记录');
      if(lang==='ja'){
        assert.ok(await p.locator('#scene-lines [lang=ja][data-script=fixed]').count()>=8);
        assert.match(await p.locator('#scene-lines').innerText(),/急ぎの場合は、先に電話で承認しています。/);
      }
      await p.locator('#scene-end').click();await p.waitForSelector('.tell-result');
      assert.ok(api.log.at(-1).raw.includes('最后请给我看批准记录'));
      assert.equal(await p.locator('.tell-points>li').count(),5);
      assert.match(await p.locator('.tell-result h2').innerText(),/做到 2 \/ 5/);
      const role=api.log.filter(r=>/You play one person/.test(r.body?.instructions||'')).at(-1).body.instructions;
      assert.ok(!/你|学员/.test(role.slice(role.indexOf('<role>'),role.indexOf('</role>')).replace(/“[^”]*”/g,'')),'the player is not the auditor');
      const text=await p.locator('#view').innerText();
      assert.ok(!text.includes(facts[0])&&facts.slice(1).every(f=>text.includes(f)),'the facts that were not found');
      assert.equal(await p.evaluate(()=>StudyTutor.log().scenes.at(-1).yes),2);
      // Every request starts with a user turn, as Claude requires.
      assert.ok(api.log.filter(r=>r.body?.input).every(r=>r.body.input[0].role==='user'));
    }
  },
  // Recording at the speed of a real service: a line that is read differently is left out,
  // a broken line stops the orders and keeps what is ready, and it plays offline.
  async listen({page,go,p,api,keys,ctx}){
    await keys(['openai']);await page.misses(6);
    let bad='';
    api.delay=250;
    api.misread=t=>{if(!bad&&/應該先查什麼/.test(t))bad=t;return t===bad?'完全是另外一回事，没有照着读':t;};
    await go('learn/ai?do=listen');await p.locator('#listen-make').click();
    await p.waitForFunction(()=>/正在錄音 [1-9]/.test(document.querySelector('#listen-state')?.textContent||''));
    // Another language in the middle does not end it.
    await p.evaluate(()=>CIA.rerender({preserveScroll:true}));
    await p.waitForSelector('#listen-audio',{timeout:20000});
    assert.equal(api.log.filter(r=>r.body?.messages?.[1].content===bad).length,2);
    assert.match(await p.locator('.listen-set').innerText(),/有 1 句/);
    const lines=await p.locator('.listen-lines li').count();assert.ok(lines>=6);
    const length=await p.evaluate(()=>new Promise(f=>{const a=document.querySelector('#listen-audio');if(a.duration)f(a.duration);else a.onloadedmetadata=()=>f(a.duration);}));
    assert.ok(length>lines*8,'pauses are missing: '+length);
    await p.locator('[data-speed="1.2"]').click();await p.locator('[data-from]').nth(1).click();
    await p.waitForFunction(()=>document.querySelector('#listen-audio').currentTime>8);
    await p.evaluate(()=>CIA.rerender({preserveScroll:true}));
    await p.waitForFunction(()=>{const a=document.querySelector('#listen-audio');return a.currentTime>8&&!a.paused&&a.playbackRate===1.2;});
    await p.waitForFunction(()=>navigator.mediaSession.metadata);
    const title=await p.evaluate(()=>navigator.mediaSession.metadata.title);assert.match(title,/聽練/);
    // Listening for longer than the time without use does not lock it.
    await p.evaluate(()=>{window.realNow=Date.now.bind(Date);});
    for(const m of [20,40]){await p.evaluate(m=>{Date.now=()=>window.realNow()+m*6e4;},m);await p.waitForTimeout(700);await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));}
    assert.ok(await p.evaluate(()=>StudyAI.on()&&!document.querySelector('#listen-audio').paused));
    // Coming back does not start the sound by itself, and the place is kept.
    await go('home');await go('learn/ai?do=listen');await p.waitForSelector('#listen-audio');
    await p.waitForFunction(()=>document.querySelector('#listen-audio').currentTime>8);await p.waitForTimeout(400);
    assert.equal(await p.evaluate(()=>document.querySelector('#listen-audio').paused),true);
    // The key is refused after some lines.
    const day=await p.locator('.listen-set h2').innerText(),before=api.log.length;
    let count=0;api.misread=t=>{if(++count===11)api.fail.push({path:'chat/completions',status:401,body:{error:{code:'invalid_api_key',message:'x'}}});return t;};
    await p.locator('#listen-make').click();
    await p.waitForFunction(()=>/中途斷開/.test(document.querySelector('.listen-set')?.textContent||''),null,{timeout:20000});
    const sent=api.log.length;assert.ok(sent-before<18,'orders after a failure: '+(sent-before));
    await p.waitForTimeout(900);assert.equal(api.log.length,sent);
    api.misread=null;api.delay=0;
    // The older set shows its own lines and goes back again.
    const now=await p.locator('.listen-lines li').count();
    await p.locator('[data-set-id]').click();await p.waitForFunction(n=>document.querySelectorAll('.listen-lines li').length===n,lines);
    assert.notEqual(now,lines);assert.ok(day);
    await ctx.setOffline(true);await go('home');await go('learn/ai?do=listen');await p.waitForSelector('#listen-audio');
    await p.locator('#listen-make').click();await p.waitForFunction(()=>/沒有網絡/.test(document.querySelector('.ai-error')?.textContent||''));
    await ctx.setOffline(false);
    await go('home');assert.match(await p.locator('.ai-today').innerText(),/今天聽過了/);
    // Without a place for the recording nothing is ordered.
    await go('learn/ai?do=listen');await p.waitForSelector('#listen-make');const n=api.log.length;
    await p.evaluate(()=>{window.keepOpen=IDBFactory.prototype.open;IDBFactory.prototype.open=()=>{throw new Error('no');};});
    await p.locator('#listen-make').click();await p.waitForFunction(()=>/存放錄音/.test(document.querySelector('.ai-error')?.textContent||''));
    assert.equal(api.log.length,n);
    await p.evaluate(()=>{IDBFactory.prototype.open=window.keepOpen;window.keepT=IDBDatabase.prototype.transaction;IDBDatabase.prototype.transaction=()=>{throw new Error('closing');};});
    await go('home');await go('learn/ai?do=listen');await p.waitForSelector('#listen-make');await p.locator('#listen-make').click();
    await p.waitForFunction(()=>/存放錄音/.test(document.querySelector('.ai-error')?.textContent||''));assert.equal(api.log.length,n);
    await p.evaluate(()=>{IDBDatabase.prototype.transaction=window.keepT;IDBFactory.prototype.open=window.keepOpen;CIA.resetAllState();});await go('learn/ai?do=listen');await p.waitForSelector('.ai-page');
    assert.equal(await p.locator('#listen-audio').count(),0);
  },
  // The microphone: it ends with the page, sends nothing by itself and loses nothing.
  async mic({page,go,p,api,keys}){
    await p.addInitScript(()=>{
      window.live=[];const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia=async o=>{const s=await get(o);window.live.push(...s.getTracks());return s;};
    });
    await keys(['openai']);
    const live=()=>p.evaluate(()=>window.live.filter(t=>t.readyState==='live').length);
    const talk=async()=>{await p.locator('[data-mic]').click();await p.waitForSelector('[data-mic][data-state=on]');await p.waitForTimeout(1100);};
    const sounds=()=>api.log.filter(r=>r.path==='audio/transcriptions').length;
    // Leaving by a link, by closing the sheet and by going on: the recording is dropped.
    await go('learn/ai?do=explain&t=1A1');await talk();await go('home');await p.waitForTimeout(700);assert.equal(await live(),0);
    await go('learn/1A1');await p.locator('[data-ask-lesson]').click();await talk();await p.locator('#ask-close').click();await p.waitForTimeout(700);assert.equal(await live(),0);
    await page.drill('1C5',3);await page.miss();await talk();await p.locator('#q-save').click();await p.waitForTimeout(700);assert.equal(await live(),0);
    // The same after an impatient second tap, before the microphone is ready.
    await p.evaluate(()=>{const get=navigator.mediaDevices.getUserMedia;navigator.mediaDevices.getUserMedia=async o=>{navigator.mediaDevices.getUserMedia=get;await new Promise(f=>setTimeout(f,700));return get(o);};});
    await go('learn/ai?do=explain&t=1A1');await p.locator('[data-mic]').click();await p.waitForTimeout(200);await p.locator('[data-mic]').click();await p.waitForTimeout(1600);
    await go('home');await p.waitForTimeout(700);assert.equal(await live(),0);
    assert.equal(sounds(),0,'a dropped recording was sent');
    // "I have finished" while speaking: the words come first, then the check.
    api.heard='先看目标，再看会出什么问题，最后决定资源放在哪里，还要跟管理层说清楚。';
    await go('learn/ai?do=explain&t=1A1');await talk();await p.locator('#tell-done').click();
    await p.waitForSelector('.tell-result');
    assert.equal(sounds(),1);assert.ok(api.log.at(-1).raw.includes('最后决定资源'));assert.equal(await live(),0);
    // One busy moment is repeated; a real failure keeps the recording for another try.
    await p.locator('#tell-again').click();
    for(let i=0;i<3;i++)api.fail.push({path:'audio/transcriptions',status:500,body:{}});
    await talk();await p.locator('[data-mic]').click();
    await p.waitForSelector('[data-mic-again]',{timeout:15000});
    assert.equal(await p.locator('#tell-text').inputValue(),'');
    await p.locator('[data-mic-again]').click();
    await p.waitForFunction(()=>/最后决定资源/.test(document.querySelector('#tell-text').value));
    assert.equal(await p.locator('[data-mic-again]').count(),0);
    // A second press while the words are on their way changes nothing; leaving keeps them.
    await p.locator('#tell-text').fill('');api.delay=700;let deep=api.log.filter(r=>r.path==='responses').length;
    await talk();await p.locator('#tell-done').click();await p.waitForTimeout(300);
    assert.ok(await p.locator('#tell-done').isDisabled());await p.evaluate(()=>document.querySelector('#tell-done').click());
    await p.waitForSelector('.tell-result');await p.waitForTimeout(900);
    assert.equal(api.log.filter(r=>r.path==='responses').length,deep+1);
    await p.locator('#tell-again').click();await talk();await p.locator('[data-mic]').click();await p.waitForTimeout(80);await go('home');await p.waitForTimeout(1200);
    await go('learn/ai?do=explain&t=1A1');await p.locator('[data-mic-again]').click();await p.waitForFunction(()=>/最后决定资源/.test(document.querySelector('#tell-text').value));
    // The system may end a recording, as a call does. The main button still waits for the words.
    await p.locator('#tell-text').fill('');await talk();
    await p.evaluate(()=>window.live.filter(t=>t.readyState==='live').forEach(t=>{t.stop();}));await p.waitForTimeout(120);
    await p.locator('#tell-done').click();await p.waitForSelector('.tell-result');assert.ok(api.log.at(-1).raw.includes('最后决定资源'));
    api.delay=0;
    // A redraw keeps the look of a running recording, and WebKit's rule after playing sound is met.
    await p.locator('#tell-again').click();
    await p.evaluate(()=>{const s={type:'playback'};Object.defineProperty(navigator,'audioSession',{configurable:true,value:s});const get=navigator.mediaDevices.getUserMedia;
      navigator.mediaDevices.getUserMedia=o=>['auto','play-and-record'].includes(s.type)?get(o):Promise.reject(new DOMException('x','InvalidStateError'));});
    await talk();await p.evaluate(()=>CIA.rerender({preserveScroll:true}));assert.equal(await p.locator('[data-mic]').getAttribute('data-state'),'on');
    await p.locator('[data-mic]').click();await p.waitForFunction(()=>/最后决定资源/.test(document.querySelector('#tell-text').value));
    // A recorder that refuses leaves nothing behind.
    await p.evaluate(()=>{const start=MediaRecorder.prototype.start;MediaRecorder.prototype.start=function(){MediaRecorder.prototype.start=start;throw new DOMException('x','InvalidStateError');};});
    await p.locator('[data-mic]').click();await p.waitForTimeout(500);assert.equal(await live(),0);
    await p.locator('#tell-text').fill('');await talk();await p.waitForTimeout(500);assert.equal(await live(),1);await p.locator('[data-mic]').click();
    await p.waitForFunction(()=>/最后决定资源/.test(document.querySelector('#tell-text').value));
    // The words of one question never land in the next one, and do not hold it up.
    await p.evaluate(()=>StudyAI.set({ask:99}));
    await page.drill('1C3',3);await page.miss();await talk();
    api.delay=900;await p.locator('[data-mic]').click();await p.waitForTimeout(60);
    await p.locator('[data-tutor-pass]').click();await p.waitForSelector('.explain');await p.waitForTimeout(470);
    await p.locator('#q-next').click();await p.waitForTimeout(470);await page.miss();
    await p.locator('[data-tutor-reason="0"]').click();await p.locator('[data-tutor-hint]').click();await p.waitForSelector('.tutor .tutor-say',{timeout:4000});api.delay=0;
    assert.ok(!(await p.locator('.tutor').innerText()).includes('最后决定资源'));
  },
  // A reply that comes late finds its own question or stays away; drafts survive a reload.
  // Only the owner opens the tutor: a password and a passkey, with the system's own dialog
  // replaced by Chromium's virtual one. Passkeys need a host name, not an IP address.
  async lock({page,p,api,ctx,base}){
    const at=base.replace('127.0.0.1','localhost'),cdp=await ctx.newCDPSession(p),word='nihonbashi-2027';
    const go=async h=>{await p.evaluate(h=>CIA.go('#/'+h),h);await p.waitForSelector('#view h1, #q-next');};
    await cdp.send('WebAuthn.enable');
    const add=async hasPrf=>(await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',ctap2Version:'ctap2_1',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,hasPrf,automaticPresenceSimulation:true}})).authenticatorId;
    let id=await add(true);
    const button=async q=>{await p.waitForTimeout(470);await p.locator(q).click();};
    const login=async(w=word)=>{await p.locator('#gate-word').fill(w);await button('#gate-in .primary');};
    const setup=async w=>{await p.locator('#gate-new').fill(w);await p.locator('#gate-again').fill(w);await button('#gate-make .primary');await p.waitForSelector('#gate-try');await button('#gate-try');await p.waitForSelector('.ai-guard');};
    const error=re=>p.waitForFunction(re=>new RegExp(re).test(document.querySelector('.ai-gate .ai-error:not([hidden])')?.textContent||''),re);
    const none=async()=>assert.equal(await p.locator('.ask-tutor,.tutor,[data-ask-lesson],[data-join],.ai-tools').count(),0);
    // As when the learner closes the system's sheet. Chromium's stand-in cannot be used again after a refusal of its own.
    const cancel=what=>p.evaluate(what=>{const c=navigator.credentials,real=c[what].bind(c);c[what]=()=>{c[what]=real;return Promise.reject(new DOMException('x','NotAllowedError'));};},what);
    // A device that already holds a key in plain text: it is of no use until it is locked up.
    await p.goto(at+'#/home');await p.waitForSelector('#view h1');
    await p.evaluate(v=>{CIA.state.lessonsDone['1A1']=CIA.state.lessonsDone['1C5']=Date.now()-3*864e5;CIA.saveState();localStorage.setItem('cia_ai_v1',v);},joined(['openai']));
    await p.reload();await p.waitForSelector('.ai-today');assert.match(await p.locator('.ai-today').innerText(),/先設定登錄/);
    await page.drill('1C5',2);await page.miss();assert.equal(await p.locator('.explain').count(),1);await none();
    const study=()=>p.evaluate(()=>{const {meta,...s}=CIA.state;return JSON.stringify(s);});
    await go('home');await p.locator('.ai-today .ai-row').click();await p.waitForSelector('#gate-new');await none();
    await button('#gate-make .primary');await error('請先輸入密碼');assert.equal(await p.evaluate(()=>document.activeElement.id),'gate-new');
    // A form that waits in another tab follows, and cannot write over the login made here.
    const wait=await ctx.newPage();await wait.goto(at+'#/learn/ai');await wait.waitForSelector('#gate-new');await p.bringToFront();
    // A refusal by the system leaves everything as it was.
    await cancel('create');
    await p.locator('#gate-new').fill(word);await p.locator('#gate-again').fill(word);await button('#gate-make .primary');await error('passkey');
    assert.equal(await p.evaluate(()=>localStorage.getItem('cia_ai_lock_v1')),null);
    await setup(word);
    assert.match(await p.locator('.ai-guard .badge').innerText(),/^密碼 \+ passkey$/);
    assert.match(await p.locator('.ai-guard').innerText(),/CIA AI · \d{4}-\d\d-\d\d \d\d:\d\d:\d\d/);
    await wait.waitForSelector('#gate-in');await wait.close();
    assert.ok(!(await p.evaluate(()=>JSON.stringify(localStorage))).includes('sk-'),'a key in plain text');
    assert.equal(await p.locator('[data-drop=openai]').count(),1);assert.equal(api.log.length,0);
    // Locked in the middle of a text: the same page and the same words after the login.
    await go('learn/ai?do=explain&t=1A1');await p.locator('#tell-text').fill('写到一半的讲解');
    await p.evaluate(()=>StudyAI.lock.shut());await p.waitForSelector('#gate-in');await none();
    await login('nihonbashi-2028');await error('密碼不對');
    await cancel('get');await login();await error('passkey');
    await login();await p.waitForSelector('#tell-text');assert.equal(await p.locator('#tell-text').inputValue(),'写到一半的讲解');
    // A reload stays logged in. Another tab, or the app opened again, does not.
    await p.reload();await p.waitForSelector('#tell-text');
    const other=await ctx.newPage();await other.goto(at+'#/home');await other.waitForSelector('.ai-today');
    assert.match(await other.locator('.ai-today').innerText(),/登錄後使用/);assert.equal(await other.evaluate(()=>StudyAI.on()),false);
    // Time without use. A question that is being thought over stays, and says what to do.
    await p.evaluate(()=>StudyAI.set({ask:99}));await page.drill('1A1',2);await page.miss();await p.waitForSelector('#tutor-why');await p.locator('#tutor-why').fill('因为写着备份');
    const later=ms=>p.evaluate(ms=>{const now=window.realNow||=Date.now.bind(Date);Date.now=()=>now()+ms;},ms);
    await later(31*6e4);await button('[data-tutor-hint]');await p.waitForFunction(()=>/已上鎖/.test(document.querySelector('.tutor .ai-error')?.textContent||''));
    assert.equal(await p.locator('#tutor-why').inputValue(),'因为写着备份');assert.equal(api.log.length,0);
    await p.locator('.tutor .ai-error a').click();await login();await p.waitForSelector('.ai-guard');
    await p.evaluate(()=>CIA.go('#/practice'));await p.waitForSelector('#tutor-why');assert.equal(await p.locator('.tutor .ai-error').count(),0);
    await button('[data-tutor-hint]');await p.waitForSelector('.tutor .tutor-say');assert.ok(api.log.length>0);
    // A button that was drawn before the lock says why nothing opens.
    await go('learn/1A1');await p.evaluate(()=>StudyAI.lock.shut());await button('[data-ask-lesson]');await p.waitForFunction(()=>/已上鎖/.test(document.getElementById('toast').textContent));
    // An answer that comes after the lock leaves the login and the half typed password alone.
    await go('learn/ai');await login();await p.waitForSelector('.ai-guard');await go('learn/ai?do=explain&t=1A1');
    await p.locator('#tell-text').fill('这一节讲内部审计怎样看风险，先看目标，再看会出什么问题。');api.delay=900;await button('#tell-done');await p.waitForTimeout(200);
    await p.evaluate(()=>StudyAI.lock.shut());await p.waitForSelector('#gate-word');await p.locator('#gate-word').fill('nihon');await p.waitForTimeout(1300);api.delay=0;
    assert.equal(await p.locator('#gate-word').inputValue(),'nihon');await login();await p.waitForSelector('.tell-result, #tell-text');
    // A request that failed because of the lock does not go on asking for the login after it.
    if(await p.locator('#tell-again').count())await button('#tell-again');await p.locator('#tell-text').fill('这一节讲内部审计怎样看风险，先看目标，再看会出什么问题。');
    await p.waitForTimeout(470);
    // In one go, or the check every 15 seconds may close the lock before the press.
    await p.evaluate(ms=>{const now=window.realNow;Date.now=()=>now()+ms;document.querySelector('#tell-done').click();},62*6e4);await p.waitForSelector('#gate-in');await login();await p.waitForSelector('#tell-text');
    assert.equal(await p.locator('.ai-error:visible').count(),0);assert.match(await p.locator('#tell-text').inputValue(),/先看目标/);
    // What is being said when the lock closes is kept as a recording.
    if(await p.locator('#tell-again').count())await button('#tell-again');await p.locator('#tell-text').fill('');
    await button('[data-mic]');await p.waitForSelector('[data-mic][data-state=on]');await p.waitForTimeout(1100);await p.evaluate(()=>StudyAI.lock.shut());await p.waitForSelector('#gate-in');await p.waitForTimeout(400);
    await login();await p.waitForSelector('[data-mic-again]');await button('[data-mic-again]');await p.waitForFunction(()=>document.querySelector('#tell-text').value.length>5);
    api.log.length=0;
    await go('learn/ai');const before=await study();await p.waitForSelector('.ai-guard');
    await later(62*6e4+9*6e4);await p.mouse.click(5,300);await later(62*6e4+38*6e4);await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));assert.equal(await p.evaluate(()=>StudyAI.on()),true,'use puts the lock off');
    await button('[data-set=minutes][data-value="10"]');await later(62*6e4+49*6e4);await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await p.waitForSelector('#gate-in');
    await login();await p.waitForSelector('.ai-guard');assert.equal(await p.locator('[data-set=minutes][data-value="10"]').getAttribute('aria-pressed'),'true');
    // A new password and passkey: first the old login, then the new one. The key stays.
    // Browsers create a passkey only in the tab in front.
    await p.bringToFront();
    await button('#gate-change');await p.waitForSelector('#gate-in');await login();await p.waitForSelector('#gate-new');await none();
    await setup('kabutocho-2028');assert.equal(await p.locator('[data-drop=openai]').count(),1);
    await button('#gate-shut');await p.waitForSelector('#gate-in');await login();await error('密碼不對');await login('kabutocho-2028');await p.waitForSelector('.ai-guard');
    // The second key goes into the same lock.
    await p.locator('#key-claude').fill(KEYS.claude);await button('[data-join=claude] button');await p.waitForSelector('[data-drop=claude]');
    assert.ok(!(await p.evaluate(()=>JSON.stringify(localStorage))).includes('sk-'));assert.equal(await study(),before,'the login changed the study record');
    // Another device: nothing stored, the same passkey through the keychain. The code brings the keys and the sync.
    await p.evaluate(()=>localStorage.setItem('cia_study_sync_v1',JSON.stringify({enabled:true,provider:'github',token:'ghp_'+'t'.repeat(36)})));
    await button('#gate-share');await p.waitForSelector('#gate-text:visible');const code=await p.locator('#gate-text').inputValue();
    assert.match(code,/^CIA1\./);assert.ok(!Buffer.from(code.slice(5),'base64url').toString().match(/sk-|ghp_/));
    const home=await p.evaluate(()=>{const v={};for(const k of ['cia_ai_lock_v1','cia_ai_v1'])v[k]=localStorage.getItem(k);localStorage.removeItem('cia_study_sync_v1');for(const k in v)localStorage.removeItem(k);sessionStorage.removeItem('cia_ai_open_v1');return v;});
    await p.reload();await p.waitForSelector('#gate-new');await p.evaluate(()=>{CIA.enableGitHubSync=async t=>{window.token=t;return {ok:true};};});
    await p.locator('#gate-other summary').click();await p.locator('#gate-code').fill(code.slice(0,-60));await p.locator('#gate-join-word').fill('kabutocho-2028');await button('#gate-join .primary');await error('登錄碼不完整');
    await p.locator('#gate-code').fill(code);await button('#gate-join .primary');await p.waitForSelector('.ai-guard');
    assert.equal(await p.locator('[data-drop]').count(),2);assert.equal(await p.evaluate(()=>window.token),'ghp_'+'t'.repeat(36));assert.ok(home.cia_ai_lock_v1);
    // Reset in another tab: this one closes, and nothing but the login and the keys is gone.
    await other.reload();await other.evaluate(()=>CIA.go('#/learn/ai'));await other.locator('.ai-gate summary').last().click();await other.locator('#gate-drop').click();
    assert.ok(await other.evaluate(()=>localStorage.cia_ai_lock_v1),'one press deletes nothing');
    await other.waitForTimeout(470);await other.locator('#gate-drop').click();await other.waitForSelector('#gate-new');
    await p.waitForSelector('#gate-new');assert.ok(!(await p.evaluate(()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage))).includes('sk-'));
    assert.equal(await p.evaluate(()=>StudyAI.on()),false);assert.equal(await study(),before);await other.close();
    // A passkey that cannot encrypt is named for what it is.
    await cdp.send('WebAuthn.removeVirtualAuthenticator',{authenticatorId:id});id=await add(false);
    await setup(word);assert.match(await p.locator('.ai-guard .badge').innerText(),/確認/);await button('#gate-shut');await p.waitForSelector('#gate-in');
    for(const [width,height] of [[320,568],[440,894],[956,440],[1366,800]]){
      await p.setViewportSize({width,height});
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' overflows');
      for(const b of await p.locator('.ai-gate :is(button,input:not(.ai-who),summary):visible').all())if(width<=860)assert.ok((await b.boundingBox()).height>=19.5);
    }
    await login();await p.waitForSelector('.ai-guard');
  },
  // Two houses: one writes or answers, the other solves or checks.
  async team({page,go,p,api,keys}){
    await keys(['openai']);await page.misses(8);await go('learn/ai?do=fresh');assert.equal(await p.locator('#fresh-make').count(),0,'one house alone makes no questions');
    await p.evaluate(b=>{sessionStorage.setItem('cia_ai_open_v1',b.open);localStorage.setItem('cia_ai_lock_v1',b.lock);},{...sealed(['openai','claude']),open:sealed(['openai','claude']).open()});
    await p.reload();await p.waitForSelector('#fresh-make');
    const study=()=>p.evaluate(()=>{const {meta,...s}=CIA.state;return JSON.stringify(s);}),before=await study();
    // The second is not sound, so it is written again. Work goes on while the learner is elsewhere.
    let n=0;api.reply.blind_test=r=>{const o=JSON.parse(r.turns[0].text.match(/<question>\n(.*)\n/)[1]).options;return {answer:Object.keys(o).find(k=>/出货单/.test(o[k])),sound:++n!==2,note:'x'};};
    api.delay=300;await p.locator('#fresh-make').click();await p.waitForTimeout(100);await go('home');
    await p.waitForFunction(()=>/3 道新題/.test(document.getElementById('toast').textContent));api.delay=0;
    const sent=k=>api.log.filter(r=>r.raw.includes(k));
    assert.equal(sent('You write questions').length,4);assert.ok(sent('You write questions').every(r=>r.house==='claude'&&r.body.model==='claude-opus-5-6'&&r.body.output_config.effort==='max'));
    assert.ok(sent('strict examiner').every(r=>r.house==='openai'&&!/"correct"|因为出货单/.test(r.raw)),'the solver sees no key');
    await go('learn/ai?do=fresh');await p.reload();await p.waitForSelector('[data-pick]');assert.match(await p.locator('.fresh-q').innerText(),/還有 3 題/);
    for(let i=0;i<3;i++){
      const at=await p.locator('[data-pick]').evaluateAll((n,i)=>n.findIndex(b=>/出貨單/.test(b.textContent)===(i!==1)),i);
      await p.waitForTimeout(470);await p.locator('[data-pick]').nth(at).click();
      assert.match(await p.locator('.fresh-result').innerText(),i===1?/答案是/:/答對了/);assert.equal(await p.locator('.fresh-why li').count(),4);
      await p.waitForTimeout(470);await p.locator(i===2?'#fresh-drop':'#fresh-next').click();
    }
    assert.match(await p.locator('.ai-page').innerText(),/2 題答對 1 題/);assert.equal(await study(),before,'an AI question entered the study record');
    // If they never agree nothing is kept, and it says so.
    api.reply.blind_test={answer:'none',sound:false,note:'x'};await p.waitForTimeout(470);await p.locator('#fresh-make').click();await p.waitForFunction(()=>/意見不一致/.test(document.querySelector('.ai-error')?.textContent||''));delete api.reply.blind_test;
    // A finished paper: both analyse, one merges. The review of an interview goes to the other house.
    await p.evaluate(()=>{
      const qids=CIA.QUESTIONS.filter(q=>q.part===1&&!q.form).slice(0,20).map(q=>q.id),answers={};qids.forEach((id,i)=>{answers[i]=i<8?(CIA.Q_MAP[id].answer+1)%4:CIA.Q_MAP[id].answer;});
      const detail={qids,answers,flags:{},doubts:{},spent:qids.map(()=>60),orders:qids.map(()=>[0,1,2,3]),fresh:[]};
      CIA.state.mockHistory.unshift({id:'E2Etest',date:CIA.todayStr(),language:'zh',...Exam.summarize({...detail,totalSec:1440,leftSec:200,part:1,mode:'quick'},CIA.Q_MAP),part:1,mode:'quick',detail});
    });
    api.log.length=0;await go('learn/ai?do=mock');await p.locator('.ai-row').first().click();await p.waitForTimeout(470);await p.locator('#team-go').click();await p.waitForSelector('.team-gaps');
    assert.deepEqual(api.log.map(r=>r.house).sort(),['claude','openai','openai']);assert.equal(await p.locator('.team-days li').count(),7);assert.match(await p.locator('.team-gaps').innerText(),/兩位都指出/);
    await p.waitForTimeout(470);await p.locator('#team-set').click();await p.waitForSelector('[data-opt]');
    assert.ok(await p.evaluate(()=>JSON.parse(localStorage.cia_practice_v1).qids.every(id=>!CIA.Q_MAP[id].form)));
    api.log.length=0;await go('learn/ai?do=scene&s=S1');await p.locator('#scene-start').click();
    for(let i=1;i<=3;i++){await p.locator('#scene-text').fill('第 '+i+' 问');await p.locator('#scene-send').click();await p.waitForFunction(n=>document.querySelectorAll('#scene-lines>.tutor-say').length===n,i+1);}
    await p.locator('#scene-end').click();await p.waitForSelector('.tell-result');assert.deepEqual(api.log.map(r=>r.house),['openai','openai','openai','claude']);
    // The comment on a wrong answer is checked without a press.
    await p.evaluate(()=>StudyAI.set({ask:99}));await page.drill('1C5',2);await page.miss();await p.locator('[data-tutor-reason="0"]').click();await p.waitForTimeout(470);await p.locator('[data-tutor-pass]').click();await p.waitForSelector('.after .tutor-check.bad');
    for(const h of ['learn/ai','learn/ai?do=fresh','learn/ai?do=mock&r=E2Etest'])for(const w of [320,440,1366]){await p.setViewportSize({width:w,height:800});await go(h);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),h+w);}
    await p.evaluate(()=>CIA.resetAllState());assert.equal(await p.evaluate(()=>localStorage.getItem('cia_ai_team_v1')),null);
  },
  // Nothing the learner has said, written or paid for is lost or used unseen.
  async keep({page,go,p,api,keys,ctx,base}){
    await keys(['openai']);
    const talk=async()=>{await p.locator('[data-mic]').click();await p.waitForSelector('[data-mic][data-state=on]');await p.waitForTimeout(1100);};
    const count=path=>api.log.filter(r=>r.path===path).length;
    const inside=async q=>{const b=await p.locator(q).boundingBox(),bar=await p.locator('#tabbar').boundingBox();assert.ok(b.y>=0&&b.y+b.height<=bar.y+1,q+' '+JSON.stringify([b.y,b.height,bar.y]));};
    const said='这一节讲内部审计怎样看风险，先看目标，再看会出什么问题。';
    api.heard='最后决定资源放在哪里。';
    // A recording without text is named once, then left out, and goes only after an answer.
    await go('learn/ai?do=explain&t=1A1');await p.locator('#tell-text').fill(said);
    for(let i=0;i<3;i++)api.fail.push({path:'audio/transcriptions',status:500,body:{}});
    await talk();await p.locator('#tell-done').click();await p.waitForSelector('[data-mic-again]',{timeout:15000});
    await p.waitForFunction(()=>!document.querySelector('#tell-done').disabled);
    await p.locator('#tell-done').click();await p.waitForFunction(()=>/還沒有轉成文字/.test(document.getElementById('toast').textContent));
    assert.equal(count('responses'),0);
    api.fail.push({path:'responses',status:401,body:{error:{message:'x'}}});
    await p.locator('#tell-done').click();await p.waitForSelector('.ai-error');await inside('.ai-error');
    assert.equal(await p.locator('[data-mic-again]').count(),1);
    await p.locator('[data-mic-again]').click();await p.waitForFunction(()=>/最后决定资源/.test(document.querySelector('#tell-text').value));
    assert.equal(await p.locator('[data-mic-again]').count(),0);
    // The reply to the follow-up answer is in sight.
    api.reply.explanation=r=>{const n=JSON.parse(r.turns[0].text.match(/<material>\n(.*)\n/)[1]).points.length;
      return {points:Array.from({length:n},(_,i)=>({n:i+1,quote:'',fix:'补一句。',mark:'missing'})),question:'遇到目标不清楚怎么办？',about:2};};
    await p.locator('#tell-done').click();await p.waitForSelector('#tell-more');await p.locator('#tell-more').fill('先跟管理层把目标说清楚');await p.waitForTimeout(470);
    await p.locator('#tell-add').click();await p.waitForSelector('#tell-reply');await inside('#tell-reply');delete api.reply.explanation;
    // The result survives a reload on the same day. The next day starts from memory.
    await p.reload();await p.waitForSelector('.tell-result');
    const today=await p.evaluate(()=>Date.now()),clock=d=>p.evaluate(t=>{const now=Date.now;window.keepNow||=now.bind(Date);const shift=t;Date.now=()=>window.keepNow()+shift;
      const D=window.keepDate||=Date;window.Date=class extends D{constructor(...a){super(...(a.length?a:[D.now()]));}};window.Date.now=()=>window.keepNow()+shift;},d);
    assert.ok(today);
    for(const reload of [false,true]){
      if(reload){
        await p.locator('#tell-text').fill(said);await p.locator('#tell-done').click();await p.waitForSelector('.tell-result');
        await p.goto(base+'icon-192.png');
        await p.evaluate(()=>{
          const d=JSON.parse(localStorage.cia_ai_draft_v1),l=JSON.parse(localStorage.cia_ai_log_v1);
          for(const e of Object.values(d)){const t=new Date(e.day+'T12:00:00');t.setDate(t.getDate()-1);e.day=t.toISOString().slice(0,10);}
          l.explain['1A1'].at-=864e5;localStorage.cia_ai_draft_v1=JSON.stringify(d);localStorage.cia_ai_log_v1=JSON.stringify(l);
        });
        await p.goto(base+'#/home');await p.waitForSelector('.today-view');
      }else{
        // An app left open over night has locked itself.
        await go('home');await clock(864e5);assert.equal(await p.evaluate(()=>StudyAI.on()),false);
        await p.evaluate(w=>StudyAI.lock.open(w),sealed().password);
      }
      await go('learn/ai?do=explain&t=1A1');
      assert.equal(await p.locator('.tell-result').count(),0,'reload '+reload);assert.equal(await p.locator('#tell-text').inputValue(),'');
      if(!reload){await p.evaluate(()=>{Date=window.keepDate;Date.now=window.keepNow;});await p.reload();await p.waitForSelector('#gate-in');
        await p.locator('#gate-word').fill(sealed().password);await p.locator('#gate-in .primary').click();await p.waitForSelector('#tell-text');}
    }
    // Another tab in which nothing was written leaves these words alone.
    const other=await ctx.newPage();await other.goto(base+'#/home');await other.waitForSelector('.today-view');
    await p.locator('#tell-text').fill(said);await p.evaluate(()=>StudyTutor.saveDraft());
    // It does not even write what it has read, for that may be out of date by then.
    assert.equal(await other.evaluate(()=>{
      const set=Storage.prototype.setItem;let n=0;
      Storage.prototype.setItem=function(k,v){if(k==='cia_ai_draft_v1')n++;return set.call(this,k,v);};
      try{StudyTutor.saveDraft();StudyTutor.saveDraft();}finally{Storage.prototype.setItem=set;}
      return n;
    }),0);
    // Not even when it stores something of its own.
    await other.evaluate(()=>{const q=CIA.QUESTIONS.find(q=>!q.form);CIA.go('#/practice');CIA.startPractice([q.id],'测试',{});});await other.waitForSelector('[data-opt]:not([disabled])');
    await other.evaluate(()=>CIA.go('#/learn/ai?do=explain&t=1A2'));await other.waitForSelector('#tell-text');await other.locator('#tell-text').fill('另一页写的');await other.close({runBeforeUnload:true});await p.waitForTimeout(300);
    await p.reload();await p.waitForSelector('#tell-text');assert.equal(await p.locator('#tell-text').inputValue(),said);
    await go('learn/ai?do=explain&t=1A2');assert.equal(await p.locator('#tell-text').inputValue(),'另一页写的');
    // What is ended stays ended, also when another tab was opened in between.
    const visit=async()=>{const t=await ctx.newPage();await t.goto(base+'#/home');await t.waitForSelector('.today-view');await t.close({runBeforeUnload:true});await p.waitForTimeout(250);};
    await go('learn/ai?do=explain&t=1A1');await p.locator('#tell-done').click();await p.waitForSelector('.tell-result');
    if(await p.locator('#tell-more').count()){await p.waitForTimeout(470);await p.locator('#tell-more').fill('先跟管理层把目标说清楚');await p.locator('#tell-add').click();await p.waitForSelector('#tell-reply');}
    await p.evaluate(()=>StudyTutor.saveDraft());await visit();await p.locator('#tell-again').click();await p.reload();await p.waitForSelector('#tell-text');
    assert.equal(await p.locator('.tell-result').count(),0);assert.equal(await p.locator('#tell-text').inputValue(),'');
    await go('learn/ai?do=scene&s=S6');await p.locator('#scene-start').click();await p.locator('#scene-text').fill('先问一句');await p.locator('#scene-send').click();
    await p.waitForFunction(()=>document.querySelectorAll('#scene-lines>.tutor-say').length===2);await visit();
    await p.locator('#scene-end').click();await p.waitForFunction(()=>document.querySelectorAll('.ai-row').length===8);await p.reload();await p.waitForSelector('.ai-row');
    assert.ok(!/進行中/.test(await p.locator('.ai-row').nth(5).innerText()));
    // An interview: all that were begun are kept, and so is the review.
    for(const id of ['S2','S1','S3','S4','S5']){
      await go('learn/ai?do=scene&s='+id);if(id==='S2')await p.locator('[data-scene-lang=ja]').click();
      await p.locator('#scene-start').click();
      for(let i=1;i<=(id==='S2'?3:1);i++){await p.locator('#scene-text').fill('第 '+i+' 问');await p.locator('#scene-send').click();await p.waitForFunction(n=>document.querySelectorAll('#scene-lines>.tutor-say').length===n,i+1);}
    }
    await go('learn/ai?do=scene&s=S2');await p.locator('#scene-text').fill('最后请给我看这十笔的批准记录，以及谁在事后核对了价格、供应商和收货情况');
    api.fail.push({path:'responses',status:401,body:{error:{message:'x'}}});
    await p.locator('#scene-end').click();await p.waitForSelector('.ai-error');await inside('.ai-error');
    await p.locator('#scene-text').fill('还想问急单有几笔');await p.reload();await p.waitForSelector('#scene-text');
    assert.match(await p.locator('#scene-text').inputValue(),/批准记录[^]*急单有几笔/);
    await p.locator('#scene-end').click();await p.waitForSelector('.tell-result');
    await p.reload();await p.waitForSelector('.tell-result');assert.match(await p.locator('.tell-result h2').innerText(),/做到 2 \/ 5/);
    await p.locator('#scene-again').click();assert.equal(await p.locator('[data-scene-lang=ja]').getAttribute('aria-pressed'),'true');
    await go('learn/ai?do=scene');assert.equal((await p.locator('.ai-row').allInnerTexts()).filter(t=>/進行中/.test(t)).length,4);
    // One press on the button for the note ends the recording and keeps its words.
    await page.drill('1C5',3);const q=await page.miss();await p.locator('[data-tutor-reason="0"]').click();await p.locator('[data-tutor-hint]').click();
    await p.waitForSelector('.tutor .tutor-say');await p.waitForTimeout(470);await p.locator('[data-tutor-pass]').click();await p.waitForSelector('[data-tutor-keep]');
    await talk();await p.locator('[data-tutor-keep]').click();await p.waitForFunction(()=>/已存/.test(document.querySelector('[data-tutor-keep]').textContent));
    assert.match(await p.evaluate(id=>CIA.state.notes[id].value,q.id),/最后决定资源/);
    // Also when the learner goes on before the words are there.
    await p.locator('#q-next').click();await p.waitForTimeout(470);const q2=await page.miss();await p.locator('[data-tutor-reason="0"]').click();await p.locator('[data-tutor-hint]').click();
    await p.waitForSelector('.tutor .tutor-say');await p.waitForTimeout(470);await p.locator('[data-tutor-pass]').click();await p.waitForSelector('[data-tutor-keep]');
    await p.locator('#tutor-rule').fill('先看清单从哪里来');await talk();api.delay=900;await p.locator('[data-tutor-keep]').click();await p.waitForTimeout(100);await p.locator('#q-next').click();
    await p.waitForFunction(id=>/先看清单从哪里来\n最后决定资源/.test(CIA.state.notes[id]?.value||''),q2.id);api.delay=0;
    // If the words never come, it does not claim to have saved them. Going back completes the note.
    await page.drill('1C3',3);const q3=await page.miss();await p.locator('[data-tutor-reason="0"]').click();await p.locator('[data-tutor-hint]').click();
    await p.waitForSelector('.tutor .tutor-say');await p.waitForTimeout(470);await p.locator('[data-tutor-pass]').click();await p.waitForSelector('[data-tutor-keep]');
    await p.locator('#tutor-rule').fill('先看谁有权批准');await talk();for(let i=0;i<3;i++)api.fail.push({path:'audio/transcriptions',status:500,body:{}});
    await p.locator('[data-tutor-keep]').click();await p.waitForTimeout(100);await p.locator('#q-next').click();
    await p.waitForFunction(()=>/打字的部分已存進筆記。錄音還沒有轉成文字/.test(document.getElementById('toast').textContent),null,{timeout:15000});
    assert.equal(await p.evaluate(id=>CIA.state.notes[id].value,q3.id),'先看谁有权批准');
    await p.locator('#q-prev').click();await p.waitForSelector('[data-mic-again]');assert.doesNotMatch(await p.locator('[data-tutor-keep]').innerText(),/已存/);
    await p.locator('[data-mic-again]').click();await p.waitForFunction(()=>/最后决定资源/.test(document.querySelector('#tutor-rule').value));await p.waitForTimeout(470);
    await p.locator('[data-tutor-keep]').click();await p.waitForFunction(()=>/已存/.test(document.querySelector('[data-tutor-keep]').textContent));
    assert.equal(await p.evaluate(id=>CIA.state.notes[id].value,q3.id),'先看谁有权批准\n最后决定资源放在哪里。');
    // A question spoken in a sheet that was closed meanwhile waits in its field.
    await go('learn/1C5');await p.locator('[data-ask-lesson]').click();await talk();api.delay=900;const n=count('responses');
    await p.locator('#ask-send').click();await p.waitForTimeout(150);await p.locator('#ask-close').click();await p.locator('[data-ask-lesson]').click();
    await p.waitForTimeout(1500);api.delay=0;
    assert.equal(count('responses'),n);
    assert.ok(/最后决定资源/.test(await p.locator('#ask-text').inputValue())||await p.locator('[data-mic-again]').count()===1);
    // Once a question has been answered, no dead button is left beside the field. The keys ask in the same way.
    await p.locator('#ask-text').fill('这一节最难的是什么？');for(let i=0;i<3;i++)api.fail.push({path:'audio/transcriptions',status:500,body:{}});
    await talk();await p.locator('[data-mic]').click();await p.waitForSelector('[data-mic-again]',{timeout:15000});
    const m=count('responses');await p.locator('#ask-text').press('Control+Enter');await p.waitForTimeout(200);assert.equal(count('responses'),m);
    await p.locator('#ask-text').press('Control+Enter');await p.waitForFunction(()=>document.querySelector('#ask-log .tutor-say')&&!document.querySelector('#ask-log .tutor-wait'));
    assert.equal(count('responses'),m+1);assert.equal(await p.locator('[data-mic-again]').count(),0);
    // Locking by hand counts for every tab.
    const last=await ctx.newPage();await last.goto(base+'#/home');await last.waitForSelector('.ai-today');assert.equal(await last.evaluate(()=>StudyAI.on()),true);
    await p.evaluate(()=>StudyAI.lock.shut());await last.waitForFunction(()=>!StudyAI.on());await last.close();
  },
  async late({page,go,p,api,keys}){
    await keys(['openai']);await p.evaluate(()=>StudyAI.set({ask:99}));
    const hint=async()=>{await p.locator('#tutor-why').fill('我以为都查得到');await p.locator('[data-tutor-hint]').click();await p.waitForSelector('.tutor-wait');};
    await page.drill('2A3',5);await page.miss();
    // A half-written reason and the held answer are there again after a reload.
    await p.locator('#tutor-why').fill('写到一半');await p.reload();await p.waitForSelector('#tutor-why');
    assert.equal(await p.locator('#tutor-why').inputValue(),'写到一半');assert.equal(await p.locator('.explain').count(),0);
    api.delay=1300;
    // Another page stays what it is, and the hint waits in the question.
    await hint();await go('learn/ai?do=explain&t=1A1');await p.locator('#tell-text').fill('我在写别的');await p.waitForTimeout(1700);
    assert.equal(await p.locator('#tell-text').inputValue(),'我在写别的');assert.equal(await p.locator('.opts').count(),0);
    await go('practice');await p.waitForSelector('.tutor .tutor-say');
    await p.locator('[data-tutor-pass]').click();await p.waitForTimeout(1600);
    // Saved for later and taken up again before the reply: the hint appears.
    await p.locator('#q-next').click();await p.waitForTimeout(470);await page.miss();await hint();
    await p.locator('#q-save').click();await p.waitForSelector('.today-view');
    await p.locator('.today-view a[href*="practice"]').filter({hasText:/繼續/}).first().click();
    await p.waitForSelector('.tutor .tutor-say',{timeout:5000});
    api.delay=0;await p.waitForTimeout(470);
    // The calculator stays open when the hint comes.
    await p.locator('[data-tutor-pass]').click();await p.waitForTimeout(470);await p.locator('#q-next').click();await p.waitForTimeout(470);await page.miss();
    api.delay=900;await hint();await p.locator('#keypad>summary').click();await p.waitForSelector('.tutor .tutor-say');api.delay=0;
    assert.ok(await p.evaluate(()=>document.getElementById('keypad').open));await p.waitForTimeout(470);
    // Two quick taps on the hint button do not open the answer.
    await p.locator('[data-tutor-pass]').click();await p.waitForTimeout(470);await p.locator('#q-next').click();await p.waitForTimeout(470);await page.miss();
    await p.locator('#tutor-why').fill('猜');await p.locator('[data-tutor-hint]').scrollIntoViewIfNeeded();await p.waitForTimeout(470);
    const b=await p.locator('[data-tutor-hint]').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
    api.delay=400;await p.touchscreen.tap(x,y);await p.waitForTimeout(150);await p.touchscreen.tap(x,y);await p.waitForTimeout(900);api.delay=0;
    assert.equal(await p.locator('.explain').count(),0);assert.equal(await p.locator('.tutor .tutor-say').count(),1);
    // Damaged notes of the tutor neither stop the app nor run as script.
    const bad=['{"explain":{"1A1":null}}','{"week":{"at":1,"items":"abc"}}','{"explain":{"<img src=x onerror=window.hacked=1>":{"at":1e13,"marks":{}}}}','{"scenes":[{"id":"S1","yes":"<img src=x onerror=window.hacked=1>"}]}','{"misses":[null,{"id":5}],"doubts":[{"id":"1A1-01","text":{}}]}','[]','{'];
    for(const v of bad){
      await p.evaluate(v=>{localStorage.setItem('cia_ai_log_v1',v);localStorage.setItem('cia_ai_draft_v1',JSON.stringify({day:CIA.todayStr(),held:v,['held|'+v]:{day:CIA.todayStr(),v},'told|1A1':{day:CIA.todayStr(),v:{result:{marks:1}}},'told|x':1,'told|1A2':{day:CIA.todayStr(),v},'talks|S1':{day:CIA.todayStr(),v:{turns:[1,{role:'user'}]}},'talks|S2':{day:CIA.todayStr(),v}}));CIA.go('#/home');},v);
      await p.reload();await p.waitForSelector('.today-view');
      for(const h of ['learn/ai','learn/ai?do=scene','learn/ai?do=scene&s=S1','learn/ai?do=week','learn/ai?do=explain','learn/ai?do=explain&t=constructor','learn/ai?do=explain&t=1A1'])await go(h);
      assert.equal(await p.evaluate(()=>window.hacked),undefined);
    }
  },
  // Every page fits, in every script, with the largest text.
  async iphone14({page,go,p,api,keys,ctx}){
    await p.setViewportSize({width:390,height:844});
    await (await ctx.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride',{insets:{top:47,left:0,right:0,bottom:34}});
    await keys(['openai','claude']);await go('learn/ai');
    const tap=async q=>{await p.waitForTimeout(470);await p.locator(q).tap();};
    assert.equal(await p.locator('[data-set=review][data-value=all]').getAttribute('aria-pressed'),'true','existing preferences');
    await tap('[data-set=review][data-value=focus]');
    await p.reload();await p.waitForSelector('[data-set=review][data-value=focus].on');
    await p.evaluate(()=>StudyAI.set({ask:0}));
    await page.drill('2A6',2);await page.miss();
    const ask='.practice-remedy [data-ask-tutor]';
    await tap(ask);await tap('.ask-source summary');
    assert.equal(await p.locator('.ask-source p').count(),3);
    await tap('.ask-source summary');
    const fits=async(height,bottom)=>{
      await p.waitForTimeout(350);
      for(const q of ['#ask-send','#ask-text','#ask-close','[data-pane]:visible','[data-start]']){
        for(const e of await p.locator(q).all()){
          const r=await e.boundingBox();
          assert.ok(r.x>=0&&r.x+r.width<=390&&r.height>=44&&r.width>=44,q+JSON.stringify(r));
          if(q==='#ask-send'||q==='#ask-text')assert.ok(r.y+r.height<=height-bottom,q+JSON.stringify(r));
        }
      }
      assert.ok(await p.locator('.ask-scroll').first().evaluate(n=>n.scrollWidth<=n.clientWidth));
    };
    await fits(844,34);assert.equal(api.log.length,0,'opening the sheet or reading the source');
    api.reply['note,agree']={note:'',agree:true};
    await tap('[data-start="0"]');await p.waitForSelector('.tutor-check.ok');
    const houses=()=>api.log.map(x=>x.house);
    assert.deepEqual(houses(),['openai','claude']);
    await p.locator('#ask-text').fill('再举一个例子');
    await p.setViewportSize({width:390,height:410});await fits(410,0);
    await tap('#ask-send');await p.waitForSelector('[data-check]');
    await p.setViewportSize({width:390,height:844});
    assert.deepEqual(houses(),['openai','claude','openai'],'no automatic follow-up review');
    await tap('[data-check]');await p.waitForFunction(()=>document.querySelectorAll('#ask-log .tutor-check.ok').length===2);
    assert.deepEqual(houses(),['openai','claude','openai','claude']);
    const grades=()=>p.evaluate(()=>JSON.stringify([CIA.state.qStats,CIA.state.journal]));
    const before=await grades();
    await tap('[data-pane=drill]');assert.equal(api.log.length,4,'nothing sent without a tap');
    api.reply.blind_test={answer:'none',sound:false,note:'x'};
    await tap('[data-make]');await p.waitForSelector('#ask-drill .ai-error');
    assert.equal(await p.locator('#ask-drill [data-pick]').count(),0);
    assert.deepEqual(houses().slice(4),['claude','openai'],'no silent regeneration');
    delete api.reply.blind_test;
    await tap('[data-make]');await p.waitForSelector('[data-pick]');
    assert.deepEqual(houses().slice(6),['claude','openai']);
    assert.match(api.log.at(-2).body.messages[0].content,/learner_chose/,'the author knows the specific mistake');
    assert.doesNotMatch(api.log.at(-1).raw,/learner_chose/);
    assert.doesNotMatch(api.log.at(-1).raw,/因为出货单|correct\\?"\s*:|再举一个/);
    await tap('[data-pick="0"]');await p.waitForSelector('.fresh-result');
    assert.equal(await p.locator('.fresh-why li').count(),4);assert.equal(await grades(),before);
    await tap('#ask-close');await tap(ask);await tap('[data-pane=drill]');
    await p.waitForSelector('.fresh-result');assert.equal(api.log.length,8,'reuse the same drill');
    await tap('#ask-close');
    await p.evaluate(()=>StudyAI.set({first:'claude'}));
    await go('learn/1C5');await tap('[data-ask-lesson]');
    assert.equal(await p.locator('[data-pane=drill]').count(),0);
    await tap('[data-start="0"]');await p.waitForSelector('[data-check]');
    assert.deepEqual(houses().slice(8),['claude']);
    await tap('[data-check]');await p.waitForSelector('#ask-log .tutor-check.ok');
    assert.deepEqual(houses().slice(8),['claude','openai']);
  },
  async layout({page,go,p,api,keys}){
    await keys(['openai','claude']);await page.misses(6);
    for(const [width,scale,script] of [[320,'xl','hk'],[390,'normal','hk'],[440,'normal','hk'],[768,'large','cn'],[1366,'normal','outline']]){
      await p.setViewportSize({width,height:width<700?844:900});
      await p.evaluate(([scale,script])=>{CIA.go('#/home');CIA.state.settings.scale=scale;CIA.touchSettings();CIA.saveState();localStorage.setItem('cia_script',script);},[scale,script]);
      await p.reload();await p.waitForSelector('#view h1');
      const fits=async what=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),what+' @ '+width);
      for(const h of ['home','learn','learn/ai','learn/ai?do=explain','learn/ai?do=explain&t=1A1','learn/ai?do=scene','learn/ai?do=scene&s=S2','learn/ai?do=week','learn/ai?do=listen','learn/1A1']){await go(h);await p.waitForTimeout(60);await fits(h);}
      await go('learn/ai');
      for(const b of await p.locator('.ai-page :is(button,input,.ai-row)').all())if(await b.isVisible())assert.ok((await b.boundingBox()).height>=(width<=860?39.5:29.5),width+' '+await b.innerText());
      await page.drill('1C5',2);await page.miss();
      if(await p.locator('.tutor').count()){await fits('tutor');await p.locator('#tutor-why').fill('x');await p.locator('[data-tutor-hint]').click();await p.waitForSelector('.tutor .tutor-say');await fits('hint');await p.waitForTimeout(470);await p.locator('[data-tutor-pass]').click();}
      await p.locator('.practice-remedy [data-ask-tutor]').click();await p.locator('[data-start="0"]').click();await p.waitForSelector('#ask-log ol');await fits('sheet');
      assert.equal(await p.locator('#ask-log [lang=ja]').innerText(),'網羅性');
      await p.keyboard.press('Escape');
    }
  }
};
async function run(name,browser,site){
  // The learner's phone. Only there does a login outlive a reload.
  const ctx=await browser.newContext({userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1',serviceWorkers:'block',viewport:{width:440,height:894},locale:'zh-HK',isMobile:true,hasTouch:true,permissions:['microphone'],acceptDownloads:true});
  const api=await mock(ctx),p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>errors.push(e.message));
  const base=site.base;
  const go=async h=>{await p.evaluate(h=>CIA.go('#/'+h),h);await p.waitForSelector('#view h1, #q-next, #m-next, #start-mock');};
  const page={
    async drill(topic,n,prefix){
      await p.evaluate(([topic,n,prefix])=>{
        const ids=CIA.shuffle(CIA.TOPIC_MAP[topic].questionIds.filter(id=>!CIA.state.qStats[id])).slice(0,n);
        CIA.go('#/practice');CIA.startPractice(ids,'测试',prefix?{prefix}:{});
      },[topic,n,prefix]);
      await p.waitForSelector('[data-opt]:not([disabled])');await p.waitForTimeout(470);
    },
    // Choose a wrong option of the question on the screen.
    async miss(action='opt'){
      return p.evaluate(action=>{
        const stem=document.querySelector('.qstem').textContent,en=document.querySelector('.qstem-alt')?.textContent;
        const q=CIA.QUESTIONS.find(q=>q.stemEn===en||q.stemZh===stem),all=[...document.querySelectorAll('[data-'+action+']')];
        const right=q.options[q.answer],plain=CIA.inlineMd(right.en).replace(/<[^>]+>/g,'').replaceAll('&#39;',"'").replaceAll('&quot;','"').replaceAll('&amp;','&');
        all.find(b=>!b.textContent.includes(plain)).click();
        return {id:q.id,right:{zh:StudyLanguage.text(right.zh)}};
      },action);
    },
    misses:n=>p.evaluate(n=>{
      const ids=CIA.QUESTIONS.filter(q=>!q.form&&!CIA.state.qStats[q.id]).slice(0,40);
      ids.forEach((q,i)=>CIA.recordAnswer(q.id,i<n?(q.answer+1)%4:q.answer,{skipSave:true}));CIA.saveState();
    },n)
  };
  // A learner who has read some lessons, with the given keys on this device.
  // Every tab of these tests is logged in when it opens; the suite "lock" tests that part.
  const keys=async list=>{
    await p.goto(base+'#/home');await p.waitForSelector('#view h1');
    const box=list&&sealed(list),open=box?.open();
    if(box)await ctx.addInitScript(({lock,open})=>{
      if(sessionStorage.getItem('test-seen'))return;
      sessionStorage.setItem('test-seen','1');
      if(localStorage.getItem('cia_ai_lock_v1')===lock)sessionStorage.setItem('cia_ai_open_v1',open);
    },{lock:box.lock,open});
    await p.evaluate(v=>{
      const day=864e5;
      ['N1','N2','N3','N4','1A1','1A2','1C5'].forEach((id,i)=>{CIA.state.lessonsDone[id]=Date.now()-(9-i)*day;});
      CIA.saveState();
      if(v){localStorage.setItem('cia_ai_v1',v.prefs);localStorage.setItem('cia_ai_lock_v1',v.lock);}
    },box&&{prefs:box.prefs,lock:box.lock});
    await p.reload();await p.waitForSelector('#view h1');
  };
  await groups[name]({page,go,p,api,keys,ctx,base});
  assert.deepEqual(errors,[],name);
  await ctx.close();
  console.log('OK AI '+name);
}
(async()=>{
  const site=await serve();
  const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
  try{
    const list=process.env.SUITE?process.env.SUITE.split(','):Object.keys(groups),jobs=[...list];
    await Promise.all([1,2,3].map(async()=>{while(jobs.length)await run(jobs.shift(),browser,site);}));
  }finally{await browser.close();await site.close();}
})().catch(error=>{console.error(error);process.exit(1);});
