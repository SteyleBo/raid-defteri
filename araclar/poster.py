"""Collector posterlerinin resimleri (tarkov.dev). Bir kere iner: program/poster.webp, 5 kare yan yana"""
import io,os,time,urllib.request
ID=['67f924a9154a04c33b0a3c57','67f924adb45d94a2600a8cc8','67f924b1b07831a6ef0ce317','6ad9cdece1f879d17605ca4c','6b224d374527311f79d8a0b5']
def calis(yol):
  if os.path.exists(yol('program/poster.webp')): return
  from PIL import Image
  S=Image.new('RGBA',(5*128,128))
  for i,k in enumerate(ID):
    m=None
    for a in ('512','grid-image','icon'):
      try:
        with urllib.request.urlopen(urllib.request.Request(f'https://assets.tarkov.dev/{k}-{a}.webp',headers={'User-Agent':'raid-defteri (github.com/SteyleBo/scavbook)'}),timeout=30) as r: m=Image.open(io.BytesIO(r.read())).convert('RGBA'); break
      except Exception as x: print('poster',k,a,x); time.sleep(1)
    if not m: return
    m.thumbnail((128,128),Image.LANCZOS); S.paste(m,(i*128+(128-m.width)//2,(128-m.height)//2))
  S.save(yol('program/poster.webp'),quality=86,method=6); print('poster tamam')
