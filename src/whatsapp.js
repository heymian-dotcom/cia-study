// The URL contains only seven public training IDs and four-position permutations.
// No progress, notes, correct answers, phone numbers or identity parameters are sent.
const PACKET='cia-study-whatsapp-v1';
const INPUTS=PACKET+'-drafts';
let packetLanguage='',packetNow='',packetInput='',packetCursor=-1;
// Keep typed choices on this device when WhatsApp or the OS reloads the tab.
// Retain only validated answer letters. Neither drafts nor notes are in URLs.
function savedPackets(){
  let list=[];
  try{list=JSON.parse(L(INPUTS)||'[]');}catch{}
  return Array.isArray(list)?list.slice(0,12).filter(v=>v&&readSet(v.key)&&
    ['zh','en'].includes(v.lang)&&typeof v.value==='string'&&v.value.length<=25&&
    packetLetters(v.value)?.length<=ROUND):[];
}
function keepPacket(clear=false){
  if(!readSet(packetNow))return;
  const list=savedPackets().filter(v=>v.key!==packetNow);
  const a=packetLetters(packetInput);
  if(!clear)list.unshift({key:packetNow,lang:packetLanguage,value:a&&a.length<=ROUND?a.join(' '):''});
  putLocal(INPUTS,list.length?JSON.stringify(list.slice(0,12)):null);
}
const serializeSet=(ids,orders)=>ids.map((id,i)=>id+'.'+orders[i]).join('_');
function readSet(key){
  if(typeof key!=='string'||key.length>180)return null;
  const ids=[],orders=[],rows=key.split('_');
  if(rows.length!==ROUND)return null;
  for(const row of rows){
    const [id,o,...rest]=row.split('.');
    if(rest.length||!own(Q,id)||Q[id].form||!E.choiceOrder(o)||ids.includes(id))return null;
    ids.push(id);orders.push(o);
  }
  const k=ids.every(id=>Q[id].part===Q[ids[0]].part)?Q[ids[0]].part:0;
  return {ids,orders,k};
}
function newPacket(previous=[]){
  const ids=E.sessionSet(state,m,part,previous);
  const excluded=new Set([...ids,...previous,...(draft?.ids||[])]);
  // A past exam question can become due. Keep every mock item out of WhatsApp.
  for(let i=0;i<ids.length;i++)if(Q[ids[i]].form||draft?.ids.includes(ids[i])){
    const candidates=E.shuffle(P[Q[ids[i]].part].bank.filter(id=>!excluded.has(id)));
    if(candidates.length){
      ids[i]=candidates.find(id=>!m.seen[id])||candidates[0];excluded.add(ids[i]);
    }
  }
  return serializeSet(ids,ids.map(()=>E.shuffle([0,1,2,3]).join('')));
}
function findPacket(key){
  return Object.values(state.runs).find(r=>r.mode==='packet'&&r.finish&&serializeSet(r.ids,r.orders)===key);
}
function packetPage(params){
  const given=params.get('set'),cached=L(PACKET);
  let key=given!==null?given:(readSet(cached)&&!findPacket(cached)?cached:newPacket());
  const data=readSet(key);
  if(!data)return empty('info','这组题目的链接不完整','请复制整条链接，或打开本机的 WhatsApp 练习。',link('whatsapp','打开练习','btn primary'));
  const past=findPacket(key);
  if(past)return empty('check','这组 7 题已经批改','可以重看解析，或开始一组新题。',link('report?id='+past.id,'看本组小结','btn primary')+link('whatsapp','下一组 7 题','btn'));
  const resume=savedPackets().find(v=>v.key===key),requested=params.get('lang');
  if(packetNow!==key){
    packetNow=key;packetInput=resume?.value||'';packetCursor=-1;
    packetLanguage=resume?.lang||(state.settings.lang==='en'?'en':'zh');
  }
  if(['zh','en'].includes(requested))packetLanguage=requested;
  // Preserve the exercise on this device even after returning from another app.
  if(cached!==key)putLocal(PACKET,key);
  if(given===null)history.replaceState(null,'','#/whatsapp?set='+key+'&lang='+packetLanguage);
  const {ids,orders,k}=data,lang=packetLanguage;
  const web=['https:','http:'].includes(location.protocol);
  const here=location.href.split(/[?#]/)[0]+'#/whatsapp?set='+key+'&lang='+lang;
  const text=ids.map((id,i)=>{
    const q=Q[id];
    return [(i+1)+'. '+(lang==='en'?q.stemEn:q.stemZh),
      ...[...orders[i]].map((n,j)=>ABC[j]+'. '+q.options[n][lang])].join('\n');
  });
  const header='CIA · '+partLabel(k)+' · 7 题';
  const prompt=lang==='en'?'Note seven answers in order, e.g. ABCDBAC. Add ? after a guess. Paste them back into CIA Study to check.':'顺序记下 7 个答案，例如 ABCDBAC。没把握的答案后加 ?，回到备考通贴上批改。';
  const body=[header,...text,prompt,...(web?[here]:[])].join('\n\n');
  const shortLink='https://wa.me/?text='+encodeURIComponent(header+'\n'+prompt+'\n'+here);
  const fresh=ids.filter(id=>!m.seen[id]);
  if(fresh.length){for(const id of fresh)state.opened[id]=Date.now();save();refresh();}
  return `<div class="reading">${title('WhatsApp 7 题',partLabel(k)+' · 传给自己练习',link('home','返回今日','btn small'))}
    <section class="panel packet-card">
      ${panelHead('先看题，再回这里批改',group('packet-lang',{zh:'中文',en:'English'},lang,'seg compact','分享语言'))}
      <div class="actions">
        ${btn('copy',icon('copy',17)+'复制 7 题','','btn primary')}
        ${typeof navigator.share==='function'?btn('packet-send','分享全文'):''}
        ${web?outside(shortLink,icon('chat',17)+'只传链接','btn'):''}
      </div>
      <p class="muted">复制题目后，可贴到自己的 WhatsApp 对话。${web?'私人链接需要原有访问权限。':''}发送由你决定，内容不含答案或进度。程序不会读取对话。</p>
      <details><summary>查看 7 题全文</summary><textarea id="share-text" rows="12" aria-label="7 题全文" readonly>${esc(body)}</textarea></details>
    </section>
    <section class="panel packet-card block">
      ${panelHead('我的答案',pill('按 1 至 7 排列'))}
      <form data-form="packet" class="form-stack">
        <label for="packet-input">贴上或输入 7 个字母，没把握可在该字母后加 ?</label>
        <input id="packet-input" name="answers" maxlength="100" value="${esc(packetInput)}" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="例如 A B? C D B A C" aria-describedby="packet-status">
        <div class="packet-letters" role="group" aria-label="轻触题号可更改答案"></div>
        <div class="packet-keyboard" role="group" aria-label="按次序选答">
          ${[...ABC].map(s=>btn('packet-key',s,s,'btn')).join('')}
          ${btn('packet-key','?','?','btn','aria-label="切换上一答案的没把握标记"')}
          ${btn('packet-key','⌫','del','btn','aria-label="删除末尾的答案"')}
        </div>
        <span class="muted" role="status" id="packet-status"></span>
        <button class="btn primary" id="packet-submit" type="submit" disabled>批改 7 题</button>
      </form>
      <p class="muted">答错和估中的题目会加入复习。这组已经预览，成绩不计作初见，也不计算速度。</p>
      <div class="actions">${btn('packet-change','换一组 7 题','','text-btn')}${btn('share','只传一题','','text-btn')}</div>
    </section>
    <section class="panel packet-card block">
      ${panelHead('核对题目',pill('选项次序固定'))}
      ${text.map((v,i)=>`<details><summary>第 ${i+1} 题 · Part ${Q[ids[i]].part}</summary><div class="packet-stem">${esc(v)}</div></details>`).join('')}
    </section></div>`;
}
function packetLetters(value){
  const source=value.normalize('NFKC').toUpperCase().trim().replace(/^(?:我的答案|答案|ANSWERS?)\s*[:：]?\s*/,'').replace(/[\s,，、.。:：\-/()]+/g,'');
  const matches=[...source.matchAll(/([1-7]?)([A-D])(\??)/g)];
  if(matches.map(x=>x[0]).join('')!==source||matches.some((x,i)=>x[1]&&+x[1]!==i+1))return null;
  return matches.map(x=>x[2]+x[3]);
}
function showPacketInput(){
  const input=$('#packet-input');if(!input)return;
  packetInput=input.value;
  const letters=packetLetters(input.value);
  const valid=letters?.length===ROUND;
  const editing=packetCursor>=0&&!!letters?.[packetCursor];
  $('#packet-submit').disabled=!valid;
  $('#packet-status').textContent=!letters?'只接受 A 至 D、问号及顺序题号。':editing?'正在修改第 '+(packetCursor+1)+' 题。点选字母，或按 ? 切换标记。':
    valid?'已填好 7 题，按题号可修改。':'已填 '+letters.length+' / 7 题'+(letters.length>ROUND?'，请删去多余答案。':'。可直接按字母，按 ? 标记上一个答案。');
  $('.packet-letters').innerHTML=Array.from({length:ROUND},(_,i)=>{
    const s=letters?.[i]||'—',selected=editing?i===packetCursor:i===letters?.length;
    return btn('packet-index',`<small>${i+1}</small><b>${s}</b>`,i,s.includes('?')?'orange':letters?.[i]?'green':'',
      `aria-label="第 ${i+1} 题 ${s.replace('?',' 没把握')}" aria-pressed="${selected}" ${letters?.[i]?'':'disabled'}`);
  }).join('');
  for(const el of $$('.packet-keyboard button')){
    const key=el.dataset.arg;
    el.disabled=key==='del'?!packetInput:key==='?'?!letters?.length:!letters||letters.length>=ROUND&&!editing;
    if(key==='?')el.setAttribute('aria-pressed',String(!!letters?.[editing?packetCursor:letters.length-1]?.endsWith('?')));
  }
  keepPacket();
}
function packetKey(key){
  const input=$('#packet-input');if(!input)return;
  const a=packetLetters(input.value);
  if(key==='del'){
    input.value=a?a.slice(0,-1).join(' '):input.value.slice(0,-1);
  }else if(!a)return;
  else if(key==='?'&&a.length){
    const i=packetCursor<0?a.length-1:packetCursor;
    if(!a[i])return;
    a[i]=a[i].length===1?a[i]+'?':a[i][0];
    input.value=a.join(' ');
  }else if(/^[A-D]$/.test(key)){
    if(packetCursor>=0&&a[packetCursor])a[packetCursor]=key+(a[packetCursor].endsWith('?')?'?':'');
    else if(a.length<ROUND)a.push(key);
    input.value=a.join(' ');
  }
  packetCursor=-1;showPacketInput();
}
function gradePacket(){
  if(taken||timed(draft)||route().path!=='whatsapp')return;
  const key=route().params.get('set'),data=readSet(key);
  if(!data||key!==packetNow)return;
  const past=findPacket(key);
  if(past)return go('report?id='+past.id,true);
  const letters=packetLetters($('#packet-input').value);
  if(letters?.length!==ROUND){showPacketInput();return;}
  const {ids,orders,k}=data;
  const r=E.makeRun(ids,k,'packet',{lang:packetLanguage});
  r.orders=orders;r.finish=r.start;r.at.fill(r.start);r.seen.fill(true);
  letters.forEach((letter,i)=>{
    r.visited[i]=true;r.answers[i]=+orders[i][ABC.indexOf(letter[0])];
    if(letter.endsWith('?'))r.guesses[i]=true;
  });
  state.runs[r.id]=r;save();
  if(L(PACKET)===key)putLocal(PACKET,null);
  keepPacket(true);packetCursor=-1;
  packetInput='';go('report?id='+r.id,true);
}
function changePacket(){
  const previous=readSet(packetNow)?.ids||[];
  go('whatsapp?set='+newPacket(previous)+'&lang='+packetLanguage,true);
}
async function sendPacket(){
  const content=$('#share-text')?.value;
  if(!content||typeof navigator.share!=='function')return;
  try{await navigator.share({text:content});}
  catch(e){if(e.name!=='AbortError')say('分享未能完成，请用「复制 7 题」再贴到 WhatsApp。');}
}

function packetReport(id){
  const r=own(state.runs,id)&&state.runs[id];
  if(!r?.finish||r.mode!=='packet'||r.ids.some(k=>Q[k].form))return;
  const result=E.report(r),lang=r.lang==='en'?'en':'zh';
  const lines=['CIA · 7 题检讨　'+result.all.ok+'/'+r.ids.length];
  for(const [i,k] of r.ids.entries()){
    const q=Q[k],order=r.orders[i],guess=r.guesses[i]?'（没把握）':'',pick=r.answers[i];
    const ok=pick===q.answer,ans=q.options[q.answer][lang];
    const line=[(i+1)+'. '+(lang==='en'?q.stemEn:q.stemZh),
      '所选 '+optionLetter(r,i,pick)+guess+' · 答案 '+optionLetter(r,i,q.answer)+'　'+ans,
      E.itemLabel(q.explanationZh,order)];
    if(!ok&&picked(pick))line.push('注意　'+E.cleanWhy(q.whyWrongZh[pick],pick,order));
    lines.push(line.join('\n'));
  }
  pop('复制本组解析',`<p>包含本组得分、你的选择和正确答案。只供自己检讨，不含私人笔记。请与未批改的题目分开保存。</p>
    <textarea aria-label="本组检讨内容" readonly id="question-text" rows="12">${esc(lines.join('\n\n'))}</textarea>
    <div class="actions">${btn('copy','复制解析','','btn primary')}${btn('close','返回')}</div>`);
}
