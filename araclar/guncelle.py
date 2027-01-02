#!/usr/bin/env python3
"""Raid Defteri günlük veri güncellemesi. Kaynak: json.tarkov.dev (yalnız herkese açık oyun verisi).
veri/ içindeki dosyaları yeniler, bir şey değiştiyse surum.json ile .raid paketini üretir.  --dene: yazmadan raporla."""
import sys,os,re,math,json,gzip,base64,hashlib,time,urllib.request,datetime
from collections import Counter,OrderedDict
KOK=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); DENE='--dene' in sys.argv
API='https://json.tarkov.dev'; KAYNAK='https://raw.githubusercontent.com/SteyleBo/raid-defteri/main'
yol=lambda *a: os.path.join(KOK,*a)
oku=lambda p,d=None: json.load(open(yol(p),encoding='utf-8')) if os.path.exists(yol(p)) else d
def yaz(p,o): open(yol(p),'w',encoding='utf-8').write(json.dumps(o,ensure_ascii=False,separators=(',',':')))
class Bozuk(Exception): pass
_c={}
def al(m,e):
  k=m+'/'+e
  if k not in _c:
    for n in range(4):
      try:
        q=urllib.request.Request(f'{API}/{k}',headers={'User-Agent':'raid-defteri (github.com/SteyleBo/raid-defteri)','Accept-Encoding':'gzip'})
        with urllib.request.urlopen(q,timeout=90) as r:
          b=r.read(); b=gzip.decompress(b) if r.headers.get('Content-Encoding')=='gzip' else b
        _c[k]=json.loads(b)['data']; break
      except Exception as x:
        if n==3: raise Bozuk(f'{k}: {x}')
        time.sleep(5*(n+1))
  return _c[k]
MOD=[('s','pvp-season'),('r','regular'),('p','pve')]
MM={'night-factory':'factory','ground-zero-21':'ground-zero','ground-zero-tutorial':'ground-zero','the-lab-dark':'the-lab'}
R=lambda v:math.floor(v+.5)
# ---- katlar
KAT=oku('veri/katlar.json',{})
TR={'2nd Floor':'2. kat','3rd Floor':'3. kat','4th Floor':'4. kat','5th Floor':'5. kat','Tunnels':'Tüneller','Underground':'Yeraltı','Bunkers':'Sığınak','Garage':'Otopark','Second Level':'2. kat','Technical':'Teknik kat'}
def lab(k,n):
  if k=='interchange': return {'2nd Floor':'AVM 1. kat','3rd Floor':'AVM 2. kat'}.get(n,n)
  if k=='icebreaker': i=n.rfind('('); return f'Kat {n[i+1:-1]}: {n[:i].strip()}'
  return TR.get(n,n)
def kat(k,x,z,y):
  b=MM.get(k,k); L=KAT.get(b)
  if not L or y is None: return None
  hit=None; near=False
  for n,ex in L:
    for (lo,hi),bs in ex:
      i=not bs or any(min(a[0],c[0])<=x<=max(a[0],c[0]) and min(a[1],c[1])<=z<=max(a[1],c[1]) for a,c in bs)
      if i and bs: near=True
      if i and lo<=y<hi and (hit is None or bs): hit=lab(b,n)
  if hit: return hit
  if b=='the-lab': return '1. kat'
  if b=='factory' or near: return 'Otopark katı' if b=='interchange' else 'Zemin kat'
  if b=='icebreaker': return 'Kat 0'
# ---- görevler
PAT=[(r'^Hand over the item: (.+)$',r'Teslim et: \1'),(r'^Hand over the found in raid item: (.+)$',r'Raidde bulunmuş olarak teslim et: \1'),(r'^Find the item in raid: (.+)$',r'Raidde bul: \1'),(r'^(?:Find|Obtain) the item: (.+)$',r'Edin: \1'),(r'^Hand over the items?$','Eşyaları teslim et'),(r'^Hand over the found items?$','Bulduğun eşyayı teslim et'),(r'^Hand over the found information$','Bulduğun bilgiyi teslim et'),(r'^Survive and extract from the location$','Hayatta kal ve haritadan çık'),(r'^Survive and extract from ([\w ]+?)(?: \(.*\))?$',r'Hayatta kal ve çık: \1'),(r'^Use the transit from (.+) to (.+)$',r'\1 → \2 transit geçişini kullan'),(r'^Eliminate PMC operatives$','PMC öldür'),(r'^Eliminate PMC operatives on (.+)$',r'PMC öldür: \1'),(r'^Eliminate Scavs$','Scav öldür'),(r'^Eliminate Scavs on ([\w ]+)$',r'Scav öldür: \1'),(r'^Eliminate any target on ([\w ]+)$',r'Herhangi bir hedef öldür: \1')]
def cev(en,tr):
  if tr and tr!=en: return tr
  for a,b in PAT:
    if re.match(a,en or ''): return re.sub(a,b,en)
  return en or ''
def gorev(t,m,mid,E,T,qad):
  o=[]
  for x in t['objectives']:
    z=OrderedDict()
    for q in x.get('zones') or []:
      p=q['position']; z.setdefault((MM.get(mid.get(q.get('map')),mid.get(q.get('map'))),R(p['x']),R(p['z'])),p['y'])
    for l in x.get('possibleLocations') or []:
      for p in l['positions']: z.setdefault((MM.get(mid.get(l['map']),mid.get(l['map'])),R(p['x']),R(p['z'])),p['y'])
    Z=[]
    for (a,b,c),y in z.items():
      if a: f=kat(a,b,c,y); Z.append([a,b,c]+([f] if f else []))
    i=x.get('items') or x.get('useAny') or ([x['markerItem']] if x.get('markerItem') else None)
    if i and len(i)>6: i=None
    ms=list(dict.fromkeys(MM.get(mid.get(q),mid.get(q)) for q in x.get('maps') or [] if mid.get(q)))
    e=dict(id=x['id'],d=cev(E.get(x['description']),T.get(x['description'])),y=x['type'],c=x.get('count'),op=1 if x.get('optional') else 0,f=1 if x.get('foundInRaid') else 0,i=i,m=ms or None,z=Z or None)
    e={k:v for k,v in e.items() if v}
    if x.get('questItem'): e['_q']=E.get(qad.get(x['questItem'],{}).get('name')) or ''
    o.append(e)
  en=E.get(t['name']) or t['normalizedName']; tr=T.get(t['name']); mp=mid.get(t.get('map')); f=t.get('factionName')
  e=dict(id=t['id'],n=en,tr=tr if tr and tr!=en else None,t=t['trader'],m=MM.get(mp,mp),l=t.get('minPlayerLevel') or 0,q=[[q['task'],'|'.join(q['status'])] for q in t['taskRequirements']],tl=[[q['trader'],q['requirementType'],q['value']] for q in t['traderRequirements'] if q['value']],k=1 if t.get('kappaRequired') else 0,lk=1 if t.get('lightkeeperRequired') else 0,f=f if f and f!='Any' else None,x=t.get('experience'),w=t.get('wikiLink'),g=1 if any(q['type']=='globalVariable' for q in t.get('otherRequirements') or []) else 0,keys=[q for k in t.get('neededKeys') or [] for q in [k['keys']]],km=(lambda K:K if any(K) else None)([MM.get(mid.get(k.get('map')),mid.get(k.get('map'))) or '' if not isinstance(k.get('map'),dict) else '' for k in t.get('neededKeys') or []]),rw=[[q['item'],q['count']] for q in t['finishRewards']['items']],rs=[[q['trader'],q['standing']] for q in t['finishRewards']['traderStanding']],o=o)
  # kaynaktaki hata: 112 anahtarı Shoreline'da
  if en=='Vitamins' and e.get('km')==['factory']: e['km']=['shoreline']
  return {k:v for k,v in e.items() if v}
def sade(t): # karşılaştırma için: çeviri ve elle eklenenler dışında
  u={k:v for k,v in t.items() if k not in('md','s','tr','n','o','w','km')}; u['o']=[{k:(sorted(v) if k=='m' else v) for k,v in o.items() if k not in('d','e','qi','_q')} for o in t['o']]; return json.dumps(u,sort_keys=True)
def gorevler(D,L):
  esk={}
  for t in D['tasks']:
    for c in t['md']: esk[(t['id'],c)]=t
  reg=set(al('regular','tasks')['tasks']); grup=OrderedDict(); yeni=set(); deg=OrderedDict(); say=Counter(); hepsi={c:set() for c,_ in MOD}
  for c,m in MOD:
    d=al(m,'tasks'); E,T=al(m,'tasks_en'),al(m,'tasks_tr'); mid={i:x['normalizedName'] for i,x in al(m,'maps')['maps'].items()}
    n0=sum(1 for k in esk if k[1]==c)
    if len(d['tasks'])<n0*.85: raise Bozuk(f'{m}: görev sayısı {len(d["tasks"])}, önceki {n0}')
    for i,t in d['tasks'].items():
      y=gorev(t,c,mid,E,T,d['questItems']); y['s']=0 if i in reg else 1
      if not y['s']: del y['s']
      hepsi[c].add(i); e=esk.get((i,c))
      for o,q in zip(y['o'],t['objectives']): o['e']=E.get(q['description']) or ''
      if e:
        eo={o['id']:o for o in e['o']}
        for o in y['o']:
          a=eo.get(o['id'])
          if a:
            if a.get('qi') is not None: o['qi']=a['qi']
            o['d']=a['d'] if a.get('d') and (o['d']==E.get(o['id'],o['d']) or a['d']!=o['d']) else o['d']
        if sade(e)!=sade(y): deg.setdefault(y['n'],[]).append((c,e,y)); say[c]+=1
      else: yeni.add(y['n'])
      nm={q[0]:k for k,q in enumerate(D['qi']['nm'])}
      for o in y['o']:
        q=o.pop('_q',None)
        if q and 'qi' not in o:
          if q not in nm: D['qi']['nm'].append([q,'',1]); nm[q]=len(D['qi']['nm'])-1
          o['qi']=nm[q]
      for o in y['o']:
        if not o.get('e') or o['e']==o.get('d'): o.pop('e',None)
      k=(i,json.dumps({a:b for a,b in y.items() if a!='s'},sort_keys=True)); 
      if k in grup: grup[k]['md']+=c
      else: y['md']=c; grup[k]=y
  sil={t['n'] for (i,c),t in esk.items() if c=='s' and i not in hepsi['s']}
  if DENE:
    print('görev farkı',dict(say),'yeni',len(yeni),'silinen',len(sil)); n=Counter()
    for a,v in deg.items():
      for c,e,y in v:
        for k in set(e)|set(y):
          if k in('md','s','tr','n','w','o'): continue
          if e.get(k)!=y.get(k): n[k]+=1; (n[k]<=2) and print('  ',a,c,k,str(e.get(k))[:150],'=>',str(y.get(k))[:150])
        eo={o['id']:o for o in e['o']}; yo={o['id']:o for o in y['o']}
        if list(eo)!=list(yo): n['hedef listesi']+=1; (n['hedef listesi']<=2) and print('  ',a,c,'hedefler',list(eo)[:4],list(yo)[:4])
        for q in yo:
          if q in eo:
            for k in (set(eo[q])|set(yo[q]))-{'d','e','qi'}:
              if eo[q].get(k)!=yo[q].get(k): n['o.'+k]+=1; (n['o.'+k]<=3) and print('  ',a,c,'o.'+k,yo[q]['y'],str(eo[q].get(k))[:150],'=>',str(yo[q].get(k))[:150])
    print('   alanlar',dict(n))
  for a in sorted(yeni): L.append(f'Yeni görev: {a}')
  for a in sorted(sil): L.append(f'Sezondan kalkan görev: {a}')
  for a,v in deg.items():
    c,e,y=next((q for q in v if q[0]=='s'),v[0]); f=[]
    if (e.get('l') or 0)!=(y.get('l') or 0): f.append(f"seviye {e.get('l') or 1} → {y.get('l') or 1}")
    eo={o['id']:o for o in e['o']}
    for o in y['o']:
      p=eo.get(o['id'])
      if p and p.get('c')!=o.get('c'): f.append(f"adet {p.get('c')} → {o.get('c')}")
      elif p and bool(p.get('f'))!=bool(o.get('f')): f.append('raidde bulunma şartı '+('geldi' if o.get('f') else 'kalktı'))
    if {o['id'] for o in y['o']}!=set(eo): f.append('hedefleri değişti')
    if e.get('rw')!=y.get('rw') or e.get('rs')!=y.get('rs') or e.get('x')!=y.get('x'): f.append('ödülü değişti')
    if e.get('tl')!=y.get('tl'): f.append('tüccar şartı değişti')
    if f: L.append(f"{a}{'' if c=='s' else ' (sezon dışı)'}: "+', '.join(dict.fromkeys(f)))
  D['tasks']=list(grup.values())
# ---- hideout, tüccar, eşya adları
def hideout(D,L):
  h=al('pvp-season','hideout'); E,T=al('pvp-season','hideout_en'),al('pvp-season','hideout_tr')
  if len(h)<len(D['hideout'])*.85: raise Bozuk('hideout eksik')
  sk=lambda v:v
  esk={x['id']:x for x in D['hideout']}; n=0
  for i,x in h.items():
    l=[dict(t=a['constructionTime'],s=[[q['station'],q['level']] for q in a['stationLevelRequirements']],i=[[q['item'],q['count'],1 if (q.get('attributes') or {}).get('foundInRaid') else 0] for q in a['itemRequirements']],r=[[q['trader'],q['value']] for q in a['traderRequirements'] if q.get('requirementType','level')=='level'],k=[[q['skill'],q['level']] for q in a['skillRequirements']]) for a in x['levels']]
    e=esk.get(i)
    if not e: en=E.get(x['name']) or x['normalizedName']; D['hideout'].append(dict(id=i,k=x['normalizedName'],n=T.get(x['name']) or en,en=en,l=l)); L.append(f'Yeni hideout bölgesi: {en}'); continue
    s=lambda q:[json.dumps(dict(a,s=sorted(a['s']),i=sorted(a['i']),r=sorted(a['r']),k=sorted(a['k']))) for a in q]
    if s(e['l'])!=s(l):
      n+=1
      if DENE and n<4: print('hideout',e['en'],[ (a,b) for a,b in zip(s(e['l']),s(l)) if a!=b][:1])
      L.append(f"Hideout malzemesi değişti: {e['n']}"); e['l']=l
  if DENE: print('hideout farkı',n)
def adlar(D):
  I=al('pvp-season','items')['items']; E,T=al('pvp-season','items_en'),al('pvp-season','items_tr'); g=set()
  for h in D['hideout']:
    for l in h['l']: g|={i[0] for i in l['i']}
  for t in D['tasks']:
    for o in t['o']: g|=set(o.get('i') or [])
    for k in t.get('keys') or []: g|=set(k)
    g|={q[0] for q in t.get('rw') or []}
  n=0
  for i in g-set(D['items']):
    x=I.get(i)
    if x: en=E.get(x['name'],''); D['items'][i]=[en,T.get(x['name']) if T.get(x['name'])!=en else '',E.get(x['shortName'],''),-1]; n+=1
  if DENE: print('yeni eşya adı',n)
# ---- boss, çıkış
def haritalar(D,L):
  B={}; ad={}
  for c,m in MOD:
    d=al(m,'maps'); E=al(m,'maps_en')
    for x in d['maps'].values():
      k=x['normalizedName']; k='ground-zero' if k=='ground-zero-21' else k
      if x['normalizedName'] in('ground-zero','ground-zero-tutorial','the-lab-dark'): continue
      for b in x.get('bosses') or []:
        n=(E.get(d['mobs'][b['mob']]['name']) or b['mob']).replace('\n',' ')
        if n.startswith('UNTAR') or n in('BEAR','USEC'): continue
        q=B.setdefault(c,{}).setdefault(k,{}); q[n]=max(q.get(n,0),b['spawnChance'])
      for e in x.get('extracts') or []: ad.setdefault(k,{}).setdefault(e['name'],[E.get(e['name']) or e['name'],e.get('faction') or 'shared',R(e['position']['x']),R(e['position']['z']),c])
  if len(B.get('s',{}))<8: raise Bozuk('harita verisi eksik')
  eb=D.get('boss'); fark=0
  for m in D['maps']:
    k=m['k']; s=B['s'].get(k,{}); var=[b[0] for b in m['b']]
    for b in m['b']:
      v=s.get(b[0],0)
      if abs(v-b[1])>1e-6: fark+=1; L.append(f"{m['n']}: {b[0]} çıkma ihtimali %{round(b[1]*100)} → %{round(v*100)}"); b[1]=v
    for n,v in s.items():
      if n not in var: fark+=1; m['b'].append([n,v,[]]); L.append(f"{m['n']}: {n} artık çıkabiliyor, %{round(v*100)}")
    m['b']=[b for b in m['b'] if b[1]>0]
    A=ad.get(k,{}); v={e[4]:e for e in m['e']}
    for i,(n,f,x,z,c) in A.items():
      if i in v: 
        e=v[i]
        if (e[2],e[3])!=(x,z) and not i.startswith('V-Ex_light') and DENE: print('  çıkış yeri',k,n,e[2:4],(x,z))
      elif DENE: print('  listede olmayan çıkış',k,n,i,f,x,z,c)
  D['boss']={c:B[c] for c in 'rp' if c in B}
  if DENE: print('boss farkı',fark)
# ---- pazar
def pazar(M,L):
  I=M['items']; ix={x[0]:n for n,x in enumerate(I)}
  P={c:al(m,'items')['items'] for c,m in MOD}; E,T=al('pvp-season','items_en'),al('pvp-season','items_tr')
  if len(P['s'])<4500: raise Bozuk('eşya sayısı az')
  FE='579dc571d53a0658a154fbec'
  def sat(x):
    s=[q for q in (x or {}).get('sellToTrader') or [] if q['trader']!=FE] or (x or {}).get('sellToTrader') or []
    b=max(s,key=lambda q:q['priceRUB'],default=None); return [b['trader'],b['priceRUB']] if b else 0
  alis=lambda x:[[q['trader'],q['minTraderLevel'],q['priceRUB'],1 if q.get('taskUnlock') else 0,q['currency']] for q in (x or {}).get('buyFromTrader') or []]
  ort=lambda x:(x or {}).get('avg24hPrice') or 0
  def tur(x):
    t=x.get('types') or []
    for a,b in (('ammo','ammo'),('keys','keys'),('armorPlate','armorPlate'),('container','container'),('provisions','provisions'),('meds','provisions'),('injectors','provisions'),('barter','barter')):
      if a in t: return b
    return ''
  def sira(i):
    if i in ix: return ix[i]
    x=P['s'].get(i) or P['r'].get(i) or P['p'].get(i)
    if not x: return None
    en=E.get(x['name'],x['normalizedName']); tr=T.get(x['name']); I.append([i,en,tr if tr and tr!=en else '',E.get(x['shortName'],''),1,0,0,0,0,0,0,0,tur(x),[],[],-1]); ix[i]=len(I)-1; return ix[i]
  for i,x in P['s'].items():
    if (x.get('properties') or {}).get('propertiesType')=='ItemPropertiesAmmo' and i not in ix and 'ammo' in (x.get('types') or []): sira(i)
  # ekipman, silah parçaları ve kalan her şey: yalnız satılabilenler
  for i,x in P['s'].items():
    t=x.get('types') or []
    if i in ix or 'preset' in t or 'quest' in t or not E.get(x['name']): continue
    if sat(x) or ort(P['r'].get(i)) or ort(P['p'].get(i)):
      k=sira(i)
      if k is not None and not I[k][12]: I[k][12]='gear'
  n=Counter(); tuc={}
  for a in list(I):
    x,r,p=(P[c].get(a[0]) for c in 'srp'); 
    if not (x or r): continue
    b=x or r; y=[*a[:4],b['width']*b['height'],sat(x),sat(r),ort(x),ort(r),ort(p),b.get('minLevelForFlea') or 0,1 if 'noFlea' in (b.get('types') or []) else 0,a[12],alis(x),alis(r),a[15]]
    for k in range(4,15):
      if a[k]!=y[k] and not(not a[k] and not y[k]): n[k]+=1; DENE and n[k]<=2 and print('   pazar',a[1],k,a[k],'=>',y[k])
    a[4:15]=y[4:15]
  # mermi
  am={}
  for k,a in enumerate(I):
    x=P['s'].get(a[0]) or P['r'].get(a[0]); q=(x or {}).get('properties') or {}
    if q.get('propertiesType')=='ItemPropertiesAmmo' and (str(k) in M['am'] or 'ammo' in (x.get('types') or [])):
      am[str(k)]=[q['caliber'],q['damage'],q['penetrationPower'],q['armorDamage'],R(q['fragmentationChance']*100),q.get('projectileCount') or 1,1 if q.get('tracer') else 0,R(q['initialSpeed'])]
  if len(am)<len(M['am'])*.85: raise Bozuk('mermi verisi eksik')
  AD=['','hasar','delme','zırh hasarı','parçalanma %','saçma','','hız']; nm=0
  for k,y in am.items():
    e=M['am'].get(k)
    if not e: nm+=1; DENE and nm<=4 and print('   yeni mermi',I[int(k)][1],y); L.append(f'Yeni mermi: {I[int(k)][1]} (hasar {y[1]}, delme {y[2]})'); continue
    f=[f'{AD[j]} {e[j]} → {y[j]}' for j in (1,2,3,4,7) if e[j]!=y[j]]
    if e!=y and DENE: n['mermi']+=1; n['mermi']<=4 and print('   mermi',I[int(k)][1],e,y)
    if f:
      yon=(y[2]-e[2]) or (y[1]-e[1]); L.append(f"{'Güçlendi' if yon>0 else 'Zayıfladı' if yon<0 else 'Değişti'}: {I[int(k)][1]}, "+', '.join(f))
  M['am']=am
  c=[]
  for x in al('pvp-season','crafts'):
    r=[[sira(q['item']),q['count'],1 if (q.get('attributes') or {}).get('tool') else 0] for q in x['requiredItems']]; u=sira(x['productItem']['item'])
    if u is not None and all(q[0] is not None for q in r): c.append([x['station'],x['level'],x['duration'],r,u,x['productItem']['count'],1 if x.get('taskUnlock') else 0])
  if len(c)<len(M['crafts'])*.8: raise Bozuk('üretim verisi eksik')
  g=OrderedDict()
  for h,m in MOD[:2]:
    for x in al(m,'barters'):
      r=[[sira(q['item']),q['count'],0] for q in x['requiredItems']]; u=sira(x['offeredItem']['item'])
      if u is None or any(q[0] is None for q in r): continue
      k=json.dumps([x['trader'],x['minTraderLevel'],r,u,x['offeredItem']['count'],1 if x.get('taskUnlock') else 0,x.get('buyLimit') or 0]); g[k]=g.get(k,'')+(h if h not in g.get(k,'') else '')
  b=[json.loads(k)+[v] for k,v in g.items()]
  if len(b)<len(M['barters'])*.8: raise Bozuk('takas verisi eksik')
  S=lambda q:{json.dumps(z) for z in q}
  if DENE: print('pazar alan farkı',dict(n),'yeni mermi',nm,'| üretim',len(S(c)-S(M['crafts'])),'yeni',len(S(M['crafts'])-S(c)),'eski | takas',len(S(b)-S(M['barters'])),len(S(M['barters'])-S(b)),[json.loads(z) for z in list(S(b)-S(M['barters']))[:2]],[json.loads(z) for z in list(S(M['barters'])-S(b))[:2]])
  yu=S(c)-S(M['crafts'])
  if yu and len(yu)<40: L.append('Hideout üretimi değişti: '+', '.join(sorted({I[json.loads(z)[4]][1] for z in yu})[:8]))
  M['crafts'],M['barters']=c,b; return ix
# ---- loot katmanı
def loot(M,ix):
  d=al('pvp-season','maps'); E,T=al('pvp-season','maps_en'),al('pvp-season','maps_tr'); I=M['items']; tip={}; F=['']; o={}
  deger=lambda k:max(I[k][8],I[k][9],(I[k][6] or [0,0])[1])/max(1,I[k][4])
  def fi(f): 
    f=f or ''
    if f not in F: F.append(f)
    return F.index(f)
  for x in d['maps'].values():
    k=x['normalizedName']
    if k in('ground-zero','ground-zero-tutorial','the-lab-dark'): continue
    k='ground-zero' if k=='ground-zero-21' else k; P=lambda p:[R(p['x']*2)/2,R(p['z']*2)/2,fi(kat(k,p['x'],p['z'],p['y']))]
    m={}
    m['c']=[[tip.setdefault((lambda q:q['normalizedName'])(d['lootContainers'][q['lootContainer']]),len(tip)),*P(q['position'])] for q in x.get('lootContainers') or [] if q['lootContainer'] in d['lootContainers']]
    l=[]
    for q in x.get('lootLoose') or []:
      v=sorted({ix[i] for i in q['items'] if i in ix},key=deger,reverse=True); v=[i for i in v if deger(i)>=15000 or I[i][12]=='keys'][:4]
      if v: l.append([*P(q['position']),v])
    m['l']=l
    sv=set(); sn=set()
    for q in x.get('spawns') or []:
      c=set(q['categories']); s=set(q['sides']); p=tuple(P(q['position']))
      if any('untar' in a or a=='season01' for a in c) and not c&{'player','all'}: continue
      if 'sniper' in c: sn.add(p)
      elif 'scav' in s and c&{'bot','all'}: sv.add(p)
    m['v']=[list(p) for p in sorted(sv)]; m['n']=[list(p) for p in sorted(sn)]
    m['h']=[[{'minefield':0,'sniper':1}.get(q['hazardType'],2),[[R(a['x']),R(a['z'])] for a in q.get('outline') or []]] for q in x.get('hazards') or []]
    m['w']=[[0 if 'Utyos' in (E.get((d['stationaryWeapons'].get(q['stationaryWeapon']) or {}).get('name')) or '') else 1,*P(q['position'])] for q in x.get('stationaryWeapons') or []]
    m['b']=[P(q) for q in x.get('btrStops') or []]
    o[k]={a:b for a,b in m.items() if b}
  if sum(len(m.get('c',[])) for m in o.values())<3000: raise Bozuk('loot verisi eksik')
  return dict(t=list(tip),f=F,m=o)
def ozet():
  h=hashlib.sha256()
  for r,_,fs in sorted(os.walk(yol('program'))):
    for f in sorted(fs):
      if f=='boss.json': continue  # her gün değişen veri; veri/an.json ile iner
      p=os.path.join(r,f); h.update(os.path.relpath(p,yol('program')).encode()); h.update(open(p,'rb').read())
  return h.hexdigest()[:16]
def paket(v,L,prog=False):
  F={}
  for r,_,fs in os.walk(yol('program')):
    for f in fs: p=os.path.join(r,f); F[os.path.relpath(p,yol('program')).replace(os.sep,'/')]=open(p,'rb').read()
  for f in ('data','market','loot','degisim','gunsmith','donanim'):
    if os.path.exists(yol('veri',f+'.json')): F[f+'.json']=open(yol('veri',f+'.json'),'rb').read()
  b=gzip.compress(json.dumps({'tur':'raid-defteri-guncelleme','surum':v,'en_az':'1.1.0','not':'; '.join(([open(yol('araclar/not.txt'),encoding='utf8').read().strip()] if prog and os.path.exists(yol('araclar/not.txt')) else [])+L[:4]) or 'Fiyatlar ve veriler yenilendi','kaynak':KAYNAK,'dosyalar':{k:base64.b64encode(x).decode() for k,x in sorted(F.items())}},ensure_ascii=False).encode(),9,mtime=0)
  for f in os.listdir(KOK):
    if f.endswith('.raid'): os.remove(yol(f))
  ad=f'Raid-Defteri-{v}.raid'; open(yol(ad),'wb').write(b); yaz('surum.json',{'surum':v,'dosya':ad,'sha256':hashlib.sha256(b).hexdigest(),'program':ozet()}); print('paket',ad,len(b),len(F),'dosya')
VFL=('data','market','loot','degisim','gunsmith','donanim','boss')
def vyol(n): return yol('program' if n=='boss' else 'veri',n+'.json')
def vhas(): return {n:hashlib.sha256(open(vyol(n),'rb').read()).hexdigest() for n in VFL if os.path.exists(vyol(n))}
def an(v): yaz('veri/an.json',{'v':v,'t':int(datetime.datetime.now(datetime.timezone.utc).timestamp()*1000),'h':vhas()})
def main():
  h0=vhas()
  # elle hazırlanan içeriğin kaynakları değişmiş mi (veri/izle.json)
  if not DENE:
    try: sys.path.insert(0,yol('araclar')); import izle; izle.calis(oku,yaz,yol)
    except Exception as x: print('::warning::izleme çalışmadı:',repr(x)[:300])
  D,M=oku('veri/data.json'),oku('veri/market.json'); G=oku('veri/degisim.json',[]); L=[]; once=[json.dumps(x,sort_keys=True) for x in (D,M,oku('veri/loot.json'))]
  D.setdefault('t',''); ilk=not os.path.exists(yol('veri/loot.json'))
  try: gorevler(D,L); hideout(D,L); haritalar(D,L); ix=pazar(M,L); adlar(D); K=loot(M,ix)
  except Bozuk as x: print('::warning::Veri sağlam görünmüyor, güncelleme yapılmadı:',x); return
  print('değişiklik',len(L)); [print('  -',a) for a in L[:40]]; print('boyut',[len(json.dumps(x,ensure_ascii=False,separators=(',',':'))) for x in (D,M,K)])
  if DENE: return
  if len(L)>400 and not ilk: print('::warning::Bir günde çok fazla değişiklik, elle bakılmalı:',len(L)); return
  gs=False
  try:
    import subprocess; sys.path.insert(0,yol('araclar')); subprocess.run([sys.executable,'-m','pip','install','-q','--user','--break-system-packages','scipy','numpy','pillow'],check=False,timeout=300)
    import site,importlib; site.addsitedir(site.getusersitepackages()); importlib.invalidate_caches(); import gunsmith; gs=gunsmith.calis(al,oku,yaz,yol)
  except Exception as x: print('::warning::gunsmith hesaplanamadı:',repr(x)[:300])
  try: import prestij; prestij.calis(yol)
  except Exception as x: print('prestij',x)
  try: import harita; harita.calis(yol)
  except Exception as x: print('harita',x)
  try: import poster; poster.calis(yol)
  except Exception as x: print('poster',x)
  try: import boss; boss.calis(al,oku,yaz,yol,MOD)
  except Exception as x: print('::warning::boss',repr(x)[:300])
  try: import perk; perk.calis(al,oku,yaz,yol)
  except Exception as x: print('perk',x)
  try: import hikon; hikon.calis(al,oku,yaz,yol)
  except Exception as x: print('hikon',x)
  try: import donanim,gunsmith as g_; donanim.calis(al,oku,yaz,yol,g_.resim,MOD)
  except Exception as x: print('::warning::donanım hesaplanamadı:',repr(x)[:300])
  prog='--zorla' in sys.argv or oku('surum.json').get('program')!=ozet()
  if not prog and h0==vhas() and once==[json.dumps(x,sort_keys=True) for x in (D,M,K)]: print('Değişiklik yok.'); return
  t=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d'); D['t']=t
  # yalnız veri değiştiyse sürüm atlamaz: program veri/an.json'a bakıp kendisi indirir
  if prog:
    v=[int(x) for x in oku('surum.json')['surum'].split('.')]
    T=yol('araclar/taban.txt'); v=max(v,[int(x) for x in open(T).read().split('.')]) if os.path.exists(T) else v; v=f'{v[0]}.{v[1]}.{v[2]+1}'
  else: v=oku('surum.json')['surum']
  if L and not ilk: G=[dict(t=t,v=v,l=L[:120])]+G[:29]
  yaz('veri/data.json',D); yaz('veri/market.json',M); yaz('veri/loot.json',K); yaz('veri/degisim.json',G)
  if prog and '--paketsiz' not in sys.argv: paket(v,L,prog)
  an(v)
main()
