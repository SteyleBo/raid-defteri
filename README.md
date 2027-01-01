# Scavbook

A free Windows companion app for Escape from Tarkov. The app is available in **English and Turkish**; switch the language with one click.

*[Türkçe açıklama aşağıda](#türkçe)*

Scavbook was called "Raid Defteri" until version 1.9.4, so the update files still use the old name.

## Features

- **Tasks and story:** what to do, where to go and what to bring, including the main story and its endings
- **Items needed:** everything your hideout and tasks still require, ticked off as you collect it
- **Stash scan:** paste a screenshot of your stash and it counts what you need; the picture never leaves your computer
- **Maps:** task locations, extracts, bosses, Scav spawns and the BTR, in 2D and 3D; Factory and The Lab floor by floor
- **Keys:** which door each key opens, what it is for and whether you have it
- **Read from the screen (F8):** hideout, stash, keys, perks, trader levels and task list, marked with one key press
- **Market:** loot tiers by value per slot, craft profit, barters and a Bitcoin farm calculator
- **Season 2:** perks and the live fuel count for the Flea Market
- **Gear:** the best ammo, armor, plates, helmets and meds you can buy at your trader levels, and a full ammo chart
- **Gunsmith:** ready builds with the parts you need and where to get them
- **In-game overlay:** your tasks for the current map, and item prices on hover
- **Raid timer and summary:** time in raid, run-through countdown, Scav cooldown, and what you finished afterwards
- **Team:** shared progress, friends’ positions and pings on the map, and the best map for all of you, through your own free Firebase database

## Download

**[Download the latest version](https://github.com/SteyleBo/scavbook/releases/latest)** and run the `.exe` under Assets (Windows 10/11, 64-bit).

The app is not code-signed, so Windows may show "Windows protected your PC". Choose **More info**, then **Run anyway**. After that, new versions install themselves.

## Please note

This is a fan project. It is not affiliated with or approved by Battlestate Games. The overlay reads the game's log files and the screen; it does not touch the game's memory or files. Use it at your own risk.

## Türkçe

Escape from Tarkov için ücretsiz bir Windows yardımcı programı. Program **Türkçe ve İngilizce**, dili tek tıkla değişir.

- **Görevler ve hikâye:** ne yapacağın, nereye gideceğin, yanında ne olacağı; ana hikâye ve sonları
- **Gereken eşyalar:** hideout ve görevler için eksiklerin, topladıkça tikleme
- **Stash tarama:** stash’inin ekran görüntüsünü yapıştır, lazım olanları saysın; görüntü bilgisayarından çıkmaz
- **Haritalar:** görev yerleri, çıkışlar, bosslar, Scav doğuşları ve BTR, 2D ve 3D; Factory ve The Lab kat kat
- **Anahtarlar:** hangi anahtar nereyi açıyor, ne işe yarıyor, sende var mı
- **Ekrandan okuma (F8):** hideout, stash, anahtar, perk, trader seviyesi ve görev listesi tek tuşla işaretlenir
- **Pazar:** göz başına değere göre loot sınıfları, üretim kârı, takaslar ve Bitcoin farm hesaplayıcısı
- **Sezon 2:** perkler ve Flea Market için canlı yakıt sayacı
- **Ekipman:** tüccar seviyenle alabileceğin en iyi mermi, zırh, plaka, kask ve ilaçlar, bütün mermilerin tablosu
- **Gunsmith:** gereken parçalar ve nereden alınacakları ile hazır silahlar
- **Oyun üstü pencere:** bulunduğun haritanın görevleri, üstüne gelince eşya fiyatı
- **Raid sayacı ve özeti:** raid süresi, run-through ve Scav bekleme sayacı, raid sonunda ne bitirdiğin
- **Takım:** ortak ilerleme, arkadaşlarının haritadaki yeri ve işaretleri, hepinize en uygun harita; kendi ücretsiz Firebase veritabanınla

**[Son sürümü indir](https://github.com/SteyleBo/scavbook/releases/latest)**, Assets altındaki `.exe` dosyasını çalıştır (Windows 10/11, 64 bit). Program imzalı olmadığı için Windows “Bilgisayarınızı korudu” diyebilir: **Ek bilgi**, sonra **Yine de çalıştır**. Yeni sürümler kendiliğinden gelir.

Hayran yapımıdır, Battlestate Games ile ilgisi yoktur ve onun onayladığı bir program değildir. Oyun üstü pencere oyunun günlük dosyalarını ve ekranı okur, oyunun belleğine ve dosyalarına dokunmaz. Kullanmak kendi sorumluluğundadır.

## Files in this repository

- `surum.json`: name and checksum of the latest version
- `*.raid`: update package
- `veri/`: game data, refreshed daily from tarkov.dev
- `program/`: program files that change after the first install (`cekirdek/` is the Windows side)
- `araclar/`: scripts that build the daily update

## Credits

Non-commercial. Maps by [re3mr](https://reemr.se) and Shebuka, [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Task guides are based on the [Escape from Tarkov Wiki](https://escapefromtarkov.fandom.com), CC BY-NC-SA, summarised in Turkish. Game data from [tarkov.dev](https://tarkov.dev). Ammo scores by NoFoodAfterMidnight, [eft-ammo.com](https://www.eft-ammo.com).
