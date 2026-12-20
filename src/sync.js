// Optional Gist compatibility. Tokens stay in memory for this tab. No ambient connection.
const NEW_FILE='cia-study-v3.json',OLD_FILE='cia-study-sync-v1.json';
let connection=null,syncTimer=0,syncing=false,pendingSync=false;
function syncLater(){
  if(!connection||!connection.auto)return;
  clearTimeout(syncTimer);
  syncTimer=setTimeout(()=>doSync(connection),4200);
}
function syncDialog(){
  const stored=L('cia-study-gist-id');
  pop('跨装置同步',`<p>默认只存在这部装置。你可以在两部装置之间导出和导入备份，或选用 GitHub Secret Gist。</p>
    ${hint('Secret Gist 持有链接的人都能读取。同步会上传答题记录、计划及笔记，不包括未交卷的限时试卷。请勿记录敏感资料。','warn')}
    ${connection?`<p class="strong">${connection.last?'上次同步 '+timeText(connection.last):'已连接本分页'}</p>
    <p class="muted wrap">Gist ID　${esc(connection.id)}</p><div class="actions">${btn('sync-now','立即合并','','btn primary')}${btn('sync-end','断开连接')}</div>`:
    `<form data-form="sync" class="form-stack" autocomplete="off">
    <label>GitHub Token<input name="token" type="password" required autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="仅需 gist 权限"></label>
    <p class="muted">令牌只用于本分页与 api.github.com 通讯，关闭或刷新即清除。</p>
    <label>Gist ID（可留空）<input name="gist" spellcheck="false" maxlength="64" pattern="[0-9a-fA-F]{10,64}" value="${/^[0-9a-f]{10,64}$/i.test(stored||'')?esc(stored):''}"></label>
    <p class="muted">留空会先查找旧版存档，找不到才建立新存档。原有 v1 文件会保留。</p>
    <label class="check-row"><input name="auto" type="checkbox" checked> 这次打开期间自动合并进度</label>
    <button class="btn primary" type="submit">连接并同步记录</button></form>`}
    <p role="status" id="sync-status"></p>`);
}
function disconnect(){
  clearTimeout(syncTimer);connection=null;pendingSync=false;
  putLocal('cia-study-gist-id',null);closePop();say('已断开连接，云端原档获保留');
}
async function doSync(conf){
  if(!conf||blocked)return;
  if(syncing){pendingSync=true;return;}
  syncing=true;pendingSync=false;
  const status=msg=>{if($('#sync-status'))$('#sync-status').textContent=msg;else say(msg);};
  const submit=$('#modal button[type="submit"]');if(submit)submit.disabled=true;
  const remote=async(path,method='GET',data,etag)=>{
    if(conf.cancelled)throw new Error('同步已取消');
    const headers={Authorization:'Bearer '+conf.token,Accept:'application/vnd.github+json'};
    if(data)headers['Content-Type']='application/json';
    if(etag)headers['If-Match']=etag;
    const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);
    try{
      const res=await fetch('https://api.github.com/gists'+path,{redirect:'error',cache:'no-store',credentials:'omit',
        referrerPolicy:'no-referrer',signal:c.signal,method,headers,body:data?JSON.stringify(data):undefined});
      if(!res.ok)throw new Error('GitHub HTTP '+res.status+'。请检查令牌、权限或 Gist ID。');
      return {item:await res.json(),etag:res.headers.get('etag')};
    }finally{clearTimeout(t);}
  };
  try{
    status('正在核对两边的记录…');
    if(!conf.id){
      for(let i=1;i<=30;i++){
        const {item}=await remote('?per_page=100&page='+i);
        const choices=item.filter(g=>g.public===false&&(g.files?.[NEW_FILE]||g.files?.[OLD_FILE]));
        if(choices.length>1)throw new Error('找到多个备份，请填写 Gist ID。');
        if(choices[0]){conf.id=choices[0].id;break;}
        if(item.length<100)break;
        if(i===30)throw new Error('请手动指定 Gist ID。');
      }
    }
    let etag;
    if(conf.id){
      if(!/^[a-f0-9]{10,64}$/i.test(conf.id))throw new Error('请检查 Gist ID。');
      const result=await remote('/'+conf.id);
      const g=result.item;etag=result.etag;
      const file=g.files?.[NEW_FILE]||g.files?.[OLD_FILE];
      if(g.public!==false||!file)throw new Error('只接受包含 CIA 备考通存档的 Secret Gist。');
      let raw=file.content;
      if(file.truncated){
        const u=new URL(file.raw_url);
        if(u.origin!=='https://gist.githubusercontent.com'||!u.pathname.includes('/'+conf.id+'/'))throw new Error('无法验证云端文件。');
        const resp=await fetch(u.href,{cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
        if(!resp.ok)throw new Error('云端存档无法读取。');
        raw=await resp.text();
      }
      state=R.merge(state,R.read(JSON.parse(raw)));
      save(false);
    }
    const data={files:{[NEW_FILE]:{content:JSON.stringify({data:state})}}};
    if(!conf.id){data.public=false;data.description='CIA Study · Progress backup v3';}
    const result=await remote(conf.id?'/'+conf.id:'',conf.id?'PATCH':'POST',data,etag);
    if(conf.cancelled)return;
    conf.id=result.item.id;conf.last=Date.now();connection=conf;
    putLocal('cia-study-gist-id',conf.id);applyTheme();
    if($('#sync-status'))closePop();
    if(!modal.open&&!draft)render();
    say('两边的记录已合并');
  }catch(e){
    if(conf.cancelled)return;
    const msg=e instanceof TypeError||e.name==='AbortError'?'网络或浏览器限制，未能连接 GitHub。':e instanceof SyntaxError?'云端文件无法读取，请先检查存档。':e.message;
    status('未完成同步。'+msg);
  }finally{
    syncing=false;if(submit)submit.disabled=false;
    if(pendingSync)syncLater();
  }
}
