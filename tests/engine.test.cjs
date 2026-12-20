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
  s.plans[3].done=true;assert.equal(E.studyPlan(s,m,0).stage,'exam');
  assert.equal(E.studyPlan(s,E.analyze(s,E.add(day,1)),0).stage,'ended');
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

test('every question can lead to precise unseen scenarios without exposing a paper',()=>{
  const m=E.analyze(state(),day);
  assert.equal(E.P[0].tags.length,246);
  for(const q of Object.values(E.Q)){
    assert.ok(q.concept);assert.ok(E.C[q.tag].bank.length>=3);
    const [first]=E.variants(m,[q.id]);assert.notEqual(first,q.id);
    assert.equal(q.tag,E.Q[first].tag);assert.equal(E.Q[first].form,undefined);
    const [second]=E.variants(m,[q.id],[first]);
    assert.ok(second&&second!==first&&second!==q.id);assert.equal(q.tag,E.Q[second].tag);
    assert.equal(E.variants(m,[q.id],E.C[q.tag].bank).length,0);
    const alt=E.variants(m,[q.id],E.C[q.tag].bank,1,false)[0];
    if(alt){assert.equal(E.Q[alt].topicId,q.topicId);assert.notEqual(E.Q[alt].tag,q.tag);}
  }
});
function answerSet(s,dayOffset,ids,results,opts={}){
  const d=E.add(day,dayOffset),before=E.analyze(s,d);
  const r=E.makeRun(ids,0,'daily',{now:ts(dayOffset)+Object.keys(s.runs).length*19000,seen:before.seen,...opts});
  r.answers=ids.map((id,i)=>(E.Q[id].answer+(results[i]===false?1:0))%4);
  r.ids.forEach((_,i)=>{r.at[i]=r.start+(i+1)*100;r.visited[i]=true;r.times[i]=72;if(results[i]==='guess')r.guesses[i]=true;});
  r.updated=r.finish=r.at.at(-1);s.runs[r.id]=r;
  return E.analyze(s,d);
}
test('same-day, repeated, previewed and adjacent scenarios cannot inflate delayed transfer',()=>{
  const s=state(),group=Object.values(E.C).find(c=>c.bank.length>=7);
  const [a,b,c,d,e,f,g]=group.bank;
  let m=answerSet(s,0,[a,b],[false,true]);m=answerSet(s,0,[c],[true]);
  assert.equal(E.transferStats(m,0).n,0);assert.equal(E.transferStats(m,0).available.length,0);
  m=answerSet(s,1,[a],[true]);assert.equal(E.transferStats(m,0).n,0);
  assert.deepEqual(E.pendingChecks(m,group.part),[a]);
  s.opened[d]=ts(0);m=answerSet(s,1,[d],[true]);
  assert.equal(m.checks.length,0);
  m=answerSet(s,2,[e,f],['guess',true]);assert.equal(m.checks.length,1);
  assert.equal(m.checks[0].from,a);assert.equal(m.checks[0].ok,false);
  m=answerSet(s,3,[g],[true]);assert.equal(m.checks.length,2);
  assert.equal(E.transferStats(m,0).ok,1);assert.equal(m.checks[1].from,e);
  assert.equal(E.pendingChecks(m,group.part).length,0);
  assert.equal(E.transferStats(E.analyze(s,E.add(day,31)),group.part).n,0);
});
test('consolidate confident reminders by concept but retain individual unresolved errors',()=>{
  const s=state(),[a,b,c]=E.C[E.Q[question].tag].bank;
  let m=answerSet(s,0,[a,b],[true,true]);
  assert.equal([a,b].filter(x=>m.items[x].grouped).length,1);
  assert.equal(E.reviewOrder(E.analyze(s,E.add(day,3)),0).length,1);
  m=answerSet(s,4,[a,c],[false,false]);
  assert.deepEqual(new Set(E.reviewOrder(m,0)),new Set([a,c]));
  assert.equal(m.byPart[0].weak,2);assert.equal(m.byPart[0].decisions,1);
  assert.equal(m.byPart[0].covered,3);
});
test('a 25-minute joint budget fits two rounds and a 5-minute budget remains a partial round',()=>{
  assert.deepEqual(E.sessionTime(E.stat(),25),{roundMins:13,rounds:2,limit:14});
  assert.equal(E.sessionTime(E.stat(),5).limit,2);
  const s=state(),m=E.analyze(s,day);assert.equal(E.jointPlan(s,m).limit,14);
  assert.equal(E.studyPlan(s,m,1).limit,14);
});
test('16 weeks of frequent misses still cover all decisions without repeating any within a daily round',()=>{
  const local=require('../src/engine.js')(structuredClone(data),(()=>{let n=251;return ()=>((n=n*16807%2147483647)-1)/2147483646;})());
  const s=state();let m,round=0;
  for(let i=0;i<112;i++){
    const d=local.add(day,i);if(!s.plans[0].days.includes(local.weekday(d)))continue;
    for(let j=0;j<2;j++){
      m=local.analyze(s,d);
      const ids=local.sessionSet(s,m,0);
      assert.equal(new Set(ids.map(id=>local.Q[id].tag)).size,7);
      assert.ok(ids.every(id=>!local.Q[id].form&&m.items[id]?.lastDay!==d));
      assert.ok(ids.some(id=>!m.seen[id]),'daily queue jammed with overdue items');
      m=answerSet(s,i,ids,ids.map((id,k)=>(round*7+k)%5>1));round++;
    }
    if(round===40)assert.equal(m.byPart[0].uncovered,0);
  }
  assert.equal(m.byPart[0].decisions,246);
  for(const p of local.parts)for(const sec of p.sections)assert.ok(m.bySec[sec.id].covered>=local.allocate(p.part,p.questions)[sec.id]);
  assert.ok(m.checks.length&&m.byPart[0].delayed);
});

test('the full calendar excludes exam days and splits weekday capacity and dated meetings without conflicts',()=>{
  const s=state();s.plans[0].days=[1,3,5,6];
  [60,71,90].forEach((n,i)=>s.plans[i+1].exam=E.add(day,n));
  const m=E.analyze(s,day),p=E.jointPlan(s,m),weeks=E.studyWeeks(s,m,0,p);
  assert.equal(p.reserved.length,6);assert.equal(p.missed,0);
  for(const k of [1,2,3]){
    const d=s.plans[k].exam;assert.ok(!p.dates.includes(d));
    assert.equal(weeks.flatMap(w=>w.exams).filter(x=>x.part===k).length,1);
    assert.deepEqual(p.reserved.filter(x=>x.part===k).map(v=>v.supply),['A','B']);
    for(const x of p.reserved){
      assert.notEqual(x.d,E.add(d,-1));assert.notEqual(x.d,d);
      assert.ok(s.plans[0].days.includes(E.weekday(x.d)));
      if(x.part===k)assert.ok(E.span(x.d,d)>=2&&E.span(x.d,d)<45);
      assert.equal(p.capacity.find(v=>v.d===x.d).n,0);
    }
  }
  for(const [i,x] of p.reserved.entries())for(const other of p.reserved.slice(i+1)){
    assert.ok(E.span(x.d,other.d)>=(x.part===other.part?5:2));
  }
  assert.equal(p.available,weeks.reduce((n,w)=>n+w.n,0));
  assert.equal(p.reserved.length,weeks.flatMap(w=>w.mocks).length);
  for(const w of weeks)assert.equal(w.n,Object.values(w.focus).reduce((n,a)=>n+a,0));
});
test('failed rehearsals need fresh evidence, a submitted mock links to next study day, and repeated scores do not qualify',()=>{
  const s=state();s.plans[1].exam=E.add(day,33);
  const run=(f,d,ok)=>{
    const m=E.analyze(s,E.add(day,d)),ids=E.paperIds(1,f);
    const r=E.makeRun(ids,1,'paper',{now:ts(d),form:f,seen:m.seen});
    r.answers=ids.map(id=>(E.Q[id].answer+(ok?0:1))%4);r.finish=r.deadline;
    s.runs[r.id]=r;s.used[1+f]=r.start;return r;
  };
  const first=run('A',0,false);
  const at=i=>E.studyPlan(s,E.analyze(s,E.add(day,i)),1);
  assert.equal(at(0).week[0].type,'completed');
  assert.equal(at(1).week[0].type,'post');assert.equal(at(1).week[0].reportId,first.id);
  assert.equal(at(1).reserved.length,2);assert.equal(at(1).reserved[0].supply,'B');
  assert.ok(at(1).reserved[0].d>=E.add(day,5));
  run('A',6,true);assert.equal(at(7).recent.length,1);
  run('B',11,true);assert.equal(at(12).reserved.length,1);
  if(E.forms.includes('C')){
    assert.equal(at(12).reserved[0].supply,'C');run('C',18,true);
    assert.equal(at(19).reserved.length,0);assert.ok(at(19).evidence[2].met&&at(19).evidence[3].met);
  }
});

test('offline completions of the same paper give credit for one first attempt in either merge direction',()=>{
  const one=state(),two=state();
  const exam=(s,d)=>{
    const ids=E.mockSet(3,'paper',E.analyze(s,E.add(day,d)),'C');
    const r=E.makeRun(ids,3,'paper',{now:ts(d),form:'C'});
    r.finish=r.updated=r.deadline;r.answers=ids.map(id=>E.Q[id].answer);
    s.used['3C']=r.start;s.runs[r.id]=r;
    for(const id of ids)s.opened[id]=r.finish;
    return r;
  };
  const first=exam(one,0),second=exam(two,7);
  for(const s of [R.merge(one,two),R.merge(two,one)]){
    const merged=R.read(JSON.parse(JSON.stringify(s))),m=E.analyze(merged,E.add(day,9));
    assert.equal(m.mock.length,2);
    assert.equal(m.byPart[3].tries,200);
    assert.equal(m.byPart[3].first,100);
    assert.equal(merged.used['3C'],first.start);
    assert.equal(merged.opened[first.ids[0]],first.finish);
    assert.equal(E.report(m.byRun[first.id]).all.unseen,100);
    assert.equal(E.report(m.byRun[second.id]).all.unseen,0);
    assert.equal(E.report(m.byRun[second.id]).all.ok,100);
    const p=E.studyPlan(merged,m,3);
    assert.equal(p.independent.length,1);
    assert.equal(p.evidence[2].met,false);
    assert.ok(!p.ready);
    assert.ok(!merged.runs[second.id].seen.some(Boolean));
  }
});
test('one prior preview invalidates an otherwise unseen training mock across devices',()=>{
  const a=state(),b=state(),ids=E.mockSet(1,'full',E.analyze(b,day));
  const r=E.makeRun(ids,1,'full',{now:ts(3)});
  r.answers=ids.map(id=>E.Q[id].answer);r.finish=r.updated=r.deadline;
  b.runs[r.id]=r;
  a.opened[ids[7]]=ts(0);
  const merged=R.merge(a,b),m=E.analyze(merged,E.add(day,4));
  assert.equal(m.byPart[1].first,124);
  assert.equal(E.report(m.byRun[r.id]).all.unseen,124);
  assert.equal(E.studyPlan(merged,m,1).independent.length,0);
  const p=E.makeRun([ids[0]],1,'shared',{now:ts(3)});
  p.seen=[false];assert.deepEqual(R.run(p).seen,[true]);
  p.part='1';assert.throws(()=>R.run(p));
});
test('a stale draft saved later cannot undo completion, and legacy single-subject progress opens in joint mode',()=>{
  const a=state(),b=state();record(a,1,answer);
  const r=Object.values(a.runs)[0];
  b.runs[r.id]={...r,finish:0,updated:ts(3)};
  for(const combo of [R.merge(a,b),R.merge(b,a)])assert.equal(combo.runs[r.id].finish,r.finish);
  const legacy=R.read({qStats:{},settings:{focusPart:2},plan:{scope:2,examDate:E.add(day,21)}},day);
  assert.equal(legacy.settings.part,0);assert.equal(legacy.settings.examPart,2);
  assert.equal(legacy.plans[2].exam,E.add(day,21));
});


test('a poor performance cannot keep booking full mocks indefinitely, and rest and exam days have zero assigned drills',()=>{
  const s=state();
  s.plans[1].exam=E.add(day,38);s.plans[2].done=true;s.plans[3].done=true;
  const exams=[];
  for(let i=0;i<=38;i++){
    const d=E.add(day,i),m=E.analyze(s,d),p=E.jointPlan(s,m),k=p.reserved.find(v=>v.d===d);
    if(i===38){assert.equal(p.week[0].type,'exam');assert.equal(p.stage,'exam');}
    if(E.weekday(d)===7||i===38)assert.equal(p.todayGoal,0);
    if(!k)continue;
    assert.ok(E.forms.includes(k.supply));
    const ids=E.paperIds(1,k.supply);
    const r=E.makeRun(ids,1,'paper',{now:ts(i),form:k.supply,seen:m.seen});
    r.answers=ids.map(id=>(E.Q[id].answer+1)%4);r.finish=r.deadline;
    s.runs[r.id]=r;s.used[1+k.supply]=r.start;exams.push(k);
  }
  assert.deepEqual(exams.map(x=>x.supply),['A','B','C']);
  assert.ok(E.span(exams[0].d,exams[1].d)>=7&&E.span(exams[1].d,exams[2].d)>=7);
  const z=E.studyPlan(s,E.analyze(s,E.add(day,36)),1);
  assert.equal(z.recent.length,2);assert.equal(z.reserved.length,0);assert.equal(z.missed,0);
  assert.ok(z.limited.length);assert.equal(z.ready,false);
});
test('shown exercises of a paused run count as exposures, untouched ones remain new',()=>{
  const s=state(),m=E.analyze(s,day),ids=E.sessionSet(s,m,0);
  const early=E.makeRun(ids,0,'daily',{now:ts(0)});
  early.answers[0]=E.Q[ids[0]].answer;
  early.visited[1]=true;s.runs[early.id]=early;
  const later=E.makeRun(ids,0,'custom',{now:ts(1)});
  later.finish=ts(1)+100;later.answers=ids.map(id=>E.Q[id].answer);
  s.runs[later.id]=later;
  const after=E.analyze(s,E.add(day,1));
  assert.deepEqual(after.byRun[later.id].seen,[true,true,false,false,false,false,false]);
  assert.equal(after.byPart[0].first,6);
});


test('diagnostic practice isolates a single decision and prioritizes a new case after an overnight mistake',()=>{
  const s=state();let m=E.analyze(s,day);
  const rows=E.skillRows(m,0);assert.equal(rows.length,246);
  for(const row of rows){
    assert.equal(row.kind,'untouched');
    const [id]=E.skillSet(m,[row]);
    assert.equal(E.Q[id].tag,row.tag);assert.ok(!E.Q[id].form);
  }
  const first=E.skillSet(m,rows);
  assert.equal(first.length,7);assert.equal(new Set(first.map(id=>E.Q[id].tag)).size,7);
  const a=first[0],tag=E.Q[a].tag;
  m=answerSet(s,0,[a],[false]);
  const next=E.skillRows(m,0);assert.equal(next[0].kind,'weak');
  assert.equal(next[0].tag,tag);assert.ok(!next[0].transfer);
  assert.notEqual(E.skillSet(m,[next[0]])[0],a);
  m=E.analyze(s,E.add(day,1));
  const later=E.skillRows(m,0)[0];assert.ok(later.transfer);
  const b=E.skillSet(m,[later])[0];
  assert.notEqual(b,a);assert.equal(E.Q[b].tag,tag);
  m=answerSet(s,1,[b],[true]);assert.ok(E.skillRows(m,0)[0].check.ok);
  m=answerSet(s,1,[a],[true]);assert.equal(E.skillRows(m,0)[0].kind,'weak');
  m=answerSet(s,4,[a],[true]);
  const row=E.skillRows(m,0).find(x=>x.tag===tag);
  assert.equal(row.kind,'retained');
  for(const id of E.C[tag].bank)s.opened[id]=ts(5);
  m=E.analyze(s,E.add(day,5));
  assert.equal(E.skillRows(m,0).find(x=>x.tag===tag).fresh,0);
  assert.ok(!E.Q[E.skillSet(m,[row])[0]].form);
});

