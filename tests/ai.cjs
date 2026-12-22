// The AI features against a stand-in for both services. SUITE runs one group.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {serve}=require('./support.cjs'),{mock,KEYS,joined}=require('./ai-mock.cjs');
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
    await p.locator('#key-openai').fill('sk');await p.locator('[data-join=openai] button').click();
    assert.match(await p.locator('.ai-error:visible').innerText(),/密鑰/);
    assert.equal(api.log.length,0);
    api.fail.push({status:401,body:{error:{code:'invalid_api_key',message:'x'}}});
    await p.locator('#key-openai').fill(KEYS.openai);await p.locator('[data-join=openai] button').click();
    await p.waitForFunction(()=>/不接受/.test(document.querySelector('.ai-error:not([hidden])')?.textContent||''));
    assert.equal(await p.evaluate(()=>localStorage.getItem('cia_ai_v1')),null);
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
    assert.deepEqual(found,['cia_ai_v1']);
    await go('plan?tab=stats');
    const [file]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>document.getElementById('exp-json').click())]);
    const text=require('node:fs').readFileSync(await file.path(),'utf8');
    assert.ok(text.includes('qStats')&&!secret.some(s=>text.includes(s)));
    for(const r of api.log)assert.ok(!r.raw.includes('sk-'));
    // A reset clears what the tutor knows about the learner, not the key.
    await p.evaluate(()=>{StudyTutor.note(v=>{v.misses.push({id:'1A1-01',day:'2026-01-01',at:1,why:'x',reason:0,second:0});});CIA.resetAllState();});
    assert.deepEqual(await p.evaluate(()=>[localStorage.getItem('cia_ai_log_v1'),StudyAI.on()]),[null,true]);
    await go('learn/ai');
    await p.locator('[data-drop=openai]').click();await p.locator('[data-drop=claude]').click();
    await p.waitForFunction(()=>!document.querySelector('[data-drop]'));
    assert.ok(!(await p.evaluate(()=>JSON.stringify(localStorage))).includes('sk-'));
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
    const before=await p.evaluate(id=>JSON.stringify([CIA.state.qStats[id],CIA.state.journal[id],CIA.state.wrongSrs[id]]),id);
    await p.keyboard.press('Enter');await p.keyboard.press('b');await hidden();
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
      api.reply.hint={question:say.replace('#RIGHT#',m.right.zh)};
      await p.locator('[data-tutor-reason="3"]').click();
      await p.locator('[data-tutor-hint]').click();await p.waitForSelector('.tutor .tutor-say');
      const shown=await p.locator('.tutor .tutor-say').innerText();
      assert.ok(!shown.includes('答案其實')&&!shown.includes('想想這個'),shown);
      assert.equal(await p.evaluate(id=>CIA.state.qStats[id].reason,m.id),3);
      await p.locator('[data-tutor-pass]').click();await p.waitForSelector('.explain');
    }
    delete api.reply.hint;
    // Three a day, then the usual explanation at once.
    await p.locator('#q-next').click();await p.waitForTimeout(470);await page.miss();
    assert.equal(await p.locator('.explain').count(),1);assert.equal(await p.locator('.tutor').count(),0);
    // "Every question" holds again, a module check never does, and "off" is off.
    await p.evaluate(()=>StudyAI.set({ask:99}));
    await p.locator('#q-next').click();await p.waitForTimeout(470);
    api.fail.push({abort:true},{abort:true},{abort:true});
    await page.miss();await p.locator('#tutor-why').fill('猜的');await p.locator('[data-tutor-hint]').click();
    await p.waitForSelector('.tutor .tutor-say');
    assert.match(await p.locator('.tutor').innerText(),/連不上 OpenAI/);
    api.fail.length=0;
    await p.locator('[data-tutor-pass]').click();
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
    await p.locator('[data-check]').click();await p.waitForSelector('.tutor-check.bad');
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
    await p.locator('[data-ask-lesson]').click();assert.equal(await p.locator('#ask-log .tutor-say').count(),0);
    assert.equal(await p.locator('#ask-text').inputValue(),'');
  },
  // No help, no request and no sealed text while a paper is running, in any tab.
  async exam({page,go,p,api,keys,ctx,base}){
    await keys(['openai']);
    const sealed=await p.evaluate(()=>CIA.QUESTIONS.filter(q=>q.form).map(q=>[q.id,q.stemEn.slice(0,60)]));
    await go('practice?mode=mock&part=1&paper=T');await p.locator('#start-mock').click();await p.waitForSelector('#m-next');
    const none=async t=>assert.equal(await t.locator('.ask-tutor,.tutor,.ai-today,[data-mic]').count(),0);
    await p.locator('[data-mopt="1"]').click();await none(p);
    const q=await ctx.newPage();await q.goto(base+'#/home');await q.waitForTimeout(600);
    await q.evaluate(()=>StudyTutor.ask(CIA,'1A1','q:x',{},['x']));
    await none(q);assert.equal(await q.locator('#ask-log').count(),0);await q.close();
    await p.reload();await p.waitForSelector('#m-next');await none(p);
    assert.equal(api.log.length,0,'a request during a paper');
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
  async tell({page,go,p,api,keys}){
    await keys(['openai']);
    await go('learn/ai?do=explain');await p.locator('.ai-row').first().click();
    await p.locator('#tell-text').fill('太短');await p.locator('#tell-done').click();assert.equal(api.log.length,0);
    const state=()=>p.evaluate(()=>{const {meta,...s}=CIA.state;return JSON.stringify(s);}),before=await state();
    const said='这一节讲内部审计怎样看风险，先看目标，再看会出什么问题，最后决定资源放在哪里。';
    // A claim without a real quotation counts as half said at most.
    const point=(n,quote,mark)=>({n,quote,fix:mark==='said'?'':'补一句。',mark});
    api.reply.explanation=r=>{const n=JSON.parse(r.turns[0].text.match(/<material>\n(.*)\n/)[1]).points.length;
      return {points:Array.from({length:n},(_,i)=>i===0?point(1,'先看目标','said'):i===1?point(2,'学员从来没有说过这一句','said'):point(i+1,'','missing')),question:'遇到目标不清楚怎么办？',about:3};};
    await p.locator('#tell-text').fill(said);await p.locator('#tell-done').click();
    await p.waitForSelector('.tell-result');
    assert.deepEqual(await p.locator('.tell-points>li').evaluateAll(n=>n.slice(0,3).map(e=>e.className)),['said','partly','missing']);
    assert.match(await p.locator('.tell-result h2').innerText(),/講到 1 \//);
    await p.locator('[data-said="2"]').click();assert.match(await p.locator('.tell-result h2').innerText(),/講到 2 \//);
    await p.locator('#tell-more').fill('先跟管理层把目标说清楚');await p.locator('#tell-add').click();
    await p.waitForFunction(()=>/講到 3/.test(document.querySelector('.tell-result h2').textContent));
    assert.equal(await state(),before,'explaining changed the study record');
    assert.equal((await p.evaluate(()=>Object.values(StudyTutor.log().explain).length)),1);
    // An answer that skips a point is asked for once more and then refused.
    api.reply.explanation={points:[],question:'',about:0};const n=api.log.length;
    await p.locator('#tell-again').click();await p.locator('#tell-text').fill(said);await p.locator('#tell-done').click();
    await p.waitForSelector('#tell-text');assert.equal(api.log.length,n+2);assert.equal(await p.locator('#tell-text').inputValue(),said);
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
      for(let i=0;i<8;i++){
        for(const f of facts)assert.ok(!(await p.locator('#view').innerText()).includes(f));
        if(i===2){api.fail.push({status:401,body:{error:{message:'x'}}});await p.locator('#scene-text').fill('再说一次');await p.locator('#scene-send').click();
          await p.waitForFunction(()=>document.querySelector('#scene-text')?.value==='再说一次');}
        await p.locator('#scene-text').fill('第 '+i+' 问');await p.locator('#scene-send').click();
        await p.waitForFunction(n=>document.querySelectorAll('#scene-lines>.tutor-say').length===n,i+2);
      }
      assert.equal(await p.locator('#scene-text').count(),0);
      if(lang==='ja'){
        assert.ok(await p.locator('#scene-lines [lang=ja][data-script=fixed]').count()>=9);
        assert.match(await p.locator('#scene-lines').innerText(),/急ぎの場合は、先に電話で承認しています。/);
      }
      await p.locator('#scene-end').click();await p.waitForSelector('.tell-result');
      assert.equal(await p.locator('.tell-points>li').count(),5);
      const text=await p.locator('#view').innerText();
      assert.ok(!text.includes(facts[0])&&facts.slice(1).every(f=>text.includes(f)),'the facts that were not found');
      assert.equal(await p.evaluate(()=>StudyTutor.log().scenes.at(-1).yes),2);
      // Every request starts with a user turn, as Claude requires.
      assert.ok(api.log.filter(r=>r.body?.input).every(r=>r.body.input[0].role==='user'));
    }
  },
  // Recording: a line that is read differently is left out, and it plays offline.
  async listen({page,go,p,api,keys,ctx}){
    await keys(['openai']);await page.misses(6);
    let bad='';
    api.misread=t=>{if(!bad&&/應該先查什麼/.test(t))bad=t;return t===bad?'完全是另外一回事，没有照着读':t;};
    await go('learn/ai?do=listen');await p.locator('#listen-make').click();
    await p.waitForSelector('#listen-audio',{timeout:20000});
    assert.equal(api.log.filter(r=>r.body?.messages?.[1].content===bad).length,2);
    assert.match(await p.locator('.listen-set').innerText(),/有 1 句/);
    const lines=await p.locator('.listen-lines li').count();assert.ok(lines>=6);
    const length=await p.evaluate(()=>new Promise(f=>{const a=document.querySelector('#listen-audio');if(a.duration)f(a.duration);else a.onloadedmetadata=()=>f(a.duration);}));
    assert.ok(length>lines*8,'pauses are missing: '+length);
    await p.locator('[data-from]').nth(1).click();
    await p.waitForFunction(()=>document.querySelector('#listen-audio').currentTime>8);
    await ctx.setOffline(true);await go('home');await go('learn/ai?do=listen');await p.waitForSelector('#listen-audio');
    await p.locator('#listen-make').click();await p.waitForFunction(()=>/沒有網絡/.test(document.querySelector('.toast.show')?.textContent||''));
    await ctx.setOffline(false);
    await go('home');assert.match(await p.locator('.ai-today').innerText(),/今天聽過了/);
    // Speaking instead of typing, and a reset removes the recordings.
    await go('learn/ai?do=explain');await p.locator('.ai-row').first().click();
    await p.locator('[data-mic]').click();await p.waitForSelector('[data-mic][data-state=on]');await p.waitForTimeout(1200);
    await p.locator('[data-mic]').click();
    await p.waitForFunction(()=>/合谋/.test(document.querySelector('#tell-text').value));
    assert.ok(api.log.at(-1).raw.includes('gpt-transcribe'));
    await p.evaluate(()=>CIA.resetAllState());await go('learn/ai?do=listen');await p.waitForSelector('.ai-page');
    assert.equal(await p.locator('#listen-audio').count(),0);
  },
  // Every page fits, in every script, with the largest text.
  async layout({page,go,p,api,keys}){
    await keys(['openai','claude']);await page.misses(6);
    for(const [width,scale,script] of [[320,'xl','hk'],[440,'normal','hk'],[768,'large','cn'],[1366,'normal','outline']]){
      await p.setViewportSize({width,height:width<700?844:900});
      await p.evaluate(([scale,script])=>{CIA.go('#/home');CIA.state.settings.scale=scale;CIA.touchSettings();CIA.saveState();localStorage.setItem('cia_script',script);},[scale,script]);
      await p.reload();await p.waitForSelector('#view h1');
      const fits=async what=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),what+' @ '+width);
      for(const h of ['home','learn','learn/ai','learn/ai?do=explain','learn/ai?do=explain&t=1A1','learn/ai?do=scene','learn/ai?do=scene&s=S2','learn/ai?do=week','learn/ai?do=listen','learn/1A1']){await go(h);await p.waitForTimeout(60);await fits(h);}
      await go('learn/ai');
      for(const b of await p.locator('.ai-page :is(button,input,.ai-row)').all())if(await b.isVisible())assert.ok((await b.boundingBox()).height>=(width<=860?40:30),width+' '+await b.innerText());
      await page.drill('1C5',2);await page.miss();
      if(await p.locator('.tutor').count()){await fits('tutor');await p.locator('#tutor-why').fill('x');await p.locator('[data-tutor-hint]').click();await p.waitForSelector('.tutor .tutor-say');await fits('hint');await p.locator('[data-tutor-pass]').click();}
      await p.locator('.practice-remedy [data-ask-tutor]').click();await p.locator('[data-start="0"]').click();await p.waitForSelector('#ask-log ol');await fits('sheet');
      assert.equal(await p.locator('#ask-log [lang=ja]').innerText(),'網羅性');
      await p.keyboard.press('Escape');
    }
  }
};
async function run(name,browser,site){
  const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:440,height:894},locale:'zh-HK',isMobile:true,hasTouch:true,permissions:['microphone'],acceptDownloads:true});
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
  const keys=async list=>{
    await p.goto(base+'#/home');await p.waitForSelector('#view h1');
    await p.evaluate(v=>{
      const day=864e5;
      ['N1','N2','N3','N4','1A1','1A2','1C5'].forEach((id,i)=>{CIA.state.lessonsDone[id]=Date.now()-(9-i)*day;});
      CIA.saveState();
      if(v)localStorage.setItem('cia_ai_v1',v);
    },list?joined(list):null);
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
    const list=process.env.SUITE?[process.env.SUITE]:Object.keys(groups),jobs=[...list];
    await Promise.all([1,2,3].map(async()=>{while(jobs.length)await run(jobs.shift(),browser,site);}));
  }finally{await browser.close();await site.close();}
})().catch(error=>{console.error(error);process.exit(1);});
