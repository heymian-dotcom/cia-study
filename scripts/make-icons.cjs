'use strict';
// Render scripts/icon.svg into the app icons (icon-512.png, icon-192.png and the 180 px iOS
// touch icon) and the iPhone launch screens in splash/. The launch screens cover iPhone 14, Pro Max
// and Plus sizes in light and dark. Run node scripts/release.cjs afterwards.
// Needs Playwright and Chromium. CHROME may point to the Chromium executable. If Python with
// Pillow is present the PNGs are also reduced: the icons without loss, the launch screens to
// 256 colours.
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const svg=fs.readFileSync(path.join(__dirname,'icon.svg'),'utf8');
const src='data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64');
const icons={'icon-512.png':512,'icon-192.png':192,'apple-touch-icon.png':180};
// CSS points at 3x. Each pair is one portrait screen.
const screens=[[390,844],[440,956],[430,932],[428,926],[414,896]];
const themes={light:'#f2f7f6',dark:'#0b1519'};
(async()=>{
  const {chromium}=require('playwright');
  const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  const shot=async(file,width,height,scale,html)=>{
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:scale});
    await page.setContent('<html><body style="margin:0">'+html+'</body></html>');
    await page.waitForFunction(()=>document.images[0].complete&&document.images[0].naturalWidth>0);
    fs.writeFileSync(path.join(root,file),await page.screenshot({omitBackground:false}));
    await page.close();
  };
  for(const [file,size] of Object.entries(icons))
    await shot(file,size,size,1,'<img style="display:block" width="'+size+'" height="'+size+'" src="'+src+'">');
  fs.mkdirSync(path.join(root,'splash'),{recursive:true});
  const splash=[];
  for(const [w,h] of screens)for(const [name,color] of Object.entries(themes)){
    const file='splash/'+w*3+'x'+h*3+'-'+name+'.png';
    splash.push(file);
    await shot(file,w,h,3,'<div style="height:100vh;display:grid;place-items:center;background:'+color+'">'+
      '<img width="112" height="112" style="border-radius:26px;margin-bottom:34px" src="'+src+'"></div>');
  }
  await browser.close();
  const python=spawnSync('python3',['-c',`
import sys
from PIL import Image
for f in sys.argv[1:]:
    im=Image.open(f).convert('RGB')
    if f.startswith('splash/'): im=im.quantize(256,dither=Image.Dither.NONE)
    im.save(f,optimize=True)
`,...Object.keys(icons),...splash],{cwd:root,encoding:'utf8'});
  if(python.status)console.log('Not reduced: '+String(python.stderr||python.error).trim().split('\n').pop());
  for(const f of [...Object.keys(icons),...splash])console.log(f+' '+Math.round(fs.statSync(path.join(root,f)).size/1024)+' KB');
})().catch(error=>{console.error(error);process.exit(1);});
