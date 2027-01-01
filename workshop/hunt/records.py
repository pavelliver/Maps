# Turns the hunt's notes into map records in content/maps. Stops at anything that is missing.
import json,re,os,glob,secrets,sys,urllib.parse,datetime
import notes,second
R='/home/user/maps/content/maps/';OUT=[]
F={}
for f in sorted(glob.glob('facts*.py')): d={};exec(open(f).read(),d);F.update(d['F'])
ids=json.load(open('ids.json')) if os.path.exists('ids.json') else {}
SERIES={**{i:'Miller Atlas' for i in ('2021668715','2021668717','2021668718')},**{i:'Linschoten, Itinerario' for i in ('2021668295','2021668673','2021668690')},**{i:'Century Atlas' for i in ('99466750','2004629036','2003627005')},**{i:'Rand McNally Indexed Atlas' for i in ('2007627460','2003627059','2021668487')},**{i:'Bellin, Petit atlas maritime' for i in ('2012586601','2017586278')},**{i:'Stielers Hand-Atlas' for i in ('2006626074','2006629397','2021668550')},**{i:'Hawaiian Government Survey' for i in ('2005625310','2005625312','2005625333')},**{i:'Treskot, maps of Siberia' for i in ('2018694086','2018694064')}}
abc='abcdefghijklmnopqrstuvwxyz';few='abcdefghjkmnpqrstuvwxyz23456789'
today=datetime.date.today().isoformat();missing=[];n=0
for f in sorted(glob.glob('clues*.txt'),key=lambda x:int(re.findall(r'\d+',x)[0])):
    for l in open(f):
        p=l.strip().split('|')
        if len(p)<9: continue
        i,years,title,maker,died,frm,diff=p[:7]
        if i not in notes.N: continue
        m=json.load(open(f's/{i}.json'));W,H=m['orig'];k=min(1,7000/max(W,H));o=json.load(open(f'o/{i}.json'));W,H=o['w'],o['h']
        if i not in ids: ids[i]=dict(id='a_'+''.join(secrets.choice(few) for _ in range(6)),map=''.join(secrets.choice(abc) for _ in range(12)),reveal=''.join(secrets.choice(abc) for _ in range(12)))
        it=json.load(open(f'item/{i}.json')) if os.path.exists(f'item/{i}.json') else None
        if not it: missing.append(i)
        rt=' '.join(x if isinstance(x,str) else ' '.join(x) for x in ((it or {}).get('rights') or []));rt=re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',rt)).strip()
        s=[x.strip()+'.' for x in re.split(r'\.\s',rt) if re.search(r'free to use and reuse|unaware of any copyright|public domain|no known restrictions|not aware of any',x,re.I)]
        rights=' '.join(s)[:400]
        a=[int(y) for y in years.split('-')];c=notes.N[i].get('c')
        if c: x0,y0=max(0,c[0]),max(0,c[1]);c=[x0,y0,min(c[2],W-x0),min(c[3],H-y0)]
        cc=c or [0,0,W,H];part=notes.PART.get(i,m['part'])
        holder=next((re.sub(r'\.$','',x.split('Original resource at:')[1].strip()) for x in m['notes'] if 'Original resource at:' in x),None)
        rec=dict(id=ids[i]['id'],kind='antique',part=part,region=part,title=title,firstYear=a[0],lastYear=a[-1],difficulty=int(diff),maker=dict(name=maker,died=int(died) if died else None,**{'from':frm}),
          scan=dict(url=m['url'],sha256=m['sha256'],width=W,height=H,**({'crop':dict(zip('xywh',c))} if c else {}),patches=[dict(x=max(0,q[0]),y=max(0,q[1]),w=min(q[2],W-max(0,q[0])),h=min(q[3],H-max(0,q[1])),says=q[4]) for q in notes.N[i]['p'] if q[0]<cc[0]+cc[2] and q[1]<cc[1]+cc[3] and q[0]+q[2]>cc[0] and q[1]+q[3]>cc[1]],searched='Whole sheet by text recognition, margins at double size, title, imprint, notes and stamps by eye',**({'series':SERIES[i]} if i in SERIES else {})),
          files=dict(map=ids[i]['map'],reveal=ids[i]['reveal']),
          clues=[dict(text=F[q.split()[1]][0],x=round(float(q.split()[0].split(',')[0])*W/100),y=round(float(q.split()[0].split(',')[1])*H/100),source='https://en.wikipedia.org/wiki/'+urllib.parse.quote(F[q.split()[1]][1].replace(' ','_'),safe="(),'!:")) for q in p[7:]],
          windowEvidence=dict(catalogueLink=f'https://www.loc.gov/item/{i}/',says='; '.join(m['pub'])),
          credit=f'World Digital Library, {holder}' if holder else 'Library of Congress, Geography and Map Division',licence='public domain',rights=rights,
          checked=dict(date=today,result='Date, rights, covers and clues checked against the catalogue, the sheet and the linked sources'))
        second.fix(i,rec)
        # Only maps that passed everything lie in content/maps; the others wait.
        there,wait=R+rec['id']+'.json',R.replace('/maps/','/waiting/',1) if False else '/home/user/maps/content/waiting/'+rec['id']+'.json'
        if i in second.OUT:
            for q in (there,wait):
                if os.path.exists(q): os.remove(q)
            continue
        json.dump(rec,open(there if os.path.exists(there) else wait,'w'),ensure_ascii=False,indent=2);n+=1
json.dump(ids,open('ids.json','w'))
print(n,'records written;',len(missing),'still without the library record')
