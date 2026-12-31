import json,glob,re,notes
Q=json.load(open('/home/user/maps/content/quotas.json'))
W={"world":[10,15,17,11,7],"europe":[28,52,75,68,37],"middle-east":[12,24,33,30,16],"africa":[13,28,38,38,18],"central-south-asia":[10,25,42,38,20],"east-southeast-asia":[14,32,47,42,25],"americas":[10,22,35,30,13],"oceania":[0,3,9,9,4]}
import collections
C=collections.defaultdict(list)
def k(y): return 0 if y<1600 else 1 if y<1700 else 2 if y<1800 else 3 if y<1900 else 4
for f in glob.glob('/home/user/maps/content/maps/*.json'):
    r=json.load(open(f));C[r['part'],k(r['firstYear'])].append('*')
for i in notes.N:
    m=json.load(open(f's/{i}.json'));y=int(re.findall(r'1[5-9]\d\d',' '.join(m['pub']))[-1]);C[getattr(notes,'PART',{}).get(i,m['part']),k(y)].append(i)
t=0
for p in W:
    print(f'{p:20s}',' '.join(f"{len(C[p,j]):3d}/{round(W[p][j]*.3):<2d}" for j in range(5)));t+=sum(len(C[p,j]) for j in range(5))
print('total',t)
