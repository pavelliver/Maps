import re,html,time,urllib.request,urllib.parse,urllib.error,os,sys,glob
F={}
for f in sorted(glob.glob('facts*.py')): d={};exec(open(f).read(),d);F.update(d['F'])
def text(p):
    fn='wiki/'+re.sub(r'\W','_',p)+'.txt'
    if not os.path.exists(fn):
        for a in range(5):
          try:
            time.sleep(1.7);d=urllib.request.urlopen(urllib.request.Request('https://en.wikipedia.org/wiki/'+urllib.parse.quote(p.replace(' ','_')),headers={'User-Agent':'map-game-research/0.1 (low volume)'}),timeout=40).read().decode();break
          except urllib.error.HTTPError as e:
            if e.code!=429 or a==4: raise
            time.sleep(15*(a+1))
        d=re.sub(r'<(style|script)[^>]*>.*?</\1>|<sup[^>]*class="reference.*?</sup>','',d,flags=re.S);d=html.unescape(re.sub(r'<[^>]+>','',re.sub(r'</(p|li|td|th|tr|h\d)>','\n',d)));open(fn,'w').write(re.sub(r'[ \t\xa0]+',' ',d))
    return open(fn).read()
bad=[]
if __name__=='__main__':
    seen=set(open('checked.txt').read().split('\n')) if os.path.exists('checked.txt') else set()
    for k,(t,p,w) in F.items():
        if f'{k}|{t}' in seen: continue
        try: s=text(p)
        except Exception as e: print('NO PAGE',k,p,str(e)[:40]);continue
        S=[x for x in re.split(r'(?<=[.!?])\s+|\n',s) if all(re.search(q,x) for q in w)]
        if not S:
            i=[x for x in (s[max(0,m.start()-200):m.end()+200] for m in re.finditer(w[0],s)) if all(re.search(q,x) for q in w)];S=['~ '+x.replace('\n',' ') for x in i[:1]]
        if S: print('ok',k,'::',min(S[:4],key=lambda x:abs(len(x)-160))[:230].strip());open('checked.txt','a').write(f'{k}|{t}\n')
        else: print('NOT FOUND',k,p,w)
