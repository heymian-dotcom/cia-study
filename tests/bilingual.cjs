'use strict';
const assert=require('node:assert/strict');
const {withSite}=require('./support.cjs');
withSite(async(browser,site)=>{
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:320,height:690},locale:'zh-HK'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(9000);
  const click=sel=>page.locator(sel).click();
  await page.goto((process.env.CIA_URL||site.base)+'#/practice?mode=setup');
  await page.waitForSelector('#daily-seven');
  await page.evaluate(()=>CIA.startPractice(['1B3-LT02','1B5-Sb2','2B2-Sc1'],'双语解析'));
  for(let i=0;i<3;i++){
    assert.equal(await page.locator('[data-why],.reason-en').count(),0);
    const info=await page.evaluate(()=>{
      const s=JSON.parse(localStorage.getItem('cia_practice_v1'));
      const q=CIA.Q_MAP[s.qids[s.idx]],order=s.orders[s.idx];
      return {correct:order.indexOf(q.answer),text:order.map(k=>q.whyWrongEn[k])};
    });
    const other=(info.correct+1)%4;
    await click('[data-opt="'+other+'"]');
    await click('.explain summary');
    for(const [lang,cls] of [['bilingual','.reason-en'],['zh',null],['en','.reason-main']]){
      if(lang!=='bilingual'){
        await click('#mob-lang');await click('[data-language='+lang+']');await click('#lang-close');
      }
      for(let j=0;j<4;j++){
        const sel=page.locator('[data-why="'+j+'"]');
        if(!cls)assert.equal(await sel.locator('[lang=en]').count(),0);
        else assert.equal(await sel.locator(cls).textContent(),info.text[j]);
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    await click('#mob-lang');await click('[data-language=bilingual]');await click('#lang-close');
    await click('#q-next');
  }
  assert.equal(await page.locator('.wq .reason-en').count(),12);
  await page.evaluate(()=>CIA.go('#/review'));
  assert.equal(await page.locator('.wq .reason-en').count(),12);
  await click('#review-seven');
  await click('[data-ropt="2"]');
  assert.equal(await page.locator('[data-why] .reason-en').count(),4);
  await click('#rs-exit');
  await page.evaluate(()=>CIA.go('#/practice?mode=mock&paper=C&part=2'));
  await click('#start-mock');
  assert.equal(await page.locator('.reason-en,.explain,[data-why]').count(),0);
  await click('#m-submit');await click('#sub-yes');
  const id='2B7-C4';
  const expected=await page.evaluate(id=>{
    const r=CIA.state.mockHistory[0].detail;
    return r.orders[r.qids.indexOf(id)].map(j=>CIA.Q_MAP[id].whyWrongEn[j]);
  },id);
  assert.deepEqual(await page.locator('[data-report-q="'+id+'"] .reason-en').allTextContents(),expected);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('OK language-specific explanations in practice, recap, notebook, retry and exam review with shuffled choices');
});
