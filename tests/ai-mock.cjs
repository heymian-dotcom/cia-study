// A stand-in for both services. It answers by the name or keys of the schema and
// keeps every request, so that tests can see exactly what left the device.
'use strict';
const wav=(n=4800)=>{
  const b=Buffer.alloc(44+n*2);
  b.write('RIFF',0);b.writeUInt32LE(0xffffffff,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);
  b.writeUInt32LE(24000,24);b.writeUInt32LE(48000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(0xffffffff,40);
  for(let i=0;i<n;i++)b.writeInt16LE(Math.round(Math.sin(i/8)*4000),44+i*2);
  return b;
};
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-expose-headers':'*'};
const between=(s,tag)=>{const m=[...s.matchAll(new RegExp('<'+tag+'>\\n([\\s\\S]*?)\\n</'+tag+'>','g'))].at(-1);return m?m[1]:'';};
const parse=s=>{try{return JSON.parse(s);}catch{return null;}};
async function mock(ctx,options={}){
  const state={log:[],fail:[],reply:{},delay:0,models:{
    openai:['gpt-6.3-astra','gpt-6.2-sol','gpt-transcribe','gpt-audio-1.5','other-model'],claude:['claude-opus-5-6','claude-haiku-5-5']},...options};
  // Default answers. A test may replace one by schema name in state.reply.
  function answer(req){
    const keys=Object.keys(req.schema?.properties||{}).join();
    const custom=state.reply[req.name||keys]||state.reply[keys];
    if(custom)return typeof custom==='function'?custom(req):custom;
    const last=req.turns.at(-1).text,all=req.system+last,m=parse(between(last,'material'))||parse(between(req.system,'material'));
    if(!req.schema)return /Reply with the single word OK/.test(req.system)?'OK':'关键在起点。**查遗漏**要从来源查到目标，日文叫 <ja>網羅性</ja>。\n\n1. 先看来源\n2. 再看目标\n\n你会先拿哪一份清单？';
    if(keys==='question,gives_away')return {question:'你手上的清单，是从哪一边开始列的？',gives_away:false};
    if(keys==='comment,doubt')return {comment:'关键在起点。你查的是已经入账的单，漏掉的单不会在里面。下次先问清单从哪里来。',doubt:''};
    if(keys==='points,question,about'){
      const said=between(last,'learner');
      return {points:m.points.map((p,i)=>({n:p.n,quote:i<2?said.slice(i*6,i*6+6):'',fix:i<2?'':'还没有说到这一点。',mark:i===0?'said':i===1?'partly':'missing'})),question:'如果老板自己带头不守规矩，制度还有用吗？',about:3};
    }
    if(keys==='reply,solid')return {reply:'说对了一半。再想想由谁监督。',solid:true};
    if(keys==='say,told')return {say:'急单啊……那个是先打电话说一声，后面再补。',told:[1]};
    if(keys==='say,kana,zh,told')return {say:'急ぎの場合は、先に電話で承認しています。',kana:'いそぎの ばあいは、さきに でんわで しょうにんして います。',zh:'急的时候会先打电话批准。',told:[1]};
    if(keys==='checks,line,better,why'){
      const talk=parse(between(last,'interview')),line=talk.find(t=>t.auditor).auditor;
      const tagged=/business Japanese/.test(req.system)?'<ja>'+line+'</ja>':line;
      return {checks:m.checks.map((c,i)=>({id:c.id,quote:i<2?tagged:'',note:i<2?'':'可以直接要求看记录。',mark:i<2?'yes':'no'})),line,better:/business Japanese/.test(req.system)?'承認記録を拝見できますか。':'能让我看这 10 笔的批准记录吗？',why:'说清要看哪些记录。'};
    }
    if(keys==='pattern,change,items')return {pattern:'你常常从已经入账的清单出发去查遗漏。',change:'看到“遗漏”先圈出起点。',items:m.slice(0,4).map(r=>r.id)};
    if(keys==='lines')return {lines:m.map(i=>({ask:'情境 '+i.id+' 应该先查什么？',answer:'先查来源，再查目标。',id:i.id}))};
    if(keys==='stem_zh,stem_en,options,correct'){const n=++state.made||(state.made=1);return {stem_zh:`第 ${n} 间物流公司的内审员要确认所有出货都已经入账，应该先从哪里开始抽样？`,stem_en:`Case ${n}: an internal auditor at a logistics company wants to confirm that every shipment was recorded. Where should the sample start?`,
      options:['出货单','销售日记账','客户付款','库存价格'].map((z,i)=>({zh:z+n,en:['Shipping documents','Sales journal','Customer payments','Inventory prices'][i]+' '+n,why:'因为'+z+(i?'找不到漏记的出货。':'是出货的源头。')})),correct:'A'};}
    if(keys==='answer,sound,note'){const o=JSON.parse(between(last,'question')).options;return {answer:Object.keys(o).find(k=>/出货单/.test(o[k])),sound:true,note:'从源头开始。'};}
    if(keys==='gaps')return {gaps:[{title:'抽样方向',why:'你从账查到单，所以漏掉没入账的。',items:m.needs_work.slice(0,3).map(x=>x.id)}]};
    if(keys==='gaps,days')return {gaps:[{title:'抽样方向',why:'你从账查到单，所以漏掉没入账的。',items:m.needs_work.slice(0,3).map(x=>x.id),both:true}],days:Array.from({length:7},(_,i)=>'做一组 7 题，第 '+(i+1)+' 次。')};
    if(keys==='note,agree')return {note:'第二句说反了。',agree:false};
    throw new Error('No answer for '+keys);
  }
  const sse=list=>list.map(([name,v])=>(name?'event: '+name+'\n':'')+'data: '+JSON.stringify(v)+'\n\n').join('');
  const pieces=s=>s.match(/[\s\S]{1,7}/g)||[''];
  async function handle(route){
    const r=route.request(),url=new URL(r.url()),house=url.hostname==='api.openai.com'?'openai':'claude';
    if(r.method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
    const path=url.pathname.replace('/v1/',''),form=/multipart/.test(r.headers()['content-type']||''),body=form?null:parse(r.postData()||'null');
    const entry={house,path,headers:r.headers(),body,raw:form?r.postDataBuffer()?.toString('latin1'):r.postData()||''};
    state.log.push(entry);
    if(state.delay)await new Promise(f=>setTimeout(f,state.delay));
    const i=state.fail.findIndex(f=>(!f.path||f.path===path)&&(!f.house||f.house===house));
    if(i>=0){
      const f=state.fail[i];
      if(!f.always)state.fail.splice(i,1);
      if(f.abort)return route.abort('failed');
      if(f.raw!==undefined)return route.fulfill({status:200,headers:{...cors,'content-type':'text/event-stream'},body:f.raw});
      return route.fulfill({status:f.status,headers:{...cors,...f.headers},contentType:'application/json',body:JSON.stringify(f.body||{})});
    }
    const json=v=>route.fulfill({status:200,headers:cors,contentType:'application/json',body:JSON.stringify(v)});
    const key=house==='openai'?r.headers().authorization?.slice(7):r.headers()['x-api-key'];
    if(!/^sk-/.test(key||''))return route.fulfill({status:401,headers:cors,contentType:'application/json',body:JSON.stringify({error:{message:'Incorrect API key provided',type:'invalid_request_error',code:'invalid_api_key'}})});
    if(path==='models')return json({object:'list',data:state.models[house].map(id=>({id}))});
    if(path==='audio/transcriptions')return json({text:state.heard??'制度齐全，两个人合谋还是会失效。',languages:[{code:'yue'}]});
    if(house==='openai'&&path==='chat/completions'&&body.modalities)
      return json({choices:[{message:{audio:{data:wav().toString('base64'),transcript:state.misread?.(body.messages[1].content)??body.messages[1].content}}}]});
    if(house==='openai'&&path==='responses'){
      const f=body.text.format,out=answer({schema:f?.schema,name:f?.name,system:body.instructions,turns:body.input.map(t=>({role:t.role,text:t.content}))}),text=typeof out==='string'?out:JSON.stringify(out);
      const done={status:'completed',output:[{type:'reasoning'},{type:'message',content:[{type:'output_text',text}]}]};
      if(!body.stream)return json(done);
      return route.fulfill({status:200,headers:{...cors,'content-type':'text/event-stream'},body:sse([['response.created',{type:'response.created'}],
        ...pieces(text).map(delta=>['response.output_text.delta',{type:'response.output_text.delta',delta}]),['response.completed',{type:'response.completed',response:done}]])});
    }
    if(house==='openai'&&path==='chat/completions'){
      const f=body.response_format?.json_schema,out=answer({schema:f?.schema,name:f?.name,system:body.messages[0].content,turns:body.messages.slice(1).map(t=>({role:t.role,text:t.content}))}),text=typeof out==='string'?out:JSON.stringify(out);
      return route.fulfill({status:200,headers:{...cors,'content-type':'text/event-stream'},body:sse([...pieces(text).map(content=>['',{choices:[{delta:{content}}]}]),['',{choices:[{delta:{},finish_reason:'stop'}]}]])+'data: [DONE]\n\n'});
    }
    if(house==='claude'&&path==='messages'){
      const out=answer({schema:body.output_config.format?.schema,system:body.system,turns:body.messages.map(t=>({role:t.role,text:t.content}))}),text=typeof out==='string'?out:JSON.stringify(out);
      return route.fulfill({status:200,headers:{...cors,'content-type':'text/event-stream'},body:sse([['message_start',{type:'message_start',message:{}}],
        ['content_block_start',{type:'content_block_start',index:0,content_block:{type:'thinking',thinking:''}}],['ping',{type:'ping'}],
        ['content_block_start',{type:'content_block_start',index:1,content_block:{type:'text',text:''}}],
        ...pieces(text).map(t=>['content_block_delta',{type:'content_block_delta',index:1,delta:{type:'text_delta',text:t}}]),
        ['message_delta',{type:'message_delta',delta:{stop_reason:'end_turn'}}],['message_stop',{type:'message_stop'}]])});
    }
    return route.fulfill({status:404,headers:cors,body:'{}'});
  }
  await ctx.route(/^https:\/\/api\.(openai|anthropic)\.com\//,handle);
  return state;
}
const KEYS={openai:'sk-proj-'+'a1B2'.repeat(8)+'WXYZ',claude:'sk-ant-'+'c3D4'.repeat(8)+'QRST'};
// A device whose keys are locked, and the session of a tab that is logged in. Made here
// with Node's own functions, so that it also proves the format that lock.js reads.
const {pbkdf2Sync,hkdfSync,createCipheriv}=require('node:crypto');
const PASSWORD='nihonbashi-2027',SALT=Buffer.alloc(16,7),DEK=Buffer.alloc(32,9),TAG=Buffer.alloc(12,5).toString('base64');
let outer;
function lockbox(key,data,part,iv){
  const c=createCipheriv('aes-256-gcm',key,iv);
  c.setAAD(Buffer.from('cia-ai-lock v1 '+part+' '+TAG));
  return {iv:iv.toString('base64'),ct:Buffer.concat([c.update(data),c.final(),c.getAuthTag()]).toString('base64')};
}
function sealed(houses=['openai']){
  outer||=Buffer.from(hkdfSync('sha256',pbkdf2Sync(PASSWORD,SALT,600000,32,'sha256'),SALT,'cia-ai-lock v1 password',32));
  const {first,ask,voice,...keys}=JSON.parse(joined(houses));
  return {password:PASSWORD,prefs:JSON.stringify({first,ask,voice}),
    lock:JSON.stringify({v:1,tag:TAG,mode:'password',salt:SALT.toString('base64'),rounds:600000,minutes:30,made:1,houses,wrap:lockbox(outer,DEK,'wrap',Buffer.alloc(12,1)),box:lockbox(DEK,Buffer.from(JSON.stringify(keys)),'box',Buffer.alloc(12,2))}),
    open:()=>JSON.stringify({tag:TAG,dek:DEK.toString('base64'),keys,until:Date.now()+30*6e4})};
}
// The plain store of the version before the login.
const joined=(houses=['openai'],more={})=>JSON.stringify({first:houses[0],ask:3,voice:'yue',...Object.fromEntries(houses.map(h=>[h,{key:KEYS[h],
  models:h==='openai'?['gpt-6.3-astra','gpt-6.2-sol','gpt-transcribe','gpt-audio-1.5']:['claude-opus-5-6'],route:'',at:1}])),...more});
module.exports={mock,KEYS,joined,sealed,wav};
