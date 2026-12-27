'use strict';
// iPhone Pro Max: safe areas, thumb-sized controls, docked bars, launch screens, both themes.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {withSite}=require('./support.cjs');
const root=path.resolve(__dirname,'..');
const size=file=>{const b=fs.readFileSync(path.join(root,file));return [b.readUInt32BE(16),b.readUInt32BE(20)];};

withSite(async(browser,site)=>{
  async function open(w,h,{dark=false,insets}={}){
    const ctx=await browser.newContext({serviceWorkers:'block',locale:'zh-HK',viewport:{width:w,height:h},screen:{width:w,height:h},
      deviceScaleFactor:3,isMobile:true,hasTouch:true,colorScheme:dark?'dark':'light'});
    const p=await ctx.newPage();
    p.setDefaultTimeout(9000);
    p.on('pageerror',e=>{throw e;});
    await (await ctx.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride',{insets});
    await p.goto(site.base+'#/home');
    await p.waitForSelector('#begin-today');
    return {ctx,p,go:async h=>{await p.evaluate(h=>CIA.go('#/'+h),h);await p.waitForSelector('#view h1, #q-next, .set-result');},
      box:s=>p.locator(s).first().boundingBox()};
  }
  const upright={top:0,left:0,right:0,bottom:34};

  for(const [w,h] of [[390,844],[440,956],[430,932]]){
    const {ctx,p,go,box}=await open(w,h,{insets:upright});
    // The tab bar floats above the home indicator and every tab is easy to hit.
    const bar=await box('#tabbar');
    assert.ok(bar.x>=12&&bar.x+bar.width<=w-12&&bar.y+bar.height<=h-20,JSON.stringify(bar));
    for(const a of await p.locator('#tabbar a').all()){const b=await a.boundingBox();assert.ok(b.width>=44&&b.height>=44);}
    for(const a of await p.locator('.head-tools>*:visible').all()){const b=await a.boundingBox();assert.ok(b.width>=40&&b.height>=44,JSON.stringify(b));}
    assert.ok((await box('#begin-today')).height>=48);
    // Nothing is left underneath it at the end of a page.
    for(const route of ['home','plan','plan?tab=path','plan?tab=stats','learn','learn/1C1','learn/N1','review','practice?mode=setup','practice?mode=mock','cards']){
      await go(route);
      await p.evaluate(()=>scrollTo(0,1e6));
      await p.waitForTimeout(60);
      const end=await box('.app-info'),top=(await box('#tabbar')).y;
      assert.ok(end.y+end.height<=top,route+' ends under the tab bar '+JSON.stringify([end,top]));
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+' is too wide');
    }
    await ctx.close();
  }
  console.log('OK tab bar, top bar and page ends at 390, 440 and 430 points');

  {
    const {ctx,p,go,box}=await open(440,956,{insets:upright});
    const ring=()=>p.locator('.hero-art path[class=""]').count();
    assert.equal(await ring(),await p.locator('.day-ticks li.on').count());
    await go('practice?mode=path&step=lesson&topic=1C1');
    await p.waitForSelector('[data-opt]');
    assert.equal(await p.locator('#tabbar').isVisible(),false);
    for(const b of await p.locator('[data-opt]').all())assert.ok((await b.boundingBox()).height>=56);
    await p.locator('[data-opt="0"]').click();
    await p.waitForSelector('.explain');
    await p.waitForTimeout(400);
    // Next stays in reach of a thumb, above the home indicator, and progress stays on top.
    const next=await box('#q-next');
    assert.ok(next.height>=50&&next.width>=200&&next.y+next.height<=956-34&&next.y>800,JSON.stringify(next));
    const top=await box('.quiz-top'),verdict=await box('.explain .verdict');
    assert.ok(top.y>=-1&&top.y<=61,JSON.stringify(top));
    assert.ok(verdict.y>=top.y+top.height-1&&verdict.y<next.y,JSON.stringify([top,verdict]));
    // Focus follows the new text instead of falling back to the page.
    assert.ok(await p.evaluate(()=>document.activeElement.matches('.verdict')));
    await p.locator('#q-next').click();
    await p.waitForSelector('[data-opt]');
    assert.ok(await p.evaluate(()=>document.activeElement.matches('.qstem')));
    assert.ok((await box('.qstem')).y>=(await box('.quiz-top')).y);
    // Two quick taps on "next" must not answer the question that follows.
    for(let i=0;i<4;i++){
      await p.waitForTimeout(460);
      await p.locator('[data-opt]').nth(i%4).click();
      await p.waitForSelector('.explain');
      const b=await box('#q-next'),x=b.x+b.width*(.2+.2*i),y=b.y+b.height/2;
      await p.touchscreen.tap(x,y);await p.touchscreen.tap(x,y);
      await p.waitForTimeout(80);
      assert.equal(await p.locator('.explain').count(),0,'a double tap answered a question');
    }
    await p.locator('#q-save').click();
    await p.waitForSelector('#begin-today');
    assert.equal(await p.locator('#tabbar').isVisible(),true);
    // Sheets rise from the bottom and their buttons stay on the screen.
    await p.locator('.prefs-link').click();
    await p.waitForTimeout(400);
    const sheet=await box('.modal'),close=await box('#prefs-close');
    assert.ok(Math.abs(sheet.y+sheet.height-956)<2&&sheet.width===440&&close.y>sheet.y);
    assert.match(await p.locator('#home-screen').textContent(),/導出備份|导出备份/);
    await p.locator('#prefs-close').click();
    // The largest text still fits.
    await p.evaluate(()=>{CIA.state.settings.scale='xl';CIA.applyTheme();});
    for(const route of ['home','plan?tab=path','learn/1C1','practice?mode=path&step=lesson&topic=1C1','review']){
      await go(route);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+' at the largest text');
    }
    await ctx.close();
  }
  {
    // Flashcards show the whole answer, and the buttons clear the tab bar.
    const {ctx,p,go,box}=await open(430,870,{insets:upright});
    await go('cards');
    const clear=async s=>{const b=await box(s);assert.ok(b.y+b.height<=(await box('#tabbar')).y,s+' is under the tab bar');};
    await clear('#fc-flip-btn');
    await p.locator('#fc-flip-btn').click();
    await p.waitForTimeout(600);
    await clear('.rate');
    assert.equal(await p.locator('.keys:visible').count(),0);
    const cut=await p.evaluate(()=>{
      const back=document.querySelector('.fc-face.back'),zh=back.querySelector('.back-zh'),en=back.querySelector('.back-en'),bad=[];
      for(const c of CIA.CARDS){
        zh.innerHTML=CIA.inlineMd(c.backZh);en.innerHTML=CIA.inlineMd(c.backEn);
        if(back.scrollHeight>back.clientHeight+1)bad.push(c.id);
      }
      return bad;
    });
    assert.deepEqual(cut,[],'answers cut off');
    // No field is small enough to make iOS zoom in.
    for(const route of ['cards','cards?tab=glossary','learn','learn/checklist?part=1','review','plan','plan?tab=stats','practice?mode=setup','learn/guide?part=2&tab=calc']){
      await go(route);
      assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]),select,textarea')]
        .filter(e=>e.offsetParent&&parseFloat(getComputedStyle(e).fontSize)<16).map(e=>e.id||e.className||e.tagName)),[],route);
    }
    // A message in the exam room does not hide the buttons.
    await go('practice?mode=mock&part=1&paper=sprint');
    await p.locator('#start-mock').click();
    await p.waitForSelector('.test-room');
    await p.evaluate(()=>CIA.toast('计时中'));
    await p.waitForTimeout(350);
    const note=await box('#toast');
    assert.ok(note.y+note.height<=(await box('.test-room .quiz-foot')).y);
    await ctx.close();
  }
  console.log('OK flashcards, field sizes and exam messages');

  console.log('OK practice view, docked button, progress ring, sheets and largest text');

  for(const [w,h] of [[390,844],[440,956]])for(const dark of [false,true]){
    const {ctx,p}=await open(w,h,{dark,insets:upright});
    const seen=await p.evaluate(()=>{
      const probe=document.createElement('i');probe.style.color=document.querySelector('meta[name=theme-color]').content;document.body.append(probe);
      return {bar:getComputedStyle(probe).color,page:getComputedStyle(document.body).backgroundColor,
        launch:[...document.querySelectorAll('link[rel=apple-touch-startup-image]')].map(l=>[l.getAttribute('href').slice(2),l.media,matchMedia(l.media).matches])};
    });
    assert.equal(seen.bar,seen.page,'the status bar matches the page');
    // The letter on a marked answer stays readable in both themes.
    await p.evaluate(()=>CIA.go('#/practice?mode=path&step=lesson&topic=1C1'));
    await p.locator('[data-opt="1"]').click();
    await p.waitForSelector('.opt.right');
    await p.waitForTimeout(350);
    const ratios=await p.evaluate(()=>[...document.querySelectorAll('.opt:is(.right,.wrong) .L')].map(e=>{
      const s=getComputedStyle(e),lum=c=>{const [r,g,b]=c.match(/[\d.]+/g).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;};
      const a=lum(s.color),b=lum(s.backgroundColor);
      return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    }));
    assert.ok(ratios.length&&ratios.every(r=>r>=4.5),'answer letters '+ratios);
    const hit=seen.launch.filter(l=>l[2]);
    assert.deepEqual(hit.map(l=>l[0]),['splash/'+w*3+'x'+h*3+'-'+(dark?'dark':'light')+'.png']);
    for(const [file,media] of seen.launch){
      const [,w,h]=/device-width: (\d+)px\) and \(device-height: (\d+)px/.exec(media);
      assert.deepEqual(size(file),[w*3,h*3],file);
    }
    await ctx.close();
  }
  assert.deepEqual([size('apple-touch-icon.png'),size('icon-192.png'),size('icon-512.png')],[[180,180],[192,192],[512,512]]);
  {
    // The saved theme applies before any script file has loaded, also with a damaged record.
    for(const saved of [null,'{bro','null','{"settings":{"theme":"dark"}}']){
    const ctx=await browser.newContext({serviceWorkers:'block',colorScheme:'dark',viewport:{width:440,height:956}});
    const p=await ctx.newPage();
    if(saved)await p.addInitScript(s=>localStorage.setItem('cia_study_app_v1',s),saved);
    await p.route('**/*.js*',r=>r.abort());
    await p.goto(site.base);
    assert.equal(await p.evaluate(()=>getComputedStyle(document.body).backgroundColor+document.querySelector('meta[name=theme-color]').content),'rgb(11, 21, 25)#0b1519',saved);
    await ctx.close();
    }
  }
  console.log('OK status bar colour, launch screens and icons in light and dark');

  {
    // On its side: nothing sits under the camera or the rounded corners.
    const {ctx,p,go}=await open(956,440,{insets:{top:0,left:62,right:62,bottom:21}});
    for(const route of ['home','plan','learn/1C1','practice?mode=path&step=lesson&topic=1C1']){
      await go(route);
      const bad=await p.evaluate(()=>[...document.querySelectorAll('.top-inner,#view')].map(e=>e.getBoundingClientRect()).filter(r=>r.left<62||r.right>innerWidth-62).length);
      assert.equal(bad,0,route+' on its side');
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    await ctx.close();
  }
  for(const [w,h] of [[932,430],[844,390],[667,375]]){
    const {ctx,p,box}=await open(w,h,{insets:{top:0,left:0,right:0,bottom:21}});
    const start=await box('#begin-today'),bar=await box('#tabbar');
    // The smallest screens may need a short scroll first.
    if(bar&&w>700)assert.ok(start.y+start.height<=bar.y||start.x+start.width<=bar.x,'the tab bar covers the start button at '+w);
    await p.locator(w>860?'#btn-gias':'#mob-gias').click();
    await p.waitForSelector('#gias-scroll .std-card');
    await p.waitForTimeout(350);
    // The standards can be reached and read.
    await p.locator('#gias-scroll .std-card').nth(3).scrollIntoViewIfNeeded();
    const card=await box('#gias-scroll .std-card >> nth=3');
    assert.ok(card.y<h-40&&await p.evaluate(()=>{const m=document.querySelector('.modal');return m.scrollHeight>m.clientHeight+100||document.querySelector('#gias-scroll').clientHeight>100;}),'standards at '+w);
    await ctx.close();
  }
  console.log('OK landscape safe areas, start button and standards');
}).catch(error=>{console.error(error);process.exit(1);});
