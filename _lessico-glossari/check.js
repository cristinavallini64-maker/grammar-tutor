const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');let bad=0,tot=0;
const old=fs.existsSync('/home/claude/lex.json')?JSON.parse(fs.readFileSync('/home/claude/lex.json')):{};
for(const u of ['starter-abc','starter-def','u1','u2','u3','u4','u5','u6','u7','u8','u9','u10']){
 const h=fs.readFileSync(R+`/lessico-${u}.html`,'utf8');const js=[...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(x=>x.includes('const CFG='));
 const m={exports:{}};new Function('module',js)(m);const {W,check,answers}=m.exports;
 const dup={};for(const w of W){for(const d of [0,1]){tot++;const all=(d?[w.it,...w.ai]:[w.en,...w.ae]).flatMap(x=>[x,...x.split(' / ')]);
   for(const v of all)if(check(w,d,v)!==2){bad++;console.log(u,'RIFIUTA',d,w.en,'|',v,check(w,d,v));}}
  const o=W.filter(x=>x!==w&&x.en!==w.en&&check(w,0,x.en)===2).map(x=>x.en);if(o.length)dup[w.it]=[w.en,...o].join(', ');
  const o1=W.filter(x=>x!==w&&check(w,0,x.en)===1).map(x=>x.en);if(o1.length)console.log(u,'REFUSO?',w.en,o1);}
 console.log(u,'accetta anche:',JSON.stringify(dup));
 if(old[u]){const E=new Set(W.flatMap(w=>answers(w,0)));const n=s=>s.toLowerCase().replace(/[’]/g,"'").replace(/\(.*?\)/g,'').replace(/[.…?!,]/g,'').replace(/\b(my|your) /g,'').trim();
  const miss=[...new Set(old[u].L.flatMap(l=>(l.exercises||[]).filter(x=>x.type=='lv1').map(x=>x.en)))].filter(e=>!e.split(' / ').some(p=>W.some(w=>check(w,0,p)===2)));console.log('   non più presenti:',miss.join(' | '));}
}
console.log('controlli',tot,'rifiutate',bad);
