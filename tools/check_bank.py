"""Bank coverage and option-length checks. Ties are broken uniformly in the diagnostic."""
from collections import Counter,defaultdict
from statistics import mean
import re,sys,unicodedata
from build import load,cases
def measures(q,l):
    return [len(o[l].strip()) for o in q['options']]
def pick_prob(q,l,criterion):
    sizes=measures(q,l)
    extreme=criterion(sizes)
    return (1/sizes.count(extreme)) if sizes[q['answer']]==extreme else 0
def ident(q):
    return q.get('form','T' if q.get('kind') else 'O')+q['id'][0]
def show(qs):
    for q in qs:
        n=q['answer']
        def detail(lang):
            vals=measures(q,lang)
            val=vals.pop(n)
            return (str(val)+'/'+','.join(map(str,sorted(vals))))+' '+q['options'][n][lang]
        print(q['id'],detail('zh'),'|',detail('en'))
def report(data):
    print('Group | n | shortest/longest in Chinese | shortest/longest in English | unique topics')
    for k in sorted(set(ident(q) for q in data)):
        a=[q for q in data if ident(q)==k]
        print(k,len(a),' '.join('%.1f'%(100*mean(pick_prob(q,l,c) for q in a)) for l in ['zh','en'] for c in [min,max]),len(set(q['topicId'] for q in a)))
if __name__=='__main__':
    data=load('training')+list(cases())
    if len(sys.argv)==1:report(data)
    else:
        pat=sys.argv[1];fl=sys.argv[2] if len(sys.argv)>2 else 'max'
        languages=sys.argv[3:] or ['zh','en']
        if fl=='summary':report([q for q in data if re.match(pat,ident(q))])
        else:
            subset=[q for q in data if re.match(pat,ident(q)+q['id'][1:]) and (
             fl=='all' or any(pick_prob(q,l,max if fl=='max' else min)==1 for l in languages))]
            show(subset)
