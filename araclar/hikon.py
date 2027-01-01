"""Hideout istasyonlarının oyundaki ikonları: ekrandan seviye okuma için asıl resimler (resim/hik/). Kalıplar program/hikon.json içinde."""
import io,os,base64,time,urllib.request
def calis(al,oku,yaz,yol):
  try:
    from PIL import Image
    H={x['normalizedName']:x for x in al('pvp-season','hideout').values()} if isinstance(al('pvp-season','hideout'),dict) else {x['normalizedName']:x for x in al('pvp-season','hideout')}
    L=sorted(H); e=oku('resim/hik/liste.json',{}) or {}
    if set(L)<=set(e): return
    os.makedirs(yol('resim/hik'),exist_ok=True); o=dict(e)
    for k in L:
      u=next((v for a,v in H[k].items() if isinstance(v,str) and v.startswith('https://assets.tarkov.dev/') ),None)
      if not u: print('ikonsuz',k,[a for a in H[k]]); continue
      for n in range(3):
        try:
          with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'raid-defteri (github.com/SteyleBo/raid-defteri)'}),timeout=30) as r: m=Image.open(io.BytesIO(r.read())).convert('RGBA')
          break
        except Exception as x: m=None; time.sleep(1+n)
      if not m: print('inmedi',k,u); continue
      m.save(yol(f'resim/hik/{k}.png')); o[k]=''
    yaz('resim/hik/liste.json',o); print('hideout ikonu',len(o))
  except Exception as x: print('hideout ikon hatası',x)
