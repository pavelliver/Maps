import json,re,os,sys,time,urllib.request,hashlib
from concurrent.futures import ThreadPoolExecutor
H={'User-Agent':'map-game-research/0.1 (low volume)'};P={x['id']:x for x in json.load(open('pool.json'))}
for x in json.load(open('../hunt/hunt.json')): P.setdefault(x['id'],x)
L=[(l.split()[0],i) for l in open(sys.argv[1]) for i in l.split()[1:]]
def get(u,t=180): return urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=t).read()
def one(a):
    part,i=a;p=f's/{i}.jpg';m=f's/{i}.json'
    if os.path.exists(m): return
    for t in range(4):
        try:
            x=P.get(i,{})
            if not x.get('pub'):
                it=json.loads(get(f'https://www.loc.gov/item/{i}/?fo=json&at=item,resources',60));d=it['item'];x=dict(id=i,date=str(d.get('date')),title=d.get('title'),who=[c for c in (d.get('contributor_names') or [])],pub=d.get('created_published') or [],notes=d.get('notes') or [],img=(d.get('image_url') or [None])[-1])
            b=re.sub(r'/full/.*','',x['img']);info=json.loads(get(b+'/info.json',60));W,Hh=info['width'],info['height']
            u=f"{b}/full/{'!7000,7000' if max(W,Hh)>7000 else 'full'}/0/default.jpg";d=get(u)
            if d[:2]!=b'\xff\xd8': raise Exception('no jpeg')
            open(p,'wb').write(d);json.dump(dict(id=i,part=part,url=u,sha256=hashlib.sha256(d).hexdigest(),orig=[W,Hh],title=x['title'],who=x['who'],pub=x['pub'],notes=x['notes'],date=x['date']),open(m,'w'),ensure_ascii=False);print('ok',i,W,Hh,len(d)//1000,flush=True);return
        except Exception as e: err=str(e)[:70];time.sleep(3+5*t)
    print('FAILED',i,err,flush=True)
with ThreadPoolExecutor(3) as e: list(e.map(one,L))
print('finished',flush=True)
