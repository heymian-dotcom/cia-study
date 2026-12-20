const STORE='cia-study-v3',DRAFT='cia-study-current-v3',LEGACY='cia_study_app_v1';
const L=(key)=>{try{return window.localStorage.getItem(key);}catch{return null;}};
const putLocal=(key,val)=>{
  try{if(val===null)localStorage.removeItem(key);else localStorage.setItem(key,val);return true;}
  catch{return false;}
};
const script=document.documentElement.dataset.script;
let state=E.initial(),draft=null,warning='',blocked=false,changed=false,taken=false;
let part,p,stats,m,plan;
let lastStored=L(STORE),lastDraft=L(DRAFT);
const clone=v=>JSON.parse(JSON.stringify(v));
function load(){
  const val=lastStored||L(LEGACY);
  if(val) {
    try{state=R.read(JSON.parse(val));}
    catch{
      warning='旧记录格式未能识别，已暂停写入。请在设置下载原档后，导入有效的备份。';
      blocked=true;
    }
  }
  if(lastDraft){
    try{
      const r=R.run(JSON.parse(lastDraft));
      if(!state.runs[r.id]?.finish&&!r.finish)draft=r;
      else {putLocal(DRAFT,null);lastDraft=null;}
    }catch{warning='未能恢复未完成的一组，已完成的记录仍然保留。';}
  }
  if(!putLocal('cia-study-check','1'))storageWarning();
  else putLocal('cia-study-check',null);
  if(val&&!lastStored&&!blocked)save();
}
function storageWarning(){
  warning='装置无法储存进度。请在关闭前导出记录，检查浏览器储存空间或私隐设置。';
  say(warning);
  if($('#status-warning'))$('#status-warning').textContent=warning;
}
function save(sync=true){
  state.updated=Date.now();
  if(blocked){say(warning);return false;}
  const latest=L(STORE);
  if(latest&&latest!==lastStored){
    try{state=R.merge(state,R.read(JSON.parse(latest)));}
    catch{blocked=true;storageWarning();return false;}
  }
  const s=JSON.stringify(state);
  if(!putLocal(STORE,s)){storageWarning();return false;}
  lastStored=s;
  if(sync)syncLater();
  return true;
}
function saveDraft(){
  if(taken)return false;
  const local=L(DRAFT);
  if(local!==lastDraft&&local!==null){
    taken=true;
    say('另一个分页已更新进度，请重新加载。');
    return false;
  }
  const next=draft?JSON.stringify(draft):null;
  if(!putLocal(DRAFT,next)){storageWarning();return false;}
  lastDraft=next;return true;
}
function stampKV(key,id,value){
  state[key][id]={at:Date.now(),value};save();
}
function tickMark(id,elem){
  const on=!state.marks[id]?.value;
  stampKV('marks',id,on);
  if(elem){elem.setAttribute('aria-pressed',String(on));elem.classList.toggle('on',on);}
  say(on?'已加入收藏':'已移除收藏');
}
function backupData(){
  return {app:'CIA Study',exportedAt:new Date().toISOString(),data:state,
    ...(draft?{inProgress:draft}:{})};
}
function download(name,text,type='application/json'){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
function exportFile(){
  download('CIA-study-'+date()+'.json',JSON.stringify(backupData()));
  say('已准备好备份文件');
}
let importCache=null;
async function importFile(file){
  if(!file)return;
  try{
    if(file.size>30*1024*1024)throw new Error('文件超过 30 MB。');
    const raw=JSON.parse(await file.text()),incoming=R.read(raw);
    const curr=raw.inProgress?R.run(raw.inProgress):null;
    const result=R.merge(state,incoming);
    const before=E.analyze(state),after=E.analyze(result);
    const archived=Object.keys(result.baseline?.qStats||{}).filter(id=>!own(Q,id)).length;
    importCache={incoming,curr};
    pop('核对备份',`<p class="strong">${esc(file.name)}</p>
      <div class="row-stats">${valuePair(before.byPart[0].tries+' → '+after.byPart[0].tries,'总作答次数')}
      ${valuePair(before.mock.length+' → '+after.mock.length,'计时记录')}</div>
      <p>同一组不会重复计算，笔记与设置保留修改时间较新的版本。${archived?'有 '+archived+' 道旧题已归档，不影响本版统计。':''}</p>
      ${curr?hint(draft?'本机有未完成练习，将保留本机进度。':'将恢复未完成的练习，原有计时不会重置。'):''}
      ${blocked?hint('合并后会取代本机无法读取的记录，请先下载原档。','warn'):''}
      <div class="actions">${btn('merge','合并记录','','btn primary')}${btn('close','取消')}</div>`);
  }catch(e){pop('无法导入',hint(e instanceof SyntaxError?'这不是有效的 JSON 文件。':esc(e.message),'warn'));}
}
function mergeFile(){
  if(!importCache)return;
  if(blocked){
    if(lastStored)download('CIA-unread-'+date()+'.json',lastStored);
    blocked=false;warning='';
  }
  state=R.merge(state,importCache.incoming);
  const r=importCache.curr;
  if(r&&!draft&&!r.finish&&!state.runs[r.id]?.finish){draft=r;saveDraft();}
  save();importCache=null;closePop();applyTheme();render();say('记录已合并');
}
window.addEventListener('storage',e=>{
  if(e.key===DRAFT&&e.newValue!==lastDraft) {
    if(draft||route().path==='run'){
      taken=true;
      pop('另一分页已接手',`<p>请重新加载以恢复最新作答，避免覆盖进度。</p>${btn('reload','重新加载','','btn primary')}`);
    }else{
      lastDraft=e.newValue;
      try{draft=lastDraft?R.run(JSON.parse(lastDraft)):null;}catch{draft=null;}
      if(!modal.open)render();
    }
  }
  if(e.key===STORE&&e.newValue!==lastStored)changed=true;
});
