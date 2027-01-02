"""Boss kartları: koruma sayısı, can, çıkış zamanı, bölge şansları, üstündeki özel eşyalar ve portreler. Kaynak tarkov.dev → program/boss.json, program/boss.webp"""
import io,os,re,json,urllib.request
from collections import Counter
AD={'bossBully':'Reshala','bossKilla':'Killa','bossTagilla':'Tagilla','bossKojaniy':'Shturman','bossSanitar':'Sanitar','bossGluhar':'Glukhar','bossBoar':'Kaban','bossKolontay':'Kollontay','bossKnight':'Knight','followerBigPipe':'Big Pipe','followerBirdEye':'Birdeye','bossPartisan':'Partisan','bossZryachiy':'Zryachiy','bossPovadyr':'Povodyr','bossWedge':'The Wedge','bossTagillaAgro':'Shadow of Tagilla','bossKillaAgro':'Vengeful Killa','sectantPriest':'Cultist Priest'}
def calis(al,oku,yaz,yol,MOD):
  C={'m':{},'b':{}}; I={**al('regular','items')['items'],**al('pvp-season','items')['items']}; E=al('pvp-season','items_en'); mob=None
  for c,m in MOD:
    d=al(m,'maps'); T=al(m,'maps_en'); mob=mob or d['mobs']; ad=lambda i:(T.get(d['mobs'][i]['name']) or i).replace('\n',' ')
    for x in d['maps'].values():
      k=x['normalizedName']; k='ground-zero' if k=='ground-zero-21' else k
      if x['normalizedName'] in('ground-zero','ground-zero-tutorial','the-lab-dark'): continue
      for b in x.get('bosses') or []:
        if b['mob'] not in AD: continue
        g=Counter()
        for e in b.get('escorts') or []:
          if e['mob']!=b['mob']: a=[q['count'] for q in e['amount']]; g[ad(e['mob'])]+=max(a) if a else 0
        q=C['m'].setdefault(c,{}).setdefault(k,{}); n=AD[b['mob']]; e=q.get(n)
        r=[b['spawnChance'],[[a,s] for a,s in g.items()],b['spawnTime'],[[(T.get(l['name']) or l['name']).strip(),l.get('chance')] for l in b.get('spawnLocations') or []]]
        if not e or b['spawnChance']>e[0]: q[n]=r
  say=Counter(); L={}
  for i,n in AD.items():
    if i not in mob: continue
    S=[]
    for q in (mob[i].get('equipment') or []): S.append(q['item'])
    for q in (mob[i].get('items') or []): S.append(q if isinstance(q,str) else q.get('item') or q.get('id'))
    L[n]=list(dict.fromkeys(s for s in S if s in I))
  for s in L.values(): say.update(s)
  def ozel(s,n):
    x=I[s]; t=set(x.get('types') or []); a=E.get(x['name'],'')
    if t&{'ammo','ammoBox','armorPlate','grenade','meds','injectors','provisions','mods'}: return False
    if re.search(r'Edition|Golden\)|figurine|\'s (?!key)|half-mask|mask "',a) and re.search(n.split()[-1]+r'|Golden\)|figurine|\'s |mask',a): return say[s]<=3
    return say[s]==1 and bool(t&{'keys','barter','container'}) or bool(re.search(r"['’]s .*key|Keycard with|map$|plan$",a)) and say[s]<=2
  for i,n in AD.items():
    if i not in mob: continue
    h={q['id']:q['max'] for q in mob[i].get('health') or []}; W=[E.get(I[q['item']]['name'],'') for q in mob[i].get('equipment') or [] if (q.get('attributes') or {}).get('slot')=='FirstPrimaryWeapon' and q['item'] in I]
    C['b'][n]=[sum(h.values()),h.get('Head',0),W[0] if W else '',[[s,E.get(I[s]['name'],'')] for s in L[n] if ozel(s,n)][:14]]
  # loot: g = üstündekiler [yuva, eşya, yüzde] (kayıtlı çıkış örneklerinden), i = cep ve çanta [eşya, yüzde]
  YU=['FirstPrimaryWeapon','SecondPrimaryWeapon','Holster','Headwear','Earpiece','FaceCover','ArmorVest','TacticalVest','Backpack','Eyewear']; C['l']={}
  for i,n in AD.items():
    if i not in mob: continue
    g=Counter((q.get('attributes') or {}).get('slot','')+'|'+q['item'] for q in mob[i].get('equipment') or []); t=Counter()
    for k,c in g.items(): t[k.split('|')[0]]+=c
    sn=max([t[y] for y in YU]+[1]); G=[[YU.index(k.split('|')[0]),k.split('|')[1],round(c*100/sn)] for k,c in g.items() if k.split('|')[0] in YU and k.split('|')[1] in I]
    P={}
    for q in mob[i].get('items') or []:
      if isinstance(q,str) or q.get('id') not in I: continue
      u=q.get('attributes') or {}; v=u.get('prevalence') or 0
      if q['id'] not in P or u.get('difficulty')=='normal': P[q['id']]=v
    giy={x[1] for x in G}; C['l'][n]={'n':sn,'g':sorted(G,key=lambda x:(x[0],-x[2])),'i':[[k,round(v,1)] for k,v in sorted(P.items(),key=lambda x:-x[1]) if v>=.1 and k not in giy][:70]}
  N=list(C['b']); C['s']=N; eski=oku('program/boss.json',{})
  from PIL import Image; B=224; eb=Image.open(yol('program/boss.webp')).size if os.path.exists(yol('program/boss.webp')) else 0
  if eski.get('s')!=N or eb!=(len(N)*B,B):
    S=Image.new('RGBA',(len(N)*B,B),(0,0,0,0))
    for j,i in enumerate([i for i in AD if i in mob]):
      try:
        with urllib.request.urlopen(urllib.request.Request(mob[i]['imagePortraitLink'],headers={'User-Agent':'raid-defteri (github.com/SteyleBo/scavbook)'}),timeout=30) as r: m=Image.open(io.BytesIO(r.read())).convert('RGBA'); print('boss resmi',i,m.size)
      except Exception as x: print('boss resmi',i,x); continue
      w=min(m.size); l=(m.width-w)//2; S.paste(m.crop((l,0,l+w,w)).resize((B,B),Image.LANCZOS),(j*B,0))
    S.save(yol('program/boss.webp'),quality=88,method=6)
  yaz('program/boss.json',C); print('boss',len(N),len(json.dumps(C)))
