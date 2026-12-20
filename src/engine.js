// The study engine has no network or DOM dependencies. All date keys are local dates.
function createEngine(data, random = Math.random) {
  const ROUND = 7;
  const P = {}, S = {}, T = {}, Q = {}, C = {};
  const parts = data.syllabus.parts;
  for (const p of parts) {
    P[p.part] = p;
    p.topics = []; p.bank = []; p.ids = [];
    for (const s of p.sections) {
      s.part = p.part; s.bank = []; S[s.id] = s;
      for (const t of s.topics) {
        T[t.id] = t; t.part = p.part; t.sec = s.id; t.bank = [];
        p.topics.push(t);
      }
    }
  }
  for (const q of data.questions) {
    const t = T[q.topicId];
    if (!t || Q[q.id]) throw new Error('Invalid question ' + q.id);
    q.part = t.part; q.sec = t.sec;
    Q[q.id] = q;
    // A decision is narrower than a whole lesson, and can recur across forms.
    q.tag=q.topicId+'/'+(q.concept||q.topicId);
    const group=C[q.tag]||={part:t.part,sec:t.sec,topicId:q.topicId,concept:q.concept,bank:[]};
    P[t.part].ids.push(q.id);
    if (q.form) continue;
    group.bank.push(q.id);
    P[t.part].bank.push(q.id); S[t.sec].bank.push(q.id); t.bank.push(q.id);
  }
  P[0]={part:0,titleZh:'三科联练',titleEn:'All three parts',sections:parts.flatMap(p=>p.sections),
    topics:parts.flatMap(p=>p.topics),ids:parts.flatMap(p=>p.ids),bank:parts.flatMap(p=>p.bank)};
  for(const p of Object.values(P))p.tags=Object.keys(C).filter(tag=>!p.part||C[tag].part===p.part);
  const forms = [...new Set(data.questions.filter(q=>q.form).map(q=>q.form))].sort();
  const own = (o,k) => o != null && Object.prototype.hasOwnProperty.call(o,k);
  const date = (ts = Date.now()) => {
    const d = new Date(ts);
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
  };
  const validDay = v => typeof v==='string' && /^\d{4}-\d\d-\d\d$/.test(v) && date(v+'T12:00:00')===v;
  const add = (v,n) => { const d=new Date(v+'T12:00:00'); d.setDate(d.getDate()+n); return date(d); };
  const span = (a,b) => Math.round((Date.parse(b) - Date.parse(a))/86400000);
  const weekday = day => new Date(day+'T12:00:00').getDay() || 7;
  const shuffle = list => {
    const a = [...list];
    for(let i=a.length-1;i>0;i--){ const j = Math.floor(random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
    return a;
  };
  const pct = (k,n) => n ? Math.round(100*k/n)+'%' : '—';
  const positive = n => Number.isFinite(n) && n>0;
  const ratio = (k,n) => n ? k/n : 0;
  const clamp = (n,lo,hi) => Math.min(hi,Math.max(lo,n));
  const clocks = n => {
    const x = Math.max(0,Math.floor(n)||0);
    return [Math.floor(x/3600),Math.floor(x/60)%60,x%60].slice(x>=3600?0:1)
      .map(v=>String(v).padStart(2,'0')).join(':');
  };
  const intervals = [0,1,3,7,14,30,60];
  const modes = ['daily','transfer','mistakes','custom','topic','skills','recall','shared','packet','quick','full','paper'];
  const timed = r => ['quick','full','paper'].includes(r?.mode);
  const picked = v => Number.isInteger(v) && v>=0 && v<4;
  const choiceOrder = s => typeof s==='string' && /^[0-3]{4}$/.test(s) && new Set(s).size===4;
  const partOf = id => Q[id]?.part;
  const studyDays = [1,2,3,4,5,6];

  function defaultPlan(day) {
    return {start:day, exam:'', weeks:16, done:false, minutes:25, days:[...studyDays], updated:0};
  }
  function initial(day = date()) {
    return {version:3,settings:{part:0,scale:'normal',examPart:1,lang:'both',examLang:'zh',theme:'auto',updated:0},
      plans:{0:defaultPlan(day),1:defaultPlan(day),2:defaultPlan(day),3:defaultPlan(day)},
      runs:{},marks:{},notes:{},lessons:{},opened:{},used:{},baseline:null, reset:0, updated:0};
  }
  // Every run has a stable order and stores choices by original option index.
  // The timestamp per answer is used for spaced recall and daily activity.
  function makeRun(ids, part, mode, options = {}) {
    const now=options.now || Date.now();
    const token=now.toString(36)+'-'+Math.floor(random()*0x100000000).toString(36);
    const limit=timed({mode}) ? 72*ids.length : 0;
    return {id:token,part,mode,form:options.form || '',lang:options.lang||'both',start:now,
      duration:limit,deadline:limit ? now+limit*1000 : 0,finish:0,updated:now,
      ids:[...ids], orders:ids.map(()=>shuffle([0,1,2,3]).join('')),
      answers:ids.map(()=>null),flags:{},guesses:{},errors:{},times:ids.map(()=>0),
      at:ids.map(()=>0), visited:{0:true}, index:0, seen:ids.map(id=>mode==='packet'||mode==='shared'||!!options.seen?.[id])};
  }
  function remaining(r,now=Date.now()) {
    return clamp(Math.ceil((r.deadline-now)/1000),0,r.duration);
  }
  function allocate(part,total) {
    const secs = P[part].sections;
    const quotas = secs.map(s=>({id:s.id,n:Math.floor(s.weight*total/100),rem:s.weight*total%100}));
    let extra=total-quotas.reduce((n,x)=>n+x.n,0);
    // Use a fixed tie break so a paper has the same blueprint across sittings.
    for(const x of [...quotas].sort((a,b)=>b.rem-a.rem)) if(extra-- >0) x.n++;
    return Object.fromEntries(quotas.map(x=>[x.id,x.n]));
  }
  function paperIds(part, form) {
    return P[part].ids.filter(id=>Q[id].form===form);
  }
  function mockSet(part, mode, m, form='') {
    if (mode==='paper') {
      const ids=paperIds(part,form);
      if(!forms.includes(form) || ids.length!==P[part].questions) throw new Error('Paper unavailable');
      return shuffle(ids);
    }
    const n = mode==='quick' ? P[part].questions/5 : P[part].questions;
    const targets=allocate(part,n);
    const list=[];
    for (const sec of P[part].sections) {
      const pool=shuffle(sec.bank).sort((a,b)=>
        Number(!!m.seen[a])-Number(!!m.seen[b]) ||
        (m.items[a]?.tries||0)-(m.items[b]?.tries||0) ||
        (m.items[a]?.lastAt||0)-(m.items[b]?.lastAt||0));
      list.push(...pool.slice(0,targets[sec.id]));
    }
    if (new Set(list).size!==n) throw new Error('Insufficient question coverage');
    return shuffle(list);
  }
  function stat() {
    return {tries:0, correct:0, first:0, firstOK:0, delayed:0, delayedOK:0, weak:0, due:0,
      covered:0, latestOK:0, stable:0, seconds:0, timedCount:0, bankSeen:0, uncovered:0, decisions:0};
  }
  function blankItem(){
    return {tries:0, correct:0, first:null, delayed:0, delayedOK:0, streak:0, lastDay:'',
      lastAt:0, lastOK:false, lastPick:null, guess:false, omitted:false, trouble:false, level:0,
      due:'', mistake:'', lastMiss:0, lastRun:'', missCount:0};
  }
  // A same-day retry fixes today's error but cannot demonstrate retention.
  function record(item, {day,ts,runId,pick,guess,error,ok,blank,exposed}) {
    const delayed = !!item.lastDay && item.lastDay<day && !!item.due && item.due<=day && !blank;
    if(!item.tries && !item.omitted && !blank && !exposed) item.first=ok;
    if(!blank) { item.tries++; if(ok) item.correct++; }
    if(delayed) {item.delayed++; if(ok&&!guess) item.delayedOK++;}
    if(!ok || guess) {
      item.level=guess&&ok ? 1 : 0;
      item.streak=0; item.due=add(day,intervals[item.level]);
      item.trouble=true;
      item.mistake=blank?'omitted':error || (guess&&ok?'guess':'wrong');
      if(!blank && !ok) item.missCount++;
      item.lastMiss=ts;
    } else if(!item.due || item.due<=day) {
      if(delayed) item.streak++;
      item.level=!item.trouble && !item.due ? 2 : clamp(item.level+1,delayed?2:1,intervals.length-1);
      item.due=add(day,intervals[item.level]);
      if(item.streak>=2) item.trouble=false;
    }
    Object.assign(item,{lastDay:day,lastAt:ts,lastOK:ok,lastPick:pick,guess,omitted:blank,lastRun:runId});
    return delayed;
  }
  function report(r){
    const section={}, topic={};
    function empty(){return {n:0,ok:0,blank:0,unseen:0,freshOK:0,flagged:0,unsure:0,sec:0,slow:0};}
    const all=empty(), wrong=[], blanks=[], flagged=[];
    r.ids.forEach((id,i)=>{
      const q=Q[id], sel=r.answers[i], ok=sel===q.answer, blank=!picked(sel);
      if(blank&&!timed(r))return;
      if(blank)blanks.push(i); else if(!ok)wrong.push(i);
      if(r.flags[i])flagged.push(i);
      const s=section[q.sec] ||= empty(), t=topic[q.topicId] ||= empty();
      for(const x of [all,s,t]) {
        x.n++; if(ok)x.ok++; if(blank)x.blank++;
        if(!r.seen[i]){x.unseen++; if(ok)x.freshOK++;}
        if(r.flags[i]) x.flagged++;
        if(r.guesses[i]&&ok)x.unsure++;
        x.sec+=r.times[i]||0;
        if(r.times[i]>90)x.slow++;
      }
    });
    return {all,section,topic,wrong,blanks,flagged};
  }
  function baselineItem(v, w) {
    const x=blankItem();
    x.tries=Number(v?.attempts)||0; x.correct=Number(v?.correct)||0;
    x.lastAt=v?.lastAt||w?.updatedAt||0; x.lastDay=x.lastAt?date(x.lastAt):'';
    x.lastOK=!!v?.lastCorrect; x.lastPick=picked(v?.lastAns)?v.lastAns:null;
    x.first=typeof v?.firstCorrect==='boolean'?v.firstCorrect:null;
    x.guess=!!w?.uncertain; x.trouble=!!w||!x.lastOK;
    x.missCount=Math.max(0,x.tries-x.correct);
    x.level=w?clamp(w.reps||0,0,4):2;
    x.due=w?.due||v?.recallDue||(x.lastDay?add(x.lastDay,x.trouble?0:3):'');
    if(x.trouble){x.lastMiss=x.lastAt;x.mistake=x.guess?'guess':'wrong';}
    return x;
  }
  function analyze(state, today=date()) {
    const items={}, seen={...state.opened}, bySec={}, byPart={},byTopic={},activity={},mock=[],runs=[], misses={};
    const byConcept={},pending={},checks=[];
    for(const id of Object.keys(C))byConcept[id]=stat();
    for(const [id,t] of Object.entries(T)) byTopic[id]=stat();
    for(const [id,s] of Object.entries(S)) bySec[id]=stat();
    for(const p of parts) byPart[p.part]=stat();
    byPart[0]=stat();
    const base=state.baseline;
    if(base){
      for(const id of new Set([...Object.keys(base.qStats),...Object.keys(base.wrongSrs)])) {
        if(!own(Q,id))continue;
        items[id]=baselineItem(base.qStats[id],base.wrongSrs[id]);seen[id]=true;
        const x=items[id],tag=Q[id].tag;
        if(x.trouble&&x.lastDay&&(!pending[tag]||x.lastAt>pending[tag].ts))
          pending[tag]={id,day:x.lastDay,ts:x.lastAt,run:''};
      }
    }
    // Offline devices can each believe the same exam is new. Rebuild
    // exposure in a deterministic order after a merge, without overwriting
    // the immutable order, answers or flags in the original saved records.
    const events=[],byRun={},prior=new Set(Object.keys(items));
    const earlier=(ts,r)=>!!ts&&ts<r.start;
    for(const source of Object.values(state.runs).sort((a,b)=>a.start-b.start||a.id.localeCompare(b.id))){
      if(timed(source)&&!source.finish)continue;
      const shared=source.mode==='packet'||source.mode==='shared';
      const used=source.form&&earlier(state.used[source.part+source.form],source);
      const r={...source,seen:source.ids.map((id,i)=>!!(source.seen[i]||shared||used||
        prior.has(id)||earlier(state.opened[id],source)))};
      byRun[r.id]=r;
      runs.push(r); if(timed(r))mock.push(r);
      r.ids.forEach((id,i)=>{
        if(r.visited[i]||picked(r.answers[i])||timed(r)){
          seen[id]=true;prior.add(id);
        }
        if(!picked(r.answers[i])&&(!timed(r)||!r.finish))return;
        events.push([timed(r)?r.finish:r.at[i]||r.start,r,i]);
      });
    }
    events.sort((a,b)=>a[0]-b[0]);
    for(const [ts,r,i] of events){
      const day=date(ts),id=r.ids[i],q=Q[id],pick=r.answers[i],blank=!picked(pick);
      const x=items[id] ||= blankItem(),ok=pick===q.answer,guess=!!r.guesses[i] && ok;
      seen[id]=true;
      const known=r.seen[i]||!!x.tries||x.omitted;
      const prev=pending[q.tag];
      // A transfer check needs a new, independently answered scenario on a
      // later calendar day. Never validate a mistake with another item in that
      // same run, an earlier exposure, or the same question in a new order.
      if(prev&&!known&&!blank&&prev.id!==id&&prev.day<day&&prev.run!==r.id){
        checks.push({from:prev.id,id,day,run:r.id,ok:ok&&!guess});
        delete pending[q.tag];
      }
      if(!ok||guess)pending[q.tag]={id,day,ts,run:r.id};
      const delay=record(x,{day,ts,runId:r.id,pick,ok,guess,error:r.errors[i],blank,exposed:known});
      const a=activity[day] ||= {};
      const act=a[q.part] ||= {n:0,ok:0,sec:0,delayed:0,delayedOK:0,first:0,firstOK:0};
      if(!blank){
        act.n++; if(ok)act.ok++;
        if(delay){act.delayed++;if(ok&&!guess)act.delayedOK++;}
        if(!known){act.first++;if(ok)act.firstOK++;}
      }
      act.sec+=r.times[i]||0;
      if(r.times[i]>0)for(const d of [byPart[q.part],bySec[q.sec],byTopic[q.topicId]]){
        d.seconds+=r.times[i];d.timedCount++;
      }
    }
    // Keep every unresolved mistake. Successful examples of the same
    // decision share one active reminder, using the most established item.
    // All responses keep their own accuracy and spaced-retrieval history.
    const reminders={};
    for(const [id,x] of Object.entries(items)){
      const tag=Q[id].tag,held=reminders[tag];
      if(!held||x.trouble||(!held.trouble&&(x.level>held.level||
        (x.level===held.level&&x.lastAt>held.lastAt))))reminders[tag]=x;
    }
    for(const [id,x] of Object.entries(items)){
      const q=Q[id];
      if(!x.trouble&&reminders[q.tag]!==x){x.grouped=true;x.due='';}
      if(x.trouble){const tags=misses[q.part] ||= {};tags[x.mistake]=(tags[x.mistake]||0)+1;}
      for(const d of [byPart[q.part],bySec[q.sec],byTopic[q.topicId],byConcept[q.tag]]){
        d.tries+=x.tries;d.correct+=x.correct;
        if(x.first!==null){d.first++;if(x.first)d.firstOK++;}
        d.delayed+=x.delayed;d.delayedOK+=x.delayedOK;
        if(x.trouble)d.weak++;
        if(x.due&&x.due<=today)d.due++;
        if(x.tries){d.covered++;if(!q.form)d.bankSeen++;if(x.lastOK)d.latestOK++;}
        if(x.streak>=2&&!x.trouble)d.stable++;
      }
    }
    for(const [tag,c] of Object.entries(C))if(byConcept[tag].covered){
      byPart[c.part].decisions++;bySec[c.sec].decisions++;byTopic[c.topicId].decisions++;
    }
    for(const t of Object.values(T))if(!byTopic[t.id].covered){
      byPart[t.part].uncovered++;bySec[t.sec].uncovered++;
    }
    for(const p of parts)for(const k of Object.keys(byPart[0]))byPart[0][k]+=byPart[p.part][k];
    misses[0]={};
    for(const p of parts)for(const [key,n] of Object.entries(misses[p.part]||{}))misses[0][key]=(misses[0][key]||0)+n;
    return {items,seen,bySec,byPart,byTopic,byConcept,pending,checks,activity,mock:mock.reverse(),runs:runs.reverse(),byRun,misses,today};
  }
  function reviewOrder(m,part,filter='due'){
    const xs=m.items;
    return Object.keys(xs).filter(id=>!part||partOf(id)===part)
      .filter(id=>filter==='trouble'?xs[id].trouble:filter==='guess'?xs[id].guess:filter==='omitted'?xs[id].omitted:
        filter==='stable'?xs[id].streak>=2&&!xs[id].trouble:!!xs[id].due&&xs[id].due<=m.today)
      .sort((a,b)=>Number(xs[b].trouble)-Number(xs[a].trouble)||xs[a].due.localeCompare(xs[b].due)
        ||xs[b].missCount-xs[a].missCount||xs[a].lastAt-xs[b].lastAt);
  }
  // Use exam weight and a small prior to avoid overreacting to one lucky response.
  function priority(m,sec) {
    const s=m.bySec[sec.id];
    const miss=(s.first-s.firstOK+s.delayed-s.delayedOK+1)/(s.first+s.delayed+3);
    return sec.weight*(miss + s.uncovered/sec.topics.length*.55 + Math.min(.4,s.weak/Math.max(s.covered,4)));
  }
  function priorities(m,part) {
    return [...P[part].sections].sort((a,b)=>priority(m,b)-priority(m,a));
  }
  function weightedPick(list,weights){
    let x=random()*weights.reduce((a,b)=>a+b,0);
    for(let i=0;i<list.length;i++){x-=weights[i];if(x<=0)return list[i];}
    return list.at(-1);
  }
  const vocab=new Map();
  function context(id){
    if(!vocab.has(id)){
      const q=Q[id];
      const ref=(q.ref||'').match(/\b\d{1,2}\.\d+\b/g)||[];
      const words=(q.stemEn.toLowerCase().match(/[a-z]{5,}/g)||[]).filter(w=>
        !/^(which|should|would|audit|auditor|auditors|internal|chief|executive|following|first|engagement|statement|function|what|based|before|after)$/.test(w));
      vocab.set(id,{ref,words:new Set(words)});
    }
    return vocab.get(id);
  }
  // Decide the exact concept first. Within it, prefer another applied question
  // with an explicit shared reference or related context. Ties are randomized.
  function variantScore(from,to){
    const a=context(from),b=context(to);
    const words=Array.from(a.words).filter(w=>b.words.has(w)).length;
    return 5*Number(b.ref.some(k=>a.ref.includes(k)))+2*Number(Q[to].difficulty>=2)+Math.min(words,4);
  }
  function variants(m,ids,skip=[],limit=ROUND,exact=true){
    if(limit<=0)return [];
    const used=new Set([...ids,...skip]),tags=new Set(),result=[];
    for(const id of ids){
      const q=Q[id];if(!q||tags.has(q.tag))continue;
      const pool=exact?C[q.tag].bank:T[q.topicId].bank;
      const choices=shuffle(pool.filter(k=>!used.has(k)&&!m.seen[k]&&!tags.has(Q[k].tag)));
      const other=choices.sort((a,b)=>Number(Q[b].tag===q.tag)-Number(Q[a].tag===q.tag)||
        variantScore(id,b)-variantScore(id,a))[0];
      if(other){result.push(other);used.add(other);tags.add(Q[other].tag);tags.add(q.tag);}
      if(result.length>=limit)break;
    }
    return result;
  }
  function pendingChecks(m,part){
    return Object.values(m.pending).filter(x=>(!part||partOf(x.id)===part)&&x.day<m.today&&
      C[Q[x.id].tag].bank.some(k=>!m.seen[k])).sort((a,b)=>a.ts-b.ts).map(x=>x.id);
  }
  function transferStats(m,part){
    const cutoff=add(m.today,-27);
    const rows=m.checks.filter(v=>(!part||partOf(v.id)===part)&&v.day>=cutoff&&v.day<=m.today);
    return {ok:rows.filter(v=>v.ok).length,n:rows.length,rows,available:pendingChecks(m,part)};
  }
  // Narrow diagnostic groups let a learner practise a decision without
  // revealing any unseen exam question, even when every drill has been tried.
  function skillRows(m,part) {
    const risks={},last={},follow={},checks={};
    for(const [id,x] of Object.entries(m.items)){
      const tag=Q[id].tag;
      if(!last[tag]||x.lastAt>last[tag].lastAt)last[tag]=x;
      if(!x.due)continue;
      const row=follow[tag];
      if(!row||x.due<row.due||x.due===row.due&&x.missCount>row.missCount)follow[tag]={id,...x};
    }
    for(const check of m.checks)checks[Q[check.id].tag]=check;
    for(const s of P[part].sections)risks[s.id]=priority(m,s);
    return P[part].tags.map(tag=>{
      const c=C[tag],a=m.byConcept[tag],fresh=c.bank.filter(id=>!m.seen[id]).length;
      const next=follow[tag],event=last[tag],pending=m.pending[tag];
      const transfer=!!(fresh&&pending&&pending.day<m.today);
      const kind=a.weak?'weak':!a.covered?'untouched':a.stable?'retained':'building';
      const rank=a.weak?0:transfer?1:!a.covered?2:a.due?3:!a.stable?4:5;
      return {tag,part:c.part,sec:c.sec,topic:c.topicId,name:c.concept,a,fresh,kind,
        rank,transfer,check:checks[tag],next,last:event?.lastAt||0};
    }).sort((a,b)=>a.rank-b.rank||b.a.weak-a.a.weak||Number(b.transfer)-Number(a.transfer)||
      b.a.due-a.a.due||risks[b.sec]-risks[a.sec]||a.last-b.last||a.topic.localeCompare(b.topic));
  }
  function skillSet(m,rows,limit=ROUND){
    const chosen=[],used=new Set();
    for(const row of rows){
      if(chosen.length>=limit)break;
      const {tag,next}=row;
      if(!own(C,tag)||used.has(tag))continue;
      const pending=m.pending[tag],bank=C[tag].bank;
      const newer=pending&&pending.day<m.today&&variants(m,[pending.id],[],1)[0];
      const due=next?.due<=m.today&&next.lastDay!==m.today&&next.id;
      const choices=shuffle(bank).sort((a,b)=>Number(!!m.seen[a])-Number(!!m.seen[b])||
        (m.items[a]?.lastAt||0)-(m.items[b]?.lastAt||0));
      const pick=newer||due||choices[0];
      if(!pick||Q[pick].tag!==tag||Q[pick].form&&!m.items[pick])continue;
      chosen.push(pick);used.add(tag);
    }
    return shuffle(chosen);
  }
  function dailySet(m,part,previous=[],count=ROUND){
    if(!count)return [];
    const p=P[part],s=m.byPart[part],skip=new Set(previous);
    const last=m.runs.find(r=>r.part===part&&!timed(r)&&r.finish);
    if(!previous.length&&last&&date(last.finish)===m.today)for(const id of last.ids)skip.add(id);
    const today=new Set(),out=[],topics=new Set(),tags=new Set();
    for(const [id,x] of Object.entries(m.items))if(x.lastDay===m.today)today.add(Q[id].tag);
    const put=id=>{
      if(!id||out.length>=count||skip.has(id)||out.includes(id))return;
      out.push(id);topics.add(Q[id].topicId);tags.add(Q[id].tag);
    };
    const due=reviewOrder(m,part).filter(id=>!skip.has(id)&&!today.has(Q[id].tag));
    const fresh=p.bank.filter(id=>!m.seen[id]&&!skip.has(id));
    const serial=Math.floor(m.byPart[0].tries/ROUND)+part;
    const baseline=allocate(part,p.questions);
    const breadth=s.decisions<p.tags.length || p.sections.some(sec=>m.bySec[sec.id].covered<baseline[sec.id]);
    // Do not let an overdue queue consume every slot of a two-question slice.
    // Rotate spare slots after a first pass through all decisions and sections.
    const reserve=breadth?Math.max(1,Math.round(count*.42)):
      count>=5?(due.length>2*count?1:2):Number(serial%3===0);
    const newSlots=Math.min(fresh.length,Math.max(reserve,count-due.length));
    const wantCheck=newSlots>0&&(!s.uncovered||newSlots>1)&&
      (newSlots>1||!breadth||serial%4===0);
    if(wantCheck){
      const pending=pendingChecks(m,part).filter(id=>!today.has(Q[id].tag));
      variants(m,pending,[...skip],Math.min(newSlots,1+Number(count>=6&&newSlots>=3))).forEach(put);
    }
    const nextFresh=()=>{
      let possible=fresh.filter(id=>!out.includes(id)&&!tags.has(Q[id].tag)&&!today.has(Q[id].tag));
      if(!possible.length)return;
      const focus=predicate=>{const subset=possible.filter(id=>predicate(Q[id]));if(subset.length)possible=subset;};
      focus(q=>!m.byTopic[q.topicId].covered&&!topics.has(q.topicId));
      focus(q=>!m.byConcept[q.tag].covered);
      focus(q=>!topics.has(q.topicId));
      focus(q=>m.bySec[q.sec].covered<baseline[q.sec]);
      const sizes={},weights={};
      for(const id of possible){const k=Q[id].sec;sizes[k]=(sizes[k]||0)+1;}
      for(const k of Object.keys(sizes)){
        const sec=S[k],gap=(s.covered+count)*sec.weight/100-m.bySec[k].covered;
        weights[k]=priority(m,sec)*(1+.16*clamp(gap,-5,10))/sizes[k];
      }
      return weightedPick(possible,possible.map(id=>weights[Q[id].sec]*(Q[id].kind==='case'?1.18:1)));
    };
    while(out.length<newSlots){const pick=nextFresh();if(!pick)break;put(pick);}
    // Keep the original and the new scenario out of the same group. Bring
    // back difficult questions, while giving older confident answers a turn.
    const reserveKnown=due.length&&((count>=5)||(serial%3===1&&count>=2));
    if(reserveKnown)put(due.find(id=>!m.items[id].trouble&&!tags.has(Q[id].tag)&&!topics.has(Q[id].topicId)));
    for(const id of due)if(!tags.has(Q[id].tag)&&!topics.has(Q[id].topicId))put(id);
    for(const id of due)if(!tags.has(Q[id].tag))put(id);
    while(out.length<count){const pick=nextFresh();if(!pick)break;put(pick);}
    if(out.length<count){
      const oldest=shuffle(p.bank).sort((a,b)=>(m.items[a]?.lastAt||0)-(m.items[b]?.lastAt||0));
      for(const id of oldest)if(!today.has(Q[id].tag)&&!tags.has(Q[id].tag))put(id);
      for(const id of [...due,...oldest])put(id);
    }
    return shuffle(out);
  }

  function sessionTime(s,minutes){
    // Round only the display, not the cost of every group. 14 × 107 s fits 25 min.
    const answer=s.timedCount>=7?clamp(s.seconds/s.timedCount,35,120):72;
    const seconds=(answer+35)*ROUND;
    const rounds=Math.floor(minutes*60/seconds);
    return {roundMins:Math.ceil(seconds/60),rounds,
      limit:rounds?rounds*ROUND:Math.max(1,Math.floor(minutes*60/(answer+35)))};
  }
  function studyDates(state,plan,today,end){
    const dates=[],blocked=new Set(parts.map(p=>state.plans[p.part]).filter(x=>!x.done&&x.exam).map(x=>x.exam));
    for(let i=0;i<clamp(span(today,end),0,730);i++){
      const d=add(today,i);
      if(plan.days.includes(weekday(d))&&!blocked.has(d))dates.push(d);
    }
    return dates;
  }
  // Full rehearsals use separate time. A low score still needs another fresh
  // attempt. Repeated forms can train pacing but cannot replace unseen evidence.
  function timetable(state,m,active,dates,plan,limit,act){
    const actual=parts.map(p=>state.plans[p.part]).filter(x=>x.exam&&!x.done).map(x=>x.exam);
    const requests=[],reserved=[],past=m.mock.filter(r=>r.mode!=='quick').map(r=>({d:date(r.finish),part:r.part,id:r.id}));
    const supplies={},limited=[];
    for(const x of active){
      const k=x.part;
      let n=2;
      for(const test of x.recent){
        if(span(date(test.r.finish),x.end)>=45||test.all.blank||test.all.ok/test.all.n<.8||
           Object.values(test.section).some(s=>s.ok/s.n<.7))break;
        n--;
      }
      supplies[k]=forms.filter(f=>{
        const ids=paperIds(k,f);
        return !state.used[k+f]&&ids.length===P[k].questions&&ids.every(id=>!m.seen[id]);
      });
      if(newPaperCount(m,k)===P[k].questions)supplies[k].push('pool');
      // Never respond to exhaustion of unseen items by rebooking a
      // repeated exam every five days. Keep up to two pacing sessions,
      // and allow one spare fresh paper after a weak first performance.
      const nearby=m.mock.filter(r=>r.part===k&&r.mode!=='quick'&&
        date(r.finish)<=m.today&&span(date(r.finish),x.end)<45);
      const freshUsed=nearby.filter(r=>r.seen.every(s=>!s)).length;
      const room=Math.min(supplies[k].length,Math.max(0,3-freshUsed));
      const slots=Math.min(n,Math.max(2-nearby.length,room));
      if(room<n)limited.push({part:k,stillNeeded:n-room});
      for(let i=0;i<slots;i++){
        const retry=nearby.length>0&&n===2;
        const lead=retry?(slots===2&&i===0?22:8):slots===2&&i===0?33:14;
        requests.push({part:k,end:x.end,target:add(x.end,-lead)});
      }
    }
    requests.sort((a,b)=>a.target.localeCompare(b.target)||a.part-b.part);
    for(const v of requests){
      const possible=dates.filter(d=>span(d,v.end)>=2&&span(d,v.end)<45&&
        !actual.includes(add(d,1))&&
        past.every(r=>Math.abs(span(r.d,d))>=(v.part===r.part?5:2))&&
        reserved.every(r=>Math.abs(span(d,r.d))>=(v.part===r.part?5:2)));
      const d=possible.sort((a,b)=>Math.abs(span(v.target,a))-Math.abs(span(v.target,b))||a.localeCompare(b))[0];
      if(d)reserved.push({d,part:v.part});
    }
    reserved.sort((a,b)=>a.d.localeCompare(b.d));
    for(const slot of reserved)slot.supply=supplies[slot.part].shift()||'repeat';
    const rehearsals=reserved.map(v=>v.d),post={},doneToday=past.find(r=>r.d===m.today);
    for(const event of [...past,...reserved]){
      if(span(event.d,m.today)>8)continue;
      for(let j=1;j<=8;j++){
        const next=add(event.d,j);
        if(!plan.days.includes(weekday(next))||actual.includes(next)||rehearsals.includes(next))continue;
        if(dates.includes(next)&&active.some(x=>x.part===event.part&&next<x.end))post[next]=event;
        break;
      }
    }
    const capacity=dates.map(d=>{
      const rest=rehearsals.includes(d)||d===m.today&&doneToday;
      const light=active.every(x=>span(d,x.end)<=3);
      return {d,n:rest?0:Math.max(0,(light?Math.min(ROUND,limit):limit)-(d===m.today?act:0))};
    });
    const available=capacity.reduce((n,v)=>n+v.n,0);
    return {reserved,rehearsals,capacity,available,post,doneToday,limited,missed:requests.length-reserved.length};
  }
  // The minimum counts current commitments. A separate estimate reserves
  // two successful later reviews per new decision without forecasting scores.
  function studyPlan(state,m,part) {
    if(!part)return jointPlan(state,m);
    const p=P[part],plan=state.plans[part],today=m.today;
    const end=plan.exam||add(plan.start,plan.weeks*7);
    const daysLeft=span(today,end);
    const dates=plan.done?[]:studyDates(state,plan,today,end);
    const finished=m.mock.filter(r=>r.part===part);
    const exams=finished.filter(r=>r.mode==='paper'||r.mode==='full');
    const independent=exams.filter(r=>r.seen.every(s=>!s));
    const recent=independent.filter(r=>date(r.finish)<=today&&span(date(r.finish),today)<45).slice(0,2).map(r=>({r,...report(r)}));
    const s=m.byPart[part],skipped=s.uncovered,coverage=p.topics.length-skipped;
    const {roundMins,rounds,limit}=sessionTime(s,plan.minutes);
    const act=m.activity[today]?.[part]?.n||0;
    const due=reviewOrder(m,part);
    const target=allocate(part,p.questions);
    const need=Object.fromEntries(p.sections.map(sec=>{
      const a=m.bySec[sec.id],scope=p.tags.filter(tag=>C[tag].sec===sec.id).length;
      return [sec.id,Math.max(scope-a.decisions,target[sec.id]-a.covered,0)];
    }));
    const prior=priorities(m,part);
    const appointments=timetable(state,m,plan.done||daysLeft<=0?[]:[{part,end,recent}],dates,plan,limit,act);
    const {rehearsals,doneToday,post}=appointments;
    const candidates=Object.entries(m.items).filter(([id,x])=>Q[id].part===part&&x.due&&x.due<end);
    const required=Object.values(need).reduce((a,b)=>a+b,0)+candidates.length;
    const reinforced=required+(p.tags.length-s.decisions)*2+candidates.filter(([,x])=>!x.streak).length;
    const stage=plan.done?'ended':daysLeft<=0?(plan.exam&&daysLeft===0?'exam':'ended'):daysLeft<=3?'light'
      :daysLeft<=14||(!skipped&&s.decisions===p.tags.length)?'examPrep'
      :coverage<p.topics.length/3?'diagnose':skipped?'breadth':'deepen';
    const studiedToday=dates.includes(today)&&!plan.done;
    const todayGoal=rehearsals.includes(today)||doneToday?.part===part?p.questions:
      !studiedToday||doneToday?0:stage==='light'?Math.min(ROUND,limit):limit;
    const week=[];
    let step=0;
    for(let i=0;i<7;i++){
      const d=add(today,i),delta=span(d,end);
      const exam=rehearsals.indexOf(d);
      const load=candidates.filter(([,x])=>i===0?x.due<=today:x.due===d).length;
      const target=prior[step%prior.length];
      const type=plan.done||delta<0?'after':!delta?(plan.exam?'exam':'end'):
        !i&&doneToday?.part===part?'completed':!dates.includes(d)||!i&&doneToday?'rest':
        exam!==-1?'mock':post[d]?'post':delta<=3?'light':
        load>=ROUND?'due':i===0?'daily':'domain';
      if(['domain','daily'].includes(type))step++;
      week.push({d,type,sec:target.id,load,exam,reportId:type==='completed'?doneToday.id:post[d]?.id});
    }
    // Practice criteria below are intentionally conservative learning targets,
    // never a conversion to an IIA score or pass probability.
    const recall=Object.entries(m.activity).filter(([day])=>span(day,today)<28 && day<=today)
      .reduce((a,[,v])=>({ok:a.ok+(v[part]?.delayedOK||0),n:a.n+(v[part]?.delayed||0)}),{ok:0,n:0});
    const nRecall=Math.min(30,Math.ceil(p.questions/5));
    const weakSections=p.sections.filter(sec=>recent.length &&
      recent.some(r=>{const x=r.section[sec.id];return x && x.ok/x.n<.7;}));
    const repeated=recent.length===2&&recent.every(r=>r.all.ok/r.all.n>=.8&&r.all.blank===0);
    const evidence=[
      {key:'coverage',met:!skipped,score:coverage,total:p.topics.length},
      {key:'recall',met:recall.n>=nRecall&&ratio(recall.ok,recall.n)>=.8,score:recall.ok,total:recall.n,min:nRecall},
      {key:'papers',met:repeated,score:recent.filter(r=>r.all.ok/r.all.n>=.8&&!r.all.blank).length,total:2},
      {key:'balance',met:recent.length===2&&!weakSections.length,score:recent.length?p.sections.length-weakSections.length:0,total:p.sections.length}
    ];
    return {plan,end,stage,dates,daysLeft,limit,roundMins,rounds,act,coverage,skipped,due,
      need,prior,required,reinforced,evidence,recent,weakSections,independent,week,todayGoal,...appointments,
      fullLength:exams,studiedToday,ready:evidence.every(e=>e.met)};
  }

  const focusParts=(state,today)=>parts.filter(p=>{
    const plan=state.plans[p.part];return !plan.done&&(!plan.exam||plan.exam>today);
  });
  function splitStudy(state,m,count=ROUND,day=m.today) {
    const available=focusParts(state,day);
    const active=available.length?available:parts;
    const total=active.reduce((n,p)=>n+p.questions,0);
    const weights=active.map(p=>{
      const k=p.part,plan=state.plans[k],s=m.byPart[k];
      const remaining=plan.exam?span(day,plan.exam):120;
      const urgency=remaining<=4?2.3:remaining<=14?1.8:remaining<=30?1.45:1;
      const gaps=s.uncovered/p.topics.length;
      const risk=(s.first-s.firstOK+1)/(s.first+3);
      const pressure=Math.min(1,s.due/14);
      const backlog=Math.max(0,(m.byPart[0].tries*p.questions/total-s.tries)/Math.max(14,m.byPart[0].tries));
      return p.questions*urgency*(1+gaps*.5+risk*.65+pressure*.55+backlog);
    });
    const sum=weights.reduce((a,b)=>a+b,0);
    const quotas=weights.map((w,i)=>({k:active[i].part,n:count>=active.length?1:0,w:w*count/sum}));
    for(let i=quotas.reduce((n,v)=>n+v.n,0);i<count;i++){
      const next=[...quotas].sort((a,b)=>(b.w-b.n)-(a.w-a.n))[0];
      next.n++;
    }
    return Object.fromEntries(quotas.map(x=>[x.k,x.n]));
  }
  function sessionSet(state,m,part,previous=[],count=ROUND) {
    if(part)return dailySet(m,part,previous,count);
    const split=splitStudy(state,m,count),rows=[];
    const last=m.runs.find(r=>r.finish&&!timed(r)&&date(r.finish)===m.today);
    const skip=previous.length?previous:last?.ids||[];
    for(const [k,n] of Object.entries(split))if(n)rows.push(dailySet(m,+k,skip,n));
    const out=[];
    while(rows.some(row=>row.length)){
      const avail=shuffle(rows.filter(row=>row.length));
      avail.sort((a,b)=>Number(Q[a[0]].part===Q[out.at(-1)]?.part)-Number(Q[b[0]].part===Q[out.at(-1)]?.part)||b.length-a.length);
      out.push(avail[0].shift());
    }
    return out;
  }
  function jointPlan(state,m) {
    const today=m.today,plan=state.plans[0],split=splitStudy(state,m);
    const per=parts.map(p=>({...studyPlan(state,m,p.part),part:p.part}));
    const left=focusParts(state,today).map(p=>p.part),active=per.filter(x=>left.includes(x.part));
    const end=active.map(v=>v.end).sort().at(-1)||today;
    const daysLeft=span(today,end),dates=studyDates(state,plan,today,end);
    const s=m.byPart[0],due=reviewOrder(m,0).filter(id=>left.includes(Q[id].part));
    const {roundMins,rounds,limit}=sessionTime(s,plan.minutes);
    const act=Object.values(m.activity[today]||{}).reduce((n,v)=>n+v.n,0);
    const appointments=timetable(state,m,active,dates,plan,limit,act);
    const {reserved,capacity,doneToday,post}=appointments;
    const required=active.reduce((n,x)=>n+x.required,0);
    const reinforced=active.reduce((n,x)=>n+x.reinforced,0);
    // Capacity must be sufficient before each individual exam as well as overall.
    const short=active.map(x=>({part:x.part,missing:active.filter(a=>a.end<=x.end).reduce((n,a)=>n+a.required,0)-
      capacity.filter(v=>v.d<x.end).reduce((n,v)=>n+v.n,0)})).sort((a,b)=>b.missing-a.missing)[0];
    const prior=active.map(x=>x.prior[0]).sort((a,b)=>priority(m,b)-priority(m,a));
    const focus=active.slice().sort((a,b)=>a.end.localeCompare(b.end)||split[b.part]-split[a.part])[0];
    const examNow=per.some(x=>x.plan.exam===today&&!x.plan.done);
    const stage=examNow?'exam':!focus?'ended':focus.stage;
    const coverage=P[0].topics.length-s.uncovered,skipped=s.uncovered;
    const studiedToday=dates.includes(today);
    const todaySlot=reserved.find(v=>v.d===today)||doneToday;
    const todayGoal=todaySlot?P[todaySlot.part].questions:!studiedToday?0:daysLeft>3?limit:Math.min(limit,ROUND);
    const week=[];
    const events=per.filter(x=>x.plan.exam&&!x.plan.done);
    for(let i=0;i<7;i++){
      const d=add(today,i),exam=events.find(x=>x.end===d),mock=reserved.find(r=>r.d===d);
      const after=post[d],completed=!i&&doneToday;
      const load=Object.entries(m.items).filter(([id,x])=>left.includes(Q[id].part)&&x.due&&(i===0?x.due<=today:x.due===d)).length;
      const type=exam?'exam':completed?'completed':d>=end?'after':!dates.includes(d)?'rest':mock?'mock':
        after?'post':span(d,end)<=3?'light':load>=ROUND?'due':i===0?'daily':'joint';
      const k=exam?.part||completed?.part||mock?.part||after?.part||focus?.part||1;
      week.push({d,type,part:k,sec:per[k-1].prior[0].id,load,split:splitStudy(state,m,ROUND,d),reportId:completed?.id||after?.id});
    }
    return {plan,end,stage,dates,daysLeft,limit,rounds,roundMins,act,coverage,skipped,due,prior,required,
      reinforced,...appointments,short,per,focus,split,week,todayGoal,studiedToday,
      ready:!!active.length&&active.every(x=>x.ready)};
  }

  // Publish a rolling workload, not made-up future performance. Ranges show
  // only short practice capacity. Exam days and full mocks have separate rows.
  function studyWeeks(state,m,part,info=studyPlan(state,m,part)){
    const v=info,items=part?[{...v,part}]:v.per;
    if(part&&v.plan.done)return [];
    const spanDays=clamp(v.daysLeft+(items.some(x=>x.plan.exam===v.end&&!x.plan.done)?1:0),0,731);
    const rows=[];
    for(let i=0;i<spanDays;i+=7){
      const first=add(m.today,i),last=add(m.today,Math.min(i+6,spanDays-1));
      const inside=d=>first<=d&&d<=last;
      const capacity=v.capacity.filter(x=>inside(x.d)&&x.n>0);
      const exams=items.filter(x=>!x.plan.done&&x.plan.exam&&inside(x.end));
      const mocks=v.reserved.filter(x=>inside(x.d));
      const n=capacity.reduce((a,b)=>a+b.n,0);
      const days=capacity.length;
      const focus={};
      for(const x of capacity){
        for(let n=x.n;n>0;n-=ROUND){
          const count=Math.min(ROUND,n),scores=part?{[part]:count}:splitStudy(state,m,count,x.d);
          for(const [k,c] of Object.entries(scores))if(c)focus[k]=(focus[k]||0)+c;
        }
      }
      const follow=Object.entries(v.post).filter(([d])=>inside(d)).map(([d,x])=>({d,part:x.part}));
      rows.push({first,last,days,n,mocks,exams,follow,focus});
    }
    return rows;
  }

  function newPaperCount(m,part){
    const targets=allocate(part,P[part].questions);
    return P[part].sections.reduce((n,s)=>n+Math.min(targets[s.id],s.bank.filter(id=>!m.seen[id]).length),0);
  }
  function itemLabel(text,order) {
    return String(text||'').replace(/(选项\s*)([A-D])(?![a-zA-Z])/g,(_,p,l)=>p+'ABCD'[order.indexOf(String('ABCD'.indexOf(l)))]);
  }
  function cleanWhy(text,idx,order) {
    // Only strip legacy choice labels, never RACI explanations such as "A 表示…".
    const s=String(text||'').replace(/^(?:[A-D][\s.、:：\-]+)?(?:正确|错误|对|错)[：:。]\s*/,'');
    return itemLabel(s,order);
  }

  return {parts,P,S,T,Q,C,forms,date,validDay,add,span,weekday,shuffle,pct,ratio,clamp,clocks,ROUND,stat,
    modes,choiceOrder,own,positive,picked,timed,defaultPlan,initial,makeRun,remaining,allocate,
    paperIds,mockSet,report,analyze,reviewOrder,sessionTime,priority,priorities,variants,pendingChecks,transferStats,skillRows,skillSet,dailySet,studyPlan,
    focusParts,jointPlan,studyWeeks,splitStudy,sessionSet,newPaperCount,itemLabel,cleanWhy,intervals};
}
if (typeof module !== 'undefined') module.exports = createEngine;
