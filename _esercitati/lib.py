import re,json
R='https://cristinavallini64-maker.github.io/grammar-tutor/'
def V(a):
    out=[a]
    for x,y in [(r'^will ',"'ll "),(r'^am not ',"'m not "),(r'^am ',"'m "),(r'^is not ',"'s not "),(r"^isn't ","'s not "),(r'^is ',"'s "),(r'^are not ',"'re not "),(r"^aren't ","'re not "),(r'^are ',"'re ")]:
        if re.search(x,a): out.append(re.sub(x,y,a))
    for s in ['I','you','he','she','it','we','they','You','He','She','It','We','They']:
        for o in list(out):
            if re.search(r'\b%s will\b'%s,o): out.append(re.sub(r'\b%s will\b'%s,s+"'ll",o))
    return list(dict.fromkeys(out))
def word(title,rows):  # rows: (q, acc|[acc], why)
    return {'type':'word','title':title,'items':[{'q':q,'acc':[v for a in (A if isinstance(A,list) else [A]) for v in V(a)],'why':w} for q,A,w in rows]}
def kwt(title,rows):   # (pre, key, q, acc, why)
    return {'type':'word','title':title,'items':[{'q':q,'acc':[v for a in (A if isinstance(A,list) else [A]) for v in V(a)],'why':w,'pre':p,'key':k} for p,k,q,A,w in rows]}
def sent(title,rows):  # (q, [acc...], why)
    return {'type':'sent','title':title,'items':[{'q':q,'acc':[v for a in A for v in V(a)],'model':A[0],'why':w} for q,A,w in rows]}
def story(title,text,keys,why):
    return {'type':'story','title':title,'text':text,'keys':[[v for a in k for v in V(a)] for k in keys],'why':why}
def trans(title,rows): # (it, rx, model, why)
    for _,rx,m,_ in rows: re.compile(rx)
    return {'type':'trans','title':title,'items':[{'q':q,'rx':rx,'model':m,'why':w} for q,rx,m,w in rows]}
