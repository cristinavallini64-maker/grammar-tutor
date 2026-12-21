import json,re,sys,itertools
G='/home/claude/grammar-tutor/'
s=open(G+sys.argv[1],encoding='utf-8').read();i=s.index('const CFG=')+10;c=json.JSONDecoder().raw_decode(s[i:])[0]
def w(t):return set(re.findall(r"[a-z0-9']+",re.sub('_+',' ',t).lower().replace('’',"'")))-{'the','a','an','to','is','i','you','it','of','in','and','my'}
S=[]
for p in c['parts']:
  for k,e in enumerate(p['ex']):
    if e['type']=='story':
      for x in re.split(r'(?<=[.!?])\s+',re.sub(r'\{([^}]*)\}',r'\1',e['text'])):S.append((p['name']+str(k+1),x))
    else:
      for it in e['items']:S.append((p['name']+str(k+1),(it.get('pre','')+' '+it['q']).strip()))
J=lambda a,b:len(w(a)&w(b))/max(1,len(w(a)|w(b)))
n=0
for (la,a),(lb,b) in itertools.combinations(S,2):
  if len(w(a))>=4 and len(w(b))>=4 and J(a,b)>=.45:n+=1;print('DENTRO %.2f'%J(a,b),la,'|',a[:85],'||',lb,'|',b[:85])
o=open(G+sys.argv[2],encoding='utf-8').read()
old=[re.sub(r'<br>|___',' ',x) for x in re.findall(r'"(?:q|a)":\s*"((?:[^"\\]|\\.){12,400})"',o)]
old+=[re.sub(r'<br>|___',' ',a or b) for a,b in re.findall(r"""\b(?:q|a|s|sentence|en|it|wrong|correct|answer)\s*:\s*(?:"((?:[^"\\]|\\.){12,300})"|'((?:[^'\\]|\\.){12,300})')""",o)]
old=[re.sub(r'^[^:]*?(Completa|Riscrivi|Traduci|Scrivi)[^:]*:\s*','',x) for x in old]
m=0
for la,a in S:
  if len(w(a))<4:continue
  for b in old:
    if J(a,b)>=.5:m+=1;print('VECCHIA %.2f'%J(a,b),la,'|',a[:80],'||',b[:80]);break
print('coppie simili dentro',n,'| simili alla pagina vecchia',m,'| frasi vecchie lette',len(old))
