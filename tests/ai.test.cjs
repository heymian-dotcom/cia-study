const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const store=new Map();
// The session outlives a reload only on an iPhone or iPad.
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{userAgent:'iPhone',onLine:true}});
for(const [name,at] of [['localStorage',''],['sessionStorage','tab ']])Object.defineProperty(globalThis,name,{configurable:true,
  value:{getItem:k=>store.get(at+k)??null,setItem:(k,v)=>store.set(at+k,String(v)),removeItem:k=>store.delete(at+k)}});
const A=require('../ai.js'),{KEYS,joined,sealed,wav}=require('./ai-mock.cjs'),L=require('../lock.js');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const C={esc,inlineMd:s=>esc(s).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')};
const schema={type:'object',properties:{a:{type:'string'}},required:['a'],additionalProperties:false};
const real=globalThis.setTimeout;
// Requests are answered from a list; a streamed body arrives in pieces of a few bytes.
let sent=[];
function serve(...replies){
  sent=[];
  globalThis.fetch=async(url,o)=>{
    sent.push({url,...o,body:typeof o.body==='string'?JSON.parse(o.body):o.body});
    const r=replies.length>1?replies.shift():replies[0];
    if(r instanceof Error)throw r;
    const {status=200,json,stream,size=5,headers={}}=r;
    if(stream===undefined)return new Response(JSON.stringify(json??{}),{status,headers});
    const bytes=new TextEncoder().encode(stream);
    let at=0;
    return new Response(new ReadableStream({pull(c){if(at>=bytes.length)return c.close();c.enqueue(bytes.slice(at,at+=size));}}),{status});
  };
}
const event=v=>'event: '+v.type+'\ndata: '+JSON.stringify(v)+'\n\n';
const message=(text,status='completed',more={})=>({type:'response.'+status,response:{status,output:[{type:'reasoning'},{type:'message',content:[{type:'output_text',text}]}],...more}});
const openai=(text,end=message(text))=>event({type:'response.created'})+[...text].map(delta=>event({type:'response.output_text.delta',delta})).join('')+event(end);
const claude=(text,why='end_turn')=>event({type:'message_start'})+event({type:'content_block_start',index:0,content_block:{type:'thinking'}})+event({type:'ping'})+
  event({type:'content_block_start',index:1,content_block:{type:'text',text:''}})+[...text].map(t=>event({type:'content_block_delta',index:1,delta:{type:'text_delta',text:t}})).join('')+
  event({type:'message_delta',delta:{stop_reason:why}})+event({type:'message_stop'});
const join=(...h)=>{const s=sealed(h);store.set(A.key,s.prefs);store.set(L.LOCK,s.lock);store.set('tab '+L.OPEN,s.open());A.reload();};
const none=()=>{join('openai');return A.remove('openai');};
const ask=more=>A.ask({system:'S',turns:[{role:'user',text:'问'}],...more});
const kind=async(job,k)=>{await assert.rejects(job,e=>{assert.equal(e.kind,k,e.message+' '+e.detail);assert.ok(/[\u4e00-\u9fff]/.test(e.message));return true;});};
test.before(()=>{globalThis.setTimeout=(f,ms,...a)=>real(f,ms>=100000?ms:0,...a);});
test.after(()=>{globalThis.setTimeout=real;});

test('A streamed answer is put together from any split of the bytes, for both services',async()=>{
  const text='查遗漏，从来源查到目标。<ja>網羅性</ja>\n第二行 “引号” 🙂';
  for(const size of [1,3,7,4096]){
    join('openai');serve({stream:openai(text),size});
    const seen=[];
    const r=await ask({onText:t=>seen.push(t)});
    assert.equal(r.text,text);assert.equal(r.by,'openai');assert.equal(seen.at(-1),text);
    join('claude');serve({stream:claude(text),size});
    assert.equal((await ask()).text,text);
  }
});

test('The key travels only in the header of its own service, and OpenAI is told to keep nothing',async()=>{
  join('openai','claude');
  serve({stream:openai('好')});await ask({by:'openai'});
  serve({stream:claude('好')});const first=sent;await ask({by:'claude'});
  const [o]=(serve({stream:openai('好')}),await ask({by:'openai'}),sent);
  assert.equal(o.url,'https://api.openai.com/v1/responses');
  assert.equal(o.headers.Authorization,'Bearer '+KEYS.openai);
  assert.equal(o.body.store,false);assert.equal(o.credentials,'omit');assert.equal(o.referrerPolicy,'no-referrer');
  assert.ok(!('temperature' in o.body)&&['low','medium','high','xhigh','max'].includes(o.body.reasoning.effort));
  serve({stream:claude('好')});await ask({by:'claude'});
  const c=sent[0];
  assert.equal(c.url,'https://api.anthropic.com/v1/messages');
  assert.equal(c.headers['x-api-key'],KEYS.claude);assert.equal(c.headers['anthropic-dangerous-direct-browser-access'],'true');
  assert.ok(!('temperature' in c.body)&&!('thinking' in c.body)&&c.body.max_tokens>=8000);
  for(const [r,other] of [[o,KEYS.claude],[c,KEYS.openai]]){
    assert.ok(!JSON.stringify(r).includes(other));
    assert.ok(!JSON.stringify(r.body).includes('sk-')&&!r.url.includes('sk-'));
  }
  assert.ok(first);
});

test('Every failure has its own message, and only passing ones are tried again',async()=>{
  join('openai');
  const bad=(status,error,headers)=>({status,json:{error},headers});
  const once=async(r,k,times=1)=>{serve(r);await kind(ask(),k);assert.equal(sent.length,times,k);};
  await once(bad(401,{message:'Incorrect API key provided',code:'invalid_api_key'}),'key');
  await once(bad(401,{message:'You have insufficient permissions for this operation. Missing scopes: api.responses.write'}),'scope');
  await once(bad(429,{message:'You exceeded your current quota',type:'insufficient_quota',code:'credit_balance_exhausted'}),'credit');
  await once(bad(429,{message:'x',code:'project_spend_limit_exceeded'}),'credit');
  await once(bad(429,{message:'x',code:'rate_limit_exceeded'}),'busy',2);
  await once(bad(503,{message:'x',type:'service_unavailable_error'}),'busy',2);
  await once(bad(400,{message:'Unknown parameter'}),'bad',4);
  await once(new TypeError('Failed to fetch'),'network',2);
  // A refusal the browser may not read: the model list shows that the line is fine.
  {const shut=new TypeError('Failed to fetch'),list={json:{data:[]}};
  serve(shut,list,shut,list);await kind(ask(),'hidden');assert.equal(sent[2].body.stream,undefined);
  serve(shut,list,{json:message('不用流').response});assert.equal((await ask()).text,'不用流');}
  serve(new TypeError('Failed to fetch'),bad(401,{code:'invalid_api_key',message:'x'}));await kind(ask(),'key');
  await once({stream:openai('半句').split('event: response.completed')[0]},'network');
  await once({stream:openai('半句',message('半句','incomplete',{incomplete_details:{reason:'max_output_tokens'}}))},'long');
  await once({stream:event({type:'response.failed',response:{status:'failed',output:[],error:{code:'insufficient_quota',message:'x'}}})},'credit');
  await once({stream:event({type:'error',code:'rate_limit_exceeded',message:'x'})},'busy',2);
  join('claude');
  await once(bad(400,{type:'invalid_request_error',message:'Your credit balance is too low to access the Anthropic API.'}),'credit');
  await once(bad(529,{type:'overloaded_error',message:'Overloaded'}),'busy',2);
  await once({stream:event({type:'error',error:{type:'overloaded_error',message:'Overloaded'}})},'busy',2);
  await once({stream:claude('','refusal')},'refused');
  await once({stream:claude('半','max_tokens')},'long');
  await once({stream:claude('{"a"','schema_enforcement_failed')},'broken',2);
  serve(bad(503,{message:'x'}),{stream:claude('好了')});
  assert.equal((await ask()).text,'好了');
});

test('Without a login or while locked the message says so, and the later of two keys counts',async()=>{
  store.clear();A.reload();await kind(ask(),'setup');
  store.set(A.key,joined(['openai']));A.reload();assert.equal(A.on(),false);await kind(ask(),'setup');assert.deepEqual(A.lock.waiting(),['openai']);
  join('openai');A.lock.shut();await kind(ask(),'locked');
  // A tab with the earlier version stored another key in the meantime.
  const plain=JSON.parse(joined(['openai']));plain.openai.key=KEYS.openai.replace('WXYZ','NEWK');plain.openai.at=Date.now();store.set(A.key,JSON.stringify(plain));
  await A.lock.open(sealed().password);
  assert.match(L.keys().openai.key,/NEWK$/);assert.ok(!store.get(A.key).includes('sk-'));
  await none();await kind(ask(),'key');
});

test('OpenAI always gets the strongest model at full effort, and steps down only when that is refused',async()=>{
  join('openai');
  for(const level of ['quick','deep']){serve({stream:openai('好')});await ask({level});const b=sent[0].body;
    assert.deepEqual([b.model,b.reasoning.effort,b.service_tier,b.max_output_tokens],['gpt-6.3-astra','max','fast',128000]);}
  const no={status:400,json:{error:{message:'unsupported_value'}}};
  serve(no,no,no,{stream:openai('好')});assert.equal((await ask()).text,'好');
  assert.deepEqual(sent.map(s=>[s.body.reasoning.effort,s.body.service_tier||'']),[['max','fast'],['max',''],['xhigh',''],['medium','']]);
});

test('Structured answers are checked, and a missing model or a blocked stream finds another way',async()=>{
  join('openai');
  serve({stream:openai('{"a":"x"}')});
  assert.deepEqual((await ask({schema,name:'t'})).data,{a:'x'});
  assert.deepEqual(sent[0].body.text.format,{type:'json_schema',name:'t',schema,strict:true});
  serve({stream:openai('not json')},{stream:openai('{"a":"y"}')});
  assert.equal((await ask({schema,name:'t'})).data.a,'y');
  serve({stream:openai('{"a":""}')});
  await kind(ask({schema,name:'t',check:d=>!!d.a}),'broken');assert.equal(sent.length,2);
  serve({status:400,json:{error:{message:'Your organization must be verified to stream this model.',param:'stream'}}},{json:message('不用流').response});
  assert.equal((await ask()).text,'不用流');assert.ok(!sent[1].body.stream);
  serve({status:404,json:{error:{code:'model_not_found',message:'x'}}},{stream:openai('换一个')});
  assert.equal((await ask({level:'deep'})).text,'换一个');
  assert.notEqual(sent[0].body.model,sent[1].body.model);
  join('claude');serve({stream:claude('{"a":"z"}')});
  assert.equal((await ask({schema,name:'t'})).data.a,'z');
  assert.deepEqual(sent[0].body.output_config.format,{type:'json_schema',schema});
});

test('Connecting tests the key first, keeps the old one on failure and falls back to the older route',async()=>{
  store.clear();A.reload();
  await kind(A.connect('openai',KEYS.openai),'setup');
  await none();
  await kind(A.connect('openai','  '),'key');
  serve({status:401,json:{error:{code:'invalid_api_key',message:'x'}}});
  await kind(A.connect('openai',KEYS.openai),'key');
  assert.equal(A.on(),false);assert.ok(![...store.values()].join().includes('sk-'));
  const list={json:{data:[{id:'gpt-6.2-sol'},{id:'dall-e'},{id:'gpt-audio-1.5'}]}};
  serve(list,{stream:openai('OK')});
  assert.deepEqual(await A.connect('openai',' '+KEYS.openai+'\n'),['gpt-6.2-sol','gpt-audio-1.5']);
  assert.ok(A.has('openai')&&A.mask('openai').length<10&&!A.mask('openai').includes(KEYS.openai.slice(5,20)));
  serve({status:401,json:{error:{code:'invalid_api_key',message:'x'}}});
  await kind(A.connect('openai','sk-'+'z'.repeat(30)),'key');
  assert.equal(L.keys().openai.key,KEYS.openai);
  assert.ok(!store.get(A.key).includes('sk-')&&!store.get(L.LOCK).includes('sk-'),'a key in plain text');
  const chat='data: '+JSON.stringify({choices:[{delta:{content:'OK'}}]})+'\n\ndata: '+JSON.stringify({choices:[{delta:{},finish_reason:'stop'}]})+'\n\ndata: [DONE]\n\n';
  serve(list,new TypeError('CORS'),list,new TypeError('CORS'),list,{stream:chat});
  await A.connect('openai',KEYS.openai);
  assert.match(sent.at(-1).url,/chat\/completions$/);
  serve({stream:chat});assert.equal((await ask()).text,'OK');assert.equal(sent[0].body.store,false);
  await A.remove('openai');assert.equal(A.on(),false);assert.ok(![...store.values()].join().includes('sk-'));
  // A damaged store never stops the app.
  for(const v of ['{','null','[]','{"openai":{"key":5},"ask":"x","first":"y"}']){store.set(A.key,v);A.reload();assert.equal(A.on(),false);assert.deepEqual(A.prefs(),{first:'openai',ask:3,voice:'yue',review:'focus'});}
});

test('Nothing leaves the device while a paper is running, not even a repeat, and a key under test is not a saved key',async()=>{
  join('openai');
  let paper=true;A.guard(()=>paper);
  serve({stream:openai('好')});
  await kind(ask(),'exam');await kind(A.hear(new Blob(['x'])),'exam');await kind(A.speak('读'),'exam');await kind(A.connect('claude',KEYS.claude),'exam');
  assert.equal(sent.length,0);
  paper=false;
  serve({status:429,json:{error:{code:'rate_limit_exceeded',message:'x'}}},{stream:openai('好')});
  const running=ask();await new Promise(f=>real(f,1));paper=true;
  await kind(running,'exam');assert.equal(sent.length,1);
  paper=false;
  // A setting changed during the test neither keeps a wrong key nor breaks a good one.
  let answer;globalThis.fetch=()=>new Promise(f=>{answer=f;});
  const wrong=A.connect('claude',KEYS.claude);await new Promise(f=>real(f,2));
  A.set({ask:99});assert.equal(A.has('claude'),false);
  answer(new Response(JSON.stringify({error:{type:'authentication_error',message:'x'}}),{status:401}));
  await kind(wrong,'key');assert.ok(![...store.values()].join().includes(KEYS.claude));assert.equal(A.prefs().ask,99);
  // 403 for one model moves on to the next; 403 for the key does not.
  for(const error of [{code:'model_not_found',message:'Project x does not have access to model y'},{message:'Your organization must be verified to use the model'}]){
    A.reload();serve({status:403,json:{error}},{stream:openai('换了')});
    assert.equal((await ask({level:'deep'})).text,'换了');
  }
  A.reload();serve({status:403,json:{error:{message:'x'}}});await kind(ask(),'scope');
  // The last word of the service, not a program error, and no endless waiting.
  serve({status:400,json:{error:{message:'x'}}});await kind(A.hear(new Blob(['x'])),'bad');
  serve({status:503,json:{error:{message:'x'}}});const gone=ask();await new Promise(f=>real(f,1));A.lock.shut();await kind(gone,'locked');join('openai');
  A.guard(()=>false);
});

test('An answer is shown as text: no HTML, no links, and Japanese keeps its own characters',()=>{
  const out=A.show(C,'# 标题\n<img src=x onerror=alert(1)> [点](javascript:alert(1))\n- **要点** <ja>内部監査</ja>\n- 二\n\n2. 接着\n<script>x</script>');
  assert.ok(!/<img|<script|<a |href/.test(out));
  assert.match(out,/<ul><li><strong>要点<\/strong> <span lang="ja" data-script="fixed">内部監査<\/span><\/li><li>二<\/li><\/ul>/);
  assert.match(out,/<ol start="2">/);
  assert.ok(!A.show(C,'日文 <ja>監査</ja>。',{ja:false}).includes('監査'));
  // Half a tag at the end of a stream is not shown.
  for(const s of ['叫 <','叫 <j','叫 <ja','叫 <ja>監','叫 <ja>監</','叫 <ja>監</j'])assert.ok(!/&lt;/.test(A.show(C,s)),s);
  assert.match(A.show(C,'<ja>"><b onclick=x>監</ja>'),/&gt;&lt;b onclick=x&gt;監/);
});

test('Sound is read from a header without a length, and a spoken answer keeps its hints',async()=>{
  const b=wav(100),{data,rate}=A.samples(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
  assert.equal(rate,24000);assert.equal(data.length,100);
  const again=A.samples(await A.wav(data,rate).arrayBuffer());
  assert.deepEqual([...again.data],[...data]);
  join('openai');
  serve({json:{text:' 内部审计 '}});
  assert.equal(await A.hear(new Blob(['x'],{type:'audio/mp4'}),{topic:'T',words:['CAE','a<b']}),'内部审计');
  assert.deepEqual(sent[0].body.getAll('keywords[]'),['CAE']);
  assert.equal(sent[0].body.get('file').name,'speech.m4a');
  serve({status:400,json:{error:{message:'bad language'}}},{json:{text:'好'}});
  assert.equal(await A.hear(new Blob(['x'],{type:'audio/webm'})),'好');
  // One dropped line or one busy moment does not cost the learner the recording.
  serve({status:503,json:{error:{message:'x'}}},new TypeError('Failed to fetch'),new TypeError('Failed to fetch'),{json:{text:'还在'}});
  assert.equal(await A.hear(new Blob(['x'],{type:'audio/webm'})),'还在');
  serve({json:{text:''}});await kind(A.hear(new Blob(['x'],{type:'audio/webm'})),'sound');
  serve({json:{choices:[{message:{audio:{data:b.toString('base64'),transcript:'读'}}}]}});
  const clip=await A.speak('读',{lang:'yue'});
  serve(new TypeError('Failed to fetch'),{json:{data:[]}},{json:{choices:[{message:{audio:{data:b.toString('base64'),transcript:'读'}}}]}});
  assert.equal((await A.speak('读')).said,'读');assert.equal(sent[2].body.audio.voice,'alloy');
  serve({json:{choices:[{message:{audio:{data:b.toString('base64'),transcript:'读'}}}]}});await A.speak('读',{lang:'yue'});
  assert.equal(clip.said,'读');assert.equal(sent[0].body.store,false);assert.match(sent[0].body.messages[0].content,/Cantonese/);
});

test('Interview scenes are complete, consistent with the lessons and safe to show',()=>{
  globalThis.window=globalThis.window||globalThis;
  require('../content/scenes.js');
  const scenes=window.__CIA_SCENES__,lessons=fs.readFileSync(path.join(__dirname,'../content/lessons.js'),'utf8'),standards=fs.readFileSync(path.join(__dirname,'../content/standards.js'),'utf8');
  assert.deepEqual(scenes.map(s=>s.id),['S1','S2','S3','S4','S5','S6','S7','S8']);
  for(const s of scenes){
    assert.match(s.topic,/^[123][A-D]\d$/);assert.ok(lessons.includes('"'+s.topic+'"'),s.topic);
    for(const n of s.standards)assert.ok(standards.includes('"'+n+'"'),s.id+' '+n);
    assert.deepEqual(s.checks.map(c=>c.id),['a','b','c','d','e']);
    assert.ok(s.hidden.length>=3&&s.hidden.length<=4&&s.phrases.length===3);
    for(const v of [s.title.zh,s.title.en,s.title.ja,s.role.zh,s.role.ja,s.setting.zh,s.setting.ja,s.goal.zh,s.goal.en,s.goal.ja,s.opening.zh,s.opening.ja,s.manner,
      ...s.hidden.flatMap(h=>[h.fact,h.reveal]),...s.checks.flatMap(c=>[c.zh,c.en,c.why]),...s.phrases.flatMap(p=>[p.ja,p.kana,p.zh])])assert.ok(typeof v==='string'&&v.trim(),s.id);
    for(const v of [s.title.ja,s.opening.ja,s.role.ja,...s.phrases.map(p=>p.ja)])assert.match(v,/[\u3040-\u30ff\u4e00-\u9fff]/);
    for(const p of s.phrases)assert.doesNotMatch(p.kana,/[\u4e00-\u9fff]/,p.kana);
    // What the learner sees first does not give a hidden fact away.
    const seen=[s.title.zh,s.setting.zh,s.goal.zh,s.opening.zh].join();
    for(const h of s.hidden){const n=h.fact.match(/\d{2,}/g)||[];assert.ok(!seen.includes(h.fact.slice(0,14)),s.id+' '+n);}
  }
});
