// Only these fields cross the portable-backup boundary. Never export sync credentials.
function createRecords(E) {
  const {own,Q,T,P,picked,date,validDay,clamp,choiceOrder,timed}=E;
  const errors=['wrong','guess','omitted','concept','condition','role','priority','math','time','wording'];
  const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
  const entries=x=>obj(x)?Object.entries(x):[];
  const stamp=x=>Number.isSafeInteger(x)&&x>0&&x<=Date.now()+86400000?x:0;
  const count=(x,max=999999)=>Number.isInteger(x)?clamp(x,0,max):0;
  const token=x=>typeof x==='string' && /^[a-z0-9]{6,14}-[a-z0-9]{1,10}$/.test(x);
  const tidy=(x,n=1800)=>typeof x==='string'?x.slice(0,n):'';
  const choice=(allowed,x,base)=>allowed.includes(x)?x:base;
  const part=x=>[1,2,3].includes(Number(x))?Number(x):1;
  const bad=()=>{throw new Error('资料格式不完整，请选用 CIA 备考通导出的 JSON 备份。');};
  function settings(raw) {
    const x=raw||{};
    return {part:[0,1,2,3].includes(x.part)?x.part:0,examPart:part(x.examPart),lang:choice(['zh','en','both'],x.lang,'both'),
      examLang:choice(['zh','en','guide'],x.examLang,'zh'),theme:choice(['auto','light','dark'],x.theme,'auto'),
      scale:choice(['normal','large','xl'],x.scale,'normal'),updated:stamp(x.updated)};
  }
  function plan(x,day) {
    const p=E.defaultPlan(day);
    if(!obj(x))return p;
    p.done=!!x.done;
    if(validDay(x.start))p.start=x.start;
    if(validDay(x.exam))p.exam=x.exam;
    if(Array.isArray(x.days)){
      const days=[1,2,3,4,5,6,7].filter(n=>x.days.includes(n));
      if(days.length)p.days=days;
    }
    if(Number.isInteger(x.weeks))p.weeks=clamp(x.weeks,1,52);
    if(Number.isInteger(x.minutes))p.minutes=clamp(x.minutes,5,240);
    p.updated=stamp(x.updated);
    return p;
  }
  function run(x) {
    if(!obj(x)||!token(x.id)||!stamp(x.start)||!E.modes.includes(x.mode)||
       !Array.isArray(x.ids)||!x.ids.length||!Number.isInteger(x.part)||!own(P,x.part)||!Array.isArray(x.orders)||
       !Array.isArray(x.answers)||x.ids.length!==x.orders.length||x.ids.length!==x.answers.length||
       new Set(x.ids).size!==x.ids.length||x.ids.length>500||
       x.ids.some(id=>typeof id!=='string'||!own(Q,id)||x.part!==0&&Q[id].part!==x.part)||
       x.orders.some(o=>!choiceOrder(o))||x.answers.some(a=>a!==null&&!picked(a)))bad();
    const n=x.ids.length, start=x.start, duration=timed(x)?n*72:0;
    const finish=stamp(x.finish), deadline=duration?start+duration*1000:0;
    const form=x.mode==='paper'?x.form:'';
    if(x.mode==='packet'&&(n!==E.ROUND||x.ids.some(id=>Q[id].form)))bad();
    if(x.mode==='shared'&&(n!==1||Q[x.ids[0]].form))bad();
    if(timed(x)) {
      if(!x.part)bad();
      if(n!==(x.mode==='quick'?P[x.part].questions/5:P[x.part].questions))bad();
      if(x.mode==='paper'&&!E.forms.includes(form))bad();
      const targets=E.allocate(x.part,n);
      for(const id of x.ids){
        if((Q[id].form||'')!==form)bad();
        targets[Q[id].sec]--;
      }
      if(Object.values(targets).some(v=>v!==0))bad();
    }
    const flags={},guesses={},err={},visited={},times=[],at=[],seen=[];
    for(let i=0;i<n;i++){
      if(x.flags?.[i])flags[i]=true;
      if(x.guesses?.[i])guesses[i]=true;
      if(errors.includes(x.errors?.[i]))err[i]=x.errors[i];
      if(x.visited?.[i]||picked(x.answers[i]))visited[i]=true;
      const sec=x.times?.[i];
      times.push(Number.isFinite(sec)?clamp(sec,0,24*3600):0);
      at.push(stamp(x.at?.[i]));
      seen.push(x.mode==='packet'||x.mode==='shared'||x.seen?.[i]!==false);
    }
    return {id:x.id,part:x.part,mode:x.mode,form,lang:choice(timed(x)?['zh','en','guide']:['zh','en','both'],x.lang,'zh'),
      start,updated:Math.max(stamp(x.updated),start,finish),finish:finish?clamp(finish,start,deadline||Infinity):0,
      deadline,duration,ids:[...x.ids],orders:[...x.orders],answers:[...x.answers],flags,guesses,errors:err,
      times,at,visited,index:count(x.index,n-1),seen};
  }
  // Legacy imports may contain retired questions. Preserve past stats as an archive,
  // but never use them as evidence of a fresh test or map them to unrelated new items.
  function base(x) {
    if(!obj(x))return null;
    const b={updated:stamp(x.updated)||stamp(x.meta?.updatedAt)||1,qStats:{},wrongSrs:{},
      mockHistory:[],activity:{},cardSrs:{}};
    const oldId=id=>/^[123][A-D]\d{1,2}-(?:S|F)?\d{1,3}$/.test(id);
    for(const [id,v] of entries(x.qStats)){
      if(!oldId(id)||!obj(v))continue;
      const attempts=count(v.attempts);
      if(!attempts)continue;
      b.qStats[id]={attempts,correct:Math.min(attempts,count(v.correct)),lastAt:stamp(v.lastAt),
        lastCorrect:!!v.lastCorrect,lastAns:picked(v.lastAns)?v.lastAns:null,
        firstCorrect:typeof v.firstCorrect==='boolean'?v.firstCorrect:null,
        recallDue:validDay(v.recallDue)?v.recallDue:''};
    }
    for(const name of ['wrongSrs','cardSrs'])for(const [id,v] of entries(x[name])){
      if(!oldId(id)||!obj(v))continue;
      b[name][id]={updatedAt:stamp(v.updatedAt),addedAt:stamp(v.addedAt),
        due:validDay(v.due)?v.due:'',reps:count(v.reps),interval:count(v.interval),
        ef:Number.isFinite(v.ef)?clamp(v.ef,0,9):2.5,
        lastMistake:picked(v.lastMistake)?v.lastMistake:null,uncertain:!!v.uncertain};
    }
    for(const [d,v] of entries(x.activity))if(validDay(d)&&obj(v))b.activity[d]={q:count(v.q),cards:count(v.cards),lessons:count(v.lessons)};
    if(Array.isArray(x.mockHistory))for(const r of x.mockHistory){
      if(!obj(r))continue;
      b.mockHistory.push({id:tidy(r.id,120),date:tidy(r.date,40)||stamp(r.date),part:part(r.part),
        mode:tidy(r.mode,40),total:count(r.total),correct:count(r.correct),secSpent:count(r.secSpent)});
    }
    return b;
  }
  function legacy(x,day){
    if(!obj(x)||![x.qStats,x.wrongSrs,x.lessonsDone,x.bookmarks].some(obj))bad();
    const t=E.initial(day),f=part(x.settings?.focusPart||x.plan?.scope);
    t.baseline=base(x);t.updated=t.baseline.updated;
    t.settings=settings({...x.settings,part:0,examPart:f,updated:stamp(x.meta?.settingsAt)});
    if(x.plan&&Number(x.plan.scope)===f){
      t.plans[f]=plan({start:x.plan.startDate,exam:x.plan.examDate,minutes:Math.round(Number(x.plan.hoursPerDay)*60),
        days:[1,2,3,4,5,6,7].slice(0,count(x.plan.daysPerWeek,7)),updated:stamp(x.meta?.planAt)},day);
    }
    for(const [name,vals,lookup] of [['lessons',x.lessonsDone,T],['marks',x.bookmarks,Q]]){
      for(const [id,ts] of entries(vals))if(own(lookup,id)&&stamp(ts))t[name][id]={value:true,at:stamp(ts)};
    }
    return t;
  }
  function read(raw,day=date()) {
    let x=raw;
    if(obj(x?.data)&&!x.runs&&!x.qStats)x=x.data;
    if(x?.version!==3)return legacy(x,day);
    if(!obj(x.runs)||!obj(x.settings)||!obj(x.plans))bad();
    const t=E.initial(day);
    t.settings=settings(x.settings);t.updated=stamp(x.updated);
    t.baseline=base(x.baseline);
    for(const k of [0,1,2,3])t.plans[k]=plan(x.plans[k],day);
    for(const [id,v] of entries(x.runs)){
      if(id!==v?.id)bad();
      const r=run(v);
      if(timed(r)&&!r.finish)bad();
      t.runs[id]=r;
    }
    for(const name of ['marks','notes','lessons'])for(const [id,v] of entries(x[name])){
      if(!own(name==='lessons'?T:Q,id)||!stamp(v?.at))continue;
      t[name][id]={at:v.at,value:name==='notes'?tidy(v.value):!!v.value};
    }
    for(const [id,ts] of entries(x.opened))if(own(Q,id)&&stamp(ts))t.opened[id]=ts;
    for(const [id,ts] of entries(x.used))if(/^[123][A-Z]$/.test(id)&&E.forms.includes(id[1])&&stamp(ts))t.used[id]=ts;
    for(const v of Object.values(t.runs))if(v.form){
      const key=v.part+v.form;
      t.used[key]=Math.min(t.used[key]||Infinity,v.start);
    }
    return t;
  }
  function merge(a,b) {
    if(!a)return b;
    const t={...a,updated:Math.max(a.updated,b.updated)};
    if(b.settings.updated>a.settings.updated)t.settings=b.settings;
    t.plans={...a.plans};
    for(const id of [0,1,2,3])if(b.plans[id].updated>a.plans[id].updated)t.plans[id]=b.plans[id];
    for(const name of ['marks','notes','lessons','opened','used','runs']){
      const o=t[name]={...a[name]};
      const dt=v=>typeof v==='number'?v:v?.at && typeof v.at==='number'?v.at:v?.updated||0;
      for(const [k,v] of Object.entries(b[name])){
        // First exposure cannot become later after a merge. A completed
        // attempt cannot be overwritten by a newer edit of a stale draft.
        if(name==='opened'||name==='used'){o[k]=Math.min(o[k]||Infinity,v);continue;}
        if(name==='runs'&&o[k]&&!!o[k].finish!==!!v.finish){
          if(v.finish)o[k]=v;
          continue;
        }
        if(!o[k]||dt(v)>dt(o[k]))o[k]=v;
      }
    }
    if(b.baseline){
      if(!a.baseline)t.baseline=b.baseline;
      else {
        const old=a.baseline,fresh=b.baseline;
        const mix=t.baseline={...old,updated:Math.max(old.updated,fresh.updated)};
        for(const name of ['qStats','wrongSrs','cardSrs','activity']){
          const o=mix[name]={...old[name]};
          for(const [id,k] of Object.entries(fresh[name])){
            const score=v=>v?.lastAt||v?.updatedAt||v?.q||0;
            if(!o[id]||score(k)>score(o[id]))o[id]=k;
          }
        }
        mix.mockHistory=[...new Map([...old.mockHistory,...fresh.mockHistory].map(r=>[r.id||JSON.stringify(r),r])).values()];
      }
    }
    return t;
  }
  return {settings,plan,run,read,merge,errors};
}
if(typeof module!=='undefined')module.exports=createRecords;
