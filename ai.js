// OpenAI and Claude, called straight from the browser with the learner's own key.
// The key and the choices stay in one store on this device. They are never part of
// C.state, so no backup, Gist or export can hold them. Nothing is sent before the
// learner connects a key and asks for something.
(function(root){
  'use strict';
  const key='cia_ai_v1';
  const houses={
    openai:{name:'OpenAI',base:'https://api.openai.com/v1/',keys:'https://platform.openai.com/api-keys',
      quick:['gpt-6.2-sol','gpt-6.1-sol','gpt-6-sol','gpt-5.6-sol','gpt-5.5'],
      deep:['gpt-6.3-astra','gpt-6.2-astra','gpt-6-astra','gpt-6.2-sol','gpt-6.1-sol','gpt-6-sol','gpt-5.6-sol','gpt-5.5']},
    claude:{name:'Claude',base:'https://api.anthropic.com/v1/',keys:'https://platform.claude.com/settings/keys',
      quick:['claude-opus-5-6','claude-opus-5-5','claude-opus-5'],deep:['claude-opus-5-6','claude-opus-5-5','claude-opus-5']}
  };
  const names=Object.keys(houses);
  const HEAR='gpt-transcribe',VOICE='gpt-audio-1.5';

  // ---------- The store on this device ----------
  function load(){
    let v;
    try{v=JSON.parse(root.localStorage.getItem(key));}catch{}
    const out={first:names.includes(v?.first)?v.first:'openai',ask:[0,3,99].includes(v?.ask)?v.ask:3,voice:v?.voice==='zh'?'zh':'yue'};
    for(const h of names){
      const c=v?.[h];
      if(c&&clean(c.key))out[h]={key:c.key,models:Array.isArray(c.models)?c.models.filter(m=>typeof m==='string'):[],
        route:c.route==='chat'?'chat':'',at:Number(c.at)||0};
    }
    return out;
  }
  const clean=s=>typeof s==='string'&&/^[\x21-\x7e]{20,400}$/.test(s.trim())?s.trim():'';
  let cfg=load();
  function save(){
    try{root.localStorage.setItem(key,JSON.stringify(cfg));return true;}catch{return false;}
  }
  root.addEventListener?.('storage',e=>{if(e.key===key||e.key===null)cfg=load();});
  const has=h=>!!cfg[h]?.key;
  const on=()=>names.some(has);
  const first=()=>has(cfg.first)?cfg.first:names.find(has);
  const other=h=>names.find(n=>n!==h&&has(n));
  const mask=h=>has(h)?cfg[h].key.slice(0,3)+'…'+cfg[h].key.slice(-4):'';
  function set(changes){
    for(const k of ['first','ask','voice'])if(k in changes)cfg[k]=changes[k];
    save();cfg=load();
  }
  function remove(h){delete cfg[h];save();}

  // ---------- Errors a learner can act on ----------
  const texts={
    key:h=>`${h} 不接受这条密钥。请核对有没有贴漏，或在 ${h} 后台重新建立一条。`,
    scope:h=>`这条密钥的权限不够。请在 ${h} 后台把权限改为 All，或允许模型请求。`,
    credit:h=>`${h} 的额度已用完，或已到你设定的上限。请到 ${h} 后台查看。`,
    busy:h=>`${h} 现在太忙，请稍后再试。`,
    model:h=>`这条密钥用不到所需的模型。请在 ${h} 后台核对项目可用的模型。`,
    refused:()=>'这一次 AI 没有作答。请换个说法，或直接看本站解析。',
    long:()=>'回答没有写完，请再试一次。',
    offline:()=>'现在没有网络。AI 功能要联网，其他功能照常可用。',
    network:h=>`连不上 ${h}。请检查网络后再试。`,
    broken:()=>'AI 的回答格式不完整，请再试一次。',
    stopped:()=>'已停止。',
    sound:()=>'听不到内容，请靠近麦克风再说一次。',
    region:h=>`${h} 不支持现在的地区或网络。`,
    verify:h=>`${h} 要求先核实账户身份，才能使用这个模型。请到 ${h} 后台的 Organization 设置里完成。`,
    bad:h=>`${h} 没有接受这次请求，请稍后再试。`
  };
  class AIError extends Error{
    constructor(kind,house,detail=''){
      super((texts[kind]||texts.busy)(houses[house]?.name||'AI'));
      this.kind=kind;this.house=house;this.detail=String(detail).slice(0,300);
    }
  }
  // Decide by code and type first. A message is only the last resort.
  function reason(status,body){
    const e=body?.error&&typeof body.error==='object'?body.error:{message:typeof body?.error==='string'?body.error:body?.message};
    const code=[e.code,e.type,e.details?.error_code].filter(Boolean).join(' '),text=String(e.message||'');
    if(/insufficient_quota|credit_balance|spend_limit|usage_limit|billing/.test(code)||status===402||
      /credit balance|usage limits|exceeded your current quota/i.test(text))return ['credit',text];
    if(status===401)return [/missing scopes|insufficient permissions/i.test(text)?'scope':'key',text];
    if(status===403)return [/country|region|territory/i.test(text)?'region':'scope',text];
    if(status===404||/model_not_found/.test(code))return ['model',text];
    if(status===400&&/must be verified|verify organization/i.test(text))return ['verify',text];
    if(status===429||status>=500||/overloaded|slow_down|rate_limit|server_error|api_error|timeout/.test(code))return ['busy',text];
    return ['bad',text];
  }

  // ---------- Requests ----------
  const wait=(ms,signal)=>new Promise((done,fail)=>{
    const t=setTimeout(done,ms);
    signal?.addEventListener('abort',()=>{clearTimeout(t);fail(new AIError('stopped'));},{once:true});
  });
  const headers=h=>h==='openai'?{Authorization:'Bearer '+cfg.openai.key}:{
    'x-api-key':cfg.claude.key,'anthropic-version':'2026-10-21','anthropic-dangerous-direct-browser-access':'true'};
  // One request. It stops when nothing arrives for three minutes.
  async function send(h,path,{body,form,signal,more={},read,idle=180000}={}){
    if(root.navigator?.onLine===false)throw new AIError('offline',h);
    if(signal?.aborted)throw new AIError('stopped',h);
    const control=new AbortController(),stop=()=>control.abort();
    let timer,late=false;
    const alive=()=>{clearTimeout(timer);timer=setTimeout(()=>{late=true;stop();},idle);};
    signal?.addEventListener('abort',stop,{once:true});
    alive();
    try{
      const res=await fetch(houses[h].base+path,{method:body||form?'POST':'GET',signal:control.signal,
        cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',
        headers:{...headers(h),...(body?{'Content-Type':'application/json'}:{}),...more},
        body:form||(body?JSON.stringify(body):undefined)});
      if(!res.ok){
        let data;
        try{data=await res.json();}catch{}
        const [kind,text]=reason(res.status,data);
        const error=new AIError(kind,h,text);
        error.after=Math.min(20,Number(res.headers.get('retry-after'))||0);
        error.status=res.status;
        throw error;
      }
      return await read(res,alive);
    }catch(e){
      if(e instanceof AIError)throw e;
      if(signal?.aborted)throw new AIError('stopped',h);
      throw new AIError(late?'busy':'network',h,e?.message);
    }finally{
      clearTimeout(timer);signal?.removeEventListener('abort',stop);
    }
  }
  const json=res=>res.json();
  // Server-sent events: the JSON names its own type, so only data lines matter.
  async function events(res,alive,each){
    const reader=res.body.getReader(),decoder=new TextDecoder();
    let buffer='';
    const flush=block=>{
      const data=block.split(/\r?\n/).filter(l=>l.startsWith('data:')).map(l=>l.slice(5).trim()).join('\n');
      if(!data||data==='[DONE]')return;
      let e;
      try{e=JSON.parse(data);}catch{return;}
      each(e);
    };
    for(;;){
      const {done,value}=await reader.read();
      alive();
      buffer+=done?decoder.decode():decoder.decode(value,{stream:true});
      const blocks=buffer.split(/\r?\n\r?\n/);
      buffer=blocks.pop();
      blocks.forEach(flush);
      if(done){flush(buffer);return;}
    }
  }

  const failed=(h,e)=>{const [kind,text]=reason(0,{error:e});return new AIError(kind,h,text);};
  const api={
    // The Responses API. "store" is off, so OpenAI keeps no conversation.
    openai(o,model,stream){
      const body={model,instructions:o.system,input:o.turns.map(t=>({role:t.role,content:t.text})),store:false,
        reasoning:{effort:o.effort},max_output_tokens:o.max||25000,
        text:{verbosity:'low',...(o.schema?{format:{type:'json_schema',name:o.name||'answer',schema:o.schema,strict:true}}:{})},
        ...(stream?{stream:true}:{})};
      const finish=r=>{
        const parts=(r.output||[]).filter(i=>i.type==='message').flatMap(i=>i.content||[]);
        if(r.status==='failed')throw failed('openai',r.error||{});
        if(parts.some(p=>p.type==='refusal'))throw new AIError('refused','openai');
        if(r.status==='incomplete')throw new AIError(r.incomplete_details?.reason==='content_filter'?'refused':'long','openai');
        return parts.filter(p=>p.type==='output_text').map(p=>p.text).join('');
      };
      return send('openai','responses',{body,signal:o.signal,async read(res,alive){
        if(!stream)return finish(await res.json());
        let text='',end;
        await events(res,alive,e=>{
          if(e.type==='response.output_text.delta'){text+=e.delta;o.onText?.(text);}
          else if(['response.completed','response.incomplete','response.failed'].includes(e.type))end=e.response;
          else if(e.type==='error')throw failed('openai',e.error||e);
        });
        if(!end)throw new AIError('network','openai');
        return finish(end)||text;
      }});
    },
    // The older route, used only where the browser cannot reach the one above.
    chat(o,model,stream){
      const body={model,messages:[{role:'system',content:o.system},...o.turns.map(t=>({role:t.role,content:t.text}))],store:false,
        reasoning_effort:o.effort,max_completion_tokens:o.max||25000,verbosity:'low',
        ...(o.schema?{response_format:{type:'json_schema',json_schema:{name:o.name||'answer',schema:o.schema,strict:true}}}:{}),
        ...(stream?{stream:true}:{})};
      const finish=(text,why,refusal)=>{
        if(refusal||why==='content_filter')throw new AIError('refused','openai');
        if(why==='length')throw new AIError('long','openai');
        return text;
      };
      return send('openai','chat/completions',{body,signal:o.signal,async read(res,alive){
        if(!stream){
          const c=(await res.json()).choices?.[0]||{};
          return finish(c.message?.content||'',c.finish_reason,c.message?.refusal);
        }
        let text='',why='',refusal='';
        await events(res,alive,e=>{
          if(e.error)throw failed('openai',e.error);
          const c=e.choices?.[0];
          if(c?.delta?.content){text+=c.delta.content;o.onText?.(text);}
          if(c?.delta?.refusal)refusal+=c.delta.refusal;
          if(c?.finish_reason)why=c.finish_reason;
        });
        if(!why)throw new AIError('network','openai');
        return finish(text,why,refusal);
      }});
    },
    // Thinking stays hidden and is not kept: only the visible text goes back later.
    claude(o,model){
      const body={model,max_tokens:o.max||16000,stream:true,system:o.system,fallbacks:'default',
        output_config:{effort:o.effort,...(o.schema?{format:{type:'json_schema',schema:o.schema}}:{})},
        messages:o.turns.map(t=>({role:t.role,content:t.text}))};
      return send('claude','messages',{body,signal:o.signal,more:{'anthropic-beta':'server-side-fallback-2026-07-01'},async read(res,alive){
        const blocks=[];
        let why='';
        const text=()=>blocks.filter(s=>s!==undefined).join('');
        await events(res,alive,e=>{
          if(e.type==='error')throw failed('claude',e.error||{});
          if(e.type==='content_block_start'&&e.content_block?.type==='text')blocks[e.index]=e.content_block.text||'';
          if(e.type==='content_block_delta'&&e.delta?.type==='text_delta'){
            blocks[e.index]=(blocks[e.index]||'')+e.delta.text;o.onText?.(text());
          }
          if(e.type==='message_delta'&&e.delta?.stop_reason)why=e.delta.stop_reason;
        });
        if(why==='refusal')throw new AIError('refused','claude');
        if(why==='schema_enforcement_failed')throw new AIError('broken','claude');
        if(['max_tokens','model_context_window_exceeded'].includes(why))throw new AIError('long','claude');
        if(!why)throw new AIError('network','claude');
        return text();
      }});
    }
  };
  const lost=new Set();
  function models(h,level){
    const known=cfg[h]?.models||[],list=houses[h][level].filter(m=>!lost.has(m)&&(!known.length||known.includes(m)));
    return list.length?list:houses[h][level].slice(0,1);
  }
  // Ask once. turns: [{role:'user'|'assistant', text}]. With a schema the result
  // is parsed into "data" and has passed "check", which throws or returns false.
  async function ask({by,level='quick',schema,check,onText,...o}){
    const h=by&&has(by)?by:first();
    if(!h)throw new AIError('key','openai');
    o.effort||=level==='deep'?'high':'medium';
    let stream=true,busy=0,broken=0,plain=false;
    for(;;){
      const model=models(h,level)[0],call=h==='claude'?api.claude:cfg.openai.route==='chat'?api.chat:api.openai;
      try{
        const text=(await call({...o,schema,onText},model,stream)).trim();
        if(!text)throw new AIError('broken',h);
        if(!schema)return {text,by:h,model};
        let data;
        try{data=JSON.parse(text);}catch{throw new AIError('broken',h,text);}
        if(check&&check(data)===false)throw new AIError('broken',h,text);
        return {text,data,by:h,model};
      }catch(e){
        if(!(e instanceof AIError))throw e;
        if(e.kind==='model'&&models(h,level).length>1){lost.add(model);continue;}
        if(e.kind==='verify'&&stream&&h==='openai'){stream=false;continue;}
        if(e.kind==='busy'&&!busy++){await wait(1000*(e.after||2),o.signal);continue;}
        if(e.kind==='broken'&&!broken++)continue;
        if(e.kind==='bad'&&!plain&&o.effort!=='medium'){plain=true;o.effort='medium';continue;}
        throw e;
      }
    }
  }

  // ---------- Connect a key ----------
  async function connect(h,value,signal){
    const secret=clean(value);
    if(!secret)throw new AIError('key',h);
    const before=cfg[h],kept=JSON.stringify(cfg);
    cfg[h]={key:secret,models:[],route:'',at:0};
    try{
      const list=await send(h,h==='claude'?'models?limit=1000':'models',{signal,read:json,idle:30000});
      cfg[h].models=(list.data||[]).map(m=>m.id).filter(id=>houses[h].quick.includes(id)||houses[h].deep.includes(id)||[HEAR,VOICE].includes(id));
      if(!cfg[h].models.some(id=>houses[h].quick.includes(id)))throw new AIError('model',h);
      const hello={by:h,system:'Reply with the single word OK.',turns:[{role:'user',text:'Hello'}],effort:'low',signal};
      try{await ask(hello);}
      catch(e){
        // The key works for the list, so a refusal by the browser is the route.
        if(h!=='openai'||e.kind!=='network')throw e;
        cfg.openai.route='chat';
        await ask(hello);
      }
      cfg[h].at=Date.now();
      if(!has(cfg.first))cfg.first=h;
      if(!save()){cfg=JSON.parse(kept);throw new Error('这部设备的储存空间不足，未能保存密钥。');}
      return cfg[h].models;
    }catch(e){
      if(before)cfg[h]=before;else delete cfg[h];
      throw e;
    }
  }

  // ---------- Sound ----------
  // A WAV file from one channel of samples.
  function wav(samples,rate){
    const out=new DataView(new ArrayBuffer(44+samples.length*2)),put=(at,s)=>{for(let i=0;i<s.length;i++)out.setUint8(at+i,s.charCodeAt(i));};
    put(0,'RIFF');out.setUint32(4,36+samples.length*2,true);put(8,'WAVEfmt ');
    out.setUint32(16,16,true);out.setUint16(20,1,true);out.setUint16(22,1,true);
    out.setUint32(24,rate,true);out.setUint32(28,rate*2,true);out.setUint16(32,2,true);out.setUint16(34,16,true);
    put(36,'data');out.setUint32(40,samples.length*2,true);
    for(let i=0;i<samples.length;i++)out.setInt16(44+i*2,samples[i],true);
    return new Blob([out.buffer],{type:'audio/wav'});
  }
  // Read a WAV reply. A streamed header may give no true length, so use the bytes.
  function samples(buffer){
    const v=new DataView(buffer),tag=at=>String.fromCharCode(v.getUint8(at),v.getUint8(at+1),v.getUint8(at+2),v.getUint8(at+3));
    if(buffer.byteLength<44||tag(0)!=='RIFF')throw new AIError('broken','openai');
    let at=12,rate=24000,channels=1;
    while(at+8<=buffer.byteLength){
      const name=tag(at),size=v.getUint32(at+4,true);
      if(name==='fmt '){channels=v.getUint16(at+10,true)||1;rate=v.getUint32(at+12,true)||24000;}
      if(name==='data'){
        const bytes=Math.min(size,buffer.byteLength-at-8),n=Math.floor(bytes/2/channels),out=new Int16Array(n);
        for(let i=0;i<n;i++)out[i]=v.getInt16(at+8+i*2*channels,true);
        return {data:out,rate};
      }
      at+=8+size+(size%2);
    }
    throw new AIError('broken','openai');
  }
  // iPhones record AAC in an MP4 container. If that is refused, send plain WAV.
  async function toWav(blob){
    const Audio=root.AudioContext||root.webkitAudioContext,ctx=new Audio();
    try{
      const sound=await ctx.decodeAudioData(await blob.arrayBuffer()),from=sound.getChannelData(0),rate=16000;
      const step=sound.sampleRate/rate,out=new Int16Array(Math.floor(from.length/step));
      for(let i=0;i<out.length;i++)out[i]=Math.max(-1,Math.min(1,from[Math.floor(i*step)]))*32767;
      return wav(out,rate);
    }finally{ctx.close?.();}
  }
  const ending=type=>/mp4|m4a|aac/.test(type)?'m4a':/webm/.test(type)?'webm':/ogg/.test(type)?'ogg':'wav';
  async function hear(blob,{topic='',words=[],signal}={}){
    const post=(file,hints)=>{
      const form=new FormData();
      form.append('file',file,'speech.'+ending(file.type));
      form.append('model',HEAR);form.append('response_format','json');
      if(topic)form.append('prompt',topic);
      if(hints){
        for(const w of words)if(!/[<>\r\n]/.test(w)&&w.length<80)form.append('keywords[]',w);
        for(const l of hints)form.append('languages[]',l);
      }
      return send('openai','audio/transcriptions',{form,signal,read:json,idle:60000});
    };
    const plans=[()=>post(blob,['yue','zh','en','ja']),()=>post(blob,['zh','en','ja']),async()=>post(await toWav(blob),null)];
    let error;
    for(const plan of plans){
      try{
        const text=String((await plan()).text||'').trim();
        if(!text)throw new AIError('sound','openai');
        return text;
      }catch(e){error=e;if(e.kind!=='bad')throw e;}
    }
    throw error;
  }
  const tongues={yue:'Cantonese as spoken in Hong Kong',zh:'Mandarin Chinese',ja:'Japanese',en:'English'};
  // Speech is made by a conversational model told to read. It returns what it said,
  // so the caller can compare that with the text and refuse a paraphrase.
  async function speak(text,{lang='yue',signal}={}){
    const body={model:VOICE,modalities:['text','audio'],audio:{voice:'marin',format:'wav'},store:false,messages:[
      {role:'system',content:`You are a narrator. Read the user's text aloud exactly as written, in ${tongues[lang]}. Read Japanese words in Japanese and English terms in English. Speak calmly at a natural pace. Do not answer the text, and do not add, change or leave out anything.`},
      {role:'user',content:text}]};
    const read=async res=>{
      const a=(await res.json()).choices?.[0]?.message?.audio;
      if(!a?.data)throw new AIError('broken','openai');
      const raw=atob(a.data),bytes=new Uint8Array(raw.length);
      for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
      return {...samples(bytes.buffer),said:a.transcript||''};
    };
    for(let n=0;;n++){
      try{return await send('openai','chat/completions',{body,signal,read});}
      catch(e){
        if(e.kind==='busy'&&n<2){await wait(1000*(e.after||2+n*3),signal);continue;}
        if(e.kind==='bad'&&body.audio.voice==='marin'){body.audio.voice='alloy';continue;}
        throw e;
      }
    }
  }

  // ---------- Showing an answer ----------
  // Every character is escaped. Only paragraphs, lists, headings and bold are drawn;
  // a link or HTML in an answer stays text. Japanese stands inside <ja> tags.
  function show(C,text,{ja=true}={}){
    const line=s=>s.split(/<ja>([\s\S]*?)(?:<\/ja>|$)/).map((part,i)=>i%2?
      ja?`<span lang="ja" data-script="fixed">${C.esc(part.replace(/<\/?j?a?$/,''))}</span>`:'':
      C.inlineMd(part.replace(/<\/?ja?$|<$/,'').replaceAll('</ja>',''))).join('');
    const out=[];
    let list='';
    const close=()=>{if(list){out.push(`</${list}>`);list='';}};
    for(const raw of String(text).replace(/\r/g,'').split('\n')){
      const s=raw.trim();
      if(!s||/^(-{3,}|\*{3,}|```.*)$/.test(s)){close();continue;}
      const item=/^(?:[-*•]|(\d{1,2})[.)、])\s+(.*)$/.exec(s);
      if(item){
        const kind=item[1]?'ol':'ul';
        if(list!==kind){close();list=kind;out.push(kind==='ol'&&item[1]!=='1'?`<ol start="${+item[1]}">`:`<${kind}>`);}
        out.push(`<li>${line(item[2])}</li>`);continue;
      }
      close();
      const head=/^#{1,6}\s+(.*)$/.exec(s);
      out.push(head?`<p><strong>${line(head[1].replaceAll('**',''))}</strong></p>`:`<p>${line(s.replace(/^>\s?/,''))}</p>`);
    }
    close();
    return out.join('');
  }

  const StudyAI={houses,on,has,first,other,mask,set,remove,connect,ask,hear,speak,show,wav,samples,AIError,
    prefs:()=>({first:cfg.first,ask:cfg.ask,voice:cfg.voice}),sound:()=>has('openai'),reload(){cfg=load();lost.clear();},key};
  if(typeof module!=='undefined')module.exports=StudyAI;
  root.StudyAI=StudyAI;
})(typeof window==='undefined'?globalThis:window);
