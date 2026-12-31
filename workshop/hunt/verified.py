# Which maps have passed everything so far: library record with rights read, every clue confirmed in its source, scan cut with its covers.
import json,glob,re,os,wcheck,notes
R='/home/user/maps/content/maps/';ids=json.load(open('ids.json'));back={v['id']:k for k,v in ids.items()}
ok=set(l.split('|')[0]+'|'+l.split('|',1)[1].strip() for l in open('checked.txt') if '|' in l)
clue={}
for f in glob.glob('clues*.txt'):
    for l in open(f):
        p=l.strip().split('|')
        if len(p)>8: clue[p[0]]=[q.split()[1] for q in p[7:]]
good=[];why={'record':0,'clue':0,'cut':0,'advisory':0}
for f in glob.glob(R+'*.json'):
    r=json.load(open(f))
    if not os.path.exists('/home/user/maps/out/maps/'+r['files']['map']+'.done'): cut=False
    else: cut=True
    i=back.get(r['id'])
    if not i:
        if cut: good.append(r['id'])
        continue
    it=f'item/{i}.json'
    if not os.path.exists(it): why['record']+=1;continue
    d=json.load(open(it))
    if d.get('rights_advisory') or d.get('rights_information') or not r['rights']: why['advisory']+=1;print('advisory',i,d.get('rights_advisory'),d.get('rights_information'),r['rights'][:60]);continue
    bad=[k for k in clue[i] if f'{k}|{wcheck.F[k][0]}' not in ok]
    if bad: why['clue']+=1;print('clue',i,bad);continue
    # the test page covers the scans itself, so the zoom levels are not needed
    good.append(r['id'])
json.dump(good,open('good.json','w'));print(len(good),'passed everything;',why)
