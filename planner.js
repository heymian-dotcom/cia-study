
/* A date is a study day, never the deadline itself. Preserve the saved v1 plan. */
(function(root){
  'use strict';
  function schedule(C) {
    const {plan,lessonsDone,qStats,mockHistory}=C.state;
    const targetParts=[1,2,3].includes(+plan.scope) ? [+plan.scope] : [1,2,3];
    const topics=C.TOPICS.filter(t=>targetParts.includes(t.part));
    const start=plan.startDate, end=plan.examDate;
    const totalDays=C.clamp(C.diffDays(start,end),0,730);
    const freq=C.clamp(Math.round(+plan.daysPerWeek||5),1,7);
    const dates=[];
    for(let i=0;i<totalDays;i++){
      if(Math.ceil((i+1)*freq/7)===Math.ceil(i*freq/7)) continue;
      const d=C.parseDate(start);
      d.setDate(d.getDate()+i);
      dates.push([d.getFullYear(),('0'+(d.getMonth()+1)).slice(-2),('0'+d.getDate()).slice(-2)].join('-'));
    }
    const n=dates.length, parts=targetParts.length;
    const days=[];
    const add=(phase,items)=>days.push({date:dates[days.length],phase,items});
    const link=(part,mode)=>`#/practice?mode=mock&part=${part}&paper=${mode}`;
    const test=(part,mode)=>{
      const p=C.PART_MAP[part];
      const record=mockHistory.find(m=>m.detail && m.mode===mode && m.part===part);
      const label=mode==='T'?`Part ${part} 考点诊断 · ${p.topicIds.length} 题`:
        `Part ${part} 模拟卷 ${mode} · ${p.minutes} 分钟`;
      return {kind:'mock',part,mode,label,done:!!record,href:record?'#/practice?report='+encodeURIComponent(record.id):link(part,mode)};
    };
    const drill=(part,tid)=>({
      kind:'drill',part,label:tid?`${tid} 换题练习`:`Part ${part} 针对练习`,
      href:`#/practice?mode=drill&part=${part}${tid?'&target='+tid:''}`,
      done:!!tid && C.TOPIC_MAP[tid].questionIds.filter(id=>qStats[id]?.attempts).length>=3,
    });
    const practice=(part,ids)=>{
      const rows=Exam.assignments(C,part,ids);
      const left=rows.reduce((sum,row)=>sum+row.needed,0);
      const limit=C.state.settings?.dailyGoalQ || 15;
      const label=ids.length===1?ids[0]:`Part ${part} · ${ids.length} 个考点`;
      return {kind:'lessonSet',part,ids,left,
        label:label+(left?` · 配套练习 ${Math.min(left,limit)} 题`:' · 已练完，可重练'),
        href:`#/practice?mode=lessonSet&part=${part}&target=${ids.join(',')}`,
        done:!left};
    };
    const review=part=>({kind:'review',part,label:`Part ${part} 到期复习`,href:`#/review?due=${part}`});
    const rounds=Math.min(Exam.forms.length,Math.floor(n/(parts*5)));
    const intro=n>=parts*6 ? parts:0;
    const revision=Math.min(Math.ceil(n*.16),Math.max(0,n-intro-2*parts*rounds-1));
    const study=n-intro-2*parts*rounds-revision;
    if(intro) for(const part of targetParts) add(1,[test(part,'T')]);
    // Distribute reading days sequentially by each topic's share of its section.
    // Longer plans reserve separate days for recall and practice.
    const weight=t=>t.sectionWeight/C.SECTION_MAP[t.sectionId].topics.length;
    const sum=topics.reduce((n,t)=>n+weight(t),0);
    let cursor=0,index=0;
    for(let i=0;i<study;i++){
      const limit=sum*(i+1)/study;
      const items=[];
      while(index<topics.length && (cursor<limit-1e-8 || i===study-1)) {
        const t=topics[index++];
        cursor+=weight(t);
        items.push({kind:'topic',part:t.part,id:t.id,label:t.id+' '+t.titleZh,
          done:!!lessonsDone[t.id],href:'#/learn/'+t.id});
      }
      const last=topics[Math.max(0,index-1)];
      if(!items.length) {
        items.push(drill(last.part,last.id),review(last.part));
      } else {
        const byPart=new Map();
        for(const item of items) {
          if(!byPart.has(item.part))byPart.set(item.part,[]);
          byPart.get(item.part).push(item.id);
        }
        for(const [part,ids] of byPart) items.push(practice(part,ids));
      }
      add(1,items);
    }
    const sections=targetParts.map(part=>C.PART_MAP[part].sections.slice().sort((a,b)=>b.weight-a.weight));
    for(let i=0;i<revision;i++){
      const group=sections[i%parts],sec=group[Math.floor(i/parts)%group.length];
      add(2,[{kind:'section',part:sec.part,label:`${sec.id} ${sec.titleZh} · ${sec.weight}%`,
        href:'#/practice?section='+sec.id},review(sec.part)]);
    }
    for(const mode of Exam.forms.slice(0,rounds)){
      for(const part of targetParts){
        const exam=test(part,mode);
        add(3,[exam]);
        add(3,[{kind:'debrief',part,label:`Part ${part} 卷 ${mode} 复盘`,
          href:exam.done?exam.href:link(part,mode)},review(part),drill(part)]);
      }
    }
    const today=C.todayStr?.() || start;
    const pending=days.filter(day=>day.date<today).flatMap(day=>day.items.filter(it=>
      (it.kind==='topic' || it.kind==='lessonSet') && !it.done));
    return {days,pending,totalDays,targetParts,studyDayCount:n,rounds,topicCount:topics.length,
      peakTopics:Math.max(0,...days.map(d=>d.items.filter(x=>x.kind==='topic').length))};
  }
  if (typeof module!=='undefined') module.exports=schedule;
  else root.StudyPlan=schedule;
})(globalThis);
