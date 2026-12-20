'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),zlib=require('node:zlib'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../zh-cn.html'),'utf8');
const payload=html.match(/id="dataset">([^<]+)<\/script>/)[1];
const data=JSON.parse(zlib.gunzipSync(Buffer.from(payload,'base64')));
let seed=4898;
const E=require('../src/engine.js')(data,()=>((seed=seed*16807%2147483647)-1)/2147483646);
const R=require('../src/records.js')(E);
const day='2025-08-01',ts=d=>+new Date(E.add(day,d)+'T13:00:00');
const state=()=>E.initial(day);
const question='1A1-01',answer=E.Q[question].answer;
function record(s,d,ans,guess=false,options={}){
  const m=E.analyze(s,E.add(day,d));
  const r=E.makeRun([question],1,'daily',{now:ts(d)+Object.keys(s.runs).length*100,seen:m.seen,...options});
  r.answers[0]=ans;r.guesses[0]=guess;r.at[0]=r.finish=r.updated=r.start+10;r.times[0]=30;
  s.runs[r.id]=r;return E.analyze(s,E.add(day,d));
}
test('date operations preserve local days across DST, year end and leap day',()=>{
  assert.equal(E.date(new Date(2026,0,1,0,3).getTime()),'2026-01-01');
  assert.equal(E.add('2024-02-28',2),'2024-03-01');
  assert.equal(E.add('2026-01-01',-1),'2025-12-31');
  assert.equal(E.span('2026-03-01','2026-04-01'),31);
  assert.ok(!E.validDay('2026-02-29'));assert.ok(!E.validDay('2026-13-03'));assert.ok(!E.validDay(''));
});
test('all three parts by default, first set splits 3/2/2, daily questions are distinct and never held-out',()=>{
  const s=state(),m=E.analyze(s,day);assert.equal(s.settings.part,0);
  for(let i=0;i<180;i++){
    const ids=E.sessionSet(s,m,0);
    assert.equal(new Set(ids).size,7);
    assert.ok(ids.every(x=>!E.Q[x].form));
    assert.deepEqual(E.parts.map(p=>ids.filter(id=>E.Q[id].part===p.part).length),[3,2,2]);
    if(i%5===0)assert.ok(E.sessionSet(s,m,0,ids).every(id=>!ids.includes(id)));
  }
  const plan=E.jointPlan(s,m);assert.equal(plan.reserved.length,6);assert.equal(plan.plan.minutes,25);
  assert.equal(new Set(plan.reserved.map(a=>a.d)).size,6);
  assert.ok(plan.reserved.every(a=>s.plans[0].days.includes(E.weekday(a.d))));
  assert.ok([1,2,3].every(k=>plan.reserved.filter(a=>a.part===k).length===2));
  assert.equal(plan.week.length,7);
});
test('scope adapts to deadlines, completed parts, short days and blocked calendars',()=>{
  const s=state(),m=E.analyze(s,day);s.plans[3].exam=E.add(day,2);
  assert.ok(E.splitStudy(s,m)[3]>2);
  s.plans[1].done=true;s.plans[2].exam=day;
  s.plans[0].minutes=5;
  assert.ok(E.sessionSet(s,m,0).every(id=>E.Q[id].part===3));
  const p=E.studyPlan(s,m,0);
  assert.ok(p.limit<7);assert.ok(p.missed);assert.ok(p.short.missing>0);
  s.plans[3].done=true;assert.equal(E.studyPlan(s,m,0).stage,'ended');
});
test('mixed and single timed blueprints, no repeated ID in any test or leaked assessment item',()=>{
  const s=state(),m=E.analyze(s,day);
  const weights={1:[44,25,37,19],2:[50,40,10],3:[25,15,15,45]};
  for(const k of [1,2,3])for(const mode of ['full','quick',...E.forms]){
    const f=E.forms.includes(mode)?mode:'',kind=f?'paper':mode;
    if(f&&!E.paperIds(k,f).length)continue;
    const ids=E.mockSet(k,kind,m,f),r=E.makeRun(ids,k,kind,{form:f,lang:'zh',now:ts(0)});
    const n=E.P[k].questions/(mode==='quick'?5:1);
    assert.equal(ids.length,n);assert.equal(new Set(ids).size,n);
    assert.ok(ids.every(id=>(E.Q[id].form||'')===f));
    if(mode!=='quick')assert.deepEqual(E.P[k].sections.map(sec=>ids.filter(id=>E.Q[id].sec===sec.id).length),weights[k]);
    assert.equal(r.duration,n*72);
    assert.equal(E.remaining(r,ts(0)+999),n*72);
    assert.equal(E.remaining(r,ts(0)+15000),n*72-15);
    assert.equal(E.remaining(r,r.deadline+5),0);
    assert.equal(E.remaining(r,ts(-1)),r.duration);
    assert.ok(r.orders.every(E.choiceOrder));assert.deepEqual(R.run(r).ids,ids);
  }
});
test('a wrong answer with immediate retry needs two later confident due answers',()=>{
  const s=state();const wrong=(answer+1)%4;
  let m=record(s,0,wrong);assert.equal(m.items[question].due,day);assert.equal(m.byPart[0].weak,1);
  m=record(s,0,answer);assert.equal(m.items[question].due,E.add(day,1));assert.equal(m.items[question].delayed,0);
  m=record(s,0,answer);assert.equal(m.items[question].streak,0);
  m=record(s,1,answer);assert.equal(m.items[question].streak,1);assert.equal(m.items[question].due,E.add(day,4));assert.ok(m.items[question].trouble);
  m=record(s,2,answer);assert.equal(m.items[question].streak,1);
  m=record(s,4,answer);assert.equal(m.items[question].streak,2);assert.equal(m.byPart[0].weak,0);
  assert.equal(m.byPart[1].stable,1);assert.equal(m.byPart[0].firstOK,0);assert.equal(m.byPart[1].first,1);
  m=record(s,5,answer,true);assert.equal(m.byPart[1].stable,0);assert.equal(m.items[question].due,E.add(day,6));
  assert.equal(E.reviewOrder(m,0,'guess').length,1);
});
test('first success, preview and transfer are separate from spaced recall',()=>{
  const s=state();let m=record(s,0,answer);
  assert.equal(m.items[question].due,E.add(day,3));
  m=record(s,3,answer,true);assert.equal(m.items[question].delayed,1);assert.equal(m.items[question].delayedOK,0);
  const diff=E.variants(m,[question]);assert.equal(diff.length,1);assert.notEqual(diff[0],question);
  assert.equal(E.Q[diff[0]].topicId,E.Q[question].topicId);
  assert.deepEqual(E.variants(m,[question],[],0),[]);
  const s2=state();s2.opened[question]=ts(0);m=record(s2,1,answer);assert.equal(m.byPart[1].first,0);
});
test('mock review counts blank answers, distinguishes unseen items, and does not double count seen questions',()=>{
  const s=state(),ids=E.mockSet(1,'quick',E.analyze(s,day));
  const r=E.makeRun(ids,1,'quick',{now:ts(0),seen:{[ids[0]]:1}});
  r.finish=r.deadline;r.answers[0]=E.Q[ids[0]].answer;r.answers[1]=E.Q[ids[1]].answer;r.flags[3]=true;
  s.runs[r.id]=r;
  const a=E.report(r).all;
  assert.equal(a.n,25);assert.equal(a.ok,2);assert.equal(a.blank,23);assert.equal(a.unseen,24);assert.equal(a.freshOK,1);
  const m=E.analyze(s,day);assert.equal(m.mock.length,1);assert.equal(m.byPart[1].tries,2);
  assert.equal(m.byPart[1].covered,2);assert.equal(m.byPart[1].first,1);assert.equal(m.byPart[0].due,23);
  assert.equal(E.studyPlan(s,m,1).independent.length,0);
  assert.equal(E.reviewOrder(m,0,'omitted').length,23);
  assert.equal(E.report(R.run(r)).all.n,25);
});
test('no high assessment from repeated exposure or old tests, and no misleading credit for a small sample',()=>{
  const s=state();
  for(let i=0;i<2;i++){
    const m=E.analyze(s,day),ids=E.mockSet(2,'full',m);
    const r=E.makeRun(ids,2,'full',{now:ts(i),seen:m.seen});
    r.answers=ids.map(x=>E.Q[x].answer);r.finish=r.deadline;s.runs[r.id]=r;
  }
  const m=E.analyze(s,E.add(day,2)),p=E.studyPlan(s,m,2);
  assert.equal(p.independent.length,Math.min(2,Math.floor(E.S['2A'].bank.length/50)));
  assert.ok(!p.ready);
  assert.equal(E.studyPlan(s,E.analyze(s,E.add(day,60)),2).recent.length,0);
});
test('safe legacy upgrades and backup merge preserve identity, no credential transfer',()=>{
  const old={settings:{lang:'bilingual',token:'do_not_store'},qStats:{[question]:{attempts:3,correct:1,lastAt:ts(0)},'1A1-S01':{attempts:2}},
    bookmarks:{[question]:ts(0)},wrongSrs:{[question]:{due:day}},lessonsDone:{'1A1':ts(0)},gist:'do_not_store'};
  const a=R.read({data:old},day);assert.equal(a.settings.lang,'both');assert.equal(E.analyze(a,day).byPart[0].tries,3);
  assert.ok(!JSON.stringify(a).includes('do_not_store'));assert.ok(a.baseline.qStats['1A1-S01']);
  assert.equal(a.marks[question].value,true);
  const b=state();record(b,1,answer);b.marks[question]={at:ts(1),value:false};
  const merged=R.merge(a,b);assert.equal(merged.marks[question].value,false);
  assert.equal(E.analyze(R.merge(merged,b),day).byPart[1].tries,4);
  assert.equal(E.analyze(R.read(JSON.parse(JSON.stringify(merged))),day).byPart[1].tries,4);
  assert.throws(()=>R.read({token:'abc'}));assert.throws(()=>R.run({}));
  const bad=E.makeRun([question],1,'daily');bad.orders=['1222'];assert.throws(()=>R.run(bad));
  bad.orders=['0123'];bad.ids=['__proto__'];assert.throws(()=>R.run(bad));
});
test('generated HK and CN pages preserve all IDs, answer keys, unique choices and four rationales',()=>{
  const other=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const hk=JSON.parse(zlib.gunzipSync(Buffer.from(other.match(/id="dataset">([^<]+)<\/script>/)[1],'base64')));
  assert.equal(hk.questions.length,data.questions.length);
  for(const q of hk.questions){
    assert.equal(E.Q[q.id].answer,q.answer);
    assert.equal(new Set(q.options.map(o=>o.zh)).size,4,q.id);
    assert.equal(q.whyWrongZh.filter(Boolean).length,4,q.id);
  }
});

test('every part covers all topics, each numbered Standard has at least five eligible practice cases',()=>{
  const groups=Object.fromEntries(Object.keys(data.gias.standards).map(k=>[k,new Set()]));
  for(const id of E.P[0].bank){
    const q=E.Q[id];assert.ok(!q.form);
    for(const tag of (q.ref||'').match(/\b\d{1,2}\.\d+\b/g)||[])if(groups[tag])groups[tag].add(id);
  }
  assert.equal(Object.keys(groups).length,52);
  for(const [k,v] of Object.entries(groups))assert.ok(v.size>=5,k);
  assert.ok(E.P[0].bank.length>=850);
  for(const t of Object.values(E.T)){
    assert.ok(t.bank.filter(x=>x.includes('-T')).length>=2,t.id);
    for(const form of E.forms)assert.ok(E.paperIds(t.part,form).some(id=>E.Q[id].topicId===t.id),form+' '+t.id);
  }
});
test('answer order, distractor explanations and uniqueness survive all supported renderings',()=>{
  const names=['zh-cn.html','index.html'];
  let prior=null;
  for(const name of names){
    const bundle=fs.readFileSync(path.join(__dirname,'..',name),'utf8');
    const d=JSON.parse(zlib.gunzipSync(Buffer.from(bundle.match(/id="dataset">([^<]+)<\/script>/)[1],'base64')));
    const styles={zh:new Set(),en:new Set(),guide:new Set()},forms=[];
    for(const q of d.questions){
      const guide=q.guide||[],texts=[guide[0]||q.stemZh,...q.options.map((o,i)=>guide[i+1]||o.zh)];
      assert.equal(new Set(texts.slice(1)).size,4,q.id);
      assert.equal(new Set(q.options.map(o=>o.en)).size,4,q.id);
      assert.equal(q.explanationZh,q.whyWrongZh[q.answer],q.id);
      for(const [key,val]of Object.entries({zh:q.stemZh,en:q.stemEn,guide:texts[0]})){
        const s=val.normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
        assert.ok(!styles[key].has(s),key+' '+q.id);styles[key].add(s);
      }
      forms.push([q.id,q.answer,...texts]);
    }
    if(prior)assert.deepEqual(forms,prior);
    prior=forms;
  }
});
