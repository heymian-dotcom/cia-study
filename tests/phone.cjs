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

  for(const [w,h] of [[440,956],[430,932]]){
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
  console.log('OK tab bar, top bar and page ends at 440 and 430 points');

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
    await p.locator('#q-next').click();
    await p.waitForSelector('[data-opt]');
    assert.ok((await box('.qstem')).y>=(await box('.quiz-top')).y);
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
  console.log('OK practice view, docked button, progress ring, sheets and largest text');

  for(const dark of [false,true]){
    const {ctx,p}=await open(440,956,{dark,insets:upright});
    const seen=await p.evaluate(()=>{
      const probe=document.createElement('i');probe.style.color=document.querySelector('meta[name=theme-color]').content;document.body.append(probe);
      return {bar:getComputedStyle(probe).color,page:getComputedStyle(document.body).backgroundColor,
        launch:[...document.querySelectorAll('link[rel=apple-touch-startup-image]')].map(l=>[l.getAttribute('href').slice(2),l.media,matchMedia(l.media).matches])};
    });
    assert.equal(seen.bar,seen.page,'the status bar matches the page');
    const hit=seen.launch.filter(l=>l[2]);
    assert.deepEqual(hit.map(l=>l[0]),['splash/1320x2868-'+(dark?'dark':'light')+'.png']);
    for(const [file,media] of seen.launch){
      const [,w,h]=/device-width: (\d+)px\) and \(device-height: (\d+)px/.exec(media);
      assert.deepEqual(size(file),[w*3,h*3],file);
    }
    await ctx.close();
  }
  assert.deepEqual([size('apple-touch-icon.png'),size('icon-192.png'),size('icon-512.png')],[[180,180],[192,192],[512,512]]);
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
  console.log('OK landscape safe areas');
}).catch(error=>{console.error(error);process.exit(1);});
