"""Tüccar seviyesine göre ekipman: mermi, zırh, plaka, kask, kulaklık, çanta, göğüslük, ilaç, bomba.
Çıktı: veri/donanim.json ve program/dicons.webp. Değişen bir şey yoksa dosyalara dokunmaz."""
import json,random,zlib
pr=lambda x:x.get('properties') or {}
# sınıf: (plaka dayanıklılığı, yıpranma). eft-ammo.com tablosuna en yakın sonucu veren ayarlar; puan eşikleri ekipman-ui içinde
PLK={1:(20,.1),2:(50,.55),3:(25,.1),4:(85,.75),5:(70,.5),6:(55,.35)}
SNF={'5447b5f14bdc2d61278b4567':'taarruz','5447b5fc4bdc2d87278b4567':'karabina','5447b5e04bdc2d62278b4567':'smg','5447b6094bdc2dc3278b4567':'pompali','5447b6194bdc2d67278b4567':'dmr','5447b6254bdc2dc3278b4568':'keskin','5447bed64bdc2d97278b4568':'lmg','5447bedf4bdc2d87278b4568':'bombaatar','617f1ef5e8b54b0998387733':'tabanca','5447b5cf4bdc2d65278b4567':'tabanca'}
def kis(v,a,b): return max(a,min(b,v))
def atis(q,c,N=300):
  """Sınıf c plakanın arkasındaki göğsü (85 can) düşürmek için ortalama [zırhın durdurduğu atış, toplam atış]"""
  P,had,zh=q['penetrationPower'],q['damage'],q['armorDamage']/100; D,YIK=PLK[c]; R=c*10; w=P*zh*YIK; n=min(20,q.get('projectileCount') or 1); T=Z=0; rs=random.Random(c)
  for _ in range(N):
    hp,d,s=85,D,0
    while hp>0 and s<60:
      s+=1; dur=True
      for _k in range(n):
        if hp<=0: break
        a=(121-5000/(45+d/D*200))*c*.1; p=(min(1,(100+P/(.9*a-P))/100) if a<P else .004*(a-P-15)**2 if P>a-15 else 0) if d>0 else 1
        if rs.random()<p: hp-=had*(kis(P/(a+12),.6,1) if d>0 else 1); d=max(0,d-max(1,w*kis(P/R,.5,.9))); dur=False
        else: d=max(0,d-max(1,w*kis(P/R,.6,1.1)))
      Z+=dur
    T+=s
  return [round(Z/N,1),round(T/N,1)]
def calis(al,oku,yaz,yol,resim,MOD):
  E,T=al('pvp-season','items_en'),al('pvp-season','items_tr'); I=al('pvp-season','items')['items']; dz=lambda x:list(x.values()) if isinstance(x,dict) else x
  ad=lambda i:(lambda x:[E.get(x['name'],x['normalizedName']),T.get(x['name'],'') if T.get(x['name'])!=E.get(x['name']) else '',E.get(x['shortName'],'')])(I[i])
  sat={}; tak={}
  for h,m in MOD[:2]:
    J=al(m,'items')['items']
    for i,x in J.items():
      a=sorted([[q['trader'],q['minTraderLevel'],q['priceRUB'],q.get('taskUnlock') or 0,q['currency'],q['price'],q.get('buyLimit') or 0] for q in x.get('buyFromTrader') or []],key=lambda q:(q[1],q[2]))
      if a: sat.setdefault(h,{})[i]=a
    for b in dz(al(m,'barters')):
      i=b['offeredItem']['item']
      if b['offeredItem']['count']!=1 and 'ammo' not in ((I.get(i) or {}).get('types') or []): continue
      if all(q['item'] in I for q in b['requiredItems']): tak.setdefault(h,{}).setdefault(i,[]).append([b['trader'],b['minTraderLevel'],b.get('taskUnlock') or 0,[[*ad(q['item'])[:2],q['count']] for q in b['requiredItems']],b['offeredItem']['count'],b.get('buyLimit') or 0])
  var=sorted({i for S in (sat,tak) for o in S.values() for i in o if i in I}|{i for i,x in I.items() if pr(x).get('propertiesType')=='ItemPropertiesAmmo' and 'ammo' in (x.get('types') or []) and x.get('name') in E})
  O=dict(mermi=[],zirh=[],plaka=[],kask=[],kulak=[],canta=[],rig=[],ilac=[],bomba=[],silah=[],diger=[]); goster={}; takli={i for o in tak.values() for i in o}
  B=lambda z:'ust' if 'Parietal' in z else 'arka' if 'BackHead' in z else 'kulak' if 'Ears' in z else 'yuz' if ('HeadCommon' in z or 'Jaw' in z) else 'goz' if 'Eyes' in z else ''
  for i in var:
    x=I[i]; b=x; ic=[]
    if pr(x).get('propertiesType')=='ItemPropertiesPreset':
      b=I.get(pr(x).get('baseItem') or ''); ic=[I[q['item']] for q in x.get('containsItems') or [] if q['item'] in I and q['item']!=(b or {}).get('id')]
      if not b: continue
    p=pr(b); t=p.get('propertiesType') or ''; ty=b.get('types') or []; kg=round(x.get('weight') or b.get('weight') or 0,2); k=None
    if t=='ItemPropertiesAmmo' and 'ammo' in ty: O['mermi'].append([i,p['caliber'],p['damage'],p['penetrationPower'],p['armorDamage'],p.get('projectileCount') or 1,[atis(p,c) for c in range(1,7)],round((p.get('fragmentationChance') or 0)*100),p.get('recoilModifier') or 0,p.get('accuracyModifier') or 0,round(p.get('initialSpeed') or 0),1 if p.get('tracer') else 0]); k=i
    elif 'armorPlate' in ty:
      z=' '.join(p.get('zones') or []); O['plaka'].append([i,p.get('class') or 0,p.get('durability') or 0,p.get('material') or '',kg,'yan' if 'side' in z.lower() and 'chest' not in z.lower() else 'on' if 'back' not in z.lower() else 'arka' if 'chest' not in z.lower() else 'iki',p.get('speedPenalty') or 0,p.get('ergoPenalty') or 0]); k=i
    elif t in ('ItemPropertiesArmor','ItemPropertiesChestRig') and p.get('class'):
      S=p.get('armorSlots') or []; yum={}; pl={}; ac=0
      for s in S:
        y='on' if 'front' in s['nameId'].lower() else 'arka' if 'back' in s['nameId'].lower() else 'yan' if 'side' in s['nameId'].lower() or 'left' in s['nameId'].lower() or 'right' in s['nameId'].lower() else 'diger'
        if s.get('allowedPlates'):
          ac+=1; q=next((q for q in ic if q['id'] in s['allowedPlates']),None)
          if q: pl[y]=[pr(q).get('class') or 0,pr(q).get('durability') or 0]
        elif s.get('class'): yum[y]=max(yum.get(y,0),s['class'])
      f=max(pl.get('on',[0])[0],yum.get('on',0) if S else p['class']); a=max(pl.get('arka',[0])[0],yum.get('arka',0) if S else p['class'])
      O['zirh'].append([i,f,a,max(pl.get('yan',[0])[0],yum.get('yan',0)),yum.get('on',0),ac,len(pl),p.get('capacity') or 0,kg,p.get('speedPenalty') or 0,p.get('ergoPenalty') or 0,p.get('durability') or 0]); k=b['id']
    elif t=='ItemPropertiesHelmet' and p.get('class'):
      z=sorted({B(z) for s in [p,*(p.get('armorSlots') or []),*[pr(q) for q in ic]] for z in s.get('zones') or []}-{''}); O['kask'].append([i,p['class'],p.get('durability') or 0,z,kg,1 if p.get('blocksHeadset') else 0,p.get('deafening') or '',p.get('ricochetY') or 0]); k=b['id']
    elif t=='ItemPropertiesHeadphone': O['kulak'].append([i,p.get('distanceModifier') or 0,kg]); k=i
    elif t=='ItemPropertiesBackpack': O['canta'].append([i,p.get('capacity') or 0,b['width']*b['height'],kg]); k=i
    elif t=='ItemPropertiesChestRig': O['rig'].append([i,p.get('capacity') or 0,b['width']*b['height'],kg]); k=i
    elif t in ('ItemPropertiesMedKit','ItemPropertiesSurgicalKit','ItemPropertiesMedicalItem','ItemPropertiesPainkiller'): O['ilac'].append([i,{'Me':'kit','Su':'ameliyat','Pa':'agri'}.get(t[14:16],'') if t!='ItemPropertiesMedicalItem' else 'tedavi',p.get('hitpoints') or p.get('uses') or 1,p.get('useTime') or 0,p.get('cures') or [],p.get('painkillerDuration') or 0]); k=i
    elif t=='ItemPropertiesGrenade': O['bomba'].append([i,p.get('type') or '',p.get('fuse') or 0,p.get('minExplosionDistance') or 0,p.get('maxExplosionDistance') or 0,p.get('fragments') or 0]); k=i
    elif t=='ItemPropertiesWeapon':
      w=pr(x) if x is not b else pr(I.get(p.get('defaultPreset') or '') or {}); dp=I.get(p.get('defaultPreset') or '') or {}; cs=b.get('categories') or []
      O['silah'].append([i,next((v for c,v in SNF.items() if c in cs),'diger'),p.get('caliber') or '',round(w.get('ergonomics') or p.get('ergonomics') or 0),round(w.get('recoilVertical') or p.get('recoilVertical') or 0),p.get('fireRate') or 0,1 if any('auto' in str(f).lower() and 'semi' not in str(f).lower() for f in p.get('fireModes') or []) else 0,w.get('moa') or 0,round((x if x is not b else dp).get('weight') or kg,2)]); k=i
    if not k and i in takli:
      g={'Container':'kasa','Key':'anahtar','Scope':'nisan','Magazine':'sarjor','WeaponMod':'parca','Barrel':'parca','Glasses':'yuz','Headwear':'yuz','Helmet':'yuz','ArmorAttachment':'yuz','NightVision':'yuz','Stim':'ilac','FoodDrink':'ilac','Melee':'bicak'}.get(t[14:]) or ('yuz' if 'wearable' in ty else 'diger')
      O['diger'].append([i,g]); k=i
    if k: goster[i]=k
  say={k:len(v) for k,v in O.items()}; print('donanim',say)
  if min(say[k] for k in ('mermi','zirh','plaka','kask'))<5: print('::warning::donanım verisi eksik, yazılmadı'); return False
  e=oku('veri/donanim.json',{}) or {}; L=sorted(set(goster.values())); sut=20; r=e.get('r') or 0
  if e.get('l')!=L or not r or e.get('rs')!=2: r=resim([I[i].get('iconLink') for i in L],sut,yol('program/dicons.webp')) or r
  sec=lambda S:{h:{i:v for i,v in o.items() if i in goster} for h,o in S.items()}
  y=dict(l=L,r=r,rs=2,n={i:[*ad(k),L.index(k)] for i,k in goster.items()},o=O,s=sec(sat),t=sec(tak))
  if json.dumps(e,sort_keys=True)==json.dumps(y,sort_keys=True): print('donanim: değişiklik yok'); return False
  for k,v in O.items(): print('  ',k,[[ad(goster[q[0]])[0],*q[1:]] for q in v[:3]])
  yaz('veri/donanim.json',y); print('donanim yazıldı'); return True
