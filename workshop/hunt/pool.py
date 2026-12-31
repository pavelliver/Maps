import json,re,collections
D=json.load(open('pool.json'));used={json.load(open(f))['windowEvidence']['catalogueLink'].rstrip('/').split('/')[-1] for f in __import__('glob').glob('/home/user/maps/content/maps/*.json')}|{'2018693876','2013593060','98687106','2014588799'}
BAD=re.compile(r"sanborn|county|counties|township|fortress of|\bforts? |plans? of|plan de|plano de|papers|city of|ciudad|ville de|railroad|view of|vue d|panoram|fortificat|collection|battle|bataille|siege|geolog|harbou?r|\bport |puerto|\bbay\b|bah[ií]a|\brade\b|camp |encamp|lots|land claims|estate|river from|survey|insurance|washington, d|district of columbia|philadelphia|new york|boston|charleston|ward |farm|manor|sketch of the|topographical map of|route of|road from|\broads\b|virginia|carolina|pennsylvania|new jersey|connecticut|maryland|massachusetts|new hampshire|new england|georgia|florida|louisiana|ohio|kentucky|tennessee|michigan|illinois|indiana|wisconsin|iowa|vermont|maine|rhode|delaware|texas|california|oregon|kansas|nebraska|missouri|arkansas|alabama|mississippi|chesapeake|long island|hudson|lake champlain|quebec|montreal|postcard|road map|street|harmon|hotchkiss|ozu\b|ōezu|castle|jō |shiro|ezu$|game",re.I)
def firm(x):
    p=' '.join(x['pub'])+' ';ys=re.findall(r'(?<!\d)(1[5-9]\d\d)(?!\d)',p)
    if not ys: return None
    if re.search(r'1[5-9]\d\d\s?\?|1[5-9]\d-|ca\.? ?1[5-9]|approximately|between|\b1[5-9]\d\?|not (before|after)|1[5-9]\d\d ?[-/] ?1?\d',p): return None
    y=sorted(set(map(int,ys)))
    return y[-1] if y[-1]-y[0]<=0 else None
def part(x):
    L=' '.join(x['loc']).lower();t=(x['title']+' '+L).lower()
    R=[('world',r'earth \(planet\)|\bworld\b|orbis|mappemonde|mapa ?mundi|hemisph|monde|terrarum'),('oceania',r'australia|new zealand|oceania|pacific|polynes|hawaii|new holland|nouvelle hollande|van diemen|mer du sud|south sea|fiji|samoa|new guinea|tasmania'),
     ('central-south-asia',r'\bindia\b(?! ?n)|hindoo|hindu|indost|indes orientales|afghan|tartar|central asia|turkestan|tibet|ceylon|sri lanka|bengal|mogol|mogul|pakistan|kashmir|nepal|bukhara|siberia|mongolia|zentral-asien|asie centrale|russian central'),
     ('east-southeast-asia',r'china|chine|japan|japon|nihon|korea|corea|coree|chōsen|manchuria|indochin|vietnam|siam|thailand|burma|birman|philippin|filipin|java|sumatra|borneo|indonesia|east indies|southeast asia|malay|malac|formosa|taiwan|zhongguo|da qing|sinae|iaponia|tonkin|annam|asia|asie'),
     ('middle-east',r'turk|ottoman|persia|perse|arabi|palestin|terra sancta|holy land|syria|iran\b|iraq|middle east|mesopotam|israel|anatol|asia minor|armenia|caucas|georgia \(republic|jerusal|levant|euphrat|osman'),
     ('africa',r'afri|egypt|nile|nubia|abyss|ethiop|congo|sudan|morocc|maroc|barbar|algeri|tunis|guin[ée]|madagas|cape of good|senegal|nigeria|zanzibar|transvaal|rhodesia|angola|mozambi|niger|somali|erit?rea|tripoli|libya|sahara|liberia'),
     ('americas',r'americ|mexic|brazil|bresil|peru|chile|argentin|plata|colombia|venezuel|cuba|west indi|antill|caribb|canada|guiana|patagon|magellan|ecuador|bolivia|panama|central am|nueva espa|nouvelle france|new france|haiti|hispaniola|santo domingo|jamaica|united states|états-unis|paraguay|uruguay|granada'),
     ('europe',r'europ|franc|german|deutsch|ital|spain|españ|espagn|hispan|portug|russ|pol(and|ogne|onia|sk)|brit|engl|scot|schott|irel|irland|hibern|greec|grec|balkan|austri|österr|hungar|ungar|hongr|scandin|swed|suec|sverig|norw|norg|denmark|dan(ia|mark|emark)|netherl|nederl|belg|holland|switz|helvet|suisse|danub|donau|ukrain|bohem|mediterr|black sea|mer noire|baltic|crimea|krim|rom(ania|ânia)|bulgar|serb|icel|islande|sicil|sardin|corsic|venet|tuscan|toscan|prussia|preuss|bavar|bayern|saxon|sachsen|lithuan|livon|transylv|walach|moldav|tyrol|finland')]
    for n,r in R:
        if re.search(r,L): return n
    for n,r in R:
        if re.search(r,t): return n
    return None
P=[(1500,1599),(1600,1699),(1700,1799),(1800,1899),(1900,1930)]
G=collections.defaultdict(list);why=collections.Counter()
for x in D:
    if x['id'] in used: continue
    if x['id'].startswith('2021668') and 'World Digital' in ' '.join(x['notes']): why['wdl']+=1; wd=True
    else: wd=False
    if BAD.search(x['title']): why['title']+=1;continue
    y=firm(x)
    if y is None or not 1500<=y<=1930: why['date']+=1;continue
    if not x['img']: why['noimg']+=1;continue
    p=part(x)
    if not p: why['part']+=1;continue
    k=next(i for i,(a,b) in enumerate(P) if a<=y<=b);x['y']=y;x['p']=p;x['wd']=wd;G[p,k].append(x)
json.dump({f'{a}|{b}':v for (a,b),v in G.items()},open('boxes.json','w'))
Q={"world":[10,15,17,11,7],"europe":[28,52,75,68,37],"middle-east":[12,24,33,30,16],"africa":[13,28,38,38,18],"central-south-asia":[10,25,42,38,20],"east-southeast-asia":[14,32,47,42,25],"americas":[10,22,35,30,13],"oceania":[0,3,9,9,4]}
if __name__=='__main__':
    print(len(D),dict(why));print('have (of them World Digital Library) / need for 300 / need for 1000')
    for p in Q: print(f'{p:20s}',' '.join(f"{len(G[p,i]):4d}({sum(x['wd'] for x in G[p,i])})/{round(Q[p][i]*.3)}/{Q[p][i]:<3d}" for i in range(5)))
