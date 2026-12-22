// Two to four quick taps in one place must never answer, rate or leave the page that follows.
const assert=require('node:assert/strict');
const {withSite}=require('./support.cjs');
withSite(async(browser,site)=>{
  const sizes=[[440,894],[390,790],[375,667],[1280,800]];
  await Promise.all(sizes.slice(0,2).map(run));
  await Promise.all(sizes.slice(2).map(run));
  console.log('OK repeated taps in the exam room, practice, review and at the end of a set at four sizes');
  async function run([width,height]){
    const touch=width<1000,size=width+'x'+height;
    const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width,height},hasTouch:touch,isMobile:touch,locale:'zh-CN'});
    const p=await ctx.newPage();p.setDefaultTimeout(10000);
    p.on('pageerror',e=>{throw e;});
    const open=async(h,s)=>{await p.evaluate(h=>CIA.go('#/'+h),h);await p.waitForSelector(s);};
    const state=()=>p.evaluate(()=>{
      const draft={};
      for(const k of Object.keys(localStorage))try{const d=JSON.parse(localStorage[k]);if(d.kind==='mock')draft.mock=d.answers;}catch{}
      return JSON.stringify([draft,CIA.state.answers,CIA.state.journal?.length]);
    });
    // The finger stays where the button was, for as many taps as given.
    const taps=async(button,n,gap)=>{
      const b=p.locator(button).first();
      await b.scrollIntoViewIfNeeded();await p.waitForTimeout(470);
      const box=await b.boundingBox(),x=box.x+box.width*.4,y=box.y+box.height/2;
      for(let i=0;i<n;i++){
        if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
        await p.waitForTimeout(i<n-1?gap:60);
      }
    };
    await p.goto(site.base+'#/practice?mode=mock&part=1&paper=quick');
    await p.waitForSelector('#start-mock');
    await taps('#start-mock',2,120);
    await p.waitForSelector('#m-next');
    assert.equal(Object.keys(JSON.parse(await state())[0].mock||{}).length,0,size+' the start button answered');
    for(let i=0;i<9;i++)await p.evaluate(()=>{document.querySelector('[data-mopt="0"]').click();document.querySelector('#m-next').click();});
    const filled=await state();
    assert.equal(Object.keys(JSON.parse(filled)[0].mock).length,9);
    for(const [b,n,gap] of [['#m-prev',2,120],['#m-prev',3,250],['#m-prev',2,300],['#m-next',2,120],['#m-next',4,300],['#m-next',4,150]]){
      await taps(b,n,gap);
      assert.equal(await state(),filled,size+' '+b+' ×'+n);
    }
    // The next deliberate tap works.
    await p.waitForTimeout(470);
    await p.locator('[data-mopt="2"]').click();
    assert.notEqual(await state(),filled,size+' an answer is still taken');
    // So does a quick correction from the edge of one option to the option beside it.
    await p.waitForTimeout(470);
    const near=[await p.locator('[data-mopt="0"]').boundingBox(),await p.locator('[data-mopt="1"]').boundingBox()];
    const across=near[0].x+120;
    for(const y of [near[0].y+near[0].height-8,near[1].y+8]){if(touch)await p.touchscreen.tap(across,y);else await p.mouse.click(across,y);await p.waitForTimeout(200);}
    assert.equal(await p.locator('[data-mopt="1"]').getAttribute('aria-pressed'),'true',size+' correction lost');
    await p.evaluate(()=>localStorage.clear());
    await p.goto('about:blank');

    // Practice: from the start button to the summary.
    await p.goto(site.base+'#/home');await p.waitForSelector('#begin-today');
    await open('practice?part=1','#start-prac');
    const none=await state();
    await taps('#start-prac',2,120);
    await p.waitForSelector('[data-opt]');
    assert.equal(await state(),none,size+' the start button answered');
    for(let i=0;i<40&&await p.locator('[data-opt]').count();i++){
      await p.evaluate(()=>document.querySelector('[data-opt="0"]').click());
      await p.waitForSelector('.explain');
      const last=await p.locator('#q-next').innerText(),kept=await state();
      await taps('#q-next',i%2?3:2,i%2?250:120);
      assert.equal(await state(),kept,size+' question '+i);
      if(/总结/.test(last)){
        await p.waitForTimeout(100);
        assert.match(await p.evaluate(()=>location.hash),/practice/,size+' left the summary');
        assert.equal(await p.locator('.set-result').count(),1,size);
        break;
      }
    }
    assert.equal(await p.locator('.set-result').count(),1,size+' no summary');

    // Review: a removal or a rating never answers the next question or leaves the round early.
    await p.evaluate(()=>{
      for(const id of CIA.PART_MAP[1].questionIds.slice(0,5))CIA.recordAnswer(id,(CIA.Q_MAP[id].answer+1)%4,{skipSave:true});
      CIA.saveState();
    });
    await open('review','#review-seven');
    await p.locator('#review-seven').click();
    for(let i=0;i<4;i++){
      await p.waitForSelector('[data-ropt]:not([disabled])');
      await p.evaluate(()=>{
        const s=JSON.parse(localStorage.cia_review_v1),q=CIA.Q_MAP[s.queue[s.idx]];
        document.querySelector('[data-ropt="'+s.order.indexOf(q.answer)+'"]').click();
      });
      await p.waitForSelector('[data-rrate]');
      await taps(i%2?'[data-rrate="2"]':'#rs-remove',i<2?2:3,i<2?120:250);
      await p.waitForSelector('[data-ropt]:not([disabled])');
      assert.equal(await p.locator('[data-rrate]').count(),0,size+' review '+i);
    }
    // An option and the rating that takes its place.
    await p.waitForTimeout(470);
    const place=await p.locator('[data-ropt]').nth(3).boundingBox();
    const x=place.x+place.width*.6,y=Math.min(place.y+place.height/2,height-30);
    for(let i=0;i<3;i++){if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);await p.waitForTimeout(150);}
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.cia_review_v1||'{}').idx),4,size+' rated without reading');
    await ctx.close();
  }
}).catch(error=>{console.error(error);process.exit(1);});
