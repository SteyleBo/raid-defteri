"""Prestij simgeleri ve ödül resimleri (tarkov.dev). Bir kere iner: program/prestij.webp, 10 sütun, 160x120 kareler"""
import io,os,time,urllib.request
U=["prestige-1-image", "prestige-2-image", "prestige-3-image", "prestige-4-image", "prestige-5-image", "prestige-6-image", "675dc9d37ae1a8792107ca96-512", "67614b542eb91250020f2b86-512", "6759bb94b8913ff13e049669-512", "customization-6842fc2ea285406df4ad89c6", "customization-675466825b7ebafefd0ebc2c", "customization-67604ac650dfa9253901a548", "customization-675198f2a34a61ba7f053e4d", "customization-67519925ba5968fd800a01e4", "customization-6751990a490b32072c06f1b3", "674d90b55704568fe60bc8f5-512", "675dcb0545b1a2d108011b2b-512", "67614b6b47c71ea3d40256d7-512", "6759e07e4ff23436160d7fed-512", "customization-6842fbd6007b16f2aad926ac", "customization-67585108def253bd97084552", "customization-675467c924c9a7ccb509d62f", "customization-67604abb8491fd0a830f3578", "customization-675184a9490b32072c06f1a7", "6841b6b674a3c16f5e03d653-512", "684180bc51bf8645f7067bc8-512", "6841b2506c1fcc41ed0db319-512", "6841b179322db20d190b4b99-512", "customization-6842ee4e110d3f922de72162", "customization-675468a924c9a7ccb509d633", "customization-6841c50c3fcc417de40a676a", "customization-683dacd53a9ebd9a650ce8a0", "customization-6847e3010f5df094fb072599", "customization-6847e338c9626d92b40d2789", "684181208d035f60230f63f9-512", "6841b3463fcc417de40a6768-512", "6841b1ff51bf8645f7067bca-512", "customization-6842f66bc045dd8b3c083e80", "customization-683dc6c1baa42e2bb4024922", "customization-6841c7963fcc417de40a676c", "customization-683dadc8675dbd613909cabb", "68f244ae22c8979ee308f4d8-512", "customization-68fb88b9d4b0e9617502c1c4", "customization-68fb8872fb3842532002cbc1", "68f0f60a121d878a2303eedb-512", "6841b3ab322db20d190b4b9b-512", "68f0f8a1375a44d1ed01ea4b-512", "customization-68d3ddb4031c828b6bb0821c", "customization-683dc6aa57f38ea79c0073f1", "customization-6841c7f03fcc417de40a676e", "customization-683db01a0dea92512e020550", "68f117b8121d878a2303eee0-512", "68f11224197b61ffe703b16f-512", "68f0f63c645c14a02104142a-512", "68d65766916a108d7a023c98-512", "68f0f8f1a1e799f1c3027c71-512", "customization-68d3e6f4576fc57902760b63", "customization-68f12827372e7bb1de0d7361", "customization-683dc67e5e8c96c28e0ce6f8", "customization-68f11506a1e799f1c3027c79", "customization-68f0f556e3aa0f5eb903faca"]
def calis(yol):
  if os.path.exists(yol('program/prestij.webp')): return
  from PIL import Image
  S=Image.new('RGBA',(10*160,-(-len(U)//10)*120)); eksik=0
  for i,k in enumerate(U):
    m=None
    for n in range(3):
      try:
        with urllib.request.urlopen(urllib.request.Request(f'https://assets.tarkov.dev/{k}.webp',headers={'User-Agent':'raid-defteri (github.com/SteyleBo/scavbook)'}),timeout=30) as r: m=Image.open(io.BytesIO(r.read())).convert('RGBA'); break
      except Exception as x: print('prestij',k,x); time.sleep(2)
    if not m: eksik+=1; continue
    o=min(160/m.width,120/m.height); m=m.resize((max(1,round(m.width*o)),max(1,round(m.height*o))),Image.LANCZOS); S.paste(m,(i%10*160+(160-m.width)//2,i//10*120+(120-m.height)//2))
  if eksik>4: return
  S.save(yol('program/prestij.webp'),quality=86,method=6); print('prestij tamam, eksik',eksik)
