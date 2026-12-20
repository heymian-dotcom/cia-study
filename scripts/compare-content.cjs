'use strict';
// Read-only three-way report for the v6 data moved out of index.html.
// Read a v6 HTML file or the split content/ directory. Never execute the
// candidate's code, modify a checkout or automatically resolve a conflict.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {gunzipSync}=require('node:zlib');
const {isDeepStrictEqual:equal}=require('node:util');
const root=path.resolve(__dirname,'..');
const baseSHA='73bc7476992f54998fb3d7b1918bfdabadf352b8';

function legacy(html){
  const match=/window\.__CIA_DATA_GZ__\s*=\s*["']([A-Za-z0-9+/=]+)["']/.exec(html);
  const refs=/window\.__CIA_STANDARDS_REF__\s*=\s*(\{[^]*?\})\s*;\s*(?:<\/script>|[\r\n])/.exec(html);
  if(!match || !refs) throw Error('Expected v6 HTML with inline data and standards. For the split format pass the project directory.');
  const data=JSON.parse(gunzipSync(Buffer.from(match[1],'base64'),{maxOutputLength:64*1024*1024}).toString('utf8'));
  return {data,standards:JSON.parse(refs[1])};
}
function read(source){
  if(!fs.statSync(source).isDirectory())return legacy(fs.readFileSync(source,'utf8'));
  if(!fs.existsSync(path.join(source,'content','lessons.js')))return read(path.join(source,'index.html'));
  function field(name){
    const src=fs.readFileSync(path.join(source,'content',name+'.js'),'utf8');
    const parts=/^\s*window\.[\w.]+\s*=\s*([^]*?)\s*;\s*$/.exec(src);
    if(!parts)throw Error('Unsupported data assignment in '+name+'.js. Compare manually.');
    return JSON.parse(parts[1]);
  }
  return {data:{...field('lessons'),questions:field('foundation'),flashcards:field('flashcards')},standards:field('standards')};
}
function records({data,standards}){
  const result=new Map();
  const add=(kind,id,value)=>{
    const key=kind+'/'+id;
    if(!id || result.has(key))throw Error('Duplicate or missing record ID '+key);
    result.set(key,value);
  };
  for(const [key,value] of Object.entries(data)){
    if(key==='lessons') for(const [id,t] of Object.entries(value))add(key,id,t);
    else if(key==='questions'||key==='flashcards') for(const row of value)add(key,row.id,row);
    else add('data',key,value);
  }
  for(const [key,value] of Object.entries(standards)){
    if(key==='meta')add('gias',key,value);
    else if(Array.isArray(value))for(const row of value)add(key,row.id,row);
    else for(const [id,row] of Object.entries(value))add(key,id,row);
  }
  return result;
}
function compare(base,ours,incoming){
  const summary={},items=[];
  for(const key of [...new Set([...base.keys(),...ours.keys(),...incoming.keys()])].sort()){
    const b=base.get(key),a=ours.get(key),c=incoming.get(key);
    const status=equal(a,c)?(equal(b,a)?'unchanged':'sameChange'):
      equal(c,b)?'handoffOnly':equal(a,b)?'incomingOnly':'bothDiffer';
    summary[status]=(summary[status]||0)+1;
    if(status==='bothDiffer'||status==='incomingOnly'){
      const flags=[];
      if(!incoming.has(key))flags.push('deleted-in-incoming');
      if(!ours.has(key))flags.push('absent-from-handoff');
      if(key.startsWith('questions/') && b && c && (b.answer!==c.answer || b.topicId!==c.topicId))flags.push('review-stored-answer-or-topic');
      items.push({key,status,flags});
    }
  }
  return {baseSHA,summary,items};
}
if(require.main===module){
  const [candidate,baseFile]=process.argv.slice(2);
  if(!candidate)throw Error('Usage: node scripts/compare-content.cjs <incoming index.html or project folder> [base index.html]');
  const base=baseFile?read(baseFile):legacy(execFileSync('git',['show',baseSHA+':index.html'],{
    cwd:root,encoding:'utf8',maxBuffer:16*1024*1024,
  }));
  console.log(JSON.stringify(compare(records(base),records(read(root)),records(read(candidate))),null,2));
}
module.exports={legacy,read,records,compare};
