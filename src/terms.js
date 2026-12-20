// Keep syllabus spelling intact on both script versions. Search both translations
// and their English aliases. The original IIA pages are linked for comparison.
const guide=DATA.glossary;
const syllabusPage=(k,page)=>'https://www.theiia.org/globalassets/site/certifications/certifications/cia/cia-part-'+k+'-syllabus-cht.pdf'+(page?'#page='+page:'');
const normal=x=>String(x).normalize('NFKC').toLowerCase().replace(/[‐‑‒–—-]/g,' ').replace(/\s+/g,' ').trim();
const words=t=>script==='hk'?t.trad:t.local;
const byConcept=Object.fromEntries(Object.keys(T).map(id=>[id,guide.filter(g=>g.ids.includes(id))]));
const guideKeys=new Map(guide.map(g=>[g,[...new Set(g.keys.map(normal))]]));
function guideMatches(key){
  if(!key)return guide;
  const out=guide.filter(g=>guideKeys.get(g).some(k=>k.includes(key)));
  return out.sort((a,b)=>Number(guideKeys.get(b).includes(key))-Number(guideKeys.get(a).includes(key)));
}
function termMatches(t,key) {
  if(!key)return false;
  if(key.length<=3&&/^[a-z]+$/.test(key))return t.split(/[^a-z]+/).includes(key);
  return t.includes(key);
}
function aliasSearch(key,entries){
  const exact=entries.filter(g=>guideKeys.get(g).includes(key));
  const targets=exact.length?exact:entries;
  // Partial keywords can get many matches. Don't let a common acronym such as
  // IA expand to every term containing it, or a short string absorb the index.
  const synonyms=key&&targets.length<=10?targets.flatMap(g=>guideKeys.get(g)).filter(x=>x.length>1):[];
  const hits=key&&targets.length<=14?new Set(targets.flatMap(g=>g.ids)):new Set();
  return {hits,find:(...texts)=>{
    if(!key)return true;
    const s=normal(texts.join(' '));
    return termMatches(s,key)||synonyms.some(x=>termMatches(s,x));
  }};
}
function guideItems(list,drill=false){
  return `<div class="vocab-list">${list.map(g=>{
    const topic=g.ids.find(id=>S[libSection]&&T[id].sec===libSection)||g.ids[0];
    return `<div class="vocab-row">
      <div class="grow"><div class="vocab-words"><b>${esc(words(g))}</b>${words(g)===g.official?'':`<span aria-hidden="true">↔</span><b lang="zh-Hant">${esc(g.official)}</b>`}</div>
        <span lang="en">${esc(g.en)}</span></div>
      <div class="vocab-links">${outside(syllabusPage(g.part,g.page),`P${g.part} · 第 ${g.page} 页`)}
        ${drill?btn('topic','练习 '+topic,topic,'btn small'):''}</div>
    </div>`;
  }).join('')}</div>`;
}
function studyTerms(id,q=null){
  const terms=byConcept[id]||[];
  if(!terms.length)return '';
  let shown=terms;
  if(q){
    const text=normal([q.stemZh,q.stemEn,...q.options.map(o=>o.zh)].join(' '));
    const present=guide.filter(g=>guideKeys.get(g).some(k=>k.length>=2&&termMatches(text,k)));
    const relevant=present.filter(g=>g.ids.includes(id)).sort((a,b)=>b.local.length-a.local.length);
    const useful=present.filter(g=>words(g)!==g.official).sort((a,b)=>b.local.length-a.local.length);
    shown=[...new Set([...relevant,...useful,...terms])].slice(0,4);
  }
  return `<details class="vocab"><summary>用词对照 · 繁体大纲与英文</summary>
    <p class="muted">常用译名与大纲用词。点页码可查 IIA 繁体大纲。</p>${guideItems(shown)}
  </details>`;
}
