"""Elle hazırlanan içeriğin kaynaklarını izler: wiki görev, anahtar, hikâye ve harita sayfaları, re3mr haritaları, Gigabeef videoları, eft-ammo mermi tablosu, Tarkov Questie BTR sayfası, Steam'deki resmî duyurular.
Sonuç veri/izle.json: L son 45 günün değişiklikleri, eksik: bizde olmayanlar. Uygulamaya hiçbir şey yazmaz; neyin elden geçeceğini söyler."""
import html,json,re,time,hashlib,datetime,urllib.request,urllib.parse,difflib
W='https://escapefromtarkov.fandom.com'; UA={'User-Agent':'scavbook-izle (github.com/SteyleBo/scavbook)'}
GENEL=['Posters','BTR Driver','Story chapters','Endings','Season 2: UNTAR Control','Changelog','Prestige','Collector','End of the Line','Scavs','Keys & Intel']
HIK=['Tour','Falling Skies','The Ticket','Accidental Witness','Batya','The Unheard','Blue Fire','They Are Already Here','The Labyrinth (story chapter)','Boreas']
SUR=2 # kurallar değişince artır: bir sonraki çalışmada yeniden tarar
def al(u,ham=False):
  for n in range(3):
    try:
      with urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60) as r: b=r.read().decode('utf8','replace'); return b if ham else json.loads(b)
    except Exception:
      if n==2: raise
      time.sleep(4*(n+1))
def api(**k): return al(W+'/api.php?format=json&formatversion=2&'+urllib.parse.urlencode(k))
def sade(t,ad):
  # işe yaramayan bölümler ve biçim dışarıda kalır; yalnız anlam değişince haber verilsin
  if ad=='Changelog': t=t[:6000]
  P=re.split(r'(?m)^(==[^=].*?==)\s*$',t); o=[P[0]] if ad in GENEL else []
  for b,i in zip(P[1::2],P[2::2]):
    if not re.search(r'dialogue|trivia|gallery|rewards|patch|history|navigation|reference|see also|notes? on',b,re.I): o+=[b,i]
  t='\n'.join(o); t=re.sub(r'<!--.*?-->|<ref.*?</ref>|<[^>]+>|\[\[(?:File|Category|Image|[a-z]{2}(?:-[a-z]+)?):[^\]]*\]\]','',t,flags=re.S); t=re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]',r'\1',t); t=re.sub(r"'{2,}|\{\{[^{}]*\}\}|^\|.*=\s*$",'',t,flags=re.M)
  return [re.sub(r'\s+',' ',x).strip(' *#:') for x in t.split('\n') if len(re.sub(r'\W','',x))>3]
oz=lambda L: hashlib.sha1('\n'.join(L).lower().encode()).hexdigest()[:12]
KAY=4 # kaynak eklenince artır: aynı gün içinde bir kez daha tarar
def yazi(h): return re.sub(r'\s+',' ',html.unescape(re.sub(r'(?s)<(script|style)\b.*?</\1>|<!--.*?-->|<[^>]+>',' ',h)))
TARIH=r'(?:\d{1,2}(?:st|nd|rd|th)?\s+[A-Z][a-z]{2,8}|[A-Z][a-z]{2,8}\.?\s+\d{1,2}(?:st|nd|rd|th)?),?\s+20\d\d'
def ammo_iz(h):
  # tablonun güncellendiği tarih ve oyun sürümü
  t=yazi(h); return sorted({'güncellendi: '+x for x in re.findall(r'(?i:updated)\s*:?\s*('+TARIH+')',t)})
def btr_iz(h):
  # saatler, yüzdeler, yama ve tarih: metin değişse de sayılar aynıysa haber vermez
  t=yazi(h); S=re.findall(r'\b\d{1,2}:\d\d\b',t)
  return [] if len(S)<4 else sorted(set(S))+sorted(set(re.findall(r'\b\d{1,3}%',t)))+sorted({'yama '+x for x in re.findall(r'(?i:patch)\s+(\d+(?:\.\d+)+)',t)})+sorted(set(re.findall(TARIH,t)))
SITE=[('ea','eft-ammo mermi puanları','https://www.eft-ammo.com/',ammo_iz),('tq','Tarkov Questie BTR','https://tarkovquestie.com/tarkov/btr',btr_iz)]
def sayfalar(A):
  R={}; T=sorted(A)
  for i in range(0,len(T),40):
    q=dict(action='query',prop='revisions',rvprop='ids|timestamp|content',rvslots='main',redirects=1,titles='|'.join(T[i:i+40])); ek={}
    while True:
      r=api(**q,**ek); Q=r['query']; geri={}
      for k in ('normalized','redirects'):
        for x in Q.get(k,[]): geri[x['to']]=geri.get(x['from'],x['from'])
      for p in Q['pages']:
        if p.get('revisions'): v=p['revisions'][0]; R[geri.get(p['title'],p['title'])]=(v['revid'],v['timestamp'],v['slots']['main']['content'],p['title'])
      if 'continue' not in r: break
      ek=r['continue']
    time.sleep(.4)
  return R
def fark(ad,eski,yeni):
  try: c=api(action='query',prop='revisions',rvprop='content',rvslots='main',revids=eski)['query']['pages'][0]['revisions'][0]['slots']['main']['content']
  except Exception: return [],[]
  D=list(difflib.ndiff(sade(c,ad),yeni)); return [x[2:][:300] for x in D if x[0]=='+'][:12],[x[2:][:300] for x in D if x[0]=='-'][:12]
def calis(oku,yaz,yol):
  s=datetime.datetime.now(datetime.timezone.utc); E=oku('veri/izle.json',{}) ; B=oku('veri/izle-taban.json',{})
  if E.get('surum')==SUR and E.get('t') and (s-datetime.datetime.fromisoformat(E['t'])).total_seconds()<20*3600 and E.get('kaynak')==KAY: return
  g=s.strftime('%Y-%m-%d'); L=[x for x in E.get('L',[]) if x['t']>=(s-datetime.timedelta(days=45)).strftime('%Y-%m-%d')]; hata=[]; eksik={}
  D=oku('veri/data.json'); M=oku('veri/market.json'); G=oku('program/guide.json'); K=oku('program/anahtar.json'); A={}
  for t in D['tasks']:
    if 'w' in t: A[urllib.parse.unquote(t['w'].split('/wiki/')[1].split('#')[0]).replace('_',' ')]=('görev',t['n'])
  for x in M['items']:
    if x[12]=='keys': A[x[1]]=('anahtar',x[1])
  for m in D['maps']: A[urllib.parse.unquote(m['w'].split('/wiki/')[1].split('#')[0]).replace('_',' ')]=('harita',m['n'])
  for x in HIK: A[x]=('ana görev',x)
  for x in GENEL: A[x]=('genel',x)
  try:
    R=sayfalar(A); YB=dict(B.get('w',{})) if B.get('surum')==SUR else {}; ilk=not YB
    if len(R)<len(A)*.6: hata.append(f'wiki: {len(A)} sayfanın {len(R)} tanesi okundu')
    for ad,(rev,ts,c,_) in R.items():
      S=sade(c,ad); h=oz(S); e=YB.get(ad)
      if e and e[1]!=h: a,b=fark(ad,e[0],S); L.append(dict(t=g,tur=A[ad][0],ad=A[ad][1],url=W+'/wiki/'+urllib.parse.quote(ad.replace(' ','_')),eklenen=a,silinen=b))
      elif not e and not ilk: L.append(dict(t=g,tur=A[ad][0],ad=A[ad][1],url=W+'/wiki/'+urllib.parse.quote(ad.replace(' ','_')),yeni=1))
      YB[ad]=[rev,h]
    B['w']=YB; B['surum']=SUR
    anl=lambda c: (lambda m: len(re.sub(r'\W','',re.sub(r'\{\|.*?\n\|\}|\{\{[^{}]*\}\}|\[\[(?:File|Category):[^\]]*\]\]|\[\[[a-z-]{2,6}:[^\]]*\]\]|<[^>]+>','',m.group(1),flags=re.S))) if m else 0)(re.search(r'(?ms)^==\s*Guide\s*==\s*$(.*?)(?=^==[^=]|\Z)',c))
    eksik['anlatim']=sorted({A[a][1] for a,(r,t,c,_) in R.items() if A[a][0]=='görev' and a not in G and anl(c)>60}); eksik['wikide_sayfa_yok']=sorted(a for a in A if a not in R)[:60]
  except Exception as x: hata.append('wiki: '+repr(x)[:160])
  eksik['anahtar']=[x[1] for x in M['items'] if x[12]=='keys' and x[0] not in K]
  try:
    h=al('https://reemr.se/',True); I=sorted(set(re.findall(r'[^"\'()\s]+\.(?:png|jpe?g|webp|pdf|svg)',h))); e=B.get('r')
    if len(I)<3: hata.append('re3mr: sayfada harita bulunamadı')
    else:
      y=[i for i in I if e and i not in e]
      if y: L.append(dict(t=g,tur='re3mr haritası',ad='reemr.se',url='https://reemr.se/',eklenen=y[:20],silinen=[]))
      B['r']=I
  except Exception as x: hata.append('re3mr: '+repr(x)[:120])
  try:
    h=al('https://www.youtube.com/feeds/videos.xml?channel_id=UCx7KmxV5JG10HlqbUEGRiwA',True); V=[(v,re.sub(r'&amp;','&',t),p[:10]) for v,t,p in re.findall(r'<yt:videoId>([^<]+)</yt:videoId>.*?<title>([^<]+)</title>.*?<published>([^<]+)',h,re.S)]; e=B.get('v')
    if not V: hata.append('YouTube: liste boş')
    for v,t,p in V:
      if e is not None and v not in e: L.append(dict(t=g,tur='Gigabeef videosu',ad=t,url='https://www.youtube.com/watch?v='+v,yeni=1))
    B['v']=sorted(set((e or [])+[v for v,_,_ in V]))
  except Exception as x: hata.append('YouTube: '+repr(x)[:120])
  try:
    h=json.loads(al('https://raw.githubusercontent.com/the-hideout/tarkov-dev/main/src/data/maps.json',True)); I=sorted({q['normalizedName']+': '+(m.get('tilePath') or m.get('svgPath') or m['key']) for q in h for m in q['maps']}); e=B.get('td'); y=[i for i in I if e and i not in e]
    if y: L.append(dict(t=g,tur='tarkov.dev haritası',ad='yeni ya da değişen harita',url='https://tarkov.dev/maps',eklenen=y[:20],silinen=[]))
    B['td']=I
  except Exception as x: hata.append('tarkov.dev haritaları: '+repr(x)[:120])
  for k,ad,u,iz in SITE:
    try:
      I=iz(al(u,True)); e=B.get(k)
      if not I: hata.append(ad+': sayfada beklenen bilgi bulunamadı'); continue
      if e is not None and e!=I: L.append(dict(t=g,tur=ad,ad=ad,url=u,eklenen=[x for x in I if x not in e][:20],silinen=[x for x in e if x not in I][:20]))
      B[k]=I
    except Exception as x: hata.append(ad+': '+repr(x)[:120])
  try:
    # Battlestate'in Steam duyuruları (resmî site sunucu isteklerini reddediyor; küçük yamalar için wiki Changelog da izleniyor): yeni duyuru ya da sonradan değişen yama notu; not metninin satırları da yazılır
    N=[dict(id=x['gid'],name=x['title'],link=x['url'],descr=re.sub(r'\[/(?:p|h\d|\*|list)\]|\n|<br ?/?>','</p>',x['contents'])) for x in al('https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=3932890&count=20&feeds=steam_community_announcements')['appnews']['newsitems']]; e=B.get('bn'); Y=dict(e or {})
    if not N: hata.append('Steam duyuruları: liste boş')
    for n in N:
      S=[x for x in (re.sub(r'\[/?[a-z*][^\]]*\]',' ',yazi(q)).strip() for q in re.split(r'(?i)</(?:p|li|h\d)>',n.get('descr') or '')) if x]; h=oz(S); k=str(n['id']); v=Y.get(k); pat=bool(re.search(r'patch|hotfix|update|balanc',n['name'],re.I))
      if e is not None and (not v or v[1]!=h and pat):
        old=set(v[2]) if v and len(v)>2 else set(); x=dict(t=g,tur='resmî duyuru',ad=n['name'],url=n['link'],eklenen=[q[:300] for q in S if oz([q]) not in old][:40 if pat else 3],silinen=[])
        if not v: x['yeni']=1
        L.append(x)
      Y[k]=[n['name'],h]+([[oz([q]) for q in S]] if pat else [])
    B['bn']=dict(sorted(Y.items(),key=lambda q:-int(q[0]))[:40])
  except Exception as x: hata.append('Steam duyuruları: '+repr(x)[:120])
  yaz('veri/izle-taban.json',B); yaz('veri/izle.json',dict(t=s.isoformat(timespec='seconds'),surum=SUR,kaynak=KAY,sayfa=len(B.get('w',{})),hata=hata,eksik=eksik,L=L)); print('izleme',len(B.get('w',{})),'sayfa',len(L),'değişiklik',hata)
