const E=createEngine(DATA), R=createRecords(E);
const {P,S,T,Q,parts,date,add,span,weekday,pct,ratio,clamp,clocks,timed,picked,own,ROUND}=E;
const app=document.querySelector('#app'),modal=document.querySelector('#modal'),toast=document.querySelector('#toast');
const $=(s,within=document)=>within.querySelector(s);
const $$=(s,within=document)=>Array.from(within.querySelectorAll(s));
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const join=a=>a.filter(Boolean).join('');
const ABC='ABCD';
const weekNames=['','一','二','三','四','五','六','日'];
const dayText=(d,year=false)=>d?`${year?d.slice(0,4)+' 年 ':''}${Number(d.slice(5,7))} 月 ${Number(d.slice(8,10))} 日`:'尚未设定';
const shortDay=d=>d?Number(d.slice(5,7))+'/'+Number(d.slice(8,10)):'—';
const timeText=ts=>new Date(ts).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
const partLabel=k=>+k?'Part '+k:'三科联练';
const langNames={zh:'中文',en:'English',both:'中英对照'};
const examLanguages={zh:'中文',guide:'大纲繁中',en:'English'};
const modeNames={daily:'每日 7 题',transfer:'同考点新题',mistakes:'错题重练',custom:'专项练习',topic:'考点练习',skills:'细项专练',recall:'到期复习',shared:'WhatsApp 一题',packet:'WhatsApp 7 题',quick:'短测',full:'训练全卷',paper:'独立模考'};
const typeNames={wrong:'答错',guess:'估中',omitted:'漏答',concept:'概念混淆',condition:'看漏条件',role:'角色权限',priority:'先后次序',math:'计算错误',time:'时间不足',wording:'英文用词'};
const reasonTips={
  wrong:'先说出题目在问什么，再用新情境重试。',
  omitted:'先答有把握的题目，标记难题，留时间检查未答题。',
  guess:'先解释为什么排除另一个最接近的选项，再试一道新题。',
  concept:'对照准则或教材，记下两个概念的分界。',
  condition:'先找出题目里的限制，例如「最先」「最适当」「不包括」。',
  role:'划清由谁执行、谁批准、谁监督。留意内部审计与管理层的分工。',
  priority:'画出处理次序。先看是否需要核实事实，再判断应向谁沟通。',
  math:'先列公式，检查分母、期间和单位，再看选项。',
  time:'用短测练习取舍。单题用时过长时，选一个答案并标记复查。',
  wording:'在双语模式下对照关键动词，再用考试语言重试。'
};
const stageNames={diagnose:'摸清起点',breadth:'补齐考点',deepen:'间隔巩固',examPrep:'限时演练',light:'考前轻练',exam:'考试日',ended:'重新规划'};
const partsShort={1:'审计基础',2:'审计业务',3:'审计职能'};
const paths={
 home:'<path d="M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2Z"/>',
 pen:'<path d="M13 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m10 14 1-4 8-8 3 3-8 8-4 1Z"/>',
 exam:'<rect x="5" y="4.5" width="14" height="17" rx="2"/><rect x="9" y="2" width="6" height="5" rx="1.5" fill="var(--surface)"/><path d="M9 11h6m-6 4h4"/>',
 review:'<path d="M5 20V4a2 2 0 0 1 2-2h12v20H7a2 2 0 0 1 0-4h12M10 9l2 2 3-4"/>',
 plan:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 14h2m4 0h2m-8 3h2"/>',
 book:'<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14"/>',
 settings:'<path d="M4 6h6m4 0h6M4 12h11m4 0h1M4 18h1m4 0h11"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="7" cy="18" r="2"/>',
 clock:'<circle cx="12" cy="12" r="9.3"/><path d="M12 6v6l4 2"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 flag:'<path d="M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>',
 save:'<path d="M6 21V5q0-2 2-2h8q2 0 2 2v16l-6-4Z"/>',
 spark:'<path d="m10 3 2.3 6.5L19 12l-6.7 2.5L10 21l-2.3-6.5L1 12l6.7-2.5Zm9-1v6m-3-3h6m-3 12v4m-2-2h4"/>',
 stack:'<path d="m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
 chart:'<path d="M4 20V9m6 11V4m6 16v-7m5 7V7"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.2"/>',
 goal:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
 chat:'<path d="M21 11a9 9 0 0 1-13 8l-6 2 2-6a9 9 0 1 1 17-4Zm-13-1h8m-8 4h4"/>',
 note:'<path d="M5 3h14v12l-6 6H5Zm8 18v-6h6M8 8h8m-8 4h4"/>',
 lock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
 globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M2.5 12h19"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H4v12h1"/>',
 play:'<path fill="currentColor" stroke="none" d="M6 4a1.2 1.2 0 0 1 1.8-1l13 8a1.2 1.2 0 0 1 0 2l-13 8A1.2 1.2 0 0 1 6 20Z"/>',
 calc:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M9 6h6m-6 5h.2m2.8 0h.2m2.8 0h.2M9 15h.2m2.8 0h.2m2.8 0h.2M9 18h.2m2.8 0h.2m2.8 0h.2"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 2.8q-1 .5-1 2m0 3v.1"/>'
};
function icon(name,n=20){return `<svg width="${n}" height="${n}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${paths[name]||''}</svg>`;}
function logo(){return `<svg aria-hidden="true" width="37" height="37" viewBox="0 0 40 40"><rect width="40" height="40" rx="11" fill="#075e58"/><path d="M8 12h13a9 9 0 1 1 0 18H11V12" stroke="#fff" fill="none" stroke-width="3.3" stroke-linecap="round"/><path d="m16 19 4 4L31 10" stroke="#c5f38b" stroke-width="3.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;}
function btn(act,label,arg='',cls='btn',extra=''){
  return `<button type="button" data-act="${act}" data-arg="${esc(arg)}" class="${cls}" ${extra}>${label}</button>`;
}
function ib(act,i,title,arg='',cls='ib',extra=''){
  return btn(act,icon(i),arg,cls,`title="${esc(title)}" aria-label="${esc(title)}" ${extra}`);
}
function link(route,label,cls='text-btn'){
  return `<a class="${cls}" href="#/${esc(route)}">${label}</a>`;
}
function outside(href,label,cls='text-btn'){return `<a target="_blank" rel="noopener noreferrer" href="${esc(href)}" class="${cls}">${label}</a>`;}
function pill(str,cls=''){return `<span class="pill ${cls}">${str}</span>`;}
function group(action,list,value,cls='seg',label='选择'){
  return `<div role="group" aria-label="${label}" class="${cls}">${Object.entries(list).map(([v,s])=>btn(action,s,v,'',`aria-pressed="${String(value)===v}"`)).join('')}</div>`;
}
function options(list,value){return Object.entries(list).map(([v,t])=>`<option value="${esc(v)}" ${String(value)===v?'selected':''}>${esc(t)}</option>`).join('');}
function meter(k,n,cls=''){
  const percent=clamp(ratio(k,n)*100,0,100);
  return `<span class="meter ${cls}" role="img" aria-label="${k} / ${n}"><i style="width:${percent}%"></i></span>`;
}
function menuParts(){return group('part',{0:'三科联练',1:'P1',2:'P2',3:'P3'},part,'seg part-switch','练习科目');}
function title(name,sub='',right=''){
  return `<div class="page-title"><div>${sub?`<p class="eyebrow">${sub}</p>`:''}<h1>${name}</h1></div>${right}</div>`;
}
function panelHead(a,b=''){return `<div class="panel-head"><h2>${a}</h2>${b}</div>`;}
function empty(i,h,p,b=''){return `<div class="empty"><div class="stamp">${icon(i,26)}</div><h3>${h}</h3><p>${p}</p>${b}</div>`;}
function hint(x,style=''){return `<div class="hint ${style}">${icon('info',17)}<div>${x}</div></div>`;}
function valuePair(a,b,cls=''){return `<div class="value-pair ${cls}"><strong>${a}</strong><span>${b}</span></div>`;}
function sectionLabel(s){return `<span class="mono">${s.id}</span> ${esc(s.titleZh)}`;}
let toastTimeout;
function say(msg){
  toast.textContent=msg;toast.classList.add('show');clearTimeout(toastTimeout);
  toastTimeout=setTimeout(()=>toast.classList.remove('show'),3000);
}
function pop(heading,body,cls=''){
  modal.className=cls;
  modal.innerHTML=`<div class="modal-top"><h2 id="modal-title">${heading}</h2>${ib('close','close','关闭')}</div><div class="modal-body">${body}</div>`;
  if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function closePop(){if(modal.open)modal.close();modal.replaceChildren();}
function applyTheme(){
  const el=document.documentElement;
  el.dataset.theme=state.settings.theme;
  el.dataset.scale=state.settings.scale||'normal';
}
function route(){
  const [path,q='']=location.hash.replace(/^#\/?/,'').split('?');
  return {path:path||'home',params:new URLSearchParams(q)};
}
function go(path,replace=false) {
  closePop();
  if(replace||location.hash==='#/'+path) {
    if(replace)history.replaceState(null,'','#/'+path);
    render();
  } else location.hash='/'+path;
}
function refresh(){
  part=state.settings.part;
  m=E.analyze(state);
  p=P[part]; stats=m.byPart[part]; plan=E.studyPlan(state,m,part);
}
function setSettings(obj){
  state.settings=R.settings({...state.settings,...obj,updated:Date.now()});
  applyTheme();save();
}
