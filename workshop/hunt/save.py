import json,notes
S=[]
for i,n in notes.N.items():
    m=json.load(open(f's/{i}.json'));S.append(dict(item=i,part=notes.PART.get(i,m['part']),title=m['title'],published=m['pub'],makers=m['who'],url=m['url'],sha256=m['sha256'],crop=n.get('c'),covers=n['p']))
json.dump(S,open('/home/user/maps/content/selection.json','w'),ensure_ascii=False,indent=1)
R=[dict(zip(('part','item','title','reason'),l.rstrip('\n').split('|',3))) for l in open('out.txt') if l.count('|')>=3]
json.dump(R,open('/home/user/maps/content/passed-over.json','w'),ensure_ascii=False,indent=1);print(len(S),'chosen',len(R),'passed over')
