import re,glob,sys,wcheck
used={};order=[]
for f in sorted(glob.glob('clues*.txt'),key=lambda x:int(re.findall(r'\d+',x)[0])):
    for l in open(f):
        p=l.strip().split('|')
        if len(p)>8 and p[0] in __import__('notes').N:
            for q in p[7:]:
                k=q.split()[1]
                if k not in used: used[k]=0;order.append(k)
                used[k]+=1
S=set('the a an of in and to by was is it its with for from that this on at as had has not no one are were be or into until than there their they'.split())
def best(k):
    t,p,_=wcheck.F[k];s=wcheck.text(p);L=[x.strip() for x in re.split(r'(?<=[.!?])(?:\[\w+\])*\s+|\n',s) if 25<len(x)<900];W={w.lower() for w in re.findall(r"[A-Za-zÀ-ÿ]{4,}",t)}-S;R=[]
    for y in dict.fromkeys(re.findall(r'\b1[0-9]\d\d\b',t)):
        C=[x for x in L if y in x and 'wt":' not in x]
        if not C: R.append(f'   {y}: NOT ON THE PAGE');continue
        b=max(C,key=lambda x:len(W&{w.lower() for w in re.findall(r"[A-Za-zÀ-ÿ]{4,}",x)})-len(x)/600);i=b.find(y);a=max(0,min(i-110,len(b)-200));R.append(f'   {y}: {b[a:a+200]}')
    return R
if __name__=='__main__':
    a,b=map(int,sys.argv[1:3]);print(len(order),'facts used')
    for k in order[a:b]:
        try: r=best(k)
        except Exception as e: r=['   PAGE MISSING '+str(e)[:50]]
        print(f'{k} [{wcheck.F[k][1]}] {wcheck.F[k][0]}');print('\n'.join(r) or '   (no year)')
