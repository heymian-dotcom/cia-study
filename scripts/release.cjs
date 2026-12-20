
'use strict';
// Keep the offline shell in sync with the static page, without a build system.
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name));
const html=read('index.html').toString('utf8');
const assets=new Set(['index.html','manifest.webmanifest']);
for(const m of html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="\.\/([^"?]+)"/g)) assets.add(m[1]);
for(const {src} of JSON.parse(read('manifest.webmanifest')).icons) assets.add(src.replace(/^\.\//,''));
const files=[...assets].sort();
const integrity=Object.fromEntries(files.map(name=>[name,'sha256-'+createHash('sha256').update(read(name)).digest('base64')]));
const worker=read('sw.js').toString('utf8');
const template=worker
  .replace(/^const ASSETS = .*;$/m, 'const ASSETS = '+ JSON.stringify(integrity)+';')
  .replace(/^const REVISION = .*;$/m, "const REVISION = 'development';");
const hash=createHash('sha256').update(template);
if (!files.includes('exam.js') || !files.includes('bank/reinforcement.js')) throw Error('Incomplete offline shell');
const id=hash.digest('hex').slice(0,16);
const output=template.replace("const REVISION = 'development';","const REVISION = '"+id+"';");
if (process.argv.includes('--check')) {
  if(output!==worker)throw Error('Stale sw.js. Run node scripts/release.cjs');
} else if(output!==worker) fs.writeFileSync(path.join(root,'sw.js'),output);
console.log('Offline version '+id+' · '+files.length+' files');
