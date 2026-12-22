const test=require('node:test'),assert=require('node:assert/strict');
const local=new Map(),tab=new Map();
for(const [name,m] of [['localStorage',local],['sessionStorage',tab]])Object.defineProperty(globalThis,name,{configurable:true,
  value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>{if(globalThis.full&&name==='localStorage')throw new Error('full');m.set(k,String(v));},removeItem:k=>m.delete(k)}});
const L=require('../lock.js'),{KEYS,sealed}=require('./ai-mock.cjs');
const word='nihonbashi-2027',old={openai:{key:KEYS.openai,models:['gpt-6.2-sol'],route:'',at:1}};
const kind=(job,k)=>assert.rejects(job,e=>{assert.equal(e.kind,k,e.message);assert.ok(/[\u4e00-\u9fff]/.test(e.message));return true;});
// A stand-in for the system's passkeys. Each has its own secret, as with PRF.
const keys=new Map();
let prf=true,refuse='',calls=[],device='iPhone';
function passkeys(){
  const {createHmac,randomBytes}=require('node:crypto');
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{userAgent:device,credentials:{
    async create({publicKey:o}){calls.push(['create',o]);if(refuse)throw Object.assign(new Error('x'),{name:refuse});const id=randomBytes(16);keys.set(id.toString('base64'),randomBytes(32));return {rawId:id.buffer.slice(id.byteOffset,id.byteOffset+16),response:{getTransports:()=>['internal']}};},
    async get({publicKey:o}){calls.push(['get',o]);if(refuse)throw Object.assign(new Error('x'),{name:refuse});
      const s=keys.get(Buffer.from(o.allowCredentials[0].id).toString('base64'));if(!s)throw Object.assign(new Error('x'),{name:'NotAllowedError'});
      const first=createHmac('sha256',s).update(o.extensions.prf.eval.first).digest();
      return {getClientExtensionResults:()=>prf?{prf:{results:{first:first.buffer.slice(first.byteOffset,first.byteOffset+32)}}}:{}};}}}});
  globalThis.PublicKeyCredential=class{};
}
const clear=()=>{local.clear();tab.clear();L.reload();refuse='';prf=true;calls=[];};
const plainText=()=>[...local.values()].join().includes('sk-');

test('A password and a passkey lock the keys, and both are needed to open them',async()=>{
  clear();passkeys();
  assert.equal(L.state(),'new');
  const d=await L.make(word);
  assert.equal(L.state(),'new');assert.equal(local.size,0,'nothing is stored before the passkey has worked once');
  await L.finish(d,old);
  assert.equal(L.state(),'open');assert.deepEqual(L.keys(),old);assert.equal(L.info().mode,'both');assert.ok(!plainText());
  assert.ok(calls.every(([,o])=>o.userVerification==='required'||o.authenticatorSelection.userVerification==='required'));
  L.shut();
  assert.equal(L.state(),'locked');assert.deepEqual(L.keys(),{});assert.equal(tab.size,0);
  await kind(L.open('nihonbashi-2028'),'password');assert.equal(L.state(),'locked');
  // The right password with another passkey, or with none, opens nothing.
  const id=JSON.parse(local.get(L.LOCK)).id,secret=keys.get(id);
  keys.set(id,Buffer.alloc(32,1));await kind(L.open(word),'password');keys.set(id,secret);
  prf=false;await kind(L.open(word),'secret');prf=true;
  refuse='NotAllowedError';await kind(L.open(word),'cancel');refuse='';
  // Claiming a weaker lock in the store does not help either.
  const r=local.get(L.LOCK);
  for(const mode of ['gate','password']){local.set(L.LOCK,JSON.stringify({...JSON.parse(r),mode}));await kind(L.open(word),'password');}
  local.set(L.LOCK,r);
  await L.open(word);assert.deepEqual(L.keys(),old);
  // The same words typed on another keyboard are the same password.
  L.shut();await L.open('ｎｉｈｏｎｂａｓｈｉ－２０２７'.normalize('NFKC'));assert.equal(L.state(),'open');
});

test('Without PRF the passkey only confirms, and without passkeys a password is enough, each under its own name',async()=>{
  clear();passkeys();prf=false;
  await L.finish(await L.make(word),old);assert.equal(L.info().mode,'gate');
  L.shut();refuse='NotAllowedError';await kind(L.open(word),'cancel');refuse='';
  await L.open(word);assert.deepEqual(L.keys(),old);
  clear();globalThis.PublicKeyCredential=undefined;
  assert.equal(L.fits(),false);await kind(L.make(word),'unfit');
  await L.plain(word,old);assert.equal(L.info().mode,'password');L.shut();await L.open(word);assert.deepEqual(L.keys(),old);
});

test('Easy passwords are refused before a passkey is made',async()=>{
  clear();passkeys();
  for(const [p,k] of [['short','short'],['九个汉字不够长的呀','short'],['aaaaaaaaaaaa','weak'],['1234567890','weak'],['password123','weak']]){await kind(L.make(p),k);await kind(L.plain(p),k);}
  assert.equal(calls.length,0);assert.equal(L.tooWeak('東京の監査は楽しいです'),'');
});

test('The login ends by itself, by time or by clock, and use puts it off',async()=>{
  clear();passkeys();await L.plain(word,old);
  const now=Date.now;
  try{
    let t=now();Date.now=()=>t;
    await L.open(word);
    t+=29*6e4;L.touch();t+=29*6e4;assert.equal(L.state(),'open');
    t+=2*6e4;const seen=[];L.watch(w=>seen.push(w));assert.equal(L.state(),'locked');assert.deepEqual(seen,['late']);assert.equal(tab.size,0);
    await L.open(word);L.setMinutes(10);t+=11*6e4;assert.equal(L.state(),'locked');assert.equal(L.info().minutes,10);
    await L.open(word);t-=864e5;assert.equal(L.state(),'locked','a clock set back keeps nothing open');
    L.setMinutes(120);assert.equal(L.info().minutes,10,'only a login may change it');
  }finally{Date.now=now;}
});

test('A reload of the tab keeps the login, a new tab does not have it, and changes from two tabs add up',async()=>{
  clear();passkeys();await L.plain(word,old);
  const session=tab.get(L.OPEN);
  L.reload();assert.equal(L.state(),'open');
  tab.clear();L.reload();assert.equal(L.state(),'locked');
  // An entry whose time is over does not stay behind with the opened keys.
  tab.set(L.OPEN,JSON.stringify({...JSON.parse(session),until:Date.now()-1}));L.reload();assert.equal(L.state(),'locked');assert.equal(tab.size,0);
  tab.set(L.OPEN,session);L.reload();
  await Promise.all([L.change(k=>{k.claude={key:KEYS.claude};}),L.change(k=>{k.openai.route='chat';})]);
  assert.equal(L.keys().openai.route,'chat');assert.equal(L.keys().claude.key,KEYS.claude);assert.ok(!plainText());
  L.shut();await kind(L.change(()=>{}),'closed');await L.open(word);assert.deepEqual(Object.keys(L.keys()),['openai','claude']);
  assert.deepEqual(L.info().houses,['openai','claude']);
});

test('A new password or passkey keeps the keys, and the old ones stop working',async()=>{
  clear();passkeys();await L.finish(await L.make(word),old);
  const first=local.get(L.LOCK);
  await L.finish(await L.make('kabutocho-2028'),{});assert.deepEqual(L.keys(),old);
  await L.change(k=>{k.claude={key:KEYS.claude};});await L.change(k=>{delete k.claude;});
  L.shut();await kind(L.open(word),'password');await L.open('kabutocho-2028');assert.deepEqual(L.keys(),old);
  const [a,b]=[JSON.parse(first),JSON.parse(local.get(L.LOCK))];
  assert.notEqual(a.id,b.id);assert.match(b.name,/^CIA AI · \d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/);
  // A copy of the old lock is of no use for what is stored now.
  L.shut();local.set(L.LOCK,JSON.stringify({...b,id:a.id,prf:a.prf,salt:a.salt,wrap:a.wrap}));await kind(L.open(word),'password');
  local.set(L.LOCK,JSON.stringify({...a,box:b.box}));await kind(L.open(word),'broken');
});

test('A lock that is closed is never written over, and a lapse while the sheet is up loses nothing',async()=>{
  clear();passkeys();await L.finish(await L.make(word),old);const good=local.get(L.LOCK);
  L.shut();
  await kind(L.plain('kabutocho-2028'),'closed');await kind(L.finish(await L.make('kabutocho-2028')),'closed');assert.equal(local.get(L.LOCK),good);
  await L.open(word);const d=await L.make('kabutocho-2028'),now=Date.now;
  try{const job=L.finish(d);Date.now=()=>now()+31*6e4;await kind(job,'closed');}finally{Date.now=now;}
  assert.equal(local.get(L.LOCK),good);L.shut();await L.open(word);assert.deepEqual(L.keys(),old);
  // Two tabs at the form: the second finds the lock of the first and stops.
  clear();passkeys();const slow=L.plain(word,old);local.set(L.LOCK,good);await kind(slow,'closed');assert.equal(local.get(L.LOCK),good);
});

test('On a computer the opened keys stay out of the session store, which would be on disk',async()=>{
  clear();device='Windows';passkeys();
  await L.plain(word,old);assert.equal(L.state(),'open');assert.equal(tab.size,0);
  tab.set(L.OPEN,'left by an earlier version');
  L.reload();assert.equal(L.state(),'locked');assert.equal(tab.size,0);await L.open(word);assert.equal(tab.size,0);
  device='iPhone';passkeys();
});

test('A full or damaged store loses nothing that was there and never opens by mistake',async()=>{
  clear();passkeys();
  globalThis.full=true;await kind(L.plain(word,old),'storage');globalThis.full=false;
  assert.equal(L.state(),'new');assert.equal(tab.size,0);
  await L.plain(word,old);const good=local.get(L.LOCK);
  globalThis.full=true;await kind(L.change(k=>{delete k.openai;}),'storage');globalThis.full=false;
  assert.equal(local.get(L.LOCK),good);assert.deepEqual(L.keys(),old);
  for(const v of ['{','null','[]','{"v":1}',JSON.stringify({...JSON.parse(good),rounds:1}),JSON.stringify({...JSON.parse(good),wrap:5})]){local.set(L.LOCK,v);assert.equal(L.state(),'new',v);}
  local.set(L.LOCK,good);L.reload();await L.open(word);
  const r=JSON.parse(good);r.box.ct=r.box.ct.replace(/^./,c=>c==='A'?'B':'A');local.set(L.LOCK,JSON.stringify(r));
  L.shut();await kind(L.open(word),'broken');assert.equal(L.state(),'locked');
  L.drop();assert.equal(L.state(),'new');assert.equal(local.size+tab.size,0);
});

test('A login code opens on another device with the same password and passkey only',async()=>{
  clear();passkeys();await L.finish(await L.make(word),old);await L.change(k=>{k.sync={token:'ghp_secret'};});
  const code=L.code();assert.deepEqual(L.info().houses,['openai']);
  assert.ok(!Buffer.from(code.slice(5),'base64url').toString().match(/sk-|ghp_/));
  local.clear();tab.clear();L.reload();
  for(const bad of ['','CIA1.x',code.slice(0,-40)])await kind(L.join(bad,word),'code');
  await kind(L.join(code,'nihonbashi-2028'),'password');refuse='NotAllowedError';await kind(L.join(code,word),'away');refuse='';
  assert.equal(L.state(),'new');assert.equal(local.size,0);
  await L.join(' '+code.slice(0,80)+'\n'+code.slice(80),word);
  assert.equal(L.keys().openai.key,KEYS.openai);assert.equal(L.keys().sync.token,'ghp_secret');L.shut();await L.open(word);assert.equal(L.state(),'open');
  // A failed code leaves the lock that is here alone.
  L.shut();const good=local.get(L.LOCK);await kind(L.join(code,'nihonbashi-2028'),'password');assert.equal(local.get(L.LOCK),good);
  assert.throws(()=>L.code(),{kind:'closed'});
  clear();await L.plain(word,old);assert.throws(()=>L.code(),{kind:'secret'});
});

test('A lock made by other code in the described format opens',async()=>{
  clear();const s=sealed(['openai','claude']);local.set(L.LOCK,s.lock);
  await L.open(s.password);assert.equal(L.keys().claude.key,KEYS.claude);
});
