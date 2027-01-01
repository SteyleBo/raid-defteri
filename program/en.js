'use strict';
// English texts. Loaded before app.js; does nothing while the app is in Turkish.
(() => {
  let en = false; try { en = (JSON.parse(localStorage.getItem('raid-defteri-v1-ui')) || {}).lang === 'en'; } catch (e) {}
  if (!en) return;
  // [start, about, steps]
  const ST = {
    tour: ['Opens by itself at the start of the game.', 'The intro chapter that unlocks traders and maps. Finish this first.', ['Extract from Ground Zero (training raid)', 'Talk to Therapist and hand over the money for Streets access', 'Talk to Ragman; extract from Interchange or enter it 3 times', 'Talk to Skier; extract from Customs or enter it 3 times', 'Hand over found-in-raid building materials to Skier', 'Talk to Mechanic; extract from Factory or enter it 3 times', 'Hand over a found-in-raid weapon to Mechanic', 'Kill a target on Woods; extract from Woods or enter it 3 times', 'Find the port Terminal entrance on Shoreline and talk to the garrison over the intercom', 'Extract from Shoreline or enter it 3 times', 'Hand over found-in-raid PMC dogtags to Prapor; Lighthouse unlocks', 'Hand over dollars to Mechanic; The Lab access unlocks', 'Enter The Lab (keycard required)', 'Search the manager offices and the server room in The Lab', 'Find the escape route through the drainage system in The Lab']],
    'falling-skies': ['Starts after Tour, with the crashed plane on Woods.', 'You go after the armored case. The choice at the end affects every ending.', ['Ask the traders about the crashed plane', 'Reach loyalty level 2 with Prapor and ask him about the plane', 'Hand over dollars to Therapist and learn about the SUV', 'Take the flash drive from the right G-Wagon', 'Give the flash drive to Prapor and wait for news', 'Take the plane’s flight recorder', 'Stash the flight recorder at the marked spot', 'Hand over a found-in-raid rechargeable battery, circuit board and toolset to Prapor', 'Find the transcript of the pilots’ conversation', 'Find Elektronik’s secure flash drive', 'Take the armored case from the plane', 'CHOICE: give the case to Prapor or keep it for yourself (no way back)']],
    'the-ticket': ['After Falling Skies is done and the Intelligence Center is level 1.', 'The main chapter that leads to the end of the game. The four endings depend on the choices here.', ['Upgrade the Intelligence Center to level 1 and talk to Mr. Kerman', '?If you gave the case to Prapor, get it back through Lightkeeper', 'Take the experimental signal jammer from The Lab', 'Open the case and take the “Ticket” document', 'CHOICE 1: accept or refuse Kerman’s offer to cooperate', '?If accepted: take the RFID encoder and activate Kruglov’s card', '?If accepted: scan the card at the Terminal intercom', 'CHOICE 2: accept or refuse to collect evidence against TerraGroup', '?CHOICE 3: bring Kerman the 8 pieces of major evidence from the side chapters, or stop after 2', 'Complete the requirements of your ending (see the list below)', 'Use the RFID card at the Terminal intercom on Shoreline', 'Enter Terminal, pass the security check and escape Tarkov']],
    'accidental-witness': ['Starts from the painted car next to the dorms on Customs.', 'Gives 1 piece of major evidence.', ['Find Kozlov’s room and read the note on the door', 'Ask the traders about Anastasia', 'Enter the apartment of Skier’s man, read the documents and extract', 'Talk to Skier and Ragman', 'Find Anastasia’s apartment', 'Search the place where courier Pasha was ambushed', 'Find Reshala’s stash and inspect his hideout', 'Find Kozlov’s hiding place and his evidence']],
    batya: ['Opens when you find the Bogatyr squad’s patch or traces.', 'Gives 1 piece of major evidence. Needs Intelligence Center 3 and Lightkeeper access.', ['Find traces of the BEAR squad', 'Find the Ryabina outpost', 'Find the Karusel outpost and the personal notes', 'Search the Gnezdo outpost', 'Find the ambush site and take Moreman’s phone', 'Upgrade the Intelligence Center to level 3 and contact the squad', 'Bring the squad’s belongings to Lightkeeper', 'Pass Voevoda’s skill and combat tests', 'Find traces of the traitors (Reserve, Lighthouse, Interchange)', 'Question Prapor and study the cultist circles', 'Talk to Lightkeeper and read the report']],
    'the-unheard': ['Opens from the note in Cardinal on Streets or the one on Ground Zero.', 'Gives 2 pieces of major evidence.', ['Gather information about The Unheard', 'Investigate TerraGroup’s activities', 'Investigate the “fuel” from the note', 'Investigate the special catalyst shipment', 'Find Rzhevsky’s vehicle and take the hard drive', 'Take the Blue Ice documents', 'Look for traces of A.P. in The Lab', 'Find A.P.’s room in the health resort and take the flash drive', 'Give Mechanic the money and the flash drive, then wait', 'Enter the hidden room in A.P.’s apartment and read the documents']],
    'blue-fire': ['Opens from the EMERCOM leaflet (Woods or Interchange).', 'Gives 1 piece of major evidence. One of the shortest side chapters.', ['Ask Mechanic about the EMP blast', 'Find the device part and give it to Mechanic', 'Place the hacking device in The Lab server room', 'Find a clue about Item 1156', 'Investigate the Rus Post office and find its vehicle', 'Take the technical drawing of Item 1156']],
    'they-are-already-here': ['Opens from the “Eye of the World” note.', 'Gives 1 piece of major evidence.', ['Find the place linked to the Eye of the World', 'Investigate the victim’s apartment, take the audio tape and the book', 'Consult Mechanic', 'Kill a Cultist Priest (night raid)', 'Investigate the marked place on Lighthouse and find the key', 'Investigate the marked house on Woods', 'Repair the Sordi tower on Shoreline', 'Find Arshavin’s keycard and repair it', 'Enter the Cobalt facility, turn on power and cooling, plug in a flash drive, extract', 'Go in again: FIRST roll the station back to the backup setting, THEN take the flash drive and extract', 'Give the flash drive to Mechanic and read the report']],
    'the-labyrinth': ['Opens from the entrance in the Shoreline health resort.', 'Gives 1 piece of major evidence.', ['Ask the traders about the underground facility and wait for Jaeger to collect the keycards', 'Find the entrance under the health resort', 'Find traces of the BEAR squad', 'Enter the locked office and take the audio tape', 'Give the tape to Jaeger', 'Find and read the research report']],
    boreas: ['Starting from the poster is disabled in the season; the two progress-based ways are open.', 'Gives 1 piece of major evidence. Includes the Icebreaker trips.', ['Ask the traders how TerraGroup and Paradigm Shipping are linked', 'Repair the equipment under the cell tower', 'Find the Paradigm Shipping documents and tell Mechanic', 'Arrange transport to the icebreaker (requirements depend on your earlier choices)', 'Board the smugglers’ hovercraft on Shoreline', 'Trip 1: investigate the crew and the way into the superstructure', 'Ask Mechanic and Prapor about explosives', 'Trip 2: blow the chain on the engine room roof with an SZ-1', 'Place the hacking device in The Lab server room', 'Trip 3: open the coded door and reach compartment C-1', 'Take the hard drives and read the archive']]
  };
  for (const c of STORY) { const e = ST[c.k]; if (!e || e[2].length !== c.steps.length) continue; c.start = e[0]; c.about = e[1]; c.steps.forEach((s, i) => { s[0] = e[2][i]; }); }
  const put = (A, B) => A.forEach((a, i) => { (B[i] || []).forEach((v, j) => { if (v) a[a.length - B[i].length + j] = v; }); });
  if (typeof ENDINGS !== 'undefined') put(ENDINGS, [
    ['Refuse Kerman’s offer', 'If you gave the case to Prapor: 300 million ₽. If you kept it: 500 million ₽ plus Prapor’s timed jobs: 4 TerraGroup folders, 50 kills on Streets, 4 PMCs in one raid.'],
    ['Accept the offer, refuse to collect evidence', '$1 million, a hazardous cargo case, Solar Power 1. If you kept the case, also 50 military or advanced electronics, 40 repair kits and a top-tier secure container.'],
    ['Accept collecting evidence, stop after 2 pieces', 'Topographic surveys for Lightkeeper, 30 PMCs on Woods, 100 PMC dogtags and 6 cultist amulets.'],
    ['Bring all 8 pieces of major evidence to Kerman', 'Intelligence Center 3, Solar Power 1, Fence reputation 4.0, BTR Driver reputation 0.4, Alpha-1 container.']]);
  put(UNTAR, [
    ['Kill 5 Scavs on Ground Zero, Interchange, Streets, Customs, Woods, Shoreline or Lighthouse. First buy the UNTAR radio from Peacekeeper (€91) and equip it. Do not shoot UN soldiers.', '8,000 XP, €150, M4A1, 3 magazines, 120 M855'],
    ['Leave one electronics or energy item at each of 4 spots. Customs: the UN hut southwest of the new gas station and the UN Checkpoint booth at Crossroads. Interchange: the storage of the UN camp in the south and the tables of the Ural truck at the Customs transit.', '13,000 XP, €750, 2 Salewa, 2 whiskey, UN poster'],
    ['Take the reports from the two UN vehicles in the north of Woods and extract with them. Kill 10 targets on Woods.', '14,000 XP, ~€1,050, 5 M67, a case with documents'],
    ['Kill any 3 bosses.', '35,000 XP, ~€1,270, 2 armors; unlocks AFAK and Surv12 sales'],
    ['Drop the two warehouse keys on Reserve (the lockers between the PSP warehouses and the yellow forklift next to PSV2), then leave through Exit to Woods in the same raid. A minefield map is required.', '35,000 XP, roubles, 2 armors'],
    ['Hand over 10 each of found-in-raid Scav weapons, armors, backpacks, rigs and face masks. UNTAR gear does not count.', '35,000 XP, ~€1,900, 2 Labs cards; unlocks the FAMAS G2 sale'],
    ['Kill Scavs: 10 on Interchange or Streets, 7 on Customs, 7 on Shoreline.', '35,000 XP, ~€1,900, intelligence folder; unlocks SJ1 and Grizzly sales'],
    ['Server-wide shared task: hand over full Metal and Expeditionary fuel tanks. The goal is 8 million liters; when it is reached, the Flea Market opens in the season.', 'Flea Market']]);
  put(RULES, [
    ['UN soldiers', 'Neutral to PMCs at first. If you hit one, ignore a warning, enter a sealed area or open a UN crate, they stay hostile for that raid. Do not run, aim or linger near them.'],
    ['UNTAR radio', 'Without a radio every kill makes you an enemy of the UN. With it you count as hostile for 30 seconds; you are cleared if the target was a Scav or shot first. You keep the radio when you die.'],
    ['Limited extracts', 'Some extracts open late, others need you to be solo, a skill level or certain gear. UN extracts are closed to UN enemies. Vehicle extracts cost 100, 150 or 200 euros.'],
    ['No insurance', 'The only exception is the Peacekeeper’s Insurance perk.'],
    ['Scarcity', 'Traders have very few meds, food, large backpacks and explosives; some are sold by Peacekeeper.'],
    ['Skills 25% faster', 'Adds up with your perks.'],
    ['Groups of 4 at most', 'Reduced in every mode with patch 1.4.0.0.'],
    ['', 'New underground map with the boss Povodyr. Unlocks through the port intercom in Tour and the The Guiding Hand tasks at Jaeger loyalty 2. Available in every mode.'],
    ['', '11 pages of rewards, unlocked with TerraGroup documents. Progress is shared between modes and there is a daily document limit.']]);

  const X = {}, add = s => s.trim().split('\n').forEach(l => { const i = l.indexOf(' = '); if (i > 0) X[l.slice(0, i)] = l.slice(i + 3); });
  add(`
Mod = Mode
Sezon 2 = Season 2
Seviyem = My level
Bölümler = Sections
Raid ve harita = Raid and map
Görevler = Tasks
Ana görevler = Story
Malzemeler = Items needed
Pazar = Market
Takım = Team
görev = tasks
Ödül: = Reward:
anahtar = key
hideout seviyesi = hideout levels
sezon bitişine = until season end
Oyun haritası = In-game map
Görev = Tasks
PMC çıkışı = PMC extract
Scav çıkışı = Scav extract
Ortak çıkış = Shared extract
UN bölgeleri = UN zones
Elektrik şalteri = Power switch
Geçiş = Transit
Kilitli oda = Locked room
PMC doğuş = PMC spawn
Scav doğuş = Scav spawn
PMC doğuş bölgesi = PMC spawn area
Loot ve ayrıntılar = Loot and details
Hepsini aç = Show all
Hepsini kapat = Hide all
Silah ve mühimmat = Weapons and ammo
Kasa ve para = Safes and cash
Tıbbi = Medical
Teknik = Technical
Gizli zula = Hidden stash
Çanta ve ceset = Bags and bodies
Çekmece ve sandık = Drawers and crates
Değerli yer lootu = Valuable loose loot
Scav doğuş = Scav spawn
Scav doğuş noktası = Scav spawn point
Nişancı Scav = Sniper Scav
Mayın ve nişancı bölgesi = Mines and sniper zone
Sabit silah = Stationary weapon
BTR durağı = BTR stop
AGS-30 bombaatar = AGS-30 grenade launcher
Utyos ağır makineli = Utyos heavy machine gun
Silah kutusu = Weapon box
Mühimmat sandığı = Ammo crate
El bombası kutusu = Grenade box
Kasa = Safe
Banka kasası = Bank safe
Yazar kasa = Cash register
Banka yazar kasası = Bank cash register
İlk yardım çantası = Medbag
Sağlık kutusu = Medcase
Tıbbi malzeme sandığı = Medical supply crate
PC kasası = PC block
Alet kutusu = Toolbox
Teknik malzeme sandığı = Technical supply crate
Gömülü varil zulası = Buried barrel cache
Toprak altı zula = Ground cache
Shturman’ın zulası = Shturman’s stash
Spor çantası = Duffle bag
Ceket = Jacket
Plastik bavul = Plastic suitcase
Ölü Scav = Dead Scav
PMC cesedi = PMC body
Sivil cesedi = Civilian body
Scav cesedi = Scav body
Laborant cesedi = Lab technician body
Çekmece = Drawer
Tahta sandık = Wooden crate
Erzak sandığı = Ration supply crate
Burada çıkabilen en değerli eşyalar = Most valuable items that can spawn here
Buradan al = Pick up here
Buraya bırak = Leave here
Buraya işaretleyici koy = Place a marker here
Git ve bul = Go and find
Öldür = Kill
Burada kullan = Use here
UN tutuyor = Held by UN
UN kontrolünde = Held by UN
GPS gerekir = Needs GPS
Elektrik gerekir = Needs power
Euro gerekir = Needs euros
Yeşil fişek = Green flare
Yalnız solo = Solo only
Sırt çantası yok = No backpack
Yetenek ister = Needs a skill
Geç açılır = Opens late
Red Rebel ister = Needs Red Rebel
Gizli not ister = Needs a secret note
Fotoğraflı işarette alacağın ya da bırakacağın eşya görünür. İşarete dokununca büyür. = A picture marker shows the item you pick up or leave there. Tap a marker to see more.
Bölüm seç = Choose a section
Harita seç = Choose a map
Kat seç = Choose a floor
Haritayı ortala = Center the map
Haritayı büyüt = Expand the map
Haritayı küçült = Shrink the map
Yakınlaştır = Zoom in
Uzaklaştır = Zoom out
Kapat = Close
Bu katı göster = Show this floor
Tüm harita = Whole map
Görevlerim ★ = My tasks ★
Seviyeme uygun = Fits my level
Oyunda elinde olan görevleri Görevler sekmesinde ☆ ile ekle; harita yalnız onları göstersin. = Add the tasks you have in game with ☆ on the Tasks tab, and the map will show only those.
Bu haritada görevin yok. = You have no tasks on this map.
Yanına al = Bring with you
Bu filtrede görev yok. = No tasks match this filter.
UN ile sorun yaşamamak için = To avoid trouble with the UN
GPS isteyen çıkışlar için = For extracts that need GPS
Boss ve özel düşmanlar = Bosses and special enemies
PMC çıkışları = PMC extracts
Sezon şartları = Season rules from
ve oyuncu rehberlerinden. Raid başında oyundaki listeyle karşılaştır. = and player guides. Compare with the in-game list at the start of the raid.
Şartsız. = No requirements.
yeni = new
Kayıtlı çıkış yok. = No extracts recorded.
Haritalar arası geçiş = Transit between maps
Bu anahtarla açılan kapı ya da kasa = A door or safe this key opens
Haritada göster = Show on map
Haritada tüm görevleri göster = Show all tasks on the map
Tüm görevleri göster = Show all tasks
Görevi haritada göster = Show the task on the map
Harita: = Map:
tarkov.dev’de haritayı aç = Open the map on tarkov.dev
Bu haritanın serbestçe kullanılabilen bir çizimi henüz yok. Görevler, çıkışlar ve bosslar yandaki listede. = There is no freely usable drawing of this map yet. Tasks, extracts and bosses are in the list on the side.
Bu haritanın yalnız “Oyun haritası” görünümü var. = This map only has the “In-game map” view.
Bu ayrıntı haritasında işaretler yok; görev seçince büyük haritaya dönersin. = This detail map has no markers; choosing a task takes you back to the big map.
Bu görünümde işaretler yok; ayrıntılar yanda. = No markers in this view; details are on the side.
Bu görünümde işaretler yok; görev ve çıkış işaretleri için 2D ya da 3D seç. = No markers in this view; choose 2D or 3D for task and extract markers.
Dört kat yan yana; her işaret kendi katının üstünde. Kat menüsünden yaklaş. = Four floors side by side; each marker sits on its own floor. Use the floor menu to zoom in.
3D açılamadı, 2D haritaya dönüldü = 3D could not open, switched back to 2D
3D harita hazırlanıyor… = Preparing the 3D map…
Sürükle: kaydır. Sağ tık ya da iki parmak: döndür. Bina yükseklikleri temsilîdir. = Drag to move. Right-click or two fingers to rotate. Building heights are approximate.
Harita görüntüsü yüklenemedi. 2D görünüme geç. = The map image could not load. Switch to the 2D view.
Harita yüklenemedi. Sayfayı yenile. = The map could not load. Refresh the page.
Oyun verisi yüklenemedi. Sayfayı yenile. = Game data could not load. Refresh the page.
Oyun verisi yükleniyor… = Loading game data…
Görev, hedef ya da eşya ara = Search a task, objective or item
Görev ara = Search tasks
Tüm tüccarlar = All traders
Tüm haritalar = All maps
Tüccar = Trader
Harita = Map
Önce elindeki görevleri ekle = Add the tasks you have first
Oyunda görev ekranını aç. Oradaki görevleri burada arayıp ☆ işaretine bas. Uygulama hangi görevleri aldığını oyundan göremiyor. = Open the task screen in game. Search those tasks here and press ☆. The app cannot see your in-game tasks.
Oyunda şu an elinde olan görevleri arayıp ☆ ile “Görevlerim”e ekle; harita ve malzeme listesi onlara göre çalışır. Biten bir görevi işaretleyince önündekiler de biter. = Search the tasks you have in game and add them to “My tasks” with ☆; the map and item list follow them. Ticking a finished task also finishes the ones before it.
Bitenler = Finished
Bitmeyenler = Unfinished
Hepsi = All
Sezona özel = Season only
sırayla açılır = opens in order
Görevlerime ekle = Add to my tasks
Sıradaki: = Next:
Devamını göster = Show more
Hedefler = Objectives
Ne yapman gerekiyor = What to do
Bundan sonra: = Next up:
Oyunda geldiyse ekle. = Add it if it has shown up in game.
Bitirdiğinin devamı = Follows what you finished
isteğe bağlı = optional
raidde bulunmuş = found in raid
herhangi biri = any one of these
Gereken anahtar: = Key needed:
Gereken anahtarlar: = Keys needed:
Wiki sayfası (İngilizce) = Wiki page
Adım adım anlatım wiki’de = Step-by-step guide on the wiki
yoluna göre = depends on your path
Ana hikâye = Main story
Yan hikâyeler = Side stories
Şimdi yap = Do this now
Bitti = Done
Adım bitti = Step done
Bu bölüm bitti. = This chapter is done.
Sonraki adımlar = Next steps
Haritada değil = Not on a map
Kaynak: = Source:
Nereden başlar = Where it starts
Nereden başlar (biri yeter) = Where it starts (any one of these)
Adımlar = Steps
İsteğe bağlı ve hazırlık = Optional and preparation
Deliller = Evidence
Haritalarda toplanan TerraGroup delilleri. = TerraGroup evidence collected on the maps.
The Ticket’taki seçimlerine göre birini takip et. Seçimler geri alınamaz. = Follow the one that matches your choices in The Ticket. Choices cannot be undone.
Haritada not, broşür ya da yer bulunca açılır. Savior sonu için gereken büyük deliller buradan çıkar. = They open when you find a note, a leaflet or a place on the map. The major evidence for the Savior ending comes from here.
Adımlar özetlenmiştir. Kaynak: = Steps are summarized. Source:
. Sezonda küçük farklar olabilir. = . There may be small differences in the season.
yazarları, = authors,
Hikâye ve deliller = Story and evidence
başlangıç = start
büyük delil = major evidence
küçük delil = minor evidence
Dört son = Four endings
Sıra: Tour, Falling Skies, The Ticket. Üçü de her son için zorunlu. = Order: Tour, Falling Skies, The Ticket. All three are required for every ending.
Savior sonu için gereken büyük deliller buradan çıkar. = The major evidence needed for the Savior ending comes from here.
Seçimler geri alınamaz. Miktarlar topluluk rehberlerinden; oyunda kontrol et. = Choices cannot be undone. Amounts are from community guides; check them in game.
Adımlar özetlenmiştir; tüccar konuşmaları ve bekleme süreleri kısaltıldı. = Steps are summarized; trader talks and waiting times are shortened.
Eşya ara = Search items
Eşya ara (Türkçe ya da İngilizce) = Search items
Şimdi gerekenler = Needed now
Baştan sona hepsi = Everything, start to finish
Yalnız eksikler = Only missing
Eksik eşya yok. = Nothing missing.
Eşya bulunamadı. = No items found.
Artır = Increase
Azalt = Decrease
Kurulu olarak artır = Mark as already built
Seviye atla = Level up
Seviye düşür = Level down
Şimdi kurulabilir = Can build now
Tamamlandı = Done
Nereden bulurum? = Where do I find it?
Satan ya da üreten yok; raidde aramalısın. = Nobody sells or crafts it; look for it in raid.
“Seviye atla” gereken malzemeyi deponundan düşer. Zaten kurduklarını ▲ ile, malzeme düşmeden işaretle. = “Level up” takes the materials from your stock. Mark what you have already built with ▲, without using materials.
“Şimdi gerekenler”: her hideout bölgesinin bir sonraki seviyesi ve ★ ile eklediğin görevler. Hiç görev eklemediysen seviyene uygun olanlar sayılır. FIR, raidde bulunmuş olması gereken adettir. Anahtarlar tekrar kullanıldığı için bir adet sayılır. Sonların eşyaları, Ana görevler sekmesinde o sonun ilk adımını işaretleyince eklenir. Prestij görevi New Beginning listeye katılmaz. = “Needed now” is the next level of every hideout station plus the tasks you added with ★. If you added none, tasks that fit your level count. FIR is the amount that must be found in raid. Keys are reusable, so one is counted. Items for an ending are added once you tick the first step of that ending on the Story tab. The prestige task New Beginning is not included.
Şu an kurulabilecek bölge yok. Malzemeler sekmesinden eksiklerine bak. = Nothing can be built right now. Check what is missing on the Items needed tab.
Eşya değeri = Item value
Üretim kârı = Craft profit
Takaslar = Barters
Mermiler = Ammo
Mermi = Ammo
Rehber = Guide
Silah ve ekipman = Weapons and gear
Pazarda ara = Search the market
Tüm türler = All types
Tür = Type
Slot başına = Per slot
slot başına = per slot
Toplam değer = Total value
Takas eşyası = Barter item
Anahtar = Key
Yiyecek = Food
İlaç = Meds
Enjektör = Injector
Kutu ve çanta = Containers and bags
Zırh plakası = Armor plate
Yalnız yapabildiklerim = Only what I can make
En ucuz alış = Cheapest buy
Kalan hedefler = Remaining objectives
Nasıl yapılır = How to do it
Ödül ve şartlar = Rewards and requirements
Bu görev bitti. = This task is finished.
Bu hedef bitti = Objective done
Görevi bitir = Finish task
Bitmedi olarak işaretle = Mark as not finished
★ Görevlerimde = ★ In my tasks
☆ Görevlerime ekle = ☆ Add to my tasks
Sıradaki olabilir = Might be next
Birden çok harita = Several maps
Haritasız = No map
Görev listesi = Task list
Ayrıntılar = Details
Oyun sekmesindeki “Geçmiş görevlerimi aktar” düğmesi hepsini tek seferde ekler. İstersen listeden elle de ekleyebilirsin. = The “Import my past tasks” button on the Game tab adds them all at once. You can also add them by hand from the list.
Oyunda görev ekranını aç. Oradaki görevleri burada arayıp ☆ işaretine bas. = Open the task screen in game, search those tasks here and press ☆.
Seçilmedi = Not set
Edition seçimi kaldırıldı = Edition cleared
Hızlı giriş: hideout’umu elle gir = Quick entry: enter my hideout by hand
Oyundaki seviyeye bas. 0 kurulmamış demek. = Press the level you have in game. 0 means not built.
Kalibre = Caliber
Hasar = Damage
Delme = Penetration
Zırh hasarı = Armor damage
Parçalanma = Fragmentation
Hız = Speed
İz = Tracer
Nakit = Cash
Takas = Barter
satılmıyor = not sold
tüccar almaz = traders don’t buy
görevle açılır = unlocked by a task
malzemesi raidden = materials from raids
anında = instant
Malzeme tutarı, eşyaları satın alırsan ödeyeceğin paradır. = Material cost is what you would pay to buy the items.
Kâr, malzemeyi en ucuz yerden alıp ürünü en pahalıya satarsan kalan paradır; Flea vergisi ve yakıt dahil değil. = Profit is what remains if you buy materials at the cheapest price and sell at the best one; flea tax and fuel are not included.
Delme değeri kabaca zırh sınıfının 10 katını geçerse o zırhı rahat deler. = As a rough guide, a round goes through armor easily when its penetration is above 10 times the armor class.
Çantan dolunca slot başına değeri düşük olanı bırak. Kırmızı “Satma” yazan eşya senin ya da takımının işine yarar. = When your bag is full, drop what is worth the least per slot. Items marked “Don’t sell” in red are needed by you or your team.
Sezonda Flea Market henüz kapalı. Buradaki fiyatlar Flea değil, eşyayı tüccara satınca alacağın paradır. = The Flea Market is still closed in the season. These are not flea prices: they are what a trader pays you for the item.
Flea fiyatları 24 saatlik ortalamadır. = Flea prices are 24-hour averages.
Canlı fiyat alınıyor… = Getting live prices…
Canlı fiyat bekleniyor… = Waiting for live prices…
Canlı fiyata ulaşılamadı; eldeki son fiyatlar gösteriliyor. = Live prices are unreachable; showing the last known prices.
Şimdi yenile = Refresh now
Fiyatlar yükleniyor… = Loading prices…
Fiyat verisi yüklenemedi. Sayfayı yenile. = Prices could not load. Refresh the page.
UNTAR Control görevleri = UNTAR Control tasks
Yalnız Sezon karakterinde. Sıra ve ödüller topluluk rehberlerinden; Vanguard sonrası henüz netleşmedi. = Season character only. Order and rewards are from community guides; what follows Vanguard is not clear yet.
Bu sezon ne değişti = What changed this season
26 Aralık 2026 – 30 Haziran 2027. Yalnız Sezon karakteri sıfırlanır. = 26 December 2026 – 30 June 2027. Only the Season character is wiped.
Özellik hesaplayıcı = Perk calculator
Karakter kurulabilir. = This character can be created.
Olumlu (puan harcar) = Positive (costs points)
Olumsuz (puan kazandırır) = Negative (gives points)
Temizle = Clear
Takım kodunu paylaş = Share your team code
Adını yaz, kodu kopyala, Discord’dan gönder. Arkadaşın yapıştırınca senin eksiklerin onun Malzemeler ve Raid ekranında görünür. İlerledikçe yeni kod gönder; eskisinin yerine geçer. = Type your name, copy the code and send it on Discord. When your friend pastes it, what you are missing shows up on their Items needed and Raid screens. Send a new code as you progress; it replaces the old one.
Adını yaz, kodu kopyala, Discord’dan gönder. = Type your name, copy the code and send it on Discord.
Oyundaki adın = Your in-game name
Anahtarlar = Keys
Hikâye = Story
Kod ekle = Add a code
Oyun = Game
Oyuna bağlan = Connect to the game
Bunun için programın yeni kurulum dosyası gerekiyor (1.2.0 ya da sonrası). Üstüne kur; ilerlemen silinmez. = This needs the new installer (1.2.0 or later). Install it over the old one; your progress is kept.
Yükleniyor… = Loading…
Program yalnız oyunun yazdığı kayıt dosyalarını okur. Oyunun belleğine ve dosyalarına dokunmaz. = The program only reads the log files the game writes. It does not touch the game’s memory or files.
Oyun bulundu: = Game found:
Oyunun Logs klasörü bulunamadı. Elle seç. = The game’s Logs folder was not found. Choose it yourself.
Klasör seç = Choose folder
Kayıtları izle = Watch the logs
Aldığın görev Görevlerim’e eklenir, biten görev işaretlenir, raide girince o harita açılır. = Tasks you accept go to My tasks, finished tasks are ticked, and the right map opens when you enter a raid.
Geçmiş görevlerimi aktar = Import my past tasks
Eski kayıtlardan biten ve elindeki görevleri bulur. Hideout ve seviye kayıtlarda yazmaz, onları elle gir. = Finds finished and active tasks in old logs. Hideout and level are not in the logs; enter those yourself.
Kayıtlar okunuyor… = Reading the logs…
Kayıtlar okunamadı. = The logs could not be read.
Kayıtlarda görev bulunamadı. = No tasks found in the logs.
Görevler aktarıldı = Tasks imported
Oyunun üstünde = Over the game
Oyun ayarlarında ekran modu Kenarlıksız olmalı. Battlestate’in böyle pencerelere resmî bir izni yok; kullanmak sana kalmış. = The game must run in Borderless mode. Battlestate has no official approval for overlays like this; using it is up to you.
Şeffaf görev penceresi = Transparent task window
Raiddeki haritanın görevlerini oyunun üstünde gösterir. Faren ve klavyen oyunda kalır. = Shows the tasks of your raid’s map over the game. Mouse and keyboard stay with the game.
Raid başlayınca kendiliğinden aç = Open by itself when a raid starts
Raid bitince kapanır. Kayıtları izle açık olmalı. = Closes when the raid ends. Watch the logs must be on.
Ekrandan fiyat okuma = Read prices from the screen
Fareyi envanterdeki eşyanın üstüne getir ve kısayola bas. Yalnız o anda ekranın küçük bir parçası okunur; görüntü bilgisayarından çıkmaz. = Hold the mouse over an item in your inventory and press the shortcut. Only a small part of the screen is read at that moment, and the image never leaves your computer.
Fareyi pencerede bir görevin üstüne getirince ne istediği ve ne eksik olduğu açılır. Yaptığın işe tıkla, bitti olur. Bulduğun eşyayı + ile say; program çantanı göremez. Scav raidinde görevler yerine toplaman gereken eşyalar çıkar. = Hold the mouse over a task in the window to see what it wants and what is missing. Click a step you have done to tick it. Count items you find with +; the program cannot see your bag. In a scav raid it lists the items you need to loot instead of tasks.
Tıkla: buldum. Sağ tık: geri al. = Click: found it. Right click: undo.
Toplanacak bir şey kalmadı. = Nothing left to collect.
Fiyat kendiliğinden çıksın = Show the price by itself
Envanterde fareyi bir eşyanın üstünde yarım saniye tut, tuşa basmadan fiyatı çıkar. Yalnız Tarkov öndeyken çalışır. = Hold the mouse on an item in the inventory for half a second and its price appears without a key. Works only while Tarkov is in front.
Silahla birlikte gelir = Comes with the gun
Hazır silahı alırsan ayrıca aramana gerek yok. = If you buy the stock gun you do not need to look for it.
Açan görev: = Unlocked by:
Önce bu görevi bitir: = Finish this task first:
Görev ödülü = Task reward
Satan ya da veren yok = Nobody sells or gives it
Raidde, silahların üstünde ya da silah kutularında ara. = Look in raid, on weapons or in weapon boxes.
Aldım = Got it
Almadım yap = Mark as not owned
Silahı satan: = Gun sold by:
Gereken tüccar seviyeleri = Trader levels you need
Önce bitmesi gereken görevler = Tasks to finish first
silahla = with gun
✓ sende = ✓ owned
takas = barter
görev = task
görev ödülü = task reward
üretim = craft
raidde bul = find in raid
Takım eşitlemesi = Team sync
Bağlantı ya da kod ekle = Add a link or code
Takım bağlantısını ya da yedek kodunu buraya yapıştır = Paste your team link or backup code here
Bir kere kurulur, sonra herkesin ilerlemesi yarım dakikada bir kendiliğinden gelir. Arkadaşın kurduysa gönderdiği takım bağlantısını aşağıdaki kutuya yapıştır. = Set it up once and everyone’s progress arrives by itself every half minute. If a friend already set it up, paste the team link they sent you in the box below.
Takım kur = Set up a team
Takımı kur = Set up the team
Firebase’de veritabanını aç. = Open a database on Firebase.
Rules sekmesine bu kuralları yapıştır, Publish’e bas. = Paste these rules on the Rules tab and press Publish.
Kuralları kopyala = Copy the rules
Kurallar kopyalandı = Rules copied
Data sekmesindeki adresi kopyalayıp buraya yapıştır. = Copy the address on the Data tab and paste it here.
Veritabanı adresi = Database address
Kur = Set up
Adres firebasedatabase.app ya da firebaseio.com ile bitmeli. = The address must end with firebasedatabase.app or firebaseio.com.
Takım bağlantısını kopyala = Copy team link
Takım bağlantısı kopyalandı = Team link copied
Şimdi eşitle = Sync now
Takımdan ayrıl = Leave team
Takımdan ayrıldın = You left the team
Takıma katıldın = You joined the team
Bağlanıyor… = Connecting…
Arkadaşların seni görsün diye aşağıya oyundaki adını yaz. = Type your in-game name below so your friends can see you.
Veritabanı izin vermedi. Kuralları yapıştırıp Publish’e bastın mı? = The database refused access. Did you paste the rules and press Publish?
Veritabanına ulaşılamadı. Yarım dakika sonra yeniden denenecek. = Could not reach the database. It will try again in half a minute.
Bağlantıyı yalnız takım arkadaşlarına ver; o bağlantıyı alan herkes takımın ilerlemesini görür ve değiştirebilir. = Give the link only to your teammates; anyone who has it can see and change the team’s progress.
Topladım = Collected
Gunsmith verisi yüklenemedi. Sayfayı yenile. = Gunsmith data could not be loaded. Refresh the page.
Yükleniyor… = Loading…
Bu modda Gunsmith görevi yok. = There are no Gunsmith tasks in this mode.
Elindeki görevler = Your active tasks
Diğerleri = Others
Göreve git = Go to task
Ergonomi = Ergonomics
Geri tepme (toplam) = Recoil (total)
Ağırlık = Weight
Şarjör = Magazine
Nişan mesafesi = Sighting range
En = Width
Boy = Height
Dayanıklılık = Durability
hasarsız silah kullan = use an undamaged gun
Takılı olmalı = Must be fitted
susturucu = suppressor
fener ya da lazer = light or laser
ön kabza = foregrip
görev istiyor = required
silahla gelir = comes with the gun
tüccarda yok = not sold by traders
Silahı tüccar satmıyor; takas, flea ya da raidden bul. = Traders do not sell this gun; get it by barter, on the flea or in raid.
Pencere boyu = Window size
Küçük = Small
Orta = Medium
Büyük = Large
İçinde = Shows
Harita ve görevler = Map and tasks
Yalnız harita = Map only
Yalnız görevler = Tasks only
Saydamlık = Opacity
Kısayollar = Shortcuts
Kısayollar şu an kapalı, o yüzden oyunda çalışmaz. = Shortcuts are off right now, so they do nothing in game.
Kısayolların bir kısmı kapalı. = Some shortcuts are off.
kapalı = off
Tuşlara bas… = Press keys…
Kendin belirle = Set your own
Hazır = Ready
Bu tuşu başka program kullanıyor = Another program uses this key
Alt, Ctrl ya da Shift ile birlikte bir tuşa bas. F1-F12 tek başına da olur. Vazgeçmek için Esc. = Press a key together with Alt, Ctrl or Shift. F1-F12 work on their own. Esc to cancel.
Tek harf olmaz, yazı yazarken de çalışırdı. Alt, Ctrl ya da Shift ile birlikte bas. = A single letter would also fire while you type. Press it with Alt, Ctrl or Shift.
Bu tuş kısayol olamıyor, başka bir tuş dene. = This key cannot be a shortcut, try another.
Bu kısayol zaten başka iş için ayarlı = This shortcut is already used for something else here
Son fiyat okuması = Last price reading
Okunan ekran parçası = The part of the screen that was read
Pencereyi aç / kapat = Open / close the window
Pencereyi fareyle kullan = Use the window with the mouse
Farenin altındaki eşyanın fiyatı = Price of the item under the mouse
Bu kısayol başka programda kullanılıyor, değiştir. = Another program uses this shortcut; change it.
Haritada yerin = Your position on the map
Oyunda ekran görüntüsü alınca (Print Screen) yerin haritada görünür. Kayıtları izle açık olmalı. = Take a screenshot in game (Print Screen) and your position shows on the map. Watch the logs must be on.
Yerin = You
Kod = Code
Ekle = Add
Çıkar = Remove
Arkadaşının kodunu ya da yedek kodunu buraya yapıştır = Paste your friend’s code or your backup code here
Takımım = My team
canlı = live
Canlı takım açık: ilerlemen arkadaşlarına kendiliğinden gidiyor. = Live team is on: your progress reaches your friends by itself.
Canlı takım için soldaki kutuya oyundaki adını yaz. = For the live team, type your in-game name in the box on the left.
Canlı takım için sayfa sahibinin seni Paylaş menüsünden Düzenleyici yapması gerekiyor. O zamana kadar takım kodu kullan. = For the live team, the page owner has to make you an Editor in the Share menu. Until then, use team codes.
Canlı takım, sayfayı Claude hesabıyla açınca çalışır. Burada takım kodu kullan. = The live team works when you open the page with a Claude account. Here, use team codes.
Arkadaşlarınla takım kodunu paylaş: kodunu kopyalayıp gönder, onlarınkini buraya ekle. = Share team codes with your friends: copy and send yours, add theirs here.
Henüz kimse yok. İlk kodu ekleyince burada görünür. = Nobody yet. The first code you add will show up here.
Yedek = Backup
İlerlemen Claude hesabına da kaydediliyor. = Your progress is also saved to your Claude account.
İlerlemen bu tarayıcıda saklanıyor. = Your progress is stored in this browser.
İlerlemen bu bilgisayarda saklanıyor. = Your progress is stored on this computer.
Başka cihaza taşımak için yedek kodu kopyala ve orada “Kod ekle”ye yapıştır. = To move it to another device, copy the backup code and paste it there under “Add a code”.
Yedek kodunu kopyala = Copy backup code
Takım kodun kopyalandı = Team code copied
Yedek kodun kopyalandı = Backup code copied
Yedek yüklendi = Backup loaded
Kod okunamadı. Tamamını kopyaladığından emin ol. = The code could not be read. Make sure you copied all of it.
Kopyalanamadı. Kodu buradan seçip kopyala: = Could not copy. Select and copy the code here:
Görev bitti = Task finished
Görev yeniden açıldı = Task reopened
Geri al = Undo
Güncelleme = Updates
Yeni sürüm çıkınca kendiliğinden iner. İlerlemen silinmez. = New versions download by themselves. Your progress is kept.
Sana gönderilen .raid dosyasını seç, program birkaç saniyede yenilenir. İlerlemen silinmez. = Choose the .raid file you were sent; the program updates in a few seconds. Your progress is kept.
Güncelleme dosyası seç = Choose update file
Şimdi denetle = Check now
Denetleniyor… = Checking…
Yeni sürüm indi. Programı kapatıp açınca gelir. = New version downloaded. Restart the program to use it.
En yeni sürümü kullanıyorsun. = You have the latest version.
Bu dosya bir Scavbook güncellemesi değil. = This file is not a Scavbook update.
Bu güncelleme için önce yeni kurulum dosyasını kurman gerekiyor. = This update needs the new installer first.
Bu sürüm zaten kurulu ya da elindeki daha yeni. = This version is already installed, or yours is newer.
Güncelleme dosyası bozuk. = The update file is damaged.
Güncelleme yazılamadı. Diskte yer olduğundan emin ol. = The update could not be written. Make sure there is free disk space.
Kendiliğinden güncelleme henüz açık değil. = Automatic updates are not on yet.
Güncelleme bilgisi okunamadı. = The update information could not be read.
Güncelleme eksik indi. Sonra tekrar dene. = The update did not download fully. Try again later.
Güncelleme sunucusuna ulaşılamadı. İnterneti denetle. = Could not reach the update server. Check your internet connection.
Kurulum başlatılamadı = The install could not start
Masaüstü uygulaması olarak kur = Install as a desktop app
Neler değişti = What changed
Oyunda neler değişti = What changed in the game
Yama notları = Patch notes
Henüz bir değişiklik yok. Mermi, görev, boss ya da hideout değişince burada yazar. = No changes yet. When ammo, tasks, bosses or the hideout change, it shows up here.
Fiyatlar ve veriler yenilendi = Prices and data refreshed
Hayran yapımı, resmî olmayan bir araçtır; Battlestate Games ile bağlantısı yoktur. Oyun verisi ve ikonlar: = Fan-made, unofficial tool, not affiliated with Battlestate Games. Game data and icons:
Shebuka ve tarkov.dev = Shebuka and tarkov.dev
yama 1.4.0.0 notları = patch 1.4.0.0 notes
ve topluluk rehberleri, perk ikonları: tarkovperks.com. Çevirisi olmayan görev hedefleri İngilizcedir. = and community guides, perk icons: tarkovperks.com.
. Haritalar: = . Maps:
, CC BY-NC-SA 4.0, renkleri değiştirildi; “Oyun haritası” görüntüleri: = , CC BY-NC-SA 4.0, recolored; “In-game map” images:
, CC BY-NC-SA 4.0, kırpıldı, 3D haritaya giydirildi. Bu değiştirilmiş haritalar da aynı lisansla paylaşılır. Sezon bilgileri: = , CC BY-NC-SA 4.0, cropped and draped over the 3D map. These modified maps are shared under the same license. Season information:
; kırpıldı. = ; cropped.
İşaretlerin yeri yaklaşıktır. Haritanın kendi üstündeki çıkış yazıları sezon öncesinden kalmadır; sezon için renkli işaretlere bak. = Marker positions are approximate. Extract labels printed on the map are from before the season; use the colored markers for the season.
UN askerleri = UN soldiers
UN tarafından mühürlü alan = Area sealed by the UN
UN güvenlik noktası = UN security post
UN devriye bölgesi = UN patrol area
UN keskin nişancısı = UN sniper
UN müdahale ekibi = UN response team
Girersen raid boyunca UN düşmanı olursun. = If you enter, you are an enemy of the UN for the raid.
UN burayı tutuyor. Koşma, nişan alma, oyalanma; mühürlü odalara girme. = The UN holds this place. Do not run, aim or linger, and stay out of sealed rooms.
Devriye geziyor. Yanında ateş edersen uyarır, sürdürürsen saldırır. = Patrols here. Warns you if you shoot nearby and attacks if you keep going.
UN düşmanıysan uzaktan vurulursun. = If you are an enemy of the UN, you get shot from afar.
Hızlı müdahale ekibinin çıkabildiği bölge. = Area where the quick response team can appear.
UN kontrolünde: UN düşmanıysan kapalı. = Held by the UN: closed if you are its enemy.
GPS navigatörü takılı olmalı (Ragman satıyor). = A GPS navigator must be equipped (sold by Ragman).
Euro öde; miktarı oyunda yazar. = Pay euros; the game shows the amount.
Bölgede yeşil sinyal fişeği at. = Fire a green signal flare in the area.
Yalnız solo oyuncuya açık. = Open to solo players only.
Sırt çantasıyla çıkılmaz. = You cannot leave with a backpack.
Red Rebel ve paracord gerekir, zırh giyilmez. = Needs a Red Rebel and paracord, no armor allowed.
Araçlı çıkış, ücretlidir. = Vehicle extract, costs money.
Ortak çıkış sezonda kapalı. = Co-op extract is closed in the season.
Bir PMC ve bir Scav birlikte çıkmalı. = A PMC and a Scav must leave together.
Her raidde listende çıkmayabilir. = It may not be on your list every raid.
Yalnız tekne iskeledeyse kullanılır. = Usable only when the boat is at the pier.
Zırhlı tren gelince binilir, belli bir süre bekler. = Board the armored train when it arrives; it waits for a limited time.
Adına rağmen UN askerleri tutmuyor. = Despite its name, no UN soldiers hold it.
Elektrik santralinin arkasında, kırık çitin yanında. = Behind the power station, next to the broken fence.
Yeraltı otoparkında, turuncu otobüs ve et kamyonunun yanında. = In the underground parking, next to the orange bus and the meat truck.
Sırayla: santralden elektriği aç, Burger Spot’taki pisuarın sifonunu çek, çıkan panele Object #11SR kartını okut, içeri girip kapıyı kilitle. = In order: turn on the power at the station, flush the urinal in Burger Spot, scan the Object #11SR keycard on the panel that appears, go in and lock the door.
sezonda Red Rebel takımının da gerekip gerekmediği; yanında olsun = whether the season also needs the Red Rebel set; bring it to be safe
Güç şartını yazmayan kaynak da var = some sources do not list the Strength requirement
ZB-1013 çıkışının elektriğini açar = Powers the ZB-1013 extract
Bunker Hermetic Door çıkışının elektriğini açar = Powers the Bunker Hermetic Door extract
D-2 çıkışının elektriğini açar = Powers the D-2 extract
D-2 çıkış kapısını açar; önce elektrik gerekir = Opens the D-2 extract door; needs power first
AVM’nin ana elektriği; Saferoom çıkışı ve mağaza kapıları için gerekir = Main power of the mall; needed for the Saferoom extract and the store doors
Saferoom çıkışının iç düğmesi = Inner button of the Saferoom extract
Saferoom çıkış kapısının kilidini açar = Unlocks the Saferoom extract door
Medical Block Elevator çıkışına güç verir = Powers the Medical Block Elevator extract
Main Elevator çıkışına güç verir = Powers the Main Elevator extract
Cargo Elevator çıkışına güç verir = Powers the Cargo Elevator extract
Hangar Gate çıkışını açar = Opens the Hangar Gate extract
Parking Gate çıkışını açar = Opens the Parking Gate extract
Sewage Conduit çıkışının suyunu boşaltır = Drains the Sewage Conduit extract
Eşyaları raidde kendin bul (FIR); bit pazarından alınan kabul edilmez = Find the items in raid yourself (FIR); flea market purchases are not accepted
Eşyaları topla; satın aldıkların da olur = Collect the items; bought ones are fine too
Aşağıdaki hedefte yazan silah, harita ve mesafe şartına uyarak öldür; şarta uymayanlar sayılmaz = Follow the weapon, map and distance conditions in the objective below; other kills do not count
Çıkış “Survived” sayılmalı: en az 200 XP topla ya da raidde 7 dakika kal = The extract must count as “Survived”: earn at least 200 XP or stay 7 minutes in raid
O tüccarla alışveriş yapıp görevlerini bitirerek sadakat seviyesini yükselt = Raise the loyalty level by trading with that trader and finishing their tasks
Yeteneği raidlerde kullandıkça yükselir; hedefteki seviyeye ulaş = The skill grows as you use it in raids; reach the level in the objective
Sırayla açılır: bu görevin gelmesi için o tüccarda önce başka görevler bitirmen gerekebilir. = Opens in order: you may need to finish other tasks from that trader first.
Tüccar sadakat seviyelerim = My trader loyalty levels
eksiği yok = nothing missing
Yukarı = Up
Aşağı = Down
Zemin kat = Ground floor
Teknik kat = Technical floor
Tüneller = Tunnels
Yeraltı = Underground
Sığınak = Bunker
Otopark katı = Parking level
Otopark = Parking
`);
  const FL = 'Zemin kat|Teknik kat|Tüneller|Yeraltı|Sığınak|Otopark katı|Otopark|AVM \\d\\. kat|\\d\\. kat|Kat -?\\d+';
  const fl = s => X[s] || s.replace(/^AVM (\d)\. kat$/, 'Mall floor $1').replace(/^(\d)\. kat$/, 'Floor $1').replace(/^Kat (-?\d+)/, 'Floor $1');
  const SKL = { 'Güç (Strength)': 'Strength', 'Dayanıklılık (Endurance)': 'Endurance', 'Zekâ (Intellect)': 'Intellect', 'Algı (Perception)': 'Perception' };
  const PW = { 'Customs’taki ZB-013 şalteri': 'the ZB-013 switch on Customs', 'D-2 elektrik şalteri': 'the D-2 power switch', 'Hermetik kapı şalteri': 'the hermetic door switch', 'AVM ana elektriği ve Saferoom şalteri': 'the mall main power and the Saferoom switch', 'Sewage Conduit pompası': 'the Sewage Conduit pump' };
  const MO = { Ocak: 'January', Şubat: 'February', Mart: 'March', Nisan: 'April', Mayıs: 'May', Haziran: 'June', Temmuz: 'July', Ağustos: 'August', Eylül: 'September', Ekim: 'October', Kasım: 'November', Aralık: 'December' };
  const N = '([\\d.,]+)';
  // önce cümleler, sonra kalıplar
  const R = [
    [/Geç açılır: raid bitimine ([\d:]+) kala\./g, 'Opens late: with $1 left in the raid.'], [/Geç açılır: raidin ilerleyen dakikalarında\./g, 'Opens later in the raid.'],
    [/Önce elektriği aç: (.+?)\.(?= |$)/g, (m, a) => `First turn on the power: ${PW[a] || 'the ' + a.replace(' güç düğmesi', ' power button').replace(' şalteri', ' switch')}.`],
    [/(\S+ \(\S+\)) yeteneği (\d+)\. seviye olmalı\./g, (m, a, b) => `${SKL[a] || a} must be level ${b}.`], [/Gereken: (.+?)\.(?= |$)/g, 'Needs: $1.'], [new RegExp(N + ' € öde\\.', 'g'), 'Pay €$1.'], [/Kesin değil: (.+)\.$/, (m, a) => `Not certain: ${X[a] || a}.`],
    [/Bölge: (.+?)\. Çıkma ihtimali %(\d+)/, 'Area: $1. Spawn chance $2%'], [/Bölge: (.+?)\. İhtimal %(\d+)/, 'Area: $1. Chance $2%'], [/Bölge: /, 'Area: '], [/, bu sezon yeni$/, ', new this season'], [/(PMC|Scav) çıkışı/, '$1 extract'], [/Ortak çıkış/, 'Shared extract'],
    [/^(Buradan al|Buraya bırak|Git ve bul|Öldür|Burada kullan|Buraya işaretleyici koy): /, (m, a) => X[a] + ': '], [/^(.+) haritası$/, '$1 map'], [/^(.+) bitti$/, '$1 finished'],
    [new RegExp('^' + N + ' dakika, ' + N + '(-' + N + ')? oyuncu,?$'), m => m.replace('dakika', 'minutes').replace('oyuncu', 'players')], [/^Ayrıca (\d+) görev birçok haritada yapılabilir\.$/, '$1 more can be done on many maps.'], [/^Sezon şartları$/, 'Season rules from'],
    [/^\+(\d+) hedef daha\. Yakınlaştırınca ayrılırlar\.$/, '+$1 more objectives. Zoom in to separate them.'], [/^(.+): burada (\d+) görev/g, '$1: $2 tasks here'], [/^\+(\d+) yer$/, '+$1 places'],
    [/^Önce: /, 'First: '], [/^Tüccar şartı: /, 'Trader requirement: '], [/^Sv (\d+)/, 'Lv $1'], [/ sadakat (seviyesi )?(\d)/g, ' loyalty $2'], [/(\d+) görev elinde/, '$1 active'], [/(\d+) görev bitti/, '$1 tasks finished'], [/ Son: /, ' Last: '], [/ tarihli kod$/, ' code'],
    [/^(.+) de yapıyor$/, '$1 also doing it'], [/^Şu an arıyor: /, 'Looking for: '], [/^Topladıklarını (.+) ekranında, görev sayfasından teslim et/, 'Hand them over on the task page of $1'], [/^Yerin fotoğrafları \((\d+)\) wiki’de$/, 'Photos of the place ($1) on the wiki'],
    [new RegExp('^' + N + ' (görev|eşya|çeşit eşya|üretim|takas|mermi)\\b'), (m, a, b) => `${a} ${{ görev: 'tasks', eşya: 'items', 'çeşit eşya': 'different items', üretim: 'crafts', takas: 'barters', mermi: 'rounds' }[b]}`], [/\. Hideout sekmesinde kurulu bölgelerini işaretle ya da “Yalnız yapabildiklerim”i kapat\./, '. Mark your built stations on the Hideout tab or turn off “Only what I can make”.'],
    [/^Satma: /, 'Don’t sell: '], [/Sana ([\d.,]+) lazım/g, 'you need $1'], [/([^,:]+) ([\d.,]+) lazım/g, '$1 needs $2'], [/^(.+) ([\d.,]+) arıyor$/, '$1 needs $2'], [/^en fazla ([\d.,]+) adet/, 'up to $1'], [/^satış değeri /, 'sells for '], [/^ürün değeri; (\d+) malzeme satılmıyor/, 'product value; $1 materials not sold'], [/^saatte /, 'per hour '],
    [/ \(görevle\)/, ' (task)'], [/, görevle açılır/, ', unlocked by a task'], [/^Takas, /, 'Barter, '], [/^Üretim, /, 'Craft, '], [/ \(alet, harcanmaz\)/g, ' (tool, not used up)'], [/ değerinde/, ''], [/^Ödül:/, 'Reward:'], [/^Süre: /, 'Time: '], [/anında$/, 'instant'], [/(\d+) saat\b/, '$1 h'], [/(\d+) dk\b/, '$1 min'], [/^(\d+) gün$/, '$1 days'],
    [/^(\d+) kalibre$/, '$1 gauge'], [/^Bakiye /, 'Balance '], [/^(-?\d+) puanlık olumsuz özellik daha seç\.$/, 'Choose $1 more points of negative perks.'], [/ \(seçtiğin bir özellikle çakışıyor\)/, ' (conflicts with a perk you chose)'],
    [/^(.+) kodumu kopyala$/, 'Copy my $1 code'], [/^(.+) ilerlemesini sıfırla$/, 'Reset $1 progress'], [/^(.+) ilerlemesi sıfırlandı$/, '$1 progress reset'], [/^(.+) (\d+)\. seviye oldu$/, '$1 is now level $2'], [/^(.+) takıma eklendi$/, '$1 added to the team'], [/^(.+) çıkarıldı$/, '$1 removed'], [/^Görev ve önündeki (\d+) görev bitti sayıldı$/, 'Task and the $1 before it marked as finished'],
    [/^Canlı fiyat, saat /, 'Live prices, as of '], [/^Flea Market: ortalama /, 'Flea Market: average '], [/, Sv (\d+)$/, ', Lv $1'], [/ \((euro|dolar) ile\)/, (m, a) => ` (in ${a === 'euro' ? 'euros' : 'dollars'})`], [/^(.+): Görevlerim’e eklendi$/, '$1: added to My tasks'], [/^(.+): bitti$/, '$1: finished'], [/^Okunan: /, 'Read: '], [/^Önce:$/, 'First:'], [/^(.+): işaret kaldırıldı$/, '$1: tick removed'], [/^(.+) toplandı$/, '$1 collected'], [/^Açık\. Son eşitleme (.+)$/, 'On. Last sync $1'], [/^en az ([\d.,]+)(?: (\w+))?$/, (m, a, b) => `at least ${a}${b ? ' ' + ({ kare: 'cells', mermi: 'rounds' }[b] || b) : ''}`], [/^en çok ([\d.,]+)(?: (\w+))?$/, (m, a, b) => `at most ${a}${b ? ' ' + ({ kare: 'cells', mermi: 'rounds' }[b] || b) : ''}`], [/^✓ ([\d.,]+) (kare|mermi)$/, (m, a, b) => `✓ ${a} ${b === 'kare' ? 'cells' : 'rounds'}`], [/^(\d+) parça alınacak$/, '$1 parts to get'], [/^(\d+) tanesi sende$/, 'you have $1'], [/^kalanlar tüccardan yaklaşık ([\d.,]+) ₽, silah hariç$/, 'the rest costs about $1 ₽ from traders, gun not included'], [/^(.+), sadakat (\d)$/, (m, a, b) => `${a.replace(/^Takas: /, 'Barter: ')}, loyalty ${b}`], [/^Üretim: /, 'Craft: '], [/^([\d.,]+) ₽, görevle açılır$/, '$1 ₽, unlocked by a task'], [/^Hazır silahtan çıkar: /, 'Take off the stock gun: '], [/^\((.+) üstüne\)$/, '(on $1)'], [/^(.+), Sv (\d+)\. Şartları sağlayan en ucuz kurulum, oyunun güncel verisinden hesaplanır\. Bir parçaya tıkla, nereden bulacağın altta yazar\.$/, '$1, Lv $2. The cheapest build that meets the requirements, worked out from current game data. Click a part to see where to get it below.'], [/^Silah: (.+)$/, (m, a) => 'Gun: ' + a.replace(/ ya da /g, ' or ').replace(/görevle açılır/g, 'unlocked by a task')], [/^Eksik: ([\d.,]+) \(/, 'Missing: $1 ('], [/^(.+): stash (\d)\. seviye olarak işaretlendi$/, '$1: stash set to level $2'], [/^Yanında olsun: /, 'Bring: '], [/^Teslim: /, 'Hand in: '], [/^Anahtar: /, 'Key: '], [/([\d.,]+) eksik \(/, '$1 missing ('], [/tamam \(/, 'complete ('], [/^\+(\d+) iş başka haritada$/, '+$1 on other maps'], [/^(.+): yeni kısayol (.+)$/, (m, a, b) => `${X[a] || a}: new shortcut ${b}`], [/^(.+): kaybedildi$/, '$1: failed'], [/(\d+) biten, (\d+) elindeki görev/g, '$1 finished, $2 active tasks'], [/ Aktarıldı\.$/, ' Imported.'], [/^Satış: /, 'Sell to '], [/^en ucuz ilan /, 'cheapest offer '], [/^Sürüm /, 'Version '], [/^Bu sürümde: /, 'In this version: '], [/^Oyun verisi tarihi: (.+)\. Her gün kendiliğinden denetlenir\.$/, 'Game data from $1. Checked automatically every day.'],
    [/Yeni görev: /g, 'New task: '], [/Sezondan kalkan görev: /g, 'Task removed from the season: '], [/Yeni hideout bölgesi: /g, 'New hideout station: '], [/Hideout malzemesi değişti: /g, 'Hideout materials changed: '], [/ çıkma ihtimali %(\d+) → %(\d+)/g, ' spawn chance $1% → $2%'], [/ artık çıkabiliyor, %(\d+)/g, ' can now spawn, $1%'], [/Yeni mermi: /g, 'New ammo: '], [/Güçlendi: /g, 'Buffed: '], [/Zayıfladı: /g, 'Nerfed: '], [/Değişti: /g, 'Changed: '], [/Hideout üretimi değişti: /g, 'Hideout crafts changed: '], [/ \(sezon dışı\)/g, ' (not season)'], [/zırh hasarı/g, 'armor damage'], [/\bhasar\b/g, 'damage'], [/\bdelme\b/g, 'penetration'], [/\bseviye (\d+) → (\d+)/g, 'level $1 → $2'], [/hedefleri değişti/g, 'objectives changed'], [/ödülü değişti/g, 'reward changed'], [/tüccar şartı değişti/g, 'trader requirement changed'], [/raidde bulunma şartı geldi/g, 'must now be found in raid'], [/raidde bulunma şartı kalktı/g, 'no longer has to be found in raid'], [/\badet ([\d.]+) → ([\d.]+)/g, 'amount $1 → $2'], [/parçalanma/g, 'fragmentation'], [/\bhız\b/g, 'speed'], [/\bsaçma\b/g, 'pellets'],
    [/Fiyatlar (\d+) (\S+) (\d{4}) tarihli\./, (m, a, b, c) => `Prices from ${a} ${MO[b] || b} ${c}.`], [/^(\d+) (Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık) (\d{4})/, (m, a, b, c) => `${a} ${MO[b]} ${c}`],
    [new RegExp('(^|, )(' + FL + ')(?=,|$)', 'g'), (m, a, b) => a + fl(b)], [/^(UN [^,]+), /, (m, a) => (X[a] || a) + ', '], [/^(\d)\. kat/, 'Floor $1'], [/^Kat (-?\d+)/, 'Floor $1'], [/ kodumu/, ' code'], [/%(\d+(?:[.,]\d+)?)/g, '$1%'], [/\bSezon 2\b/, 'Season 2'], [/\bMermi\b/, 'Ammo']
  ];
  const PH = Object.keys(X).filter(k => /[.…]$/.test(k) && k.length >= 11).sort((a, b) => b.length - a.length);
  const C = new Map();
  const tr = s => {
    const k = s.replace(/\s+/g, ' ').trim(); if (!k) return s; let r = C.get(k);
    if (r === undefined) {
      r = X[k];
      if (r === undefined) {
        const b = /^• /.test(k) ? '• ' : ''; r = b ? k.slice(2) : k;
        if (/ |×/.test(r)) { r = r.replace(/^([^×]+)( ×[\d.,]+)$/, (m, a, c) => X[a] ? X[a] + c : m); { for (const p of PH) if (r.includes(p)) r = r.split(p).join(X[p]); for (const [a, c] of R) r = r.replace(a, c); } }
        r = b + (X[r] || (/\.$/.test(r) && X[r.slice(0, -1)] ? X[r.slice(0, -1)] + '.' : r));
      }
      if (C.size > 20000) C.clear(); C.set(k, r);
    }
    return r === k ? s : s.match(/^\s*/)[0] + r + s.match(/\s*$/)[0];
  };
  window.trEN = tr;
  const AT = ['title', 'aria-label', 'placeholder', 'alt'];
  const el = e => { for (const a of AT) { const v = e.getAttribute(a); if (v) { const w = tr(v); if (w !== v) e.setAttribute(a, w); } } };
  const text = n => { const p = n.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) return; const w = tr(n.data); if (w !== n.data) n.data = w; };
  const walk = n => { if (n.nodeType === 3) { text(n); return; } if (n.nodeType !== 1) return; el(n); const T = document.createTreeWalker(n, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT); let c; while ((c = T.nextNode())) c.nodeType === 3 ? text(c) : el(c); };
  walk(document.body);
  new MutationObserver(L => { for (const m of L) { if (m.type === 'childList') m.addedNodes.forEach(walk); else if (m.type === 'attributes') el(m.target); else text(m.target); } }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: AT });
})();
