"""Build self-contained practice pages. Python 3.10+, OpenCC for HK orthography."""
from pathlib import Path
from functools import lru_cache
import argparse, base64, gzip, hashlib, json, re, shutil, subprocess
from opencc import OpenCC
from terminology import glossary,extend

ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/'src'
BANK=ROOT/'data'
FILES=['index.html','zh-hk.html','zh-cn.html','manifest.webmanifest','sw.js','icon-192.png','icon-512.png','apple-touch-icon.png']
JS=['common','markdown','storage','sync','terms','home','practice','whatsapp','run','exam','plan','skills','library','settings','app']
def read(file):
    return file.read_text(encoding='utf8')
def write(file,txt):
    file.write_text(txt,encoding='utf8')
def stringify(o):
    return json.dumps(o,ensure_ascii=False,separators=(',',':'))
def load(name):
    return json.loads(read(BANK/(name+'.json')))
def rows(f):
    for no,line in enumerate(read(f).splitlines(),1):
        if line.strip() and not line.strip().startswith('#'):
            yield f'{f.name}:{no}',[s.strip() for s in line.split('|')]
def bilingual(s,loc):
    v=s.split('~')
    assert len(v)==2 and all(z.strip() for z in v),f'{loc}: invalid bilingual pair {s[:50]}'
    return {'zh':v[0].strip(),'en':v[1].strip()}
def cases():
    for f in sorted((BANK/'cases').glob('*.psv')):
        for loc,t in rows(f):
            assert len(t)==12, f'{loc}: expected 12 fields, got {len(t)}'
            uid,diff,ref,stem,*tail=t
            assert re.fullmatch(r'[1-3][A-D][1-9]\d*-[ABCT]\d{2}',uid),f'{loc}: bad id {uid}'
            tid,suffix=uid.split('-')
            form=suffix[0]
            pos=(int(suffix[1:])+sum(ord(c) for c in tid)+ord(form))%4
            pair=bilingual(stem,loc)
            opts=[bilingual(s,loc) for s in tail[:4]]
            why=tail[4:]
            opts.insert(pos,opts.pop(0)); why.insert(pos,why.pop(0))
            q={'id':uid,'topicId':tid,'stemZh':pair['zh'],'stemEn':pair['en'],'options':opts,'answer':pos,
               'explanationZh':why[pos],'whyWrongZh':why,'difficulty':int(diff),'ref':ref,'kind':'case'}
            if form!='T':
                q['form']=form
            yield q
def classify(questions):
    # Labels group decisions within one syllabus lesson. Reserve items are never
    # counted as alternative practice questions, even if their label matches.
    pending={q['id']:q for q in questions}
    groups=set()
    for loc,parts in rows(BANK/'concepts.psv'):
        assert len(parts)==3,loc
        topic,label,items=parts
        assert label and (topic,label) not in groups,loc
        groups.add((topic,label))
        practice=0
        for suffix in items.split():
            uid=topic+'-'+suffix
            assert uid in pending, f'{loc}: unknown or repeated item {uid}'
            q=pending.pop(uid)
            assert q['topicId']==topic,uid
            q['concept']=label
            practice+=int(not q.get('form'))
        assert practice>=3,f'{loc}: fewer than three practice questions for {label}'
    assert not pending, f'Missing concepts: {list(pending)[:20]}'
    return groups

def data(complete):
    data=load('curriculum')
    # Terms are passive reference entries. The practice pool only contains four-option questions.
    assert len({t['id'] for t in data['terms']})==len(data['terms'])
    for t in data['terms']:
        assert t['topicId'] in data['lessons'] and all(t[k] for k in ('frontZh','frontEn','backZh','backEn')),t['id']
    for tid,lesson in data['lessons'].items():
        assert lesson['content'] and lesson['keyPoints'] and lesson['examTips'],tid
        assert all(p['zh'] and p['en'] for p in lesson['keyPoints']),tid
    data['gias']=load('standards')
    data['questions']=load('training')+list(cases())
    qs=data['questions']
    ids=set()
    for q in qs:
        uid=q['id'];assert uid not in ids and q['topicId'] in data['lessons'],uid
        ids.add(uid)
        assert q['answer'] in range(4) and q['difficulty'] in [1,2,3],uid
        assert len(q['options'])==len(q['whyWrongZh'])==4 and all(q['whyWrongZh']),uid
        for lang in ['zh','en']:
            assert len({o[lang].strip().lower() for o in q['options']})==4,uid
    classify(qs)
    if complete:
        assert len(data['lessons'])==62
        assert len(data['gias']['standards'])==52
        for lang in ['Zh','En']:
            assert len(set(q['stem'+lang] for q in qs))==len(qs),lang+' duplicate stem'
        for f in ['A','B','C']:
            for sec,n in {'1A':44,'1B':25,'1C':37,'1D':19,'2A':50,'2B':40,'2C':10,'3A':25,'3B':15,'3C':15,'3D':45}.items():
                count=sum(q.get('form')==f and q['topicId'].startswith(sec) for q in qs)
                assert count==n,(f,sec,count,n)
    return data
cc=OpenCC('s2hk')
@lru_cache(maxsize=180000)
def convert(t):
    return cc.convert(t)
def hk(s):
    return re.sub(r'[\u3400-\u9fff]+',lambda m:convert(m[0]),s)
def page(script,bank,source,guide):
    dark=read(SRC/'dark.css').strip()
    css=read(SRC/'app.css').replace('@@DARK@@',
        ':root[data-theme="dark"]{'+dark+'}\n@media(prefers-color-scheme:dark){:root[data-theme="auto"]{'+dark+'}}')
    template=read(SRC/'page.html').replace('@@LANG@@','zh-HK' if script=='hk' else 'zh-CN').replace('@@SCRIPT@@',script)
    template=template.replace('@@CSS@@',css).replace('@@ENGINE@@',read(SRC/'engine.js')).replace('@@RECORDS@@',read(SRC/'records.js'))
    template=template.replace('@@CODE@@','\n'.join(read(SRC/(name+'.js')) for name in JS))
    if script=='hk':
        template=hk(template)
        bank=hk(bank)
    bank=stringify(extend(json.loads(bank),source,guide,hk))
    template=template.replace("{hk:'繁体',cn:'简体'}","{hk:'繁體',cn:'简体'}").replace("{hk:'繁體',cn:'簡體'}","{hk:'繁體',cn:'简体'}")
    subprocess.run(['node','--check'],input=template.split('<script>')[1].split('</script>')[0],text=True,check=True)
    payload=base64.b64encode(gzip.compress(bank.encode(),compresslevel=9,mtime=0)).decode()
    assert all(k=='@@DATA@@' for k in re.findall(r'@@[A-Z]+@@',template))
    return template.replace('@@DATA@@',payload)
def build():
    ap=argparse.ArgumentParser()
    ap.add_argument('--release',action='store_true',help='Require complete assessment forms')
    ap.add_argument('--out',type=Path,default=ROOT)
    ap.add_argument('--bank',type=Path,help='Optional local data for programmatic tests')
    ap.add_argument('--standalone',type=Path,help='Additional single-file Traditional Chinese version')
    a=ap.parse_args()
    d=data(a.release)
    bank=stringify(d)
    if a.bank:write(a.bank,bank)
    dest=a.out.resolve()
    dest.mkdir(parents=True,exist_ok=True)
    guide=glossary(rows(BANK/'glossary.psv'),d['lessons'],hk)
    traditional=page('hk',bank,d,guide)
    simple=page('cn',bank,d,guide)
    for name,txt in [('index.html',traditional),('zh-hk.html',traditional),('zh-cn.html',simple)]:
        write(dest/name,txt)
    if a.standalone:
        single=re.sub(r'<link rel="(?:icon|apple-touch-icon|manifest)".*?>\n','',traditional)
        write(a.standalone,single.replace('data-script="hk"','data-script="hk" data-standalone="yes"'))
    if dest!=ROOT:
        for name in FILES[3:]:
            if name!='sw.js':shutil.copyfile(ROOT/name,dest/name)
    sw=read(SRC/'worker.js')
    key=hashlib.sha256((traditional+simple+sw+read(ROOT/'manifest.webmanifest')).encode()).hexdigest()[:14]
    write(dest/'sw.js',sw.replace('@@TAG@@',key))
    print(f"{len(d['questions'])} questions, {len(d['lessons'])} topics. {key} in {dest}")
if __name__=='__main__':build()
