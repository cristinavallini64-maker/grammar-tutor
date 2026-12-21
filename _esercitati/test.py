import sys,json,re
from playwright.sync_api import sync_playwright as P
f=sys.argv[1]
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'],timeout=20000)
    g=b.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)));g.set_default_timeout(8000)
    g.route('**/tracker.js*',lambda r:r.fulfill(body='',content_type='text/javascript'));g.route('**/fonts.*',lambda r:r.abort())
    g.goto('file:///home/claude/grammar-tutor/'+f,wait_until='domcontentloaded')
    r=g.evaluate("""()=>{const bad=[];let n=0;EX.forEach(e=>{
      if(e.type==='word'){e.items.forEach((it,i)=>{it.acc.forEach(a=>{n++;if(!wordOk(a,it.acc,e.part))bad.push([e.label,i+1,'acc',a])});
         const q=it.q.split('______');if(q.length!==2)bad.push([e.label,i+1,'gap?',it.q]);});}
      else if(e.type==='sent'){e.items.forEach((it,i)=>it.acc.forEach(a=>{n++;if(!sentOk(a,it.acc))bad.push([e.label,i+1,'sent',a])}));}
      else if(e.type==='story'){const k=(e.text.match(/\\{[^}]+\\}/g)||[]).length;if(k!==e.keys.length||e.why.length!==k)bad.push([e.label,'gaps',k,e.keys.length,e.why.length]);
         e.keys.forEach((ks,i)=>ks.forEach(a=>{n++;if(!grade(e,e.keys.map((x,j)=>j===i?a:x[0]))[i])bad.push([e.label,i+1,'story',a])}));}
      else{e.items.forEach((it,i)=>{n++;if(grade(e,e.items.map((x,j)=>j===i?x.model:''))[i]!==1)bad.push([e.label,i+1,'rx',it.model,norm(it.model)])});}
      if((e.items||e.keys).length!==10)bad.push([e.label,'n',(e.items||e.keys).length]);});return [n,bad]}""")
    print('controlli',r[0],'problemi',len(r[1]),'errori pagina',er)
    for x in r[1]:print('  ',x)
    # risposte sbagliate tipiche che NON devono passare
    W=g.evaluate("""(ws)=>ws.map(([lab,i,v])=>{const e=EX.find(x=>x.label===lab);return [lab,i,v,e.type==='word'?wordOk(v,e.items[i-1].acc,e.part):e.type==='trans'?grade(e,e.items.map((x,j)=>j===i-1?v:''))[i-1]:sentOk(v,e.items[i-1].acc)]})""",json.loads(sys.argv[2]) if len(sys.argv)>2 else [])
    for x in W:print('  sbagliata accettata!' if x[3] else '  ok rifiutata',x[:3])
