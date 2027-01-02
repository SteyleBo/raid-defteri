"""Oyunun kuş bakışı harita görüntüleri (tarkov.dev, kat kat). Bir kere iner, kareler birleştirilip kırpılır: harita/<harita>-<kat>.webp
Büyük oldukları için güncelleme paketine girmez; uygulama bunları ilk açışta buradan indirir ve saklar. Yenilemek için ilgili dosyayı silmek yeter."""
import io,json,math,os,time,urllib.error,urllib.request
from concurrent.futures import ThreadPoolExecutor
UA={'User-Agent':'raid-defteri (github.com/SteyleBo/scavbook)'}
A='https://assets.tarkov.dev/maps/'; B='https://maps.tarkov.dev/'
# ad: (dönüş, dönüşüm [ölçek,x,ölçek,y], sınır, yakınlık, px/m, kalite, katlar)
H={
 'terminal':(180,(.2612244897959184,109.71428571428572,143.67346938775512),[[463,-580],[-433,475]],5,4,78,{'0':B+'terminal/satellite'}),
 'factory':(90,(1.629765625,119.85296406250002,139.41015156250003),[[77,-64.5],[-65.5,67.4]],4,18,80,{'Ground_Floor':A+'factory_v3/main','Second_Floor':A+'factory_v3/2nd','Third_Floor':A+'factory_v3/3rd','Basement':A+'factory_v3/tunnels'}),
 'the-lab':(270,(.575,281.2,193.7),[[-80,-477],[-287,-193]],4,9,78,{'First_Level':A+'labs_v4/1st','Second_Level':A+'labs_v4/2nd','Technical_Level':A+'labs_v4/technical'}),
 'customs':(180,(.23896557775529176,168.6241482183996,136.3617596092633),[[698,-307],[-372,237]],5,4,74,{'Ground_Level':A+'customs_26-12-18/main','Second_Floor':A+'customs_26-12-18/2nd','Third_Floor':A+'customs_26-12-18/3rd','Underground_Level':A+'customs_26-12-18/underground'}),
 'woods':(180,(.1855,112.95,167.85),[[646,-914],[-761,442]],5,3,70,{'Ground_Level':A+'woods/main_0.16'}),
 'shoreline':(180,(.16,83.2,111.1),[[504,-415],[-1056,618]],5,3,72,{'Ground_Level':A+'shoreline/main_summer'}),
 'reserve':(180,(.395,122.0,137.65),[[289,-274],[-303,272]],4,6,72,{'Ground_Level':A+'reserve/main','Bunkers':A+'reserve/bunkers'}),
 'interchange':(180,(.23344884187488602,149.40725879992706,129.91593048969543),[[598,-442],[-433,426]],5,4,72,{'Ground_Level':A+'interchange_summer/main'}),
 'ground-zero':(180,(.524,167.3,65.1),[[249,-124],[-99,364]],4,8,74,{'Ground_Level':A+'groundzero/main_summer','Second_Floor':A+'groundzero/2nd','Third_Floor':A+'groundzero/3rd','Underground_Level':A+'groundzero/garage'}),
 'the-labyrinth':(270,(2.115,85.5,128.0),[[-52,-37],[53,76]],4,30,76,{'0':A+'labyrinth/main'}),
 'icebreaker':(180,(1.4151464897733554,30.99170812603648,128.35378662244335),[[21.9,-90.7],[-22.1,90.2]],4,22,76,{n.split('_')[0]:B+'icebreaker/'+n for n in '0_infirmary 1_helipad 2_gym_canteen 3_archives 4_conference_room 5_cabins 6_officers_deck 7_stairs_blocked 8_bridge 9_bridge_roof -3_engine_room -2_fuel_pumps -1_storage_security'.split()}),
}
rot=lambda r,x,z:{180:(-x,z),90:(-z,-x),270:(z,x)}.get(r,(x,-z))
def al(u):
  for n in range(4):
    try:
      with urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40) as r: return r.read()
    except urllib.error.HTTPError as x:
      if x.code in(403,404): return None
    except Exception: pass
    time.sleep(2*(n+1))
  raise RuntimeError('inmedi '+u)
# 3D "Yüksek" kalite: kaynağın en ayrıntılı hali, 1024'lük karelere bölünür: harita/hd/<harita>-<x>-<y>.webp. Uygulama yalnız bakılan yeri indirir
HD={'customs':(6,15,80)}; KR=1024
def hd(yol):
  from PIL import Image
  Image.MAX_IMAGE_PIXELS=None
  for k,(z,pm,q) in HD.items():
    if os.path.exists(yol(f'harita/hd/{k}-0-0.webp')): continue
    try:
      r,(s,mx,my),b,_,_,_,F=H[k]; u=next(iter(F.values())); a,c=rot(r,*b[0]),rot(r,*b[1]); x0,x1=sorted((a[0],c[0])); y0,y1=sorted((a[1],c[1])); S=2**z
      X0,X1,Y0,Y1=[v*S for v in(s*x0+mx,s*x1+mx,s*y0+my,s*y1+my)]
      L=[(i,j) for i in range(max(0,int(X0//256)),min(S-1,int(X1//256))+1) for j in range(max(0,int(Y0//256)),min(S-1,int(Y1//256))+1)]
      I=Image.new('RGB',(round(X1-X0),round(Y1-Y0)),(18,20,16)); n=0
      with ThreadPoolExecutor(8) as P:
        for (i,j),v in zip(L,P.map(lambda t:al(f'{u}/{z}/{t[0]}/{t[1]}.png'),L)):
          if v: m=Image.open(io.BytesIO(v)).convert('RGBA'); I.paste(m,(round(i*256-X0),round(j*256-Y0)),m); n+=1
      if n<len(L)*.3: print('::warning::hd eksik',k,n,len(L)); continue
      I=I.resize((round((x1-x0)*pm),round((y1-y0)*pm)),Image.LANCZOS); os.makedirs(yol('harita/hd'),exist_ok=True); t=0
      for i in range(math.ceil(I.width/KR)):
        for j in range(math.ceil(I.height/KR)):
          d=yol(f'harita/hd/{k}-{i}-{j}.webp'); m=Image.new('RGB',(KR,KR),(18,20,16)); m.paste(I.crop((i*KR,j*KR,min(I.width,(i+1)*KR),min(I.height,(j+1)*KR))),(0,0)); m.save(d,quality=q,method=4); t+=os.path.getsize(d)
      print('hd',k,I.size,n,'/',len(L),t//1024,'KB')
    except Exception as x: print('::warning::hd olmadı',k,repr(x)[:160])
def calis(yol):
  from PIL import Image
  os.makedirs(yol('harita'),exist_ok=True)
  for k,(r,(s,mx,my),b,z,pm,q,F) in H.items():
    a,c=rot(r,*b[0]),rot(r,*b[1]); x0,x1=sorted((a[0],c[0])); y0,y1=sorted((a[1],c[1])); S=2**z
    X0,X1,Y0,Y1=[v*S for v in(s*x0+mx,s*x1+mx,s*y0+my,s*y1+my)]
    for f,u in F.items():
      d=yol(f'harita/{k}-{f}.webp')
      if os.path.exists(d): continue
      try:
        L=[(i,j) for i in range(max(0,int(X0//256)),min(S-1,int(X1//256))+1) for j in range(max(0,int(Y0//256)),min(S-1,int(Y1//256))+1)]
        with ThreadPoolExecutor(6) as P: R=list(P.map(lambda t:al(f'{u}/{z}/{t[0]}/{t[1]}.png'),L))
        if not any(R): print('harita boş',k,f); continue
        I=Image.new('RGBA',(round(X1-X0),round(Y1-Y0)))
        for (i,j),v in zip(L,R):
          if v: I.paste(Image.open(io.BytesIO(v)).convert('RGBA'),(round(i*256-X0),round(j*256-Y0)))
        I=I.resize((round((x1-x0)*pm),round((y1-y0)*pm)),Image.LANCZOS)
        if k=='terminal': I=I.convert('RGBA')
        I.save(d,quality=q,method=6); print('harita',k,f,I.size,sum(map(bool,R)),'/',len(L),os.path.getsize(d)//1024,'KB',I.getextrema()[3])
      except Exception as x: print('harita olmadı',k,f,repr(x)[:120])
  hd(yol)
  # End of the Line: oyunun içindeki kat planı (wiki'den)
  d=yol('program/photo/eol.webp')
  if not os.path.exists(d):
    try:
      os.makedirs(os.path.dirname(d),exist_ok=True); v=al('https://static.wikia.nocookie.net/escapefromtarkov_gamepedia/images/7/75/End_of_the_Line_Ingame_Map.png/revision/latest?format=original'); I=Image.open(io.BytesIO(v)).convert('RGB'); I.save(d,quality=82,method=6); print('eol',I.size,os.path.getsize(d)//1024,'KB')
    except Exception as x: print('eol olmadı',repr(x)[:120])
  # End of the Line: re3mr'nin bütün haritası (CC BY-NC-SA 4.0). Büyük olduğu için pakete girmez, uygulama buradan indirir
  d=yol('harita/eol-re3mr.webp')
  if not os.path.exists(d):
    try:
      Image.MAX_IMAGE_PIXELS=None; I=Image.open(io.BytesIO(al('https://reemr.se/maps/EndofLine/re3mrEndofTheLinePNG.png'))).convert('RGB'); o=I.size; I.thumbnail((7000,7000),Image.LANCZOS); I.save(d,quality=80,method=6); print('eol re3mr',o,I.size,os.path.getsize(d)//1024,'KB')
    except Exception as x: print('::warning::eol re3mr olmadı',repr(x)[:160])
