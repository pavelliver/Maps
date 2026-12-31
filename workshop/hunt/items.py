import json,re,os,time,urllib.request
H={'User-Agent':'map-game-research/0.1 (low volume)'};os.makedirs('item',exist_ok=True)
ids=[l.strip() for l in open('order2.txt') if l.strip()]
for i in ids:
    if os.path.exists(f'item/{i}.json'): continue
    for t in range(4):
        try:
            d=json.load(urllib.request.urlopen(urllib.request.Request(f'https://www.loc.gov/item/{i}/?fo=json&at=item',headers=H),timeout=60))['item']
            json.dump({k:d.get(k) for k in ('title','date','created_published','contributor_names','contributors','rights','rights_information','rights_advisory','access_restricted','notes','repository','other_title','item')},open(f'item/{i}.json','w'),ensure_ascii=False);break
        except Exception as e: err=str(e)[:60];time.sleep(4+4*t)
    else: print('FAILED',i,err,flush=True)
    time.sleep(1.3)
print('finished',flush=True)
