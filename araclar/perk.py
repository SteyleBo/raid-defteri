"""Sezon perklerinin ikonları ve sezon logosu (tarkovperks.com). Bir kere iner: program/perk.webp, perk.json, sezon.webp, untar.webp"""
import io,os,json,time,urllib.request
KOK='https://tarkovperks.com/'
GL=['untar-control','tough-times','peace-market','no-insurance','supply-shortage','smart-pmcs']
AD='lockpicker introvert tap-rack-roll enhanced-secure-container fast-crafting reps-builders kleptomaniac friends-extract heavyweight cold-blooded advanced-hideout peacekeepers-insurance marathon-runner safecracker bushborne juice-time sailors-nostalgia youth street-tax tarkov-shooter diet hercules sprinter thrombophilia prodigy hypodipsia polyphagia sturdy-bones average kappa-protocol lucky extrovert schizo no-repairs loose-tongue three-fingered no-love-from-fence zero-to-hero shaky-aim no-scav-runs deadline coagulopathy hemophilia osteoporosis exhaustion well-that-hurt incompetent polydipsia chronic-fatigue personality-vacuum dr-jekyll allergic broken-secure-container no-flea-market third-leg unlucky'.split()
def calis(al,oku,yaz,yol):
  if os.path.exists(yol('program/perk.webp')): return
  from PIL import Image
  def ind(u):
    for n in range(3):
      try:
        with urllib.request.urlopen(urllib.request.Request(KOK+u,headers={'User-Agent':'Mozilla/5.0 (scavbook; github.com/SteyleBo/scavbook)'}),timeout=30) as r: return Image.open(io.BytesIO(r.read())).convert('RGBA')
      except Exception as x: h=x; time.sleep(1+n)
    print('inmedi',u,h)
  L=GL+AD; S=Image.new('RGBA',(8*90,-(-len(L)//8)*90)); J=[]
  for i,k in enumerate(L):
    m=ind(f'icons/{k}.png'); time.sleep(.15)
    if not m: J.append(''); continue
    S.paste(m.resize((90,90)),(i%8*90,i//8*90)); J.append(k)
  if sum(1 for k in J if k)<50: print('perk ikonları eksik'); return
  S.save(yol('program/perk.webp'),quality=86,method=6); json.dump(J,open(yol('program/perk.json'),'w'),separators=(',',':'))
  g=ind('assets/untar-control-logo.png')
  if g: g=g.crop(g.getbbox()); g.resize((600,round(600*g.height/g.width)),Image.LANCZOS).save(yol('program/sezon.webp'),quality=88,method=6)
  print('perk ikonu',sum(1 for k in J if k))
