// OpenAI and Claude, called straight from the browser with the learner's own key.
// The choices stay in one store on this device, and the keys in lock.js, encrypted.
// They are never part of C.state, so no backup, Gist or export can hold them. Nothing
// is sent before the learner has logged in, connected a key and asked for something.
(function(root){
  'use strict';
  const key='cia_ai_v1',L=root.StudyLock||require('./lock.js');
  const houses={
    openai:{name:'OpenAI',base:'https://api.openai.com/v1/',keys:'https://platform.openai.com/api-keys',
      // The owner wants the strongest model for everything, at full effort and speed.
      quick:['gpt-6.3-astra','gpt-6.2-astra','gpt-6-astra','gpt-6.2-sol','gpt-6.1-sol','gpt-6-sol','gpt-5.6-sol','gpt-5.5'],
      deep:['gpt-6.3-astra','gpt-6.2-astra','gpt-6-astra','gpt-6.2-sol','gpt-6.1-sol','gpt-6-sol','gpt-5.6-sol','gpt-5.5']},
    claude:{name:'Claude',base:'https://api.anthropic.com/v1/',keys:'https://platform.claude.com/settings/keys',
      quick:['claude-opus-5-6','claude-opus-5-5','claude-opus-5'],deep:['claude-opus-5-6','claude-opus-5-5','claude-opus-5']}
  };
  const names=Object.keys(houses);
  const HEAR='gpt-transcribe',VOICE='gpt-audio-1.5';

  // ---------- The store on this device ----------
  const stored=()=>{try{return JSON.parse(root.localStorage.getItem(key));}catch{return null;}};
  function tidy(v){
    const out={};
    for(const h of names){
      const c=v?.[h];
      if(c&&clean(c.key))out[h]={key:c.key,models:Array.isArray(c.models)?c.models.filter(m=>typeof m==='string'):[],
        route:c.route==='chat'?'chat':'',at:Number(c.at)||0};
    }
    return out;
  }
  // Keys in plain text from before there was a login. They cannot be used, only locked up.
  const bare=()=>tidy(stored());
  function load(){
    const v=stored();
    // Keep automatic checks for existing installations. New ones start with focused checks.
    const review=v?.review==='all'||(!v?.review&&names.includes(v?.first))?'all':'focus';
    return {review,first:names.includes(v?.first)?v.first:'openai',ask:[0,3,99].includes(v?.ask)?v.ask:3,voice:v?.voice==='zh'?'zh':'yue',...tidy(L.keys())};
  }
  const clean=s=>typeof s==='string'&&/^[\x21-\x7e]{20,400}$/.test(s.trim())?s.trim():'';
  let cfg=load();
  function save(){
    const {first,ask,voice,review}=cfg;
    try{root.localStorage.setItem(key,JSON.stringify({first,ask,voice,review,...bare()}));return true;}catch{return false;}
  }
  root.addEventListener?.('storage',e=>{if(e.key===key||e.key===null){cfg=load();sweep().catch(()=>{});}});
  const has=h=>!!cfg[h]?.key;
  // A key under test stands beside the saved ones until it has worked.
  const trial={};
  const use=h=>trial[h]||cfg[h];
  const on=()=>{L.check();return names.some(has);};
  const first=()=>has(cfg.first)?cfg.first:names.find(has);
  const other=h=>names.find(n=>n!==h&&has(n));
  const mask=h=>has(h)?cfg[h].key.slice(0,3)+'…'+cfg[h].key.slice(-4):'';
  function set(changes){
    for(const k of ['first','ask','voice','review'])if(k in changes)cfg[k]=changes[k];
    save();cfg=load();
  }
  async function remove(h){
    await L.change(k=>{delete k[h];});
    cfg=load();
  }
  // Once the keys are in the lock, no plain copy stays behind.
  function strip(){
    const {first,ask,voice,review}=load();
    try{root.localStorage.setItem(key,JSON.stringify({first,ask,voice,review}));}catch{try{root.localStorage.removeItem(key);}catch{}}
    cfg=load();lost.clear();
  }
  // A tab that still runs the earlier version may have stored a key in plain text. The
  // later one of two counts.
  async function sweep(){
    const old=bare();
    if(!Object.keys(old).length||L.state()!=='open')return;
    await L.change(k=>{for(const h in old)if(!k[h]||old[h].at>k[h].at)k[h]=old[h];});
    strip();
  }
  const lock={state:L.state,info:L.info,make:L.make,fits:L.fits,shut:L.shut,setMinutes:L.setMinutes,watch:L.watch,MINUTES:L.MINUTES,SHORTEST:L.SHORTEST,
    waiting:()=>Object.keys(bare()),
    async finish(draft){await L.finish(draft,bare());strip();},
    async plain(password){await L.plain(password,bare());strip();},
    async open(password){await L.open(password);await sweep();strip();},touch:L.touch,mobile:L.mobile,
    async join(code,password){await L.join(code,password);await sweep();strip();},
    // The token of the progress sync travels inside the encrypted part.
    async code(token){
      if((L.keys().sync?.token||'')!==token)await L.change(k=>{if(token)k.sync={token};else delete k.sync;});
      return L.code();
    },
    token:()=>L.keys().sync?.token||'',
    drop(){L.drop();strip();}};
  L.watch(()=>{cfg=load();lost.clear();});

  // ---------- Errors a learner can act on ----------
  const texts={
    exam:()=>['模考进行中，AI 已停用。交卷后再用。','AI is off while a paper is running.'],
    locked:()=>['AI 老师已上锁。请到“教材 → AI 老师”登录后再试。','The AI tutor is locked. Log in under Lessons, AI tutor, and try again.'],
    setup:()=>['请先到“教材 → AI 老师”设定登录，然后再试。','Set up the login under Lessons, AI tutor, first.'],
    key:h=>[`${h} 不接受这条密钥。请核对有没有贴漏，或在 ${h} 后台重新建立一条。`,`${h} does not accept this key. Check that it is complete, or create a new one.`],
    scope:h=>[`这条密钥的权限不够。请在 ${h} 后台把权限改为 All，或允许模型请求。`,`This key lacks permission. Set it to All, or allow model requests, in the ${h} console.`],
    credit:h=>[`${h} 的额度已用完，或已到你设定的上限。请到 ${h} 后台查看。`,`The ${h} credit is used up or your limit is reached. Please check the ${h} console.`],
    busy:h=>[`${h} 现在太忙，请稍后再试。`,`${h} is busy. Please try again shortly.`],
    model:h=>[`这条密钥用不到所需的模型。请在 ${h} 后台核对项目可用的模型。`,`This key cannot use the model it needs. Check the models allowed for the project in the ${h} console.`],
    refused:()=>['这一次 AI 没有作答。请换个说法，或直接看本站解析。','The AI gave no answer this time. Try other words, or read the rationale.'],
    long:()=>['回答没有写完，请再试一次。','The answer was cut off. Please try again.'],
    offline:()=>['现在没有网络。AI 功能要联网，其他功能照常可用。','You are offline. The AI needs a connection. Everything else works.'],
    network:h=>[`连不上 ${h}。请检查网络后再试。`,`${h} cannot be reached. Check the connection and try again.`],
    hidden:h=>[`${h} 拒绝了这次请求，但浏览器看不到原因。最常见是额度用完、到了你设的上限，或密钥没有模型权限。请到 ${h} 后台查看。`,`${h} refused the request, and the browser cannot see why. Usually the credit or your limit is used up, or the key may not use the model. Please check the ${h} console.`],
    broken:()=>['AI 的回答格式不完整，请再试一次。','The answer was incomplete. Please try again.'],
    stopped:()=>['已停止。','Stopped.'],
    sound:()=>['听不到内容，请靠近麦克风再说一次。','Nothing was heard. Please move closer and speak again.'],
    region:h=>[`${h} 不支持现在的地区或网络。`,`${h} does not serve this region or network.`],
    verify:h=>[`${h} 要求先核实账户身份，才能使用这个模型。请到 ${h} 后台的 Organization 设置里完成。`,`${h} asks you to verify the organization before using this model. You can do this in its console.`],
    bad:h=>[`${h} 没有接受这次请求，请稍后再试。`,`${h} did not accept the request. Please try again later.`]
  };
  class AIError extends Error{
    constructor(kind,house,detail=''){
      super((texts[kind]||texts.busy)(houses[house]?.name||'AI')[root.CIA?.state?.settings.lang==='en'?1:0]);
      this.kind=kind;this.house=house;this.detail=String(detail).slice(0,300);
    }
  }
  // Why there is no key to use: locked, no login yet, or none connected.
  const closedBy=()=>({locked:'locked',new:'setup'})[L.state()]||'key';
  // Decide by code and type first. A message is only the last resort.
  function reason(status,body){
    const e=body?.error&&typeof body.error==='object'?body.error:{message:typeof body?.error==='string'?body.error:body?.message};
    const code=[e.code,e.type,e.details?.error_code].filter(Boolean).join(' '),text=String(e.message||'');
    if(/insufficient_quota|credit_balance|spend_limit|usage_limit|billing/.test(code)||status===402||
      /credit balance|usage limits|exceeded your current quota/i.test(text))return ['credit',text];
    if(status===401)return [/missing scopes|insufficient permissions/i.test(text)?'scope':'key',text];
    if(status!==401&&/must be verified|verify organization/i.test(text))return ['verify',text];
    if(status===403&&!/model_not_found/.test(code))return [/country|region|territory/i.test(text)?'region':'scope',text];
    if(status===404||/model_not_found/.test(code))return ['model',text];
    if(status===429||status>=500||/overloaded|slow_down|rate_limit|server_error|api_error|timeout/.test(code))return ['busy',text];
    return ['bad',text];
  }

  // ---------- Requests ----------
  const wait=(ms,signal)=>new Promise((done,fail)=>{
    const t=setTimeout(done,ms);
    signal?.addEventListener('abort',()=>{clearTimeout(t);fail(new AIError('stopped'));},{once:true});
  });
  // Set by the page: true while a paper is running in any tab. Every request and
  // every repeat passes here, and one that is under way is ended.
  let closed=()=>false;
  const headers=h=>h==='openai'?{Authorization:'Bearer '+use(h).key}:{
    'x-api-key':use(h).key,'anthropic-version':'2026-10-21','anthropic-dangerous-direct-browser-access':'true'};
  // One request. It stops when nothing arrives for three minutes.
  async function send(h,path,{body,form,signal,more={},read,idle=180000}={}){
    if(root.navigator?.onLine===false)throw new AIError('offline',h);
    if(signal?.aborted)throw new AIError('stopped',h);
    if(closed())throw new AIError('exam',h);
    L.check();
    if(!use(h))throw new AIError(closedBy(),h);
    L.touch();
    const control=new AbortController(),stop=()=>control.abort();
    let timer,late=false,reached=false,paper=false;
    const watch=setInterval(()=>{if(closed()){paper=true;stop();}},400);
    const alive=()=>{clearTimeout(timer);timer=setTimeout(()=>{late=true;stop();},idle);};
    signal?.addEventListener('abort',stop,{once:true});
    alive();
    try{
      const res=await fetch(houses[h].base+path,{method:body||form?'POST':'GET',signal:control.signal,
        cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',
        headers:{...headers(h),...(body?{'Content-Type':'application/json'}:{}),...more},
        body:form||(body?JSON.stringify(body):undefined)});
      reached=true;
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
      if(paper)throw new AIError('exam',h);
      const lost=new AIError(late?'busy':'network',h,e?.message);
      lost.unread=!late&&!reached;lost.late=late;
      throw lost;
    }finally{
      clearTimeout(timer);clearInterval(watch);signal?.removeEventListener('abort',stop);
    }
  }
  const json=res=>res.json();
  // OpenAI sends some refusals without the header a browser needs, and the page
  // then sees only a failed connection (checked on 22 December 2026 with a wrong
  // key). The model list is always readable, so it tells the two apart.
  async function explain(h,e,signal){
    if(!e.unread)return e;
    try{await send(h,'models',{signal,read:json,idle:20000});return new AIError('hidden',h,e.detail);}
    catch(x){return x.kind==='network'?e:x;}
  }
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
  // At full effort nothing may arrive for minutes while the model thinks.
  const LONG=600000;
  const api={
    // The Responses API. "store" is off, so OpenAI keeps no conversation.
    openai(o,model,stream){
      const body={model,instructions:o.system,input:o.turns.map(t=>({role:t.role,content:t.text})),store:false,
        reasoning:{effort:o.effort},max_output_tokens:o.max||25000,...(o.fast?{service_tier:'fast'}:{}),
        text:{verbosity:'low',...(o.schema?{format:{type:'json_schema',name:o.name||'answer',schema:o.schema,strict:true}}:{})},
        ...(stream?{stream:true}:{})};
      const finish=r=>{
        const parts=(r.output||[]).filter(i=>i.type==='message').flatMap(i=>i.content||[]);
        if(r.status==='failed')throw failed('openai',r.error||{});
        if(parts.some(p=>p.type==='refusal'))throw new AIError('refused','openai');
        if(r.status==='incomplete')throw new AIError(r.incomplete_details?.reason==='content_filter'?'refused':'long','openai');
        return parts.filter(p=>p.type==='output_text').map(p=>p.text).join('');
      };
      return send('openai','responses',{body,idle:LONG,signal:o.signal,async read(res,alive){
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
        reasoning_effort:o.effort==='max'?'xhigh':o.effort,max_completion_tokens:o.max||25000,...(o.fast?{service_tier:'fast'}:{}),verbosity:'low',
        ...(o.schema?{response_format:{type:'json_schema',json_schema:{name:o.name||'answer',schema:o.schema,strict:true}}}:{}),
        ...(stream?{stream:true}:{})};
      const finish=(text,why,refusal)=>{
        if(refusal||why==='content_filter')throw new AIError('refused','openai');
        if(why==='length')throw new AIError('long','openai');
        return text;
      };
      return send('openai','chat/completions',{body,idle:LONG,signal:o.signal,async read(res,alive){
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
      return send('claude','messages',{body,idle:LONG,signal:o.signal,more:{'anthropic-beta':'server-side-fallback-2026-07-01'},async read(res,alive){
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
    const known=use(h)?.models||[],list=houses[h][level].filter(m=>!lost.has(m)&&(!known.length||known.includes(m)));
    return list.length?list:houses[h][level].slice(0,1);
  }
  // Ask once. turns: [{role:'user'|'assistant', text}]. With a schema the result
  // is parsed into "data" and has passed "check", which throws or returns false.
  async function ask({by,level='quick',schema,check,onText,...o}){
    const h=by&&use(by)?by:first();
    if(!h)throw new AIError(closedBy(),'openai');
    if(!o.effort){
      Object.assign(o,{effort:'max',max:128000});
      if(h==='openai')o.fast=true;
    }
    let stream=true,busy=0,broken=0,plain=false;
    for(;;){
      const model=models(h,level)[0],call=h==='claude'?api.claude:use(h)?.route==='chat'?api.chat:api.openai;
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
        if(e.kind==='verify'&&stream&&h==='openai'&&e.status===400){stream=false;continue;}
        if(e.kind==='verify'&&models(h,level).length>1){lost.add(model);continue;}
        if(e.kind==='busy'&&!busy++){await wait(1000*(e.after||2),o.signal);continue;}
        if(e.kind==='broken'&&!broken++)continue;
        // Give up speed first, then a step of effort, then all of it.
        if(e.kind==='bad'&&!plain&&o.fast){o.fast=false;continue;}
        if(e.kind==='bad'&&!plain&&o.effort==='max'){o.effort='xhigh';continue;}
        if(e.kind==='bad'&&!plain&&o.effort!=='medium'){plain=true;o.effort='medium';o.max=0;continue;}
        const known=await explain(h,e,o.signal);
        // The unseen reason may be the stream or the effort, so try once without both.
        if(known.kind==='hidden'&&stream&&h==='openai'){stream=false;plain=true;o.effort='medium';o.fast=false;o.max=0;continue;}
        throw known;
      }
    }
  }

  // The other house judges what the first one took part in. If its key fails, the first does.
  async function askOther(o){
    const h=other(first());
    if(h)try{return await ask({...o,by:h});}catch(e){if(!(e instanceof AIError)||['stopped','exam','locked','offline'].includes(e.kind))throw e;}
    return ask(o);
  }

  // ---------- Connect a key ----------
  async function connect(h,value,signal){
    const secret=clean(value);
    if(L.state()!=='open')throw new AIError(closedBy(),h);
    if(!secret)throw new AIError('key',h);
    const mine={key:secret,models:[],route:'',at:0};
    trial[h]=mine;
    try{
      const list=await send(h,h==='claude'?'models?limit=1000':'models',{signal,read:json,idle:30000});
      mine.models=(list.data||[]).map(m=>m.id).filter(id=>houses[h].quick.includes(id)||houses[h].deep.includes(id)||[HEAR,VOICE].includes(id));
      if(!mine.models.some(id=>houses[h].quick.includes(id)))throw new AIError('model',h);
      const hello={by:h,system:'Reply with the single word OK.',turns:[{role:'user',text:'Hello'}],effort:'low',signal};
      try{await ask(hello);}
      catch(e){
        // The key works for the list, so a refusal by the browser is the route.
        if(h!=='openai'||!['network','hidden'].includes(e.kind))throw e;
        mine.route='chat';
        await ask(hello);
      }
    }finally{if(trial[h]===mine)delete trial[h];}
    mine.at=Date.now();
    try{await L.change(k=>{k[h]=mine;});}
    catch(e){throw e.kind==='closed'?new AIError('locked',h):e;}
    cfg=load();
    if(!has(cfg.first)){cfg.first=h;save();}
    return mine.models;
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
      return send('openai','audio/transcriptions',{form,signal,read:json});
    };
    // Nobody should have to say it all again because a train entered a tunnel.
    const patient=async plan=>{
      for(let n=0;;n++)try{return await plan();}
      catch(x){
        const e=await explain('openai',x,signal);
        if(n>1||e.late||!['busy','network'].includes(e.kind))throw e;
        await wait(1000*(e.after||2+n*3),signal);
      }
    };
    const plans=[()=>post(blob,['yue','zh','en','ja']),()=>post(blob,['zh','en','ja']),async()=>post(await toWav(blob).catch(()=>{throw error;}),null)];
    let error;
    for(const plan of plans){
      try{
        const text=String((await patient(plan)).text||'').trim();
        if(!text)throw new AIError('sound','openai');
        return text;
      }catch(e){error=e;if(!['bad','hidden'].includes(e.kind))throw e;}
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
        const known=await explain('openai',e,signal);
        if(['busy','network'].includes(known.kind)&&n<2){await wait(1000*(e.after||2+n*3),signal);continue;}
        if(['bad','hidden'].includes(known.kind)&&body.audio.voice==='marin'){body.audio.voice='alloy';continue;}
        throw known;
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

  const StudyAI={lock,guard(f){closed=f;},houses,on,has,first,other,mask,set,remove,connect,ask,askOther,hear,speak,show,wav,samples,AIError,
    prefs:()=>({first:cfg.first,ask:cfg.ask,voice:cfg.voice,review:cfg.review}),sound:()=>has('openai'),reload(){L.reload();cfg=load();lost.clear();},key};
  if(typeof module!=='undefined')module.exports=StudyAI;
  root.StudyAI=StudyAI;
})(typeof window==='undefined'?globalThis:window);
