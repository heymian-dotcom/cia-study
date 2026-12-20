// The URL contains only seven public training IDs and four-position permutations.
// No progress, notes, correct answers, phone numbers or identity parameters are sent.
const PACKET='cia-study-whatsapp-v1';
let packetLanguage='',packetNow='',packetInput='';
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
  if(packetNow!==key){
    packetNow=key;packetInput='';packetLanguage=params.get('lang')==='en'?'en':params.get('lang')==='zh'?'zh':state.settings.lang==='en'?'en':'zh';
  }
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
  const prompt='顺序记下 7 个答案，例如 ABCDBAC。没把握的答案后加 ?，回到备考通贴上批改。';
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
        <div class="packet-letters" aria-hidden="true"></div>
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
  const source=value.normalize('NFKC').toUpperCase().replace(/[\s,，、.。:：\-/()]+/g,'');
  const matches=[...source.matchAll(/([1-7]?)([A-D])(\??)/g)];
  if(matches.map(x=>x[0]).join('')!==source||matches.some((x,i)=>x[1]&&+x[1]!==i+1))return null;
  return matches.map(x=>x[2]+x[3]);
}
function showPacketInput(){
  const input=$('#packet-input');if(!input)return;
  packetInput=input.value;
  const letters=packetLetters(input.value);
  const valid=letters?.length===ROUND;
  $('#packet-submit').disabled=!valid;
  $('#packet-status').textContent=!letters?'只接受 A 至 D、问号及顺序题号。':valid?'已填好 7 题，确认次序后即可批改。':'已填 '+letters.length+' / 7 题'+(letters.length>ROUND?'，请删去多余答案。':'');
  $('.packet-letters').innerHTML=Array.from({length:ROUND},(_,i)=>{
    const s=letters?.[i]||'—';
    return `<div class="${s.includes('?')?'orange':letters?.[i]?'green':''}"><small>${i+1}</small><b>${s}</b></div>`;
  }).join('');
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
