import json,re,os,auto,notes
H=[]
for i,n in notes.N.items():
    if not os.path.exists(f'o/{i}.json'): print('not read',i);continue
    try: y,c=auto.covers(i)
    except Exception as e: print('error',i,e);continue
    o=json.load(open(f'o/{i}.json'));W,Hh=o['w'],o['h'];cr=n.get('c') or [0,0,W,Hh]
    for x,yy,w,h,t,conf in c:
        cx,cy=x+w/2,yy+h/2
        if not(cr[0]<=cx<=cr[0]+cr[2] and cr[1]<=cy<=cr[1]+cr[3]): continue
        if any(p[0]-8<=cx<=p[0]+p[2]+8 and p[1]-8<=cy<=p[1]+p[3]+8 for p in n['p']): continue
        H.append([i,max(0,round(x-60)),max(0,round(yy-40)),round(w+120),round(h+80),t,conf])
json.dump(H,open('missed.json','w'));print(len(H),'hits on',len({h[0] for h in H}),'maps')
