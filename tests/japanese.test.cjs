'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {TOPIC_MAP,OBJECTIVES}=require('./learner.cjs');
global.window.window=global.window;
require('../content/japanese.js');require('../vendor/opencc.js');
const OpenCC=global.window.OpenCC||global.OpenCC||require('../vendor/opencc.js');
const cn=OpenCC.Converter({from:'hk',to:'cn'}),hk=OpenCC.Converter({from:'cn',to:'hk'});
global.window.StudyTerms=require('../terms.js');
global.window.StudyLanguage={fold:s=>cn(s.trim().toLowerCase())};
global.window.Objectives=require('../objectives.js');
const J=require('../japanese.js'),D=global.window.CIA_JA,{list,byRow}=J.all();
const on={state:{settings:{}}},off={state:{settings:{ja:'off'}}};
const quoted=/「([^」]*)」/g,talk=D.talk.trim().split('\n').map(l=>l.split('|'));

test('Every outline term has a Japanese word, and every entry is complete',()=>{
  assert.equal(byRow.size,145);
  for(const r of global.window.StudyTerms.rows)assert.ok(byRow.get(r.id+'|'+r.en),r.id+' '+r.en);
  for(const e of list){
    for(const k of ['ja','zh','en'])assert.ok(e[k]&&e[k]===e[k].trim(),k+' '+e.ja);
    assert.ok(!/[\x00-\x1f\x7f\u200b-\u200f\ufeff<>"]/.test(Object.values(e).filter(v=>typeof v==='string'&&!v.startsWith('https')).join('')),'hidden character in '+e.ja);
    // A reading is hiragana with katakana words left as they are.
    assert.ok(/^[\u3041-\u3096\u30a1-\u30fc・、／ー 0-9]*$/.test(e.kana),e.ja+' '+e.kana);
    if(/[\u4e00-\u9fff々]/.test(e.ja))assert.ok(e.kana,'reading of '+e.ja);
    else assert.ok(!e.kana||/\d/.test(e.ja),'needless reading of '+e.ja);
    for(const id of e.topics)assert.ok(TOPIC_MAP[id],e.ja+' '+id);
    if(e.kind==='exam')for(const id of e.items)assert.ok(OBJECTIVES[id],e.ja+' '+id);
  }
  assert.equal(new Set(list.map(e=>e.kind+e.ja)).size,list.length);
  assert.ok(list.filter(e=>e.kind==='work').length>=60);
  for(const g of ['gov','jsox','flow','cia'])assert.ok(list.filter(e=>e.group===g).length>=8,g);
  assert.ok(talk.length>=10);
  for(const v of talk){
    assert.equal(v.length,4);
    assert.ok(v.every(s=>s.trim()===s&&s));
    assert.ok(!/[\u4e00-\u9fff]/.test(v[1]),'reading: '+v[1]);
  }
});

test('Sources point to a real page, and nothing without a source claims one',()=>{
  for(const e of list.filter(e=>e.kind==='exam')){
    if(e.at==='*')continue;
    if(e.at[0]==='g'){assert.ok(+e.at.slice(1)>=10&&+e.at.slice(1)<=118,e.ja);continue;}
    assert.match(e.at,/^[123][A-D][1-8][a-h]?$/,e.ja);
    const page=global.window.Objectives.syllabusPages(e.at).find(p=>p.edition==='ja');
    assert.ok(page.page>=1&&page.page<=(e.at[0]==='1'?4:3));
    assert.match(page.href,/cia-part-[123]-syllabus-ja\.pdf#page=\d$/);
  }
  for(const e of list.filter(e=>e.kind==='work'))if(e.source)assert.match(e.source,/^https:\/\/[^\s]+$/,e.ja);
});

test('All 52 Standards, 15 principles and 5 domains have their official Japanese title',()=>{
  const db=global.window.__CIA_STANDARDS_REF__;
  assert.deepEqual(Object.keys(D.standards).sort(),Object.keys(db.standards).sort());
  assert.deepEqual(Object.keys(D.principles).map(Number),db.principles.map(p=>p.id));
  assert.deepEqual(Object.keys(D.domains),db.domains.map(d=>d.id));
  let last=0;
  for(const p of db.principles)for(const id of p.standards){
    const [title,page]=D.standards[id];
    assert.ok(title.length>1&&page>=last&&page<=118,id);last=page;
  }
  assert.equal(J.heading(off,'standards','1.1'),'');
  assert.match(J.heading(on,'standards','6.2'),/lang="ja" data-script="fixed"[^>]*>内部監査基本規程</);
});

test('Chinese notes are Simplified, and Japanese inside them is always marked',()=>{
  const notes=list.flatMap(e=>[e.zh,e.tip,e.compare||'']).concat(talk.flatMap(v=>[v[2],v[3]]));
  for(const s of notes){
    const outside=s.replace(quoted,'');
    assert.ok(!/[\u3041-\u30fa]/.test(outside),'unmarked Japanese: '+s);
    assert.equal(cn(outside),outside,'not Simplified: '+s);
    assert.ok(!/[査営対発気応駅図広実験権価観読説両労帰拠処仮総]/.test(outside.replace(/[拠]/g,'')),'Japanese character: '+s);
  }
  const {exam}=global.window.__CIA_PATH__;
  const japan=exam.find(g=>g.id==='japan');
  assert.ok(japan&&japan.items.length>=6);
  for(const [zh,en,url] of japan.items){
    assert.equal(cn(zh.replace(quoted,'')),zh.replace(quoted,''),zh);
    assert.ok(!/[\u3041-\u30fa査]/.test(zh.replace(quoted,'')),zh);
    assert.ok(!/[\u3040-\u9fff]/.test(en),en);
    assert.match(url,/^https:\/\/www\.(theiia\.org|iiajapan\.com)\//);
  }
  const html=J.mark('准则用「規準」译 criteria，<b>');
  assert.equal(html,'准则用「<span lang="ja" data-script="fixed">規準</span>」译 criteria，&lt;b&gt;');
});

test('Notes appear by item, fall back to the topic, and can be turned off',()=>{
  const C={...on};
  assert.match(J.note(C,'1C5b'),/リスク選好[\s\S]*リスク許容度/);
  assert.match(J.note(C,'1C5c'),/リスク選好/);
  assert.equal(J.note(off,'1C5b'),'');
  assert.equal(J.lesson(off,TOPIC_MAP['1C5']),'');
  assert.match(J.words('1C5'),/リスク選好/);
  for(const id of Object.keys(TOPIC_MAP))assert.doesNotThrow(()=>J.lesson(C,TOPIC_MAP[id]));
});

test('The daily words are steady within a day, change the next day and are never repeated in one card',()=>{
  for(const topic of ['',...Object.keys(TOPIC_MAP),'1C','2B','3D'])for(let d=1;d<=28;d++){
    const day='2027-02-'+String(d).padStart(2,'0'),a=J.daily(day,topic,1),b=J.daily(day,topic,1);
    assert.deepEqual(a,b);
    assert.equal(a.length,3);
    assert.ok(a.every(Boolean)&&new Set(a.map(e=>e.ja)).size===3,topic+' '+day+' '+a.map(e=>e?.ja));
  }
  assert.notDeepEqual(J.daily('2027-02-01','1C5',1),J.daily('2027-02-02','1C5',1));
});

test('Words with nearly the same meaning never share a question, and every pair is spelt as in the data',()=>{
  const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../japanese.js'),'utf8');
  const groups=new Function('return '+/const alike=(\[\[[\s\S]*?\]\]);/.exec(src)[1])();
  const by=ja=>list.filter(e=>e.ja===ja);
  for(const g of groups)for(const ja of g){
    assert.ok(by(ja).length,'unknown word '+ja);
    for(const e of by(ja))for(let n=0;n<60;n++)
      assert.ok(J.question(e).options.every(o=>o===e||!g.includes(o.ja)),ja);
  }
});

test('A word that serves two items keeps both meanings',()=>{
  const e=list.find(e=>e.ja==='個々の内部監査業務');
  assert.deepEqual(e.items,['1B2a','2A1b']);
  assert.match(J.note(on,'2A1b'),/内部审计业务<small lang="en">Internal audit engagement/);
  assert.match(J.note(on,'1B2a'),/审计业务<small lang="en">Audit engagement/);
  assert.match(e.find,/Internal audit engagement/);
  const en={state:{settings:{lang:'en'}}};
  assert.match(J.note(en,'1C5b'),/Japanese terms · 2/);
  assert.match(J.lesson(en,TOPIC_MAP['1C5']),/Japanese terms in this lesson/);
  assert.equal(list.filter(e=>e.at==='*').length,8);
});

test('Every quiz question has four clear options and one answer',()=>{
  for(let round=0;round<3;round++)for(const e of list){
    const q=J.question(e);
    assert.equal(q.options.length,4,e.ja);
    assert.equal(q.options.filter(o=>o===e).length,1);
    assert.equal(new Set(q.options.map(o=>o.zh)).size,4,e.ja);
    assert.equal(new Set(q.options.map(o=>o.en.toLowerCase())).size,4,e.ja);
  }
  const s=J.begin(list);
  assert.equal(s.queue.length,7);
  assert.equal(new Set(s.queue.map(q=>q.e)).size,7);
});

test('Converting the page to Traditional would damage Japanese, so the mark must stay',()=>{
  // This is why each Japanese word carries data-script="fixed".
  assert.ok(list.filter(e=>hk(e.ja)!==e.ja).length>30);
  for(const html of [J.note(on,'1C5b'),J.lesson(on,TOPIC_MAP['1A1'])])
    for(const m of html.matchAll(/<(\w+) lang="ja"([^>]*)>/g))assert.match(m[2],/data-script="fixed"/);
});
