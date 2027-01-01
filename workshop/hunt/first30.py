# The first 30 maps are not in the hunt's notes: their corrections are applied to the last saved state.
import json,subprocess,second
ids={v['id'] for v in json.load(open('ids.json')).values()};R='/home/user/maps';n=0
for f in subprocess.run(['git','ls-tree','--name-only','d5a15c0b','content/maps/'],cwd=R,capture_output=True,text=True).stdout.split():
    i=f.split('/')[-1][:-5]
    if i in ids: continue
    r=json.loads(subprocess.run(['git','show','d5a15c0b:'+f],cwd=R,capture_output=True,text=True).stdout);old=json.dumps(r);second.fix(r['windowEvidence']['catalogueLink'].split('/')[-2],r)
    if json.dumps(r)!=old: r['checked']['date']='2027-01-01';json.dump(r,open(f'{R}/{f}','w'),ensure_ascii=False,indent=2);n+=1;print('corrected',r['title'])
print(n,'of the first maps corrected')
