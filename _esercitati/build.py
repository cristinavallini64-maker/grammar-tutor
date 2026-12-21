import json,re,sys,importlib
sys.path.insert(0,'/home/claude/u8')
m=importlib.import_module(sys.argv[1]);G='/home/claude/grammar-tutor/'
s=open(G+'esercitati-u6.html',encoding='utf-8').read()
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:60],s.count(a)); s=s.replace(a,b)
i=s.index('const CFG=')+10;_,e=json.JSONDecoder().raw_decode(s[i:])
M=m.META;N=M['n'];NM=M.get('name','Unit %s'%N);PG=M.get('page','Esercitati Unit %s – F'%N)
cfg=dict(key='esercitati-%s-v1'%(N if isinstance(N,str) else 'u%d'%N),parts=m.P,levels=[{'title':'★ %s %d'%(p['name'],k+1)} for p in m.P for k in range(len(p['ex']))])
s=s[:i]+json.dumps(cfg,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')+s[i+e:]
a=s.index('const WR={');b=s.index('(function(){',a)
s=s[:a]+'const WR='+json.dumps(m.WR,ensure_ascii=False)+';\n'+s[b:]
R('<title>Unit 6 · Esercitati — Comparatives, superlatives, too / enough, suggestions</title>','<title>%s</title>'%M['title'])
s=re.sub(r'<meta name="description" content="[^"]*">','<meta name="description" content="%s">'%M['desc'],s,1)
R('EF_PAGE_NAME="Esercitati Unit 6 – F"','EF_PAGE_NAME="%s"'%PG)
R('<span class="logo">Unit 6 · Esercitati</span><span class="logo-sub">The Foundations · The Big Screen</span>','<span class="logo">%s · Esercitati</span><span class="logo-sub">%s</span>'%(NM,M['sub']))
R('<b>undici tipi di esercizio</b>','<b>%s tipi di esercizio</b>'%M['count'])
R('"writing:Unit 6 – traccia "','"writing:%s – traccia "'%NM)
R('Sezione Writing in fondo alla pagina Esercitati Unit 6','Sezione Writing in fondo alla pagina Esercitati %s'%NM)
R('scrivi <b>80–100 parole</b>','scrivi <b>%d–%d parole</b>'%(m.WR['min'],m.WR['max']))
R('\nconst esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");','\nconst esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");\nconst fmtQ=s=>esc(s).replace(/\\[\\[(.+?)\\]\\]/g,"<u>$1</u>");')
R('<span>${esc(it.q)}</span><textarea','<span>${fmtQ(it.q)}</span><textarea')
R('.btn.redo{','.items u{text-decoration-thickness:2px;text-underline-offset:3px;font-weight:700;}\n.btn.redo{')
assert 'Unit 6' not in s.replace('Lessico Unit 6',''), [x for x in re.findall(r'.{40}Unit 6.{20}',s)][:5]

if getattr(m,'DIAG',None):
    k='const a=norm(v),E=exp.map(norm),m=[];if(!a)return ["non hai scritto niente"];'
    assert s.count(k)==1; s=s.replace(k,k+m.DIAG)
open(G+'esercitati-%s.html'%(N if isinstance(N,str) else 'u%d'%N),'w',encoding='utf-8').write(s)
print('ok',len(m.P),'tipologie',sum(len(x['items']) if 'items' in x else len(x['keys']) for p in m.P for x in p['ex']),'item')
