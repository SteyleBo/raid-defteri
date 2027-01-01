"""Gunsmith görevleri: tarkov.dev verisindeki şartları tutturan en ucuz kurulumu hesaplar (tamsayılı doğrusal program, HiGHS).
Çıktı: veri/gunsmith.json ve parça resimleri program/gicons.webp. Girdi değişmediyse hiçbir şey yapmaz."""
import json,hashlib,io,time,urllib.request
from concurrent.futures import ThreadPoolExecutor
SURUM=4
MOD_T=('ItemPropertiesWeaponMod','ItemPropertiesMagazine','ItemPropertiesBarrel','ItemPropertiesScope')
YON=('left','right','up','down')
pr=lambda x:x.get('properties') or {}
def cat(x): return set(x.get('categories') or [])
def yuvalar(x,I,kat):
  """[(yuva adı, zorunlu, izinli parça kimlikleri)]"""
  o=[]
  for s in pr(x).get('slots') or []:
    f=s.get('filters') or {}; L=set(f.get('allowedItems') or [])
    for c in f.get('allowedCategories') or []: L|=kat.get(c,set())
    L-=set(f.get('excludedItems') or [])
    for c in f.get('excludedCategories') or []: L-=kat.get(c,set())
    L=[i for i in sorted(L) if i in I and pr(I[i]).get('propertiesType') in MOD_T]
    o.append((s['nameId'],bool(s.get('required')),L,s.get('id')))
  return o
def tepme(x): v=pr(x).get('recoilModifier') or 0; return v/100 if abs(v)>1 else v
def olc(w,L,I):
  """Silahın değerleri: ergonomi, toplam geri tepme, ağırlık, şarjör, nişan mesafesi, en, boy"""
  p=pr(w); P=[I[i] for i in L]; carpan=1+sum(tepme(x) for x in P); n=dict.fromkeys(YON,0); f=dict.fromkeys(YON,0)
  for x in P:
    for y,v in (pr(x).get('increaseSize') or {}).items():
      if y not in n: continue
      if pr(x).get('increaseSizeForced'): f[y]+=v
      else: n[y]=max(n[y],v)
  mag=[pr(x)['capacity'] for x in P if pr(x).get('propertiesType')=='ItemPropertiesMagazine']; me=[pr(x).get('sightingRange') or 0 for x in P if pr(x).get('propertiesType')=='ItemPropertiesScope']
  return dict(ergonomics=round(p['ergonomics']+sum(pr(x).get('ergonomics') or 0 for x in P),1),recoil=round(p['recoilVertical']*carpan)+round(p['recoilHorizontal']*carpan),weight=round(w['weight']+sum(x['weight'] for x in P),3),
    magazineCapacity=max(mag or [0]),effectiveDistance=max([p.get('sightingRange') or 0]+me),width=w['width']+n['left']+n['right']+f['left']+f['right'],height=w['height']+n['up']+n['down']+f['up']+f['down'])
def dene(I,E):
  """Hesabı hazır silahlarla karşılaştırır"""
  k=dict(ergo=0,tepme=0,en=0,boy=0); n=0; or_=[]
  for x in I.values():
    p=pr(x)
    if p.get('propertiesType')!='ItemPropertiesPreset' or p.get('baseItem') not in I or not x.get('containsItems') or p.get('recoilVertical') is None: continue
    w=I[p['baseItem']]
    if pr(w).get('propertiesType')!='ItemPropertiesWeapon': continue
    L=[c['item'] for c in x['containsItems'] if c['item']!=p['baseItem'] and c['item'] in I and pr(I[c['item']]).get('propertiesType') in MOD_T]
    o=olc(w,L,I); n+=1; a=abs(o['ergonomics']-p['ergonomics'])<1.1; b=abs(o['recoil']-p['recoilVertical']-p['recoilHorizontal'])<4; c=o['width']==x['width']; d=o['height']==x['height']
    k['ergo']+=a; k['tepme']+=b; k['en']+=c; k['boy']+=d
    if not(a and b and c and d) and len(or_)<8: or_.append((x['normalizedName'],o['ergonomics'],p['ergonomics'],o['recoil'],p['recoilVertical']+p['recoilHorizontal'],(o['width'],o['height']),(x['width'],x['height'])))
  print('gunsmith doğrulama',n,'hazır silah:',k); [print('   fark',*q) for q in or_]
def fiyat(x,r):
  """(maliyet puanı) tüccar > takas/üretim/flea > bulunması gereken"""
  b=[(q['priceRUB']+(0,1500,4000,9000)[min(3,max(0,q['minTraderLevel']-1))]+(25000 if q.get('taskUnlock') else 0)) for q in x.get('buyFromTrader') or []]
  if b: return min(b)
  a=(r or {}).get('avg24hPrice') or x.get('avg24hPrice') or x.get('basePrice') or 0
  return 60000+a*1.5
def coz(o,I,R,kat,sure=45):
  import numpy as np
  from scipy.optimize import milp,LinearConstraint,Bounds
  from scipy.sparse import coo_matrix
  w=I[o['item']]; p=pr(w); A={k:v for k,v in o['buildAttributes'].items() if v['value']}
  Y={w['id']:yuvalar(w,I,kat)}; S=[w['id']]
  while S:
    a=S.pop()
    for _,_,L,_ in Y[a]:
      for i in L:
        if i not in Y: Y[i]=yuvalar(I[i],I,kat); S.append(i)
  N=[i for i in Y if i!=w['id']]; ix={i:n for n,i in enumerate(N)}; m=len(N); hz=I.get(p.get('defaultPreset') or '') or {}; bedava={c['item'] for c in hz.get('containsItems') or []}
  E=[]
  for a,L in Y.items():
    for n,(ad,z,C,sid) in enumerate(L):
      for i in C:
        if i!=a: E.append((a,n,i))
  ne=len(E); nv=m+ne+m+4 # y, kenar, derinlik, dört yönde ek boy
  sat=[];r=[];c=[];v=[];lo=[];hi=[]
  def ekle(T,a,b):
    k=len(lo)
    for j,q in T: r.append(k); c.append(j); v.append(q)
    lo.append(a); hi.append(b)
  gir={i:[] for i in N}; cik={}
  for k,(a,n,i) in enumerate(E): gir[i].append(m+k); cik.setdefault((a,n),[]).append(m+k)
  for i in N: ekle([(e,1) for e in gir[i]]+[(ix[i],-1)],0,0)
  for a,L in Y.items():
    for n,(ad,z,C,sid) in enumerate(L):
      T=[(e,1) for e in cik.get((a,n),[])]
      if a==w['id']: ekle(T,1 if z and T else 0,1)
      else: ekle(T+[(ix[a],-1)],0 if z and T else -1,0)
  B=12
  for k,(a,n,i) in enumerate(E):
    if a!=w['id']: ekle([(m+ne+ix[i],1),(m+ne+ix[a],-1),(m+k,-B)],1-B,np.inf)
  for i in N:
    x=I[i]
    for j in x.get('conflictingItems') or []:
      if j in ix and j>i: ekle([(ix[i],1),(ix[j],1)],0,1)
    cs=set(x.get('conflictingSlotIds') or [])
    if cs:
      for a,L in Y.items():
        for n,(ad,z,C,sid) in enumerate(L):
          if sid in cs: ekle([(e,1) for e in cik.get((a,n),[])]+[(ix[i],1)],0,1)
    cc=set(x.get('conflictingCategories') or [])
    for j in N:
      if cc and j!=i and cat(I[j])&cc: ekle([(ix[i],1),(ix[j],1)],0,1)
  yok=[i for i in o['containsAll'] if i not in ix]
  if yok: return None,'parça silaha takılmıyor: '+','.join(yok)
  for i in o['containsAll']: ekle([(ix[i],1)],1,1)
  for q in o['containsCategory']: ekle([(ix[i],1) for i in N if q in cat(I[i])],1,np.inf)
  top=lambda f:[(ix[i],f(I[i])) for i in N if f(I[i])]
  def sinir(k,T,tb,pay):
    if k in A:
      d=A[k]['value']; ekle(T,d-tb+pay if A[k]['compareMethod']=='>=' else -np.inf,np.inf if A[k]['compareMethod']=='>=' else d-tb-pay)
  sinir('ergonomics',top(lambda x:pr(x).get('ergonomics') or 0),p['ergonomics'],.5)
  tb=p['recoilVertical']+p['recoilHorizontal']; sinir('recoil',top(lambda x:tepme(x)*tb),tb,2); sinir('weight',top(lambda x:x['weight']),w['weight'],.01)
  mg=[i for i in N if pr(I[i]).get('propertiesType')=='ItemPropertiesMagazine']
  if 'magazineCapacity' in A:
    d=A['magazineCapacity']; uy=[i for i in mg if (pr(I[i])['capacity']>=d['value'] if d['compareMethod']=='>=' else pr(I[i])['capacity']<=d['value'])]; ekle([(ix[i],1) for i in uy],1,np.inf)
    if d['compareMethod']!='>=': ekle([(ix[i],1) for i in mg if i not in uy],0,0)
  d=A.get('effectiveDistance')
  if d and (p.get('sightingRange') or 0)<d['value']: ekle([(ix[i],1) for i in N if pr(I[i]).get('propertiesType')=='ItemPropertiesScope' and (pr(I[i]).get('sightingRange') or 0)>=d['value']],1,np.inf)
  bo=m+ne+m
  for n,y in enumerate(YON):
    zor=[(ix[i],pr(I[i])['increaseSize'].get(y,0)) for i in N if (pr(I[i]).get('increaseSize') or {}).get(y) and pr(I[i]).get('increaseSizeForced')]
    for i in N:
      q=(pr(I[i]).get('increaseSize') or {}).get(y,0)
      if q and not pr(I[i]).get('increaseSizeForced'): ekle([(bo+n,1),(ix[i],-q)]+[(j,-z) for j,z in zor],0,np.inf)
    if zor: ekle([(bo+n,1)]+[(j,-z) for j,z in zor],0,np.inf)
  for k,(a,b),tt in (('width',(0,1),w['width']),('height',(2,3),w['height'])):
    if k in A and A[k]['compareMethod']!='>=': ekle([(bo+a,1),(bo+b,1)],-np.inf,A[k]['value']-tt)
  mal=np.zeros(nv); mal[bo:]=1
  for i in N: mal[ix[i]]=-60 if i in bedava else fiyat(I[i],R.get(i))+120
  tam=np.concatenate([np.ones(m+ne),np.zeros(m+4)]); ust=np.concatenate([np.ones(m+ne),np.full(m,B-1),np.full(4,9)]); lb=np.zeros(nv)
  M=coo_matrix((v,(r,c)),shape=(len(lo),nv)).tocsr(); t=time.time()
  s=milp(mal,constraints=LinearConstraint(M,lo,hi),integrality=tam,bounds=Bounds(lb,ust),options=dict(time_limit=sure,mip_rel_gap=.02))
  if s.x is None: return None,s.message[:80]
  sec=[i for i in N if s.x[ix[i]]>.5]; anne={i:(a,Y[a][n][0]) for k,(a,n,i) in enumerate(E) if s.x[m+k]>.5}
  # kök silahtan başlayan sıra
  sira=[]; S=[w['id']]
  while S:
    a=S.pop(0); C=[i for i in sec if anne[i][0]==a and i not in sira]; sira+=C; S=C+S
  sira=[i for i in _agac(w['id'],sec,anne)]
  if len(sira)!=len(sec): return None,'kopuk parça'
  z=olc(w,sec,I); ek=[k for k,q in A.items() if k in z and not (z[k]>=q['value'] if q['compareMethod']=='>=' else z[k]<=q['value'])]
  return dict(p=[[i,anne[i][0] if anne[i][0]!=w['id'] else 0,anne[i][1],1 if i in bedava else 0] for i in sira],s=z,ek=ek,cik=[c['item'] for c in hz.get('containsItems') or [] if c['item'] in I and c['item'] not in sec and c['item']!=w['id'] and pr(I[c['item']]).get('propertiesType') in MOD_T],sure=round(time.time()-t,1),ip=s.status==0),''
def _agac(k,sec,anne):
  for i in sec:
    if anne[i][0]==k:
      yield i
      yield from _agac(i,sec,anne)
def calis(al,oku,yaz,yol,DENE=False):
  T=al('pvp-season','tasks')['tasks']; V=al('pvp-season','items'); I=V['items']; R=al('regular','items')['items']; EN,TR=al('pvp-season','items_en'),al('pvp-season','items_tr'); TE=al('pvp-season','tasks_en')
  for i,x in I.items(): x.setdefault('id',i)
  O=[(t,o) for t in T.values() for o in t['objectives'] if o['type']=='buildWeapon' and o.get('item') in I]
  if not O: print('gunsmith: görev yok'); return False
  mods={i:[x['weight'],pr(x).get('ergonomics'),pr(x).get('recoilModifier'),pr(x).get('capacity'),pr(x).get('sightingRange'),[[s['nameId'],s.get('required'),sorted((s.get('filters') or {}).get('allowedItems') or [])] for s in pr(x).get('slots') or []],sorted((q['trader'],q['minTraderLevel'],round(q['priceRUB']/5000),bool(q.get('taskUnlock'))) for q in x.get('buyFromTrader') or [])] for i,x in I.items() if pr(x).get('propertiesType') in MOD_T}
  h=hashlib.sha256(json.dumps([SURUM,[[t['id'],o['id'],o['item'],sorted(o['containsAll']),sorted(o['containsCategory']),o['buildAttributes']] for t,o in O],mods],sort_keys=True).encode()).hexdigest()[:16]
  e=oku('veri/gunsmith.json',{}) or {}
  if e.get('h')==h: print('gunsmith: değişiklik yok'); return False
  dene(I,EN); kat={}
  for i,x in I.items():
    if pr(x).get('propertiesType') in MOD_T:
      for q in cat(x): kat.setdefault(q,set()).add(i)
  K=V.get('itemCategories') or {}; G=[]; gerek=set()
  for t,o in O:
    b,n=coz(o,I,R,kat); w=I[o['item']]; ad=TE.get(t['name']) or t['normalizedName']
    print('gunsmith',ad,'|',EN.get(w['name']),'|',n or f"{len(b['p'])} parça, {b['sure']} sn, {b['s']}"+(f" TUTMAYAN {b['ek']}" if b['ek'] else '')+('' if b['ip'] else ' (süre doldu)'),flush=True)
    g=dict(t=t['id'],o=o['id'],w=w['id'],a={k:[q['compareMethod'],q['value']] for k,q in o['buildAttributes'].items() if q['value']},c=o['containsAll'],k=[(K.get(q) or {}).get('normalizedName') or q for q in o['containsCategory']])
    al_=[[q['trader'],q['minTraderLevel'],q['priceRUB'],1 if q.get('taskUnlock') else 0] for x in (w,I.get(pr(w).get('defaultPreset') or '') or {}) for q in x.get('buyFromTrader') or []]
    if al_: g['b']=sorted(al_,key=lambda q:q[2])[:2]
    if b: g.update(p=b['p'],s=b['s'],ek=b['ek'],x=b['cik'])
    G.append(g); gerek|={w['id'],*o['containsAll'],*[q[0] for q in g.get('p',[])],*g.get('x',[])}
  if sum('p' in g for g in G)<len(G)*.6: print('::warning::gunsmith çözümleri eksik, yazılmadı'); return False
  L=sorted(gerek); ad={i:[EN.get(I[i]['name'],i),TR.get(I[i]['name']) if TR.get(I[i]['name'])!=EN.get(I[i]['name']) else '',EN.get(I[i]['shortName'],'')] for i in L}
  # parçaları nereden bulacağız: tüccar, takas, üretim (varsa açan görevin kimliğiyle)
  kn={}; NM=lambda i:EN.get((I.get(i) or {}).get('name'),i); NT=lambda i:TR.get((I.get(i) or {}).get('name')) or NM(i)
  ge=lambda L:[[NM(q['item']),NT(q['item']) if NT(q['item'])!=NM(q['item']) else '',q['count'],1 if (q.get('attributes') or {}).get('tool') else 0] for q in L]
  for i in L:
    a=[[q['trader'],q['minTraderLevel'],q['priceRUB'],q.get('taskUnlock') or 0] for q in I[i].get('buyFromTrader') or []]
    if a: kn.setdefault(i,{})['a']=sorted(a,key=lambda q:(bool(q[3]),q[2]))
  dz=lambda x:list(x.values()) if isinstance(x,dict) else x
  for b in dz(al('pvp-season','barters')):
    i=b['offeredItem']['item']
    if i in gerek: kn.setdefault(i,{}).setdefault('t',[]).append([b['trader'],b['minTraderLevel'],b.get('taskUnlock') or 0,ge(b['requiredItems'])])
  for c in dz(al('pvp-season','crafts')):
    i=c['productItem']['item']
    if i in gerek: kn.setdefault(i,{}).setdefault('u',[]).append([c['station'],c['level'],c.get('taskUnlock') or 0,ge(c['requiredItems'])])
  sl=silahlar({g['w']:[(I.get(pr(I[g['w']]).get('defaultPreset') or '') or {}).get(k) or I[g['w']].get(k) for k in ('inspectImageLink','image512pxLink')] for g in G},yol('program/silah'))
  tr_=resim([f'https://assets.tarkov.dev/{t}.webp' for t in TUC],len(TUC),yol('program/gtuccar.webp'),48)
  resim([f'https://assets.tarkov.dev/{t}-icon.webp' for t in ('5449016a4bdc2d6f028b456f','5696686a4bdc2da3298b456a','569668774bdc2da2298b4568')],3,yol('program/gpara.webp'))
  sut=20; rs=resim([I[i].get('iconLink') for i in L],sut,yol('program/gicons.webp'))
  yaz('veri/gunsmith.json',dict(h=h,g=G,n=ad,i={i:k for k,i in enumerate(L)} if rs else {},r=rs or 0,k=kn,sl=sl,tu=TUC if tr_ else [])); print('gunsmith yazıldı',len(G),'görev',len(L),'parça'); return True
TUC=['54cb50c76803fa8b248b4571','54cb57776803fa99248b456e','579dc571d53a0658a154fbec','58330581ace78e27b8b10cee','5935c25fb3acc3127c3d8cd9','5a7c2eca46aef81a7ca2145d','5ac3b934156ae10c4430e83c','5c0647fdd443bc2504c2d371','638f541a29ffd1183d187f57','6617beeaa9cfa777ca915b7c']
def silahlar(W,kls):
  """Silahın kenarları kırpılmış resmi: {silah: [en, boy]}"""
  import os
  o={}
  try:
    from PIL import Image
    os.makedirs(kls,exist_ok=True)
    for w,U in W.items():
      for u in U:
        if not u: continue
        try:
          with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'raid-defteri (github.com/SteyleBo/raid-defteri)'}),timeout=30) as r: m=Image.open(io.BytesIO(r.read())).convert('RGBA')
        except Exception as x: print('  silah resmi',w,repr(x)[:80]); continue
        b=m.getchannel('A').point(lambda a:255 if a>30 else 0).getbbox(); n=m.crop(b) if b else m; k=min(1,760/n.width); n=n.resize((round(n.width*k),round(n.height*k)))
        n.save(f'{kls}/{w}.webp','WEBP',quality=80,method=6); o[w]=[n.width,n.height]; print('  silah',w,m.size,'köşe',m.getpixel((0,0)),b,os.path.getsize(f'{kls}/{w}.webp')); break
  except Exception as x: print('silah resimleri hatası',repr(x)[:200])
  return o
def resim(U,sut,cik,B=64):
  try:
    from PIL import Image
    def in_(u):
      # küçük simge yoksa aynı eşyanın başka resmi
      for a in ('-icon.webp','-grid-image.webp','-base-image.webp','-512.webp') if str(u).endswith('-icon.webp') else ('',):
        m=bir_(u[:-10]+a if a else u)
        if m: return m
      print('  resimsiz',u)
    def bir_(u):
      if not u: return None
      for n in range(2):
        try:
          with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'raid-defteri (github.com/SteyleBo/raid-defteri)'}),timeout=30) as r: return Image.open(io.BytesIO(r.read())).convert('RGB')
        except Exception: time.sleep(1+n)
    with ThreadPoolExecutor(6) as p: M=list(p.map(in_,U))
    if sum(m is not None for m in M)<len(M)*.8: print('gunsmith resimleri inmedi'); return 0
    sat=-(-len(M)//sut); S=Image.new('RGB',(sut*B,sat*B),(29,35,33))
    for k,m in enumerate(M):
      if m: m.thumbnail((B,B)); S.paste(m,(k%sut*B+(B-m.width)//2,k//sut*B+(B-m.height)//2))
    S.save(cik,'WEBP',quality=78,method=6); return sat
  except Exception as x: print('gunsmith resim hatası',x); return 0
