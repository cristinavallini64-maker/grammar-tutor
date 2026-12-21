# Costruisce le pagine Lessico della F (glossario + esercizio nei due versi) da glossari.txt
# riga: inglese ~ altre risposte = italiano ~ altre risposte # significato/nota
import re,json,os
H=os.path.dirname(os.path.abspath(__file__));R=os.path.dirname(H)
src=open(R+'/esercitati-u6.html',encoding='utf-8').read()
CSS=re.search(r'<style>.*?</style>',src,re.S).group(0)
T=open(H+'/template.html',encoding='utf-8').read()
def sp(x): return [y.strip() for y in x.split(' ~ ')]
units=[];g=None
for n,l in enumerate(open(H+'/glossari.txt',encoding='utf-8'),1):
    l=l.strip()
    if not l: continue
    if l[0]=='@':
        a,b,c=[x.strip() for x in l[1:].split('|')];units.append(dict(id=a,name=b,desc=c,g=[]))
    elif l[0]=='*': units[-1]['g'].append([l[1:].strip(),[]])
    else:
        note=''
        if ' # ' in l: l,note=l.split(' # ',1)
        assert l.count(' = ')==1,(n,l)
        en,it=[sp(x) for x in l.split(' = ')]
        units[-1]['g'][-1][1].append([en[0],it[0],note.strip(),en[1:],it[1:]])
for u in units:
    page='Lessico '+(u['name'] if u['name'].startswith('Unit') else {'starter-abc':'Starter A–C','starter-def':'Starter D–F'}[u['id']])+' – F'
    old=open(R+'/vecchi/lessico-'+u['id']+'.html',encoding='utf-8').read() if os.path.exists(R+'/vecchi/lessico-'+u['id']+'.html') else ''
    m=re.search(r'EF_PAGE_NAME="([^"]*)"',old)
    if m: page=m.group(1)
    lv=[{'title':'★ '+d+' · '+g} for d in('IT→EN','EN→IT') for g,_ in u['g']]
    cfg=json.dumps(dict(key='lessico2-'+u['id'],unit=u['name'],g=u['g'],levels=lv),ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
    h=T.replace('%%CSS%%',CSS).replace('%%CFG%%',cfg).replace('%%PAGE%%',page).replace('%%TIT%%','Le parole '+('della ' if u['name'].startswith('Unit') else 'dello ')+u['name']).replace('%%NAME%%',u['name']).replace('%%DESC%%',u['desc'])
    assert '%%' not in h
    open(R+'/lessico-'+u['id']+'.html','w',encoding='utf-8').write(h)
    print(u['id'],page,len(u['g']),'gruppi',sum(len(x[1]) for x in u['g']),'parole')
