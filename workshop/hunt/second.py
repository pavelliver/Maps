# Second check (1 January 2027). Positions are percent of the map as players see it. P: new place of a clue, S: shift in pixels of the 400-wide close-up,
# T: new text, Q: more covers (x1,y1,x2,y2,what it says), OUT: maps that failed and why.
P={('gm71005089',2):(50,7),('2003684535',2):(20.5,29.6),('2017586294',1):(63,84.4),('2006458642',2):(66,85),('gm71005225',2):(27,36.5),('2009583840',3):(52.6,67.6),('2004626017',3):(43.2,48.9),('2021668718',1):(62,74),('2013593018',1):(14.8,57.2),('2021668722',2):(20.7,59.2)}
S={('2004629243',1):(67,41),('2018693937',2):(5,83),('2013585226',1):(-45,-2),('2013585226',2):None,
   ('2021668673',1):(55,-68),('2021668431',2):(75,-150),('2021668418',1):(-130,57),('2021668454',2):(65,-130),('97683562',2):(-160,30),('2015591061',2):(-50,-50),('84696976',1):(-20,-120)}
T={('2013585226',2):'The Jesuit Pedro Murillo Velarde is named as the author. His map of 1734 was the first scientific one of the Philippines.',
   ('gm71005225',2):'The red area is the French concession, as the note beside it says. France got it in 1849.',
   ('2015591084',1):"The marches of Napoleon's army are drawn all the way to Moscow. He entered the city in 1812.",
   ('2021668695',2):'A man in local dress stands in front of the town. That is the style of the Civitates Orbis Terrarum, printed in Cologne from 1572.',
   ('2021668689',3):"Jodocus Hondius printed this map. He published Mercator's atlas again in 1606.",
   ('2021668673',1):'Hormuz lies at the mouth of the Gulf. Portugal lost it to Persia and England in 1622.',
   ('2013593018',1):'The Suez Canal is drawn and named. It opened in November 1869.',
   ('2021668722',2):'This strip of coast, labelled Nueva Guinea, is the first part of Australia that was ever charted. Willem Janszoon did so in 1606.'}
Q={'2021668638':[(20.9,17.4,22.5,20.8,'1566 on the ribbon')],'2021668301':[(45.2,90.0,48.5,92.4,'pencilled 1953')],'2021668391':[(23.0,20.6,28.8,24.3,'1961 in ink')],'2017586294':[(87.4,92.2,100,94.4,'received stamp 1922'),(91.0,95.2,99.8,98.0,'stamp 1958')],'75692515':[(96.6,96.7,99.0,98.3,'library stamp 1909')]}
OUT={'gm71005210':'the list below the map names provinces and shrines, not lords and incomes','96685908':'the place of Europe on the map could not be confirmed','gm71005200':'the bridge over the Sumida could not be confirmed on the sheet','80695489':'the tower of Nijo Castle could not be confirmed on the sheet',
 '2013593009':'Kandahar as a Persian province could not be confirmed on the sheet','2005625312':'a note speaks of public lands after the end of the kingdom: a later reprint, not of 1881','80691918':'the name Edo could not be read on the sheet'}
def fix(i,r):
    W,H=r['scan']['width'],r['scan']['height'];c=r['scan'].get('crop') or dict(x=0,y=0,w=W,h=H);w=max(700,min(c['w'],c['h'])*.2);k=w/400
    if i=='2013585226': a=r['clues'][0];r['clues'][1].update(x=round(a['x']+45*k),y=round(a['y']+30*k))
    for (j,n),(x,y) in P.items():
        if j==i: r['clues'][n-1].update(x=round(c['x']+c['w']*x/100),y=round(c['y']+c['h']*y/100))
    for (j,n),s in S.items():
        if j==i and s: q=r['clues'][n-1];q.update(x=round(q['x']+s[0]*k),y=round(q['y']+s[1]*k))
    if i=='2021668722': r['clues'][1]['source']='https://en.wikipedia.org/wiki/Hessel_Gerritsz'
    for (j,n),t in T.items():
        if j==i: r['clues'][n-1]['text']=t
    for x1,y1,x2,y2,says in Q.get(i,[]): r['scan']['patches'].append(dict(x=round(c['x']+c['w']*x1/100),y=round(c['y']+c['h']*y1/100),w=round(c['w']*(x2-x1)/100),h=round(c['h']*(y2-y1)/100),says=says))
    return r
