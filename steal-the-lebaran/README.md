# Steal the Lebaran — versi folder (VS Code)

Game 3D ala Roblox yang **sudah disederhanakan**: curi item Lebaran di taman
terjaga, kabur dari **Penjaga Jahat** (monster golem batu bersayap), sampai ke
Safe Zone, lalu buka hadiah. Versi ini hasil split file dari export artifact
terbaru — lihat riwayat perubahan di bawah untuk apa yang berubah di tiap ronde.

## Perubahan 2026-12-30 (v34: gambar tajam & gerak mulus di HP)

- **Tidak buram lagi.** `perf` di `js/game.js` dulu menurunkan resolusi setiap kali fps rendah. Safari
  membatasi game web ke 30 fps di Mode Daya Rendah, jadi resolusinya jatuh ke 0,96x dan tidak naik lagi.
  Sekarang versi ringan dicoba sebentar (`perf.uji`); kalau fps tidak ikut naik, kualitas penuh dikembalikan.
  Resolusi HP 2,25x dan tidak pernah di bawah 1,6x.
- **Jendela & buka hadiah.** Pratinjau 3D punya kanvas WebGL sendiri (`SR` di `js/visual/fx.js`), tidak
  lagi disalin dari kanvas dunia tiap frame. Selama jendela terbuka di HP, dunia digambar 1 dari 4 frame.
- **Tidak tersendat saat pertama kali.** `hangatkan()` mengirim shader, tekstur, dan bentuk ke GPU di layar
  muat. Ikon, potret, dan adegan hadiah dicicil (`FX.cicil`) hanya saat pemain diam.
- **Dunia lebih ringan di HP** (`V.lite`): sisi benda bulat lebih sedikit (`V.LOD_DUNIA`), bayangan 1024px
  tiap 2 frame, dan area jauh memakai `farMat` tanpa `discard`. Desktop tidak berubah.
- **Sinyal lemah.** Gambar katalog memakai `.webp` (2,3 MB jadi 0,3 MB) dan siluet `_gelap.webp`. File `.png`
  asli tetap ada sebagai sumber. Kalau file game gagal terunduh, halaman memuat ulang sendiri sampai 3x.
  Menambah barang baru berarti membuat ketiga file itu.

## Perubahan 2026-12-29 (v33: perbaikan UI di HP)

- **Gambar hadiah tidak kepotong lagi di Safari iPhone.** `canvas.stage3d` sekarang
  `position:absolute`, karena Safari mengabaikan `height:100%` di dalam bingkai yang
  tingginya fleksibel sehingga kanvas memakai rasio bawaan 2:1.
- **Menu Katalog, Speed, Ruangan, Markas, Character** pindah ke kolom kanan di HP tegak.
  AMBIL tetap di kanan avatar dan berhenti sebelum kolom menu.
- **HUD dan tombol HP** sedikit lebih besar dan berjarak 12px dari tepi layar. Ukurannya
  diatur lewat `--ex`, `--ey`, `--dw`, `--dh` di `css/style.css`.
- **Notifikasi** rata tengah, kertasnya pas dengan teks (`fitText`), dan kalimatnya
  dipecah di akhir kalimat.
- **Tulisan papan gerbang** disembunyikan di HP tegak saat papannya lewat di belakang
  HUD, dan papan nama penjaga memudar kalau terlalu dekat kamera (`V.fadeSigns`).

## Perubahan 2026-12-29 (v32: kata-kata notifikasi dan warna judul)

- **Notifikasi, tutorial, dan teks jendela** ditulis ulang jadi pendek dan santai.
  Pesan masuk ruangan sekarang beda tiap ruangan (`masuk` di `ROOMS`), dan pesan
  pintu terkunci menyebut sisa barang yang dibutuhkan ("Kurang 1 barang lagi!").
- **Judul Steal the Lebaran** tidak lagi ungu: garis tepi kayu cokelat, garis
  kuningan, huruf krem dan emas, sama dengan papan kayu di UI lain.
- `index.html` memanggil CSS dan JS dengan `?v=32` supaya browser tidak memakai
  file lama. Naikkan angkanya setiap kali CSS atau JS berubah.

## Perubahan 2026-12-29 (v31: huruf judul baru dan UI HP dikecilkan)

Hanya tampilan yang berubah; aturan main dan simpanan progres tetap sama.

- **Tingkat kesulitan ruangan** (Mudah, Sedang, dst. beserta bintangnya) tidak lagi
  ditampilkan, baik di pesan masuk ruangan maupun di jendela Ruangan.
- **Font judul** memakai Titan One: huruf gembung dengan garis tepi tebal. Judul di
  layar awal digambar sebagai SVG berlapis di `index.html`. Teks kecil tetap Poppins.
- **UI HP** (lebar sampai 760px, atau tinggi sampai 480px saat mendatar) dibuat
  ringkas: HUD, dock, pesan, peringatan penjaga, bar bawaan, kartu tutorial, dan
  tombol AMBIL mengecil dan menepi ke atas atau bawah layar, sehingga jalan di
  sekitar pemain tetap terlihat.

## Perubahan 2026-12-29 (v30: UI papan kayu dan animasi buka hadiah baru)

Dunia 3D dan aturan main tidak berubah. Yang diganti adalah semua UI di atasnya.

- **Papan, kertas, kain, tombol** — semua jendela, peringatan, tombol, HUD, dan dock
  memakai papan kayu bersiku kuningan, kertas bertepi potong, kain judul bertumpal
  batik, dan tombol ukir. Semuanya SVG dari kode di `js/visual/papan.js`.
- **Beda tiap rarity** — relung hadiah, warna papan, dan bingkai kartu katalog
  berbeda untuk Basic, Rare, Legendary, dan Secret.
- **Animasi buka hadiah** (`js/visual/opening.js`) — kotak hantaran jatuh, bergoyang
  makin kencang sambil dikelilingi sinar, tutupnya terlempar, lalu barang melompat
  keluar dan terus bergoyang. Ketuk barangnya untuk menggoyangkannya. Cahaya
  digambar di dalam relung, jadi tidak keluar dari papan. Lama animasi menjadi
  2,13 detik (sebelumnya 1,4 detik).
- **Font** — judul memakai Rakkas, teks kecil memakai Poppins.
- **Papan nama 3D** di gerbang dan di atas penjaga ikut bergaya kayu; model nastar
  disamakan dengan gambar katalognya.

## Perubahan 2026-12-29 (v29: tampilan 3D dan UI dibuat ulang, gerak dihaluskan)

Yang diganti hanya **tampilan dan rasa gerak**. Aturan main (ruangan, syarat buka,
peluang hadiah, harga speed, 20 katalog, kecepatan penjaga) tidak diubah, dan
progres lama di browser tetap terbaca.

- **Ruangan** — Zona Aman (plaza masjid) dan 4 ruangan punya tema, gerbang, papan
  nama, dekorasi, dan cahaya sendiri: taman, istana biru, istana emas, dan
  galaksi ungu. Semua model dibuat dari kode, tanpa file 3D dari luar.
- **Pemain** — 6 character 3D (Santri Cilik, Hijab Anggun, Koko Biru, Hijab Pink,
  Puffer Hitam, Koko Hijau Emas) dengan animasi diam, lari, membawa barang,
  mengambil, tertangkap, dan senang. Simpanan lama dengan 4 character diarahkan
  otomatis ke padanannya (`outfitSet:2` di `loadProgress()`).
- **Penjaga** — 4 monster 3D berbeda dengan animasi patroli, kaget, mengejar, dan
  menyerang.
- **Barang** — 10 barang × mutasinya menjadi model 3D, dipakai juga untuk ikon
  tombol dan pratinjau yang bisa diputar.
- **UI** — HUD, dock, katalog (siluet untuk yang belum ditemukan), detail, toko
  speed, markas, character, hadiah, tutorial, dan layar tamat dibuat ulang untuk
  desktop, HP tegak, dan HP mendatar.
- **Lebih mulus** — gerak pemain, penjaga, dan kamera memakai peredam yang tidak
  bergantung FPS; dinding yang menutupi pemain menjadi tembus pandang; model
  digabung supaya draw call turun jauh; resolusi turun sendiri bila perangkat
  tidak kuat (`perf` di `js/game.js`).

## Perubahan 2026-12-02 (v28: mekanik sprint Shift dihapus sepenuhnya)

- **Mekanik sprint Shift dihapus total dari `js/game.js`.**
  Variabel state `sprinting` hilang (`js/game.js` baris 187 sekarang
  `var keys={},joyVec={x:0,y:0};`), pengali `1,45×`
  `var run=(sprinting||keys['shift'])?1.45:1;` hilang, dan kecepatan
  jalan pemain sekarang hanya
  `var speed=8.6*speedMult()*(S.carrying?.88:1);`
  (`js/game.js` baris 1156) — kecepatan naik **hanya** lewat
  **BELI SPEED** (`speedMult()`, harga ×2 per level), persis seperti
  yang dijanjikan bar hint sejak v27.
- **Animasi ayunan dan irama langkah dikunci ke tempo jalan normal:**
  `Math.sin(t*10.5)*.6` (baris 1165) dan `stepTimer=.34`
  (baris 1168) — tidak ada lagi tempo lari 14 / `.26` saat Shift
  ditekan.
- **0 kata "sprint"/"shift" di seluruh build** (kode maupun teks
  pemain). Hit "run" yang tersisa hanya fase AI bot rival
  (`ai.phase==='run'` / `'back'`) — bot tetap bisa berlari, pemain
  tidak.
- **Dipertahankan:** semua v27 + v26 + v25 + v24 — bar hint tanpa
  "Shift: lari", panduan tier katalog di balik tombol INFO RUANGAN
  (`#guideModal`, kolom chip tetap 96px / 88px di HP), label sumber
  ruangan di tiap kartu katalog + baris "Ditemukan di" di detail
  item, penyebaran merata (ROOMS.items ruangan 1–3
  `['ketupat','nastar','lantern','giftbox','baju']`), dock 1:1 sekali
  tap langsung pop-out (0 kode expand), judul pop-out dinamis +
  tombol ✕, CHARACTER pop-out (PAKAI/DIPAKAI), progres tersimpan
  `stl_save_v1` + RESET PROGRES di layar awal dan di Markas, speed
  ×2, alert BELI SPEED sering, "barang curian" (0 kata "ekstra"),
  looping v20, AMBIL di sebelah kanan avatar, auto-buka 700 ms,
  tutorial 6 langkah, Hijab Pink v15 (ciput), katalog 20 file,
  4 skin penjaga, Secret tersembunyi sampai 15 katalog.

**File yang berubah di ronde ini (v28):**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 14.522 byte | 14.522 byte | Tidak berubah |
| `css/style.css` | 41.809 byte | 41.809 byte | Tidak berubah |
| `js/game.js` | 104.727 byte | 104.637 byte | `sprinting` + pengali Shift 1,45× dihapus (baris 187, 1156, 1165, 1168); kecepatan pemain kini `8.6*speedMult()*(S.carrying?.88:1)` |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah (hash MD5 sama) |
| `assets/` + `assets/catalog/` | tidak berubah | tidak berubah | 15 gambar HD + 20 katalog transparan 480×480 tetap utuh (semua 29 data-URI di export cocok md5 dengan file folder) |
| `README.md` | 83.808 byte | 86.370 byte | Bagian v28 ini |

## Perubahan 2026-12-02 (v27: tulisan "Shift: Lari" dihapus dari bar petunjuk kontrol)

- **Bar petunjuk kontrol bawah layar (`#hint`, `index.html` baris 52)
  tidak lagi menulis "Shift: lari".** Tulisannya mengecoh pemain —
  seolah kecepatan lari bisa dipercepat dengan menahan Shift — padahal
  kecepatan lari hanya naik lewat **BELI SPEED**. Bar hint sekarang
  hanya berbunyi: "⌨️ WASD / panah: jalan • E / Spasi: ambil • 🖱️
  Seret mouse: putar kamera • 📱 Sentuh & seret layar ke segala arah:
  bergerak (joystick tak terlihat di seluruh layar)".
- **Tidak ada teks "Shift" lain yang menjanjikan lari cepat di teks
  pemain** — dicek di seluruh export: 0 kemunculan "Shift" di
  `index.html`, tutorial, maupun kartu fitur layar awal. Satu-satunya
  kemunculan kata "shift" di seluruh build adalah baris kode internal
  di `js/game.js`: `var run=(sprinting||keys['shift'])?1.45:1;` —
  bukan teks yang tampil ke pemain.
- **Catatan penting (bukan bagian dari ronde ini, perlu keputusan
  pengguna):** tombol Shift di keyboard desktop **masih berfungsi**
  sebagai sprint 1,45× di kode (`keys['shift']`, variabel
  `sprinting` di `js/game.js`) — itu peninggalan sejak v6, ketika
  tombol LARI dihapus tapi sprint via Shift sengaja dipertahankan.
  Ronde ini hanya menghapus *tulisannya* dari bar hint, sesuai
  permintaan; mekanik Shift-nya sendiri tidak diubah. Kalau memang
  kecepatan lari harus **hanya** dari BELI SPEED, baris
  `keys['shift']` itu juga perlu dihapus di ronde berikutnya.
- **Dipertahankan:** semua v26 + v25 + v24 — panduan tier katalog di
  balik tombol INFO RUANGAN (`#guideModal`, kolom chip tetap 96px /
  88px di HP), label sumber ruangan di tiap kartu katalog + baris
  "Ditemukan di" di detail item, penyebaran merata (ROOMS.items
  ruangan 1–3 `['ketupat','nastar','lantern','giftbox','baju']`),
  dock 1:1 sekali tap langsung pop-out (0 kode expand), judul
  pop-out dinamis + tombol ✕, CHARACTER pop-out (PAKAI/DIPAKAI),
  progres tersimpan `stl_save_v1` + RESET PROGRES di layar awal dan
  di Markas, speed ×2, alert BELI SPEED sering, "barang curian"
  (0 kata "ekstra"), looping v20, AMBIL di sebelah kanan avatar,
  auto-buka 700 ms, tutorial 6 langkah, Hijab Pink v15 (ciput),
  katalog 20 file, 4 skin penjaga, Secret tersembunyi sampai
  15 katalog.

**File yang berubah di ronde ini (v27):**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 14.538 byte | 14.522 byte | Baris `#hint` (baris 52): "Shift: lari • " dihapus; tidak ada perubahan lain |
| `css/style.css` | 41.809 byte | 41.809 byte | Tidak berubah |
| `js/game.js` | 104.727 byte | 104.727 byte | Tidak berubah (0 "Shift" di teks pemain; `keys['shift']` internal tetap ada — lihat catatan di atas) |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah (hash MD5 sama) |
| `assets/` + `assets/catalog/` | tidak berubah | tidak berubah | 15 gambar HD + 20 katalog transparan 480×480 tetap utuh (semua 29 data-URI di export cocok md5 dengan file folder) |
| `README.md` | 80.697 byte | 83.808 byte | Bagian v27 ini |

## Perubahan 2026-12-02 (v26: panduan tier katalog pindah ke tombol INFO RUANGAN + padding chip Legendary dirapikan)

- **Panduan 4 baris tidak lagi selalu tampil di atas katalog.** Di HP
  blok itu memenuhi layar sampai menutupi grid kartu di bawahnya.
  Sekarang katalog hanya menampilkan satu tombol ringkas di atas grid
  (`index.html` baris 120, `.guidebtn` di `css/style.css` baris 434):
  **INFO RUANGAN** — "Di mana Basic, Rare, Legendary & Secret
  ditemukan ›" (ikon gambar portal `assets/hd-portal.png`, tanpa
  emoji). Grid kartu langsung terlihat di bawah tombol.
- **Klik tombol itu membuka pop-out modal baru INFO RUANGAN**
  (`#guideModal`, `index.html` baris 134) berisi penjelasan lengkap
  keempat tier beserta syarat bukanya (isi sama seperti panduan lama:
  Basic → Ruangan Pemula, Rare/Golden → Ruangan Penakluk setelah 2
  barang curian, Legendary/Diamond → Ruangan Sang Legenda setelah 5,
  Secret/Celestial → Ruangan Rahasia Mythic setelah 15 katalog utama).
  Tombol ✕ (`data-close="guideModal"`) menutupnya dan kembali ke
  katalog yang masih terbuka — handler-nya `data-close` generik yang
  sudah ada (`js/game.js` baris 1021). Listener buka ada di
  `js/game.js` baris 922.
- **Padding chip Legendary dirapikan (akar masalahnya):** baris panduan
  sekarang memakai grid dengan kolom chip **tetap** — 96px di desktop,
  88px di HP (`css/style.css` baris 443 + media query baris 447) —
  dengan padding yang sama persis di semua baris dan teks chip rata
  tengah (`white-space:nowrap`), jadi teks Basic / Rare / Legendary /
  Secret selalu mulai di posisi x yang sama. Sebelumnya baris memakai
  flex sehingga chip "Legendary" yang paling panjang menggeser kolom
  teks barisnya sendiri.
- **Tidak berubah isinya:** label sumber ruangan di tiap kartu katalog
  (`.card .src`) dan baris "Ditemukan di" (`#detRoom`, sekarang
  `index.html` baris 156) tetap ada; `TIER_SOURCE` tetap satu-satunya
  sumber pemetaan mutasi → ruangan.
- **Dipertahankan:** semua v25 + v24 — penyebaran merata (ROOMS.items
  ruangan 1–3 `['ketupat','nastar','lantern','giftbox','baju']`),
  dock 1:1 sekali tap langsung pop-out (0 kode expand), judul
  pop-out dinamis + tombol ✕, CHARACTER pop-out (PAKAI/DIPAKAI),
  progres tersimpan `stl_save_v1` + RESET PROGRES di layar awal dan
  di Markas, speed ×2, alert BELI SPEED sering, "barang curian"
  (0 kata "ekstra"), looping v20, AMBIL di sebelah kanan avatar,
  auto-buka 700 ms, tutorial 6 langkah, Hijab Pink v15 (ciput),
  katalog 20 file, 4 skin penjaga, Secret tersembunyi sampai
  15 katalog.

**File yang berubah di ronde ini (v26):**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 13.683 byte | 14.538 byte | Blok panduan `.catguide` di katalog diganti tombol `.guidebtn` `#btnGuide` (baris 120); modal baru `#guideModal` (baris 134–148); baris "Ditemukan di" `#detRoom` bergeser ke baris 156 |
| `css/style.css` | 39.997 byte | 41.809 byte | Blok v29: `.guidebtn` + `.gb-ic` / `.gb-tx` / `.gb-arrow` (baris 434–440); `.catguide` / `.cg-row` grid kolom chip tetap 96px / 88px di HP (baris 441–447); `.card .src` tidak berubah (baris 425) |
| `js/game.js` | 104.630 byte | 104.727 byte | Listener `#btnGuide` (baris 922); `catImg()` baris 61 tidak berubah |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah (hash MD5 sama) |
| `assets/` + `assets/catalog/` | tidak berubah | tidak berubah | 15 gambar HD + 20 katalog transparan 480×480 tetap utuh (md5 identik dengan v25; semua 29 data-URI di export cocok — 1 tambahan: ikon portal di tombol INFO RUANGAN, sudah ada sebagai `assets/hd-portal.png`) |
| `README.md` | 76.656 byte | 80.697 byte | Bagian v26 ini + baris "Penjelasan sumber ruangan di katalog" di tabel "Yang paling sering diubah" diperbarui (tombol INFO RUANGAN + modal #guideModal) |

## Perubahan 2026-12-02 (v25: penjelasan sumber ruangan di katalog)

- **Katalog sekarang menjelaskan tiap tier ditemukan di ruangan mana.**
  Di bagian atas modal Katalog ada blok panduan 4 baris berchip warna
  rarity (`index.html` baris 120, `.catguide` di `css/style.css`
  baris 425):
  - Basic → 📍 Ruangan Pemula (label BASIC, langsung terbuka)
  - Rare (mutasi Golden) → 📍 Ruangan Penakluk (label RARE, terbuka
    setelah 2 barang curian diamankan)
  - Legendary (mutasi Diamond) → 📍 Ruangan Sang Legenda (label
    LEGEND, setelah 5 barang curian)
  - Secret (mutasi Celestial) → 📍 Ruangan Rahasia Mythic (label
    SECRET, setelah 15 katalog utama)
- **Tiap kartu katalog menampilkan label ruangan sumbernya** di bawah
  tag rarity (`.card .src`, `css/style.css` baris 430), mis.
  "📍 Ruangan Penakluk (RARE)" — termasuk kartu yang belum ditemukan
  (siluet "???").
- **Modal detail item punya baris baru "Ditemukan di"**
  (`index.html` baris 141, `#detRoom`) yang **selalu terisi** —
  termasuk untuk item yang belum ditemukan. Untuk item yang belum
  ditemukan, deskripsinya juga menyebut ruangan spesifik tempat
  varian itu harus dicuri, bukan lagi "dari ruangan mana pun"
  (`js/game.js` baris 907 `showDetail()`, baris 914).
- **Peta sumbernya satu tempat saja:** `TIER_SOURCE` di
  `js/game.js` baris 883 (+ `tierSource()` baris 889) memetakan
  mutasi → ruangan + label, dan cocok dengan `MUT_RARITY`
  (baris 32) dan `ROOMS` (baris 50): shorts BASIC / RARE / LEGEND /
  SECRET, unlock 0 / 2 / 5 barang curian, reveal Secret di 15
  katalog. Kalau mau mengubah ruangan sumber satu tier, cukup ubah
  `TIER_SOURCE` — panduan, label kartu, dan detail item ikut berubah.
- **Dipertahankan:** semua v24 — penyebaran merata (ROOMS.items
  ruangan 1–3 `['ketupat','nastar','lantern','giftbox','baju']`),
  dock 1:1 sekali tap langsung pop-out (0 kode expand), judul
  pop-out dinamis + tombol ✕, CHARACTER pop-out (PAKAI/DIPAKAI),
  progres tersimpan `stl_save_v1` + RESET PROGRES di layar awal dan
  di Markas, speed ×2, alert BELI SPEED sering, "barang curian"
  (0 kata "ekstra"), looping v20, AMBIL di sebelah kanan avatar,
  auto-buka 700 ms, tutorial 6 langkah, Hijab Pink v15 (ciput),
  katalog 20 file, 4 skin penjaga, Secret tersembunyi sampai
  15 katalog.

**File yang berubah di ronde ini (v25):**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 12.428 byte | 13.683 byte | Blok panduan `.catguide` 4 baris (baris 120–125); baris "Ditemukan di" `#detRoom` di modal detail (baris 141) |
| `css/style.css` | 39.127 byte | 39.997 byte | Blok v28: `.catguide` / `.cg-row` (baris 425–429) + `.card .src` (baris 430) |
| `js/game.js` | 103.852 byte | 104.630 byte | `TIER_SOURCE` + `tierSource()` (baris 883–889); label `.src` di kartu katalog (baris 902); `detRoom` + deskripsi ruangan spesifik di `showDetail()` (baris 907–918); `catImg()` baris 61 tidak berubah |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah (hash MD5 sama) |
| `assets/` + `assets/catalog/` | tidak berubah | tidak berubah | 15 gambar HD + 20 katalog transparan 480×480 tetap utuh (md5 identik dengan v24; semua 28 data-URI di export cocok) |
| `README.md` | 72.620 byte | 76.656 byte | Bagian v25 ini + baris baru "Penjelasan sumber ruangan di katalog" di tabel "Yang paling sering diubah" + nomor baris tabel diperbarui (bergeser +10 baris setelah blok TIER_SOURCE di game.js) |

## Perubahan 2026-12-02 (v24: penyebaran barang curian merata di tiap ruangan)

- **Penyebaran barang curian sekarang MERATA sesuai katalog.** Sebelumnya
  tiap ruangan utama hanya berisi 3 dari 5 barang katalog utama, tidak
  merata: Ruangan Pemula tanpa Baju + Kotak Hadiah, Ruangan Penakluk tanpa
  Nastar + Lentera, Ruangan Sang Legenda tanpa Ketupat + Lentera. Sekarang
  **ketiga ruangan utama masing-masing berisi KELIMA barang katalog utama
  lengkap** — Ketupat, Nastar, Lentera (lampion), Kotak Hadiah, dan Baju
  Lebaran — di `js/game.js` baris 51–53, `ROOMS.items` tiap ruangan
  menjadi `['ketupat','nastar','lantern','giftbox','baju']`. Ruangan
  Rahasia Mythic tetap berisi kelima barang Secret
  `['crescent','mosque','bedug','thr','decor']` (baris 54).
- **Posisi spawn sudah muat untuk 5 item.** `spotFrac` di `js/game.js`
  baris 630 sudah punya 5 posisi
  `[[-30,.3],[-11,.68],[12,.35],[32,.72],[-20,.52]]` (sejak v23), jadi
  kelima item di tiap ruangan muncul di pedestal masing-masing tanpa
  tumpang tindih — tidak ada perubahan posisi yang dibutuhkan.
- **Mutasi tetap mengikuti ruangan, tidak diubah.** `rollReward()`
  (`js/game.js` baris 80) tetap memakai pool per ruangan — Basic di
  Pemula, Golden di Penakluk, Diamond di Legenda, Celestial di Secret —
  jadi semua 20 entri katalog tetap bisa didapat seperti sebelumnya,
  hanya saja sekarang tiap barang bisa dicuri dari ruangan mana pun
  (dengan mutasi sesuai ruangan itu).
- **Dipertahankan:** semua v23 — dock 1:1 sekali tap langsung pop-out
  (0 kode expand), judul pop-out dinamis + tombol ✕, CHARACTER pop-out
  (PAKAI/DIPAKAI), progres tersimpan `stl_save_v1` + RESET PROGRES di
  layar awal dan di Markas, speed ×2, alert BELI SPEED sering, "barang
  curian" (0 kata "ekstra"), looping v20, AMBIL di sebelah kanan avatar,
  auto-buka 700 ms, tutorial 6 langkah, Hijab Pink v15 (ciput), katalog
  20 file, 4 skin penjaga, Secret tersembunyi sampai 15 katalog.

**File yang berubah di ronde ini (v24):**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `js/game.js` | 103.796 byte | 103.852 byte | `ROOMS.items` ruangan 1–3 (baris 51–53) jadi `['ketupat','nastar','lantern','giftbox','baju']` — kelima barang utama di tiap ruangan; Secret (baris 54) tetap 5 spesial; `catImg()` baris 62 tidak berubah |
| `index.html` | 12.428 byte | 12.428 byte | Tidak berubah (identik dengan v23, kecuali satu baris kosong) |
| `css/style.css` | 39.127 byte | 39.127 byte | Tidak berubah — aturan mati (`#joy`, `.heroRow`, `body.ui-hidden`, dll.) tetap tidak disalin dari export |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah (hash MD5 sama) |
| `assets/` + `assets/catalog/` | tidak berubah | tidak berubah | 15 gambar HD + 20 katalog transparan 480×480 tetap utuh (md5 identik dengan v23; semua 28 data-URI di export cocok) |
| `README.md` | 69.572 byte | 72.620 byte | Bagian v24 ini (tabel "Yang paling sering diubah" tidak berubah — baris "Item yang muncul di tiap ruangan" sudah menunjuk baris 50) |

## Perubahan 2026-12-02 (v23: expand dock dihapus — sekali tap langsung pop-out)

- **Expand dock DIHAPUS TOTAL.** Di v21/v22 tombol dock di HP (≤760 px /
  landscape pendek) berbentuk kotak 1:1 dan butuh dua ketuk: ketuk pertama
  meng-expand tombol ke bentuk berlabel, ketuk kedua baru menjalankan aksinya,
  lalu expand menutup sendiri setelah ±4,5 detik. Sekarang tidak ada lagi
  langkah expand: **sekali ketuk langsung membuka pop-out (modal) milik
  tombol itu**. Yang dihapus: blok CSS `.dockbtn.open` (3 aturan, termasuk
  transisi lebar), dan seluruh gerbang expand di `js/game.js` (`dockMQ`,
  `collapseDock()`, listener capture di `#dock`, timer 4,5 detik, dan
  listener `document` penutup dock) — 0 referensi `dockbtn.open` /
  `collapseDock` / `dockMQ` di semua file. Komentar penjelas di game.js
  baris 1030–1035 mencatat penghapusan ini.
- **Tombol dock di HP tetap kotak 1:1 yang ringkas** — `css/style.css`
  baris 435: `#dock .dockbtn{width:46px;height:46px;min-height:46px;...}`
  (tanpa transisi lebar lagi), ikon 32 px, label `.txt` disembunyikan.
  Di layar besar dock tetap berlabel penuh dan langsung membuka pop-out
  seperti biasa.
- **Info expand pindah ke judul pop-out.** Label + subjudul yang dulu
  tampil saat tombol meng-expand sekarang menjadi judul tiap pop-out:
  - **KATALOG** — judul dinamis `#catTitle` (`index.html` baris 117,
    diisi `renderCatalog()` `js/game.js` baris 880): "📖 KATALOG —
    X / 20 item • Basic–Secret".
  - **BELI SPEED** — judul dinamis `#speedTitle` (`index.html`
    baris 154, diisi `renderSpeedShop()` baris 927): "⚡ BELI SPEED —
    Lv X • BISA BELI! Y koin" (kalau koin cukup) atau "• berikutnya
    Y koin"; "⚡ BELI SPEED — Lv MAX" kalau sudah Lv 10.
  - **RUANGAN** — judul tetap "RUANGAN — Pemula – Legenda"
    (`index.html` baris 146).
  - **MARKAS** — judul tetap "MARKAS — Luck & Etalase"
    (`index.html` baris 162).
  - **CHARACTER** — baru punya pop-out sendiri `#outfitModal`
    (`index.html` baris 168, judul dinamis `#outfitTitle` baris 170:
    "CHARACTER — <nama character aktif>"), berisi daftar 4 gaya
    (`renderOutfits()` `js/game.js` baris 991) dengan tombol
    **PAKAI** / **DIPAKAI**; memilih gaya langsung memakainya
    (`setOutfit()` baris 985), menyimpan progres seperti sebelumnya,
    dan memperbarui judul + baris jadi DIPAKAI. Sebelumnya tombol
    CHARACTER langsung berganti gaya tanpa pop-out.
- **Semua pop-out punya tombol ✕** (`class="xbtn" data-close="..."`),
  termasuk pop-out CHARACTER yang baru.
- **Dipertahankan:** semua v22 — progres tersimpan `stl_save_v1`
  (banner + RESET PROGRES di layar awal dan di Markas via
  `renderUpgrades()` baris 964), speed ×2 (baris 93), alert BELI SPEED
  sering, "barang curian" (0 kata "ekstra"), looping v20, AMBIL di
  sebelah kanan avatar, auto-buka 700 ms, tutorial 6 langkah, Hijab
  Pink v15 (ciput), katalog 20 file, 4 skin penjaga, Secret
  tersembunyi sampai 15 katalog.

**File yang berubah di ronde ini (v23):**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 11.960 byte | 12.428 byte | Judul pop-out baru: `#catTitle` (baris 117), "RUANGAN — Pemula – Legenda" (baris 146), `#speedTitle` (baris 154), "MARKAS — Luck & Etalase" (baris 162); modal CHARACTER baru `#outfitModal` + `#outfitTitle` (baris 168–170) |
| `css/style.css` | 39.473 byte | 39.127 byte | 3 aturan `.dockbtn.open` dihapus; aturan kotak 46×46 (baris 435) dipertahankan tanpa transisi lebar |
| `js/game.js` | 103.340 byte | 103.796 byte | `renderOutfits()` baru (baris 991) + handler `btnOutfit` membuka `#outfitModal`; judul dinamis `catTitle` (baris 880) + `speedTitle` (baris 927); seluruh gerbang expand dihapus (`dockMQ`/`collapseDock()`/timer 4,5 detik, dulu baris 1014–1031); `catImg()` baris 62 dikembalikan |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah (hash MD5 sama) |
| `assets/` + `assets/catalog/` | tidak berubah | tidak berubah | 15 gambar HD + 20 katalog transparan 480×480 tetap utuh (md5 identik dengan v22) |
| `README.md` | 65.042 byte | 69.572 byte | Bagian v23 ini + baris dock dan outfit di tabel "Yang paling sering diubah" diperbarui + nomor baris tabel diperbarui |

## Perubahan 2026-12-01 (v22: progres tersimpan di localStorage + tombol RESET PROGRES)

- **Progres sekarang tersimpan otomatis di browser ini**
  (`js/game.js` baris 104 `SAVE_KEY='stl_save_v1'`, baris 105
  `saveProgress()`, baris 112 `loadProgress()`): koin, koleksi
  katalog (per kunci `base_mutasi`, jadi mutasi ikut tersimpan) +
  hitungan, level speed, upgrade markas (luck/etalase), outfit yang
  dipilih, jumlah barang curian yang diamankan (`escapes`), curian,
  tertangkap, putaran (`loops`), status Ruangan Rahasia
  (`secretRevealed`), dan status pengumuman ruangan. Yang TIDAK
  disimpan: posisi pemain dan barang yang sedang dibawa — tiap buka
  game selalu mulai dari Zona Aman dengan tangan kosong.
- **Kapan tersimpan:** `saveProgress()` dipanggil lewat
  `updateHUD()` di semua jalur progres (koleksi hadiah, beli speed,
  upgrade markas, tertangkap, ruangan terbuka), di `showWinDone()`
  (`js/game.js` baris 847 — `loops++` disimpan SEBELUM putaran
  direset), plus darurat saat tab disembunyikan
  (`visibilitychange`) dan saat tab ditutup (`beforeunload`).
  `loadProgress()` dipanggil di BOOT (`js/game.js` baris 1310)
  SEBELUM `buildWorld()`, jadi gerbang ruangan dan reveal Secret
  dipulihkan dari simpanan; kalau simpanan sudah mereveal Secret,
  ruangan itu langsung terlihat tanpa gempa ulang.
- **Banner ringkasan simpanan di layar awal**
  (`index.html` baris 94 `#saveInfo`, `js/game.js` baris 143
  `refreshSaveInfo()`, CSS `css/style.css` baris 425): kalau ada
  progres, muncul teks "Progres tersimpan di browser ini: X / 20
  katalog • Y koin • Speed Lv Z" (ditambah "• Putaran ke-N" kalau
  sudah pernah tamat). Banner dan tombol reset tersembunyi kalau
  belum ada progres sama sekali (masih 150 koin / 0 katalog / Lv 1).
- **Tombol RESET PROGRES** (`index.html` baris 95 `#btnResetSave`,
  CSS baris 426): ada di layar awal, di bawah banner simpanan.
  Diklik → dialog konfirmasi **"Reset Progres?"**
  (`index.html` baris 196 `#resetModal`, `js/game.js` baris 150
  `showResetConfirm()`): **BATAL** menutup dialog tanpa mengubah
  apa pun, **YA, RESET** menjalankan `doResetProgress()` (baris
  151) — hapus simpanan `stl_save_v1`, jalankan `resetRun()`,
  `loops` kembali 0, outfit kembali ke gaya pertama, lalu simpan
  kondisi segar. Catatan: di artifact ini tombol reset HANYA ada di
  layar awal — menu Markas (Upgrade Markas) belum punya tombol
  reset sendiri; handler YA, RESET memang menutup modal Markas juga
  kalau sedang terbuka. Kalau mau tombol reset di dalam Markas juga,
  itu perlu edit artifact lagi.
- **Tutorial tidak ikut ke-reset:** kunci tutorial
  `stl_tutorial_done_v1` (`js/game.js` baris 1212 `TUT_KEY`)
  terpisah dari `stl_save_v1` dan TIDAK disentuh `resetRun()`
  (looping 20/20) maupun `doResetProgress()` — pemain yang sudah
  menyelesaikan tutorial tidak akan melihat tutorial lagi setelah
  reset atau setelah tamat dan main lagi dari awal.
- **Looping + simpanan:** setelah 20/20 dan MAIN LAGI DARI AWAL,
  putaran baru mulai 0/20 dan progres putaran baru itu ikut
  tersimpan (koin 150, speed Lv 1, dst.) — jadi menutup browser di
  tengah putaran ke-2 lalu membukanya lagi tetap lanjut dari posisi
  terakhir, bukan dari nol.
- **Dipertahankan:** semua v21 — speed ×2 (baris 92), alert BELI
  SPEED sering (baris 992/998), "barang curian" di semua teks pemain
  (0 kata "ekstra"), dock HP kotak 1:1 expandable (baris
  1014/1016), looping v20 (dialog GAME SELESAI + `resetRun()` +
  MAIN LAGI DARI AWAL), AMBIL di sebelah kanan avatar (baris 704,
  radius 2,6 unit, tanpa emoji), hiasan gantung Zona Aman terhapus,
  hadiah auto-buka 700 ms setelah barang diamankan (0 referensi
  `btnOpen`), semua tombol tanpa emoji, tutorial 6 langkah +
  `localStorage stl_tutorial_done_v1`, Hijab Pink v15 (ciput putih,
  gamis abu-abu gelap — BUKAN gaya hijab halus tanpa ciput yang
  pernah ditolak user), katalog 20 file, 4 skin penjaga + nama +
  glow + ukuran berjenjang [0.82, 1.0, 1.28, 1.65], Secret room
  tersembunyi + reveal gempa di katalog ke-15, nama room baru, hero
  row tetap dihapus, dock kanan, tombol LARI tetap dihapus, teks
  mobile kecil, tombol CHARACTER, joystick transparan tak terlihat
  fullscreen, Three.js lokal, 0 jejak Tung Tung/sahur, dialog
  Tutorial Completed z-index 70 (dialog GAME SELESAI z-index 72).
  `catImg()` tetap di `js/game.js` baris 61. Aturan CSS mati
  `#btnHideUI` (tombol sembunyi-UI v13 yang sudah dihapus) tidak
  ikut disalin ke folder ini.

**File yang berubah di ronde ini (v22):**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 11.073 byte | 11.960 byte | `#saveInfo` + `#btnResetSave` di layar awal (baris 94–95); modal `#resetModal` "Reset Progres?" dengan BATAL / YA, RESET (baris 196–205) |
| `css/style.css` | 38.951 byte | 39.473 byte | Blok v24: `#saveInfo` (baris 425) + `#btnResetSave` (baris 426); aturan mati `#btnHideUI` dihapus |
| `js/game.js` | 98.143 byte | 103.340 byte | Blok SIMPAN PROGRES (baris 104–157): `SAVE_KEY`, `saveProgress()`, `loadProgress()`, `refreshSaveInfo()`, `showResetConfirm()`, `doResetProgress()`; `loadProgress()` di BOOT baris 1310; `S.loops++` + `saveProgress()` di `showWinDone()` baris 849; `catImg()` baris 61 dikembalikan |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah (hash MD5 sama) |
| `assets/` + `assets/catalog/` | tidak berubah | tidak berubah | 15 gambar HD + 20 katalog transparan 480×480 tetap utuh (md5 identik dengan v21) |
| `README.md` | 58.870 byte | 65.042 byte | Bagian v22 ini + baris baru "Progres tersimpan" di tabel "Yang paling sering diubah" + nomor baris tabel diperbarui (bergeser karena blok simpan progres) |

## Perubahan 2026-12-01 (v21: harga speed ×2 + alert BELI SPEED sering + "barang curian" + dock HP kotak 1:1)

- **Harga BELI SPEED turun dari ×3 jadi ×2** (`js/game.js` baris
  93 `speedCost()`): `100*Math.pow(2,level-1)` — tangga harga
  100 → 200 → 400 → 800 → 1.600 → 3.200 … koin sampai
  maksimum Lv 10 (`MAX_SPEED_LEVEL`, baris 92), tetap +10% speed
  per level (`speedMult()`, baris 94). Teks tangga harga di toko
  speed ikut diperbarui ("Harga naik 2× tiap level: 100 → 200 →
  400 → 800 → 1.600 → 3.200 …").
- **Pengingat BELI SPEED muncul jauh lebih sering**
  (`js/game.js` baris 920 `showSpeedAlert()`, baris 926
  `nagSpeed()`): tiap mencuri, tiap berhasil mengamankan barang
  curian, tiap tertangkap, tiap masuk ruangan baru, dan berkala
  tiap ±45 detik selama bermain (cek di `animate()`, baris 1107)
  — supaya pemain tahu mau lari cepat harus beli speed dulu.
  Jeda minimum 15 detik antar pengingat, tidak muncul saat
  tutorial berjalan, dan berhenti total setelah speed mencapai
  level maksimum.
- **Kata "ekstraksi" diganti "barang curian" di semua teks pemain**
  (0 kata "ekstra" di `index.html`/`css/style.css`/`js/game.js`):
  syarat pintu di `unlockText()` (`js/game.js` baris 60) sekarang
  berbunyi "Pintu ini bisa terbuka kalau kamu berhasil curi X
  barang (barang curian yang sudah kamu amankan: Y)"; toast sukses
  "Barang curian ke-N berhasil diamankan!"; label statistik dialog
  GAME SELESAI jadi "Barang Curian"; header Peta Ruangan jadi
  "Barang curian yang berhasil kamu amankan". Nama variabel internal
  (`S.escapes`, `onExtracted()`) tidak diubah — hanya teks yang
  dilihat pemain.
- **Dock di HP jadi kotak persegi 1:1 berisi ikon saja**
  (`css/style.css` baris 406 blok v23, `js/game.js` baris 939
  `dockMQ` + baris 941 `collapseDock()`): di layar kecil
  (lebar ≤760 px atau landscape pendek) tiap tombol dock (KATALOG,
  BELI SPEED, RUANGAN, MARKAS, CHARACTER) menyusut jadi kotak
  46×46 px berisi ikon saja, supaya tidak menutupi setengah layar,
  tombol AMBIL, atau jalan karakter. Klik pertama pada kotak
  meng-expand tombol itu ke bentuk berlabel seperti biasa; klik
  kedua (saat sudah expand) menjalankan aksinya. Expand menutup
  sendiri setelah ±4,5 detik, saat tombol lain diklik, atau saat
  area lain disentuh. Di layar besar dock tetap berlabel penuh dan
  klik langsung menjalankan aksi seperti sebelumnya.
- **Dipertahankan:** game looping v20 (dialog GAME SELESAI +
  `resetRun()` + MAIN LAGI DARI AWAL), AMBIL di sebelah kanan
  avatar (proyeksi `tutProject()`, radius 2,6 unit, tanpa emoji),
  hiasan gantung Zona Aman terhapus, hadiah auto-buka 700 ms
  setelah barang diamankan (0 referensi `btnOpen`), semua tombol
  tanpa emoji, tutorial 6 langkah + `localStorage
  stl_tutorial_done_v1` (baris 1137), Hijab Pink v15 (ciput putih,
  gamis abu-abu gelap — BUKAN gaya hijab halus tanpa ciput yang
  pernah ditolak user), katalog 20 file, 4 skin penjaga + nama +
  glow + ukuran berjenjang [0.82, 1.0, 1.28, 1.65], Secret room
  tersembunyi + reveal gempa di katalog ke-15, nama room baru, hero
  row tetap dihapus, dock kanan, tombol LARI tetap dihapus, teks
  mobile kecil, tombol CHARACTER, joystick transparan tak terlihat
  fullscreen, Three.js lokal, 0 jejak Tung Tung/sahur, dialog
  Tutorial Completed z-index 70 (dialog GAME SELESAI z-index 72).
  `catImg()` tetap di `js/game.js` baris 62.

**File yang berubah di ronde ini (v21):**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 11.073 byte | 11.073 byte | Tidak berubah |
| `css/style.css` | 37.743 byte | 38.951 byte | Blok v23: dock HP kotak 46×46 px ikon-only + `.open` meng-expand ke bentuk berlabel |
| `js/game.js` | 95.750 byte | 98.143 byte | `speedCost()` ×2 (baris 93); `showSpeedAlert()`/`nagSpeed()` (baris 920/926) + pemicu sering; `unlockText()` "barang curian" (baris 60); blok dock expand (`dockMQ` baris 939, `collapseDock()` baris 941); `catImg()` baris 62 dikembalikan |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah (hash MD5 sama) |
| `assets/` + `assets/catalog/` | tidak berubah | tidak berubah | 15 gambar HD + 20 katalog transparan 480×480 tetap utuh (md5 identik dengan v20) |
| `README.md` | 53.876 byte | 58.870 byte | Bagian v21 ini + nomor baris tutorial, looping, AMBIL, reveal, spawn item dan setOutfit di tabel "Yang paling sering diubah" diperbarui + baris dock kotak dan alert speed baru |

## Perubahan 2026-12-01 (v20: game looping — dialog GAME SELESAI + MAIN LAGI DARI AWAL)

- **Game sekarang looping:** begitu katalog ke-20 terkumpul dan
  hadiah terakhir ditekan KOLEKSI, toast TAMAT lama digantikan
  dialog **"GAME SELESAI — TAMAT!"** (`index.html` baris 183,
  `css/style.css` baris 385 `#winDone`, `js/game.js` baris 779
  `showWinDone()`). Dialog berisi ringkasan putaran — koin akhir,
  jumlah ekstraksi, curian, berapa kali tertangkap — plus tombol
  **MAIN LAGI DARI AWAL**. Dialog muncul 900 ms setelah KOLEKSI
  terakhir, dengan fanfare dua kali.
- **Reset tanpa reload** (`js/game.js` baris 791 `resetRun()`,
  dipanggil tombol `btnWinAgain` baris 803): katalog kembali 0/20,
  koin kembali 150, speed kembali Lv 1, upgrade markas (luck &
  etalase) kosong lagi, ekstraksi/curian/tertangkap nol, Ruangan
  Penakluk dan Sang Legenda terkunci lagi, Ruangan Rahasia Mythic
  bersembunyi lagi di balik tebing (`secretGroup.visible=false`,
  `secretCover` kembali ke posisi awal), etalase markas kosong
  (`refreshStands()`), pemain kembali ke titik spawn Zona Aman
  (0, 0, 22), lalu toast "PUTARAN KE-2 DIMULAI!" (penghitung
  putaran `S.loops` naik tiap loop). Yang sengaja **TIDAK**
  direset: character pilihan pemain (`S.outfit`) dan status
  tutorial selesai (`localStorage stl_tutorial_done_v1`).
- **Loop kedua bisa membuka Secret lagi:** setelah reset,
  `S.secretRevealed`/`secretRevealing` dan `reveal.*` dikembalikan
  ke awal, jadi mengumpulkan 15 katalog di putaran baru memicu
  lagi reveal gempa + banner AWAS seperti putaran pertama.
- **Dipertahankan:** AMBIL di sebelah kanan avatar (proyeksi
  `tutProject()`, radius 2,6 unit, tanpa emoji), hiasan gantung
  Zona Aman terhapus, hadiah auto-buka 700 ms setelah ekstraksi
  (0 referensi `btnOpen`), semua tombol tanpa emoji, tutorial 6
  langkah + `localStorage stl_tutorial_done_v1` (baris 1105),
  Hijab Pink v15 (ciput putih, gamis abu-abu gelap — BUKAN gaya
  hijab halus tanpa ciput yang pernah ditolak user), katalog 20
  file, speed ×3, 4 skin penjaga + nama + glow + ukuran berjenjang
  [0.82, 1.0, 1.28, 1.65], Secret room tersembunyi + reveal gempa
  di katalog ke-15, nama room baru, hero row tetap dihapus, dock
  kanan, tombol LARI tetap dihapus, teks mobile kecil, tombol
  CHARACTER, joystick transparan tak terlihat fullscreen, Three.js
  lokal, 0 jejak Tung Tung/sahur, dialog Tutorial Completed
  z-index 70 (dialog GAME SELESAI z-index 72). `catImg()` tetap
  di `js/game.js` baris 62.

**File yang berubah di ronde ini (v20):**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 10.698 byte | 11.073 byte | Dialog `#winDone` baru (GAME SELESAI — TAMAT!, `#winStats`, `#winLoop`, tombol MAIN LAGI DARI AWAL) |
| `css/style.css` | 36.742 byte | 37.743 byte | Blok v20: `#winDone` (z-index 72) + `#winStats` (grid 4 kolom ringkasan) |
| `js/game.js` | 93.269 byte | 95.750 byte | `S.loops` baru; toast TAMAT diganti `setTimeout(showWinDone,900)`; blok GAME SELESAI → LOOPING (`showWinDone()` baris 779, `resetRun()` baris 791, listener `btnWinAgain` baris 803); `catImg()` baris 62 dikembalikan |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah (hash MD5 sama) |
| `assets/` + `assets/catalog/` | tidak berubah | tidak berubah | 15 gambar HD + 20 katalog transparan 480×480 tetap utuh (md5 identik dengan v19) |
| `README.md` | 49.914 byte | 53.876 byte | Bagian v20 ini + nomor baris tutorial dan reveal di tabel "Yang paling sering diubah" diperbarui (bergeser +36 baris setelah blok looping) |

## Perubahan 2026-12-01 (v19: tombol AMBIL di sebelah avatar)

- **Tombol AMBIL pindah dari tengah bawah ke sebelah kanan avatar**
  (`css/style.css` baris 389, `js/game.js` baris 638
  `updateActionButton()`): di tengah bawah tombol sering tidak
  kelihatan, jadi sekarang posisinya menempel di samping karakter.
  Tiap frame di `animate()` memanggil `updateActionButton()` yang
  memproyeksikan posisi avatar ke layar dengan `tutProject()` —
  fungsi proyeksi 3D-ke-layar yang sama seperti panah tutorial —
  lalu menaruh tombol di kanan avatar (offset setengah lebar tombol
  + 44 px), dengan clamping ke viewport supaya tombol tidak keluar
  layar. Tombol tetap kontekstual seperti di v18: hanya tampil
  (class `.show`, `visibility:visible`, `enabled`) saat pemain
  berada dalam radius 2,6 unit dari item yang bisa dicuri
  (`nearestItem()`, baris 633) dan belum membawa / mengekstrak
  item; di luar itu `visibility:hidden` + `disabled`. Tombol tetap
  polos tanpa emoji ("AMBIL").
- **Teks tutorial disesuaikan:** langkah 3 tutorial
  (`js/game.js` baris 1076) sekarang berbunyi "tombol AMBIL akan
  muncul di sebelah avatarmu", sesuai posisi baru tombol.
- **Dipertahankan:** hiasan gantung Zona Aman terhapus, hadiah
  auto-buka 700 ms setelah ekstraksi (0 referensi `btnOpen`),
  semua tombol tanpa emoji, tutorial 6 langkah + `localStorage`
  `stl_tutorial_done_v1` (baris 1069), Hijab Pink v15 (ciput putih,
  gamis abu-abu gelap — BUKAN gaya hijab halus tanpa ciput yang
  pernah ditolak user), katalog 20 file, speed ×3, 4 skin penjaga +
  nama + glow + ukuran berjenjang [0.82, 1.0, 1.28, 1.65], Secret
  room tersembunyi + reveal gempa di katalog ke-15, nama room baru,
  hero row tetap dihapus, dock kanan, tombol LARI tetap dihapus,
  teks mobile kecil, tombol CHARACTER, joystick transparan tak
  terlihat fullscreen, Three.js lokal, 0 jejak Tung Tung/sahur,
  dialog Tutorial Completed z-index 70. `catImg()` tetap di
  `js/game.js` baris 62.

**File yang berubah di ronde ini (v19):**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 10.698 byte | 10.698 byte | Tidak berubah |
| `css/style.css` | 36.503 byte | 36.742 byte | Blok v19: `#btnAction` jadi `position:fixed` + mengikuti avatar (left/top diatur tiap frame); blok v18 di tengah bawah diganti |
| `js/game.js` | 93.123 byte | 93.269 byte | `updateActionButton()` (baris 638) memakai `tutProject()` untuk menaruh tombol di kanan avatar + clamping viewport; teks tutorial langkah 3 disesuaikan; `catImg()` baris 62 dikembalikan |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah (hash MD5 sama) |
| `assets/` + `assets/catalog/` | tidak berubah | tidak berubah | 15 gambar HD + 20 katalog transparan 480×480 tetap utuh (md5 identik dengan v18) |
| `README.md` | 46.978 byte | 49.914 byte | Bagian v19 ini + nomor baris tutorial dan AMBIL di tabel "Yang paling sering diubah" diperbarui |

## Perubahan 2026-12-01 (v18: plaza Zona Aman bersih, tombol AMBIL kontekstual di tengah, hadiah auto-buka, tombol tanpa emoji)

- **Hiasan gantung Zona Aman dihapus** (`js/game.js` baris 534):
  loop lampion gantung + ketupat gantung di atas plaza Zona Aman
  dihapus dari `buildWorld()` — plaza dibiarkan bersih, karena
  hiasannya tampil terpotong dan tidak terlihat menggantung
  selayaknya hiasan. `decorGroup` tetap dibuat (kosong) supaya
  kode lain yang merujuknya tidak rusak. Etalase markas, gerbang,
  dan elemen Zona Aman lainnya tidak berubah.
- **Tombol AMBIL pindah ke tengah bawah dan hanya muncul saat
  dekat item** (`index.html` baris 55, `css/style.css` baris 390,
  `js/game.js` baris 636 `updateActionButton()`): `#controls`
  sekarang `justify-content:center`, tombol AMBIL polos tanpa emoji
  (`<button id="btnAction" disabled>AMBIL</button>`, awalnya
  `disabled`). Tiap frame di `animate()` memanggil
  `updateActionButton()`: tombol hanya tampil (class `.show`,
  `visibility:visible`, `enabled`) saat pemain berada dalam radius
  2,6 unit dari item yang bisa dicuri (`nearestItem()`, baris 633)
  dan belum membawa / mengekstrak item; di luar itu
  `visibility:hidden` + `disabled`, jadi tidak bisa difokus atau
  dipencet. Teks tombol lama yang berubah-ubah (`MASUK TAMAN!`,
  `KABUR!`, `BUKA`) dihapus — tombol ini sekarang selalu "AMBIL".
- **Tombol BUKA dihilangkan, hadiah langsung terbuka otomatis**
  (`js/game.js` baris 700-740): 0 referensi `btnOpen` di seluruh
  kode. Begitu pemain membawa item melewati batas Zona Aman
  (`onExtracted()`), setelah 700 ms modal "Buka Barang Curian"
  langsung tampil dan animasi goyang + roll reward berjalan sendiri
  (`doOpenAnimation()`), tanpa tombol apa pun. Pemain tinggal tekan
  **KOLEKSI** untuk mengambil koin + koleksi. `doAction()` tidak
  lagi membuka modal saat `S.extracted`. Tutorial langkah 6
  disesuaikan: judulnya "Hadiah Langsung Terbuka!", teksnya
  menjelaskan hadiah auto-buka dan tombol KOLEKSI, dan langkah
  selesai setelah reward dikoleksi (panah menunjuk tombol KOLEKSI).
- **Semua tombol dan kartu fitur tanpa emoji:** AMBIL, KATALOG,
  BELI SPEED, RUANGAN, MARKAS, CHARACTER, MULAI MAIN, KOLEKSI,
  UPGRADE SPEED, Lewati Tutorial, PUTAR TUTORIAL, dan ketiga kartu
  fitur opening (KATALOG / BELI SPEED / HADIAH OTOMATIS) sekarang
  teks polos. Teks "🪙" di dock dan shop diganti "koin" / "KOIN".
  Catatan: emoji dekoratif non-tombol masih ada (misalnya ikon
  rumah di pill Zona Aman, banner kejar-kejaran, dan judul langkah
  tutorial) — yang dihapus hanya emoji di tombol dan kartu fitur,
  sesuai permintaan.
- **Dipertahankan:** tutorial 6 langkah + `localStorage`
  `stl_tutorial_done_v1` (baris 1058), Hijab Pink v15 (ciput putih,
  gamis abu-abu gelap — BUKAN gaya hijab halus tanpa ciput yang
  pernah ditolak user), katalog 20 file, speed ×3, 4 skin penjaga +
  nama + glow + ukuran berjenjang [0.82, 1.0, 1.28, 1.65], Secret
  room tersembunyi + reveal gempa di katalog ke-15, nama room baru,
  hero row tetap dihapus, dock kanan di atas Ambil, tombol LARI
  tetap dihapus, teks mobile kecil, tombol CHARACTER, joystick
  transparan tak terlihat fullscreen, Three.js lokal, 0 jejak
  Tung Tung/sahur, dialog Tutorial Completed z-index 70.
  `catImg()` tetap di `js/game.js` baris 62.

**File yang berubah di ronde ini (v18):**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 10.835 byte | 10.698 byte | Tombol AMBIL polos di tengah (`disabled`, tanpa emoji); tombol BUKA dihapus; semua tombol dock / start / fitur tanpa emoji; kartu fitur ketiga jadi "HADIAH OTOMATIS"; hint "ambil & buka" jadi "ambil" |
| `css/style.css` | 35.912 byte | 36.503 byte | Blok v18: `#controls` ke tengah, `#btnAction` tersembunyi default + `.show` saat dekat item; aturan mati `#joy`/`#joyKnob`/`.heroRow`/`#tapDir`/`body.ui-hidden` dari export tidak disalin lagi |
| `js/game.js` | 93.215 byte | 93.123 byte | Loop hiasan gantung Zona Aman dihapus; `updateActionButton()` baru (baris 636) + dipanggil tiap frame; `btnOpen` dihapus total, `doOpenAnimation()` + auto-buka 700 ms setelah ekstraksi; tutorial langkah 6 disesuaikan; tombol & teks tanpa emoji; `catImg()` baris 62 dikembalikan |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah (hash MD5 sama) |
| `assets/` + `assets/catalog/` | tidak berubah | tidak berubah | 15 gambar HD + 20 katalog transparan 480×480 tetap utuh (md5 identik dengan v17) |
| `README.md` | 41.933 byte | 46.978 byte | Bagian v18 ini + nomor baris tutorial di tabel "Yang paling sering diubah" diperbarui (bergeser +5 baris) |

## Perubahan 2026-12-01 (v17: First-Time Player Tutorial interaktif + opening clean)

- **Tutorial interaktif 6 langkah untuk pemain baru** (`js/game.js`
  baris 1058, `var TUT_KEY='stl_tutorial_done_v1'`, `TUT_STEPS` baris
  1062, `startTutorial()` baris 1070, `updateTutorialFrame()` baris
  1117): mulai otomatis saat pemain baru menekan MULAI MAIN; panah
  kuning animasi + ring highlight berdenyut (`#tutRing`/`#tutArrow`,
  `css/style.css` baris 357) mengikuti target 3D/UI tiap langkah;
  kartu instruksi singkat + titik progres. Langkah: 1 gerak
  (seret layar / WASD, lanjut setelah bergerak >3,2 unit), 2 panah ke
  item terdekat, 3 tekan AMBIL, 4 waspada Penjaga Jahat (bukan Tung
  Tung Tung Sahur — 0 jejak itu di kode), 5 kabur ke Zona Aman, 6 tekan
  BUKA untuk reward. Langkah hanya lanjut setelah aksi dilakukan;
  kalau tertangkap / barang jatuh, tutorial mundur ke langkah item.
- **Lewati + selesai:** tombol "Lewati Tutorial ⏭" di kartu tutorial;
  selesai menampilkan "Tutorial Completed! Selamat bermain!" dan
  status disimpan di `localStorage` key `stl_tutorial_done_v1`, jadi
  tutorial tidak muncul lagi di kunjungan berikutnya. Tombol
  "🎓 PUTAR TUTORIAL" di opening (`index.html` baris 93) memutar
  ulang tutorial kapan pun.
- **Cara reset tutorial (buat ngetes lagi):** buka DevTools (F12) >
  Console, jalankan `localStorage.removeItem('stl_tutorial_done_v1')`,
  lalu refresh halaman. Atau di DevTools > Application > Local
  Storage, hapus key `stl_tutorial_done_v1`.
- **Opening clean:** paragraf panjang "Jelajahi 3 ruangan…" + grid 4
  langkah (`.steps`) + fineprint panjang dihapus dari
  `index.html`. Tersisa judul, 3 kartu fitur (KATALOG / BELI SPEED /
  BUKA HADIAH), MULAI MAIN, BELI SPEED DULU, dan PUTAR TUTORIAL.
- **Perbaikan z-index dialog selesai (ditemukan saat render live
  390px):** dialog "Tutorial Completed!" (`#tutDone`,
  `css/style.css` baris 378) z-index-nya 46 → **70**, di atas modal
  "Buka Barang Curian" (`.modal`, z-index 50). Sebelumnya dialog
  selesai tertutup modal hadiah yang terbuka bersamaan di langkah 6,
  jadi pemain tidak melihat pesan selesainya. Diverifikasi live:
  dialog 🎉 kini tampil di depan modal hadiah.
- **Dipertahankan:** Hijab Pink v15 (ciput putih, gamis abu-abu
  gelap — BUKAN gaya hijab halus tanpa ciput yang pernah ditolak
  user), katalog 20 file, speed ×3, 4 skin penjaga + nama + glow +
  ukuran berjenjang [0.82, 1.0, 1.28, 1.65], Secret room tersembunyi
  + reveal gempa di katalog ke-15, nama room baru, hero row tetap
  dihapus, dock kanan di atas Ambil, tombol LARI tetap dihapus, teks
  mobile kecil, tombol CHARACTER, joystick transparan tak terlihat
  fullscreen, Three.js lokal, 0 jejak Tung Tung/sahur. `catImg()`
  tetap di `js/game.js` baris 62.

**File yang berubah di ronde ini (v17):**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 11.074 byte | 10.835 byte | Opening clean (paragraf + steps + fineprint dihapus, tombol PUTAR TUTORIAL ditambah); overlay tutorial `#tutUI` + `#tutDone` |
| `css/style.css` | 32.186 byte | 35.912 byte | Blok tutorial v16 ditambah (panah, ring, kartu, done dialog); `#tutDone` z-index 46 → 70 supaya dialog selesai tampil di depan modal hadiah; aturan mati `#joy`/`#joyKnob`/`.heroRow`/`#tapDir`/`body.ui-hidden` dari export tidak disalin lagi |
| `js/game.js` | 87.098 byte | 93.215 byte | Blok tutorial (TUT_KEY, TUT_STEPS, start/endTutorial, updateTutorialFrame); `btnStart` memanggil tutorial untuk pemain baru, `btnTutReplay` memutar ulang; `catImg()` baris 62 dikembalikan |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah (hash MD5 sama) |
| `assets/` + `assets/catalog/` | tidak berubah | tidak berubah | 15 gambar HD + 20 katalog transparan 480×480 tetap utuh (md5 identik dengan v15) |
| `README.md` | 37.662 byte | 41.933 byte | Bagian v17 ini + baris tutorial di tabel "Yang paling sering diubah" + catatan perbaikan z-index `#tutDone` |

## Perubahan 2026-11-26 (v15: karakter perempuan Hijab Pink)

- **OUTFITS[1] sekarang "Hijab Pink"** — menggantikan "Sweater Merah"
  (`js/game.js` baris 141, `var OUTFITS=[...]`): hijab pink
  (`hairColor: 0xf2a3b8`), gamis panjang abu-abu gelap (`shirt: 0x3d3d47`,
  `longDress: true`), tanpa ransel/skateboard. Gaya lain tidak berubah:
  Koko Biru, Puffer Hitam, Koko Hijau Emas.
- **Cabang `style.hair==='hijab'` di `makeAvatar()`** (`js/game.js`
  baris 148, cabang hijab baris 190): hijab pink membungkus kepala
  (celah wajah terbuka di depan), ciput putih mengintip di dahi, kain
  jatuh di samping pipi & menutup dada, manset pink di pergelangan
  tangan, bulu mata lentik. Kaki di bawah gamis panjang memakai warna
  celana, bukan warna kulit (baris 154).
- **Bot perempuan memakai warna OUTFITS[1]** — `botDefs`
  (`js/game.js` baris 554) sekarang
  `{s:OUTFITS[1].shirt, p:OUTFITS[1].pants, st:OUTFITS[1]}` (sebelumnya
  warna merah sweater di-hardcode `0xe8342e`/`0x23242a` walau
  `st:OUTFITS[1]`). Jadi bot pertama di Safe Zone tampil berhijab pink,
  sama seperti pemain saat memilih gaya itu di tombol CHARACTER.
- **Dipertahankan:** katalog 20 file, speed ×3, 4 skin penjaga + nama +
  glow + ukuran berjenjang, Secret room tersembunyi + reveal gempa di
  katalog ke-15, nama room baru (Ruangan Pemula/Penakluk/Sang
  Legenda/Rahasia Mythic), hero row tetap dihapus, dock kanan di atas
  Ambil, tombol LARI tetap dihapus, teks mobile kecil (v11), tombol
  CHARACTER / "GANTI CHARACTER", joystick transparan tak terlihat
  fullscreen, Three.js lokal `js/three.min.js`, 0 jejak Tung Tung/sahur.
  `catImg()` tetap di `js/game.js` baris 62 dan dipakai `visualHTML()`.

**File yang berubah di ronde ini (v15):**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 11.075 byte | 11.074 byte | Split ulang; hanya 1 baris kosong yang hilang |
| `css/style.css` | 32.186 byte | 32.186 byte | Tidak berubah (CSS export = CSS folder v14 + aturan mati `#joy`/`#joyKnob`/`.heroRow`/`#tapDir`/`body.ui-hidden` yang sudah dibuang di v14 — tidak disalin lagi) |
| `js/game.js` | 85.629 byte | 87.098 byte | Split ulang; OUTFITS[1] "Hijab Pink"; cabang `hair==='hijab'` baru di `makeAvatar()`; `botDefs` pakai warna OUTFITS[1]; `catImg()` baris 62 |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah (hash MD5 sama) |
| `assets/` + `assets/catalog/` | tidak berubah | tidak berubah | 15 gambar HD + 20 katalog transparan 480×480 tetap utuh (md5 identik dengan v14 — hijab ini model 3D dari kode, bukan gambar baru) |
| `README.md` | 34.923 byte | 37.662 byte | Bagian v15 ini + nomor baris di tabel "Yang paling sering diubah" diperbarui (bergeser +18 baris setelah cabang hijab) |

## Perubahan 2026-11-26 (v14: Secret room tersembunyi + reveal gempa, ukuran penjaga berjenjang, nama room baru, joystick tak terlihat fullscreen)

- **Secret room BENAR-BENAR tersembunyi sebelum 15 katalog** — seluruh
  wujud Ruangan Rahasia Mythic (lantai, gerbang, label, portal, orb, item,
  penjaga) dibangun di grup 3D `secretGroup` yang `visible=false`; yang
  tampak hanya dinding tebing raksasa di utara Ruangan Sang Legenda
  (`secretCover`). HUD/modal Ruangan menampilkan "❓ Ruangan Misterius"
  sebelum terbuka. Di versi sebelumnya pintu Secret sudah terlihat di
  modal Ruangan — sekarang tidak lagi.
- **Reveal katalog ke-15: gempa bumi** — begitu `discoveredCount()>=15`,
  `startSecretReveal()` (`js/game.js` baris 657) jalan: bumi bergetar
  ±1,3 detik (tebing berguncang + suara gemuruh `roar` berulang), banner
  besar `#secretAlert` muncul: "⚠️ AWAS! ADA RUANGAN RAHASIA YANG
  TERBUKA! SIAP-SIAP!", lalu wujud ruangan muncul dan tebing tenggelam
  ke dalam bumi selama ±1,8 detik. Selesai (t≈3,4 detik): fanfare + toast
  "🔓 RUANGAN RAHASIA MYTHIC TERBUKA! … dijaga Ketua Para Penjaga Jahat
  yang RAKSASA!". Logika di `updateSecretReveal()` baris 663.
- **Ukuran penjaga berjenjang** — `g.scale.setScalar([0.82,1.0,1.28,1.65][room.id-1]||1)`
  di `makeMonster()` (`js/game.js` baris 206): Pemula ×0,82 (agak kecil),
  Penakluk ×1,0 (sedang), Sang Legenda ×1,28 (besar), Rahasia Mythic
  ×1,65 (raksasa).
- **Nama room baru di mana-mana** (label 3D gerbang, pill ruangan, toast,
  modal Ruangan, layar awal) — `ROOMS` baris 50: Ruangan Pemula, Ruangan
  Penakluk, Ruangan Sang Legenda, Ruangan Rahasia Mythic. Nama lama
  (Basic Room / Rare Room / Legend Room / Secret Room) sudah tidak ada
  lagi yang tampil ke pengguna — sisa kemunculan di komentar kode juga
  sudah diganti di ronde ini.
- **Tombol mata/kursor (v13) dan joystick bulat DIHAPUS TOTAL** —
  `btnHideUI`, `#joy`, `#joyKnob`, `#tapDir` (termasuk aturan CSS-nya
  dan `body.ui-hidden`) sudah tidak ada di `index.html`, `css/style.css`,
  maupun `js/game.js`. Kontrol mobile sekarang **joystick transparan
  tak terlihat di seluruh layar**: sentuh & seret di mana pun pada area
  game — titik sentuh jadi pusat joystick, seret ke atas = maju, bawah
  = mundur, kiri/kanan = geser menyamping; lepas sentuhan = berhenti.
  Mouse desktop tetap seret untuk putar kamera, WASD/panah tetap jalan.
  (`js/game.js`: blok "JOYSTICK TRANSPARAN TAK TERLIHAT DI SELURUH
  LAYAR", `joyTouchId`/`joyOX`/`joyOY`/`joyVec`.)
- **Dipertahankan:** katalog 20 file, speed ×3, 4 skin penjaga + nama +
  glow, hero row tetap dihapus, dock kanan di atas Ambil, tombol LARI
  tetap dihapus, teks mobile kecil (v11), tombol CHARACTER /
  "GANTI CHARACTER", Three.js lokal `js/three.min.js`, 0 jejak
  Tung Tung/sahur. `catImg()` ditambahkan lagi di `js/game.js` baris 62
  dan dipakai `visualHTML()`.

**File yang berubah di ronde ini (v14):**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 11.029 byte | 11.075 byte | Split ulang; `#secretAlert` baru; `btnHideUI` dan `#joy`/`#joyKnob` dihapus; hint baru (joystick tak terlihat) |
| `css/style.css` | 33.512 byte | 32.186 byte | Split ulang; aturan mati `#joy`/`#joyKnob`/`#tapDir`/`#btnHideUI`/`body.ui-hidden`/`.heroRow` dihapus (±2.709 byte); `#secretAlert` + `saShake` tetap |
| `js/game.js` | 82.148 byte | 85.629 byte | Split ulang; `secretGroup`/`secretCover` + `startSecretReveal()`/`updateSecretReveal()`; skala penjaga `[0.82,1.0,1.28,1.65]`; joystick fullscreen tak terlihat; nama room baru; `catImg()` baris 62 |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah (hash MD5 sama) |
| `assets/` + `assets/catalog/` | tidak berubah | tidak berubah | 15 gambar HD + 20 katalog transparan 480×480 tetap utuh |
| `README.md` | 30.266 byte | — | Bagian v14 ini + tabel "Yang paling sering diubah" diperbarui |

Catatan: `README.md` folder ini sempat terhapus sesaat oleh perintah
`rsync --delete` yang salah saat split ronde ini, lalu dipulihkan utuh
dari zip v13 (`steal-the-lebaran.zip`) dan dilanjutkan dengan bagian v14
ini — isi v13 ke bawah tidak berubah.

## Perubahan 2026-11-26 (v13: harga speed ×3, 4 skin penjaga, tombol sembunyi-UI + tap-to-move)

- **Harga speed turun dari ×5 jadi ×3:** `speedCost()` di `js/game.js`
  baris 92 sekarang `100*Math.pow(3,level-1)` — ladder 100 → 300 → 900 →
  2700 → 8100 → 24300 → 72900 → 218700 → 656100 → 1968300, tetap max
  Lv 10 dan +10% per level. Tidak ada lagi referensi ×5 di kode
  (sisa kemunculan "x5" di `js/game.js` hanya di dalam literal warna hex
  seperti `0x5db84c`, bukan harga).
- **Tiap penjaga punya skin sendiri + glow berbeda** (`makeMonster(room)`
  baris 203, `makeWing()` baris 260; nama + glow di `ROOMS` baris 50):
  - Basic — **"Si Penjaga Jahat"**, monster golem batu lama, sayap kelelawar
    cokelat, glow **oranye** (`0xff6a00`), ukuran ×1.00.
  - Rare — **"Penjaga Sangat Jahat"**, naga batu abu-abu (foto 1): moncong
    naga bergigi, tanduk bulan sabit raksasa, duri punggung, ekor panjang
    bersegmen berujung sabit — tanpa sayap, glow **biru cyan** (`0x00b7ff`),
    ukuran ×1.07.
  - Legend — **"Mister Penjaga Sangat Jahat"**, iblis lava (foto 2): dada
    super kekar, tanduk banteng, sepasang lengan kedua, glow **merah**
    (`0xff1e3c`), ukuran ×1.15.
  - Secret — **"Ketua Para Penjaga Jahat"**, raja iblis merah (foto 3):
    badan ramping menjulang, tanduk emas, jambul api, ekor cambuk berujung
    emas, tombak trisula api, sayap pita tipis memanjang, glow **ungu**
    (`0xb46ae0`), ukuran ×1.26 — paling besar.
  Nama penjaga tampil di label 3D di atas kepalanya, banner kejar
  ("… MENGEJARMU!"), toast saat tertangkap, dan modal Ruangan.
- **Tombol sembunyi-UI (ikon mata) + kursor hilang:** tombol `👁 btnHideUI`
  baru di `index.html` (di topbar). Sekali ketuk, semua tombol/dock/pill
  hilang dan kursor mouse ikut hilang (`body.ui-hidden … cursor:none` di
  `css/style.css` baris 362–366) — mode fokus main. Ketuk ikon mata lagi
  untuk memunculkan tombol. Joystick tetap terlihat (opacity .45) dan tetap
  bisa dipakai.
- **Joystick transparan + tap-to-move (mobile):** `#joy` di `css/style.css`
  sekarang semi-transparan (`rgba(255,253,246,.55)` + gradien putih
  transparan + `backdrop-filter: blur(4px)`). Selain joystick, karakter
  juga bisa digerakkan dengan sentuhan seperti game mobile pada umumnya:
  **tahan separuh atas layar = maju, tahan separuh bawah = mundur**
  (indikator `#tapDir` "⬆ MAJU" / "⬇ MUNDUR" muncul di tengah bawah
  selama ditahan), dan **seret menyamping = putar kamera**
  (`tapMoveDir` / `tapId` di `js/game.js` baris 818–821). Tombol LARI
  tetap tidak ada — lari cepat tetap via Shift di keyboard.
- **Katalog tetap 20 file** (`assets/catalog/`, 480×480 RGBA transparan),
  ruangan tetap Basic / Rare / Legend / Secret (Secret terbuka di 15
  katalog), hero row tetap dihapus, dock kanan di atas Ambil, teks mobile
  kecil (v11), tombol CHARACTER / "GANTI CHARACTER", Three.js lokal.
- Catatan: export artifact ronde ini tidak lagi menyertakan fungsi
  `catImg()` — fungsi itu ditambahkan lagi di `js/game.js` baris 62
  (`catImg(base, mut)` → `assets/catalog/<base>_<mutasi>.png`) dan
  dipakai `visualHTML()`, supaya titik edit katalog tetap satu tempat
  seperti ronde-ronde sebelumnya.

**File yang berubah di ronde ini (v13):**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 10.395 byte | 11.029 byte | Split ulang; tombol `btnHideUI` (ikon mata) baru di topbar + `<div id="tapDir">` baru |
| `css/style.css` | 32.129 byte | 33.512 byte | Split ulang; joystick transparan; aturan `body.ui-hidden` + `#tapDir` baru |
| `js/game.js` | 74.539 byte | 82.148 byte | Split ulang; `speedCost()` ×3; `makeMonster()` 4 skin + `makeWing()`; `btnHideUI`; tap-to-move (`tapMoveDir`); `catImg()` baris 62 ditambahkan lagi |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah (hash MD5 sama) |
| `assets/` + `assets/catalog/` | tidak berubah | tidak berubah | 15 gambar HD + 20 katalog transparan tetap utuh |
| `README.md` | 26.102 byte | — (file ini) | Bagian v13 ini; tabel "Yang paling sering diubah" diperbaiki (harga speed ×3) |

## Perubahan 2026-11-26 (v12: game disederhanakan — 20 katalog, 3 room + Secret, Penjaga Jahat)

Katalog 112 item ternyata terlalu banyak, jadi game dipangkas jadi tamat di
**20 katalog**: 15 Koleksi Utama (Ketupat, Nastar, Lentera, Kotak Hadiah,
Baju Lebaran — masing-masing mutasi Basic / Golden / Diamond) + 5 Secret
(Bulan Sabit, Ornamen Masjid, Bedug, Amplop THR, Dekorasi Idul Fitri —
semuanya mutasi Celestial). Mutasi lain (Rainbow, Neon, Galaxy) dan rarity
Common / Uncommon / Epic / Mythic dihapus. Rarity sekarang cuma 4:
**Basic (koin 10–30), Rare (50–120), Legendary (200–500), Secret (800–1500).**

- **Ruangan tinggal 4, bukan 6:** Basic Room (terbuka, mudah), Rare Room
  (butuh 2 ekstraksi berhasil), Legend Room (butuh 5 ekstraksi), dan
  **Secret Room** — pintunya baru terbuka kalau sudah membuka **15 katalog**,
  isinya 5 item spesial Secret. Modal Ruangan menampilkan keempatnya dengan
  syarat buka masing-masing.
- **Penjaga diganti total:** tidak ada lagi penjaga kayu lama — sekarang
  **Penjaga Jahat**, monster golem batu 3D bersayap sesuai foto referensi
  (`makeMonster()` + `makeWing()` di `js/game.js`), satu per ruangan, makin
  ganas di ruangan jauh. Semua teks, gambar, dan nama penjaga lama sudah
  dihapus dari semua file folder (0 jejak nama lama di `index.html`,
  `css/style.css`, `js/game.js`, dan file ini).
- **TAMAT:** begitu 20 / 20 katalog lengkap, muncul perayaan
  "🏆 TAMAT! 20 / 20 katalog lengkap — kamu resmi Master Steal the Lebaran!"
  plus fanfare dan teks "• 🏆 TAMAT!" di progress katalog.
- **Katalog diganti total:** `assets/catalog/` sekarang cuma **20 file**
  (480×480 RGBA transparan, bentuk item saja tanpa kotak) — 92 file katalog
  lama dihapus, 0 referensi kode ke file yang dihapus. Gambar katalog lewat
  `catImg(base, mut)` di `js/game.js` baris 2 →
  `assets/catalog/<base>_<mutasi>.png`.
- **Gambar HD:** `assets/` tinggal **15 file** yang memang dipakai kode —
  7 file tak terpakai dihapus (kastengel, lidah kucing, prayer, putri salju,
  kentongan, sarung, gambar penjaga lama).
- Yang tetap dipertahankan: hero row tetap dihapus dari start screen, dock
  di kanan di atas tombol Ambil, tombol LARI tetap dihapus, tipografi HP
  tetap kecil (v11), tombol CHARACTER / "GANTI CHARACTER", Three.js lokal
  `js/three.min.js`, dan 5 aturan `.heroRow` mati di `css/style.css` ikut
  dibuang di ronde ini.
- Catatan jujur: kata "ditunggu" di deskripsi Amplop THR ("yang paling
  ditunggu anak-anak") adalah bahasa Indonesia biasa, bukan nama penjaga lama.

**File yang berubah di ronde ini (v12):**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 10.295 byte | 10.395 byte | Split ulang dari artifact sederhana |
| `css/style.css` | 32.253 byte | 32.129 byte | Split ulang + 5 aturan `.heroRow` mati dihapus |
| `js/game.js` | 76.196 byte | 74.539 byte | Split ulang; `makeMonster()` + `makeWing()`; `catImg()` baris 2 |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah |
| `assets/` | 22 gambar HD | 15 gambar HD | 7 file tak terpakai dihapus |
| `assets/catalog/` | 112 file | 20 file | 92 file lama dihapus; hanya 20 baru |
| `README.md` | 23.742 byte | — (file ini) | Bagian v12 ini; bagian katalog ditulis ulang |

## Perubahan 2026-11-25 (v10: Penjaga Kayu (versi lama) dirombak mengikuti foto referensi)

Penjaga Penjaga Kayu (versi lama) dibuat ulang total di 3D (`fungsi penjaga versi lama` baru di
`js/game.js`) supaya bentuknya persis seperti foto referensi: **satu batang
kayu utuh** (silinder + cap bola pipih di atas sebagai rim bulat), wajah di
paruh atas batang — alis tebal melengkung (torus), mata besar berlapis
(sclera putih, iris cokelat, pupil hitam, highlight mengkilap), hidung
panjang menonjol, dan grin lebar. Lengan dan kaki kurus dengan pivot di bahu
/ pinggul supaya animasi jalan mengayun; kaki telanjang dengan **5 jari kaki**
(jempol lebih besar); tangan kiri terbuka dengan jari-jari, tangan kanan
memegang **bat kayu panjang** (gagang tipis, barrel tebal dekat tanah).
Pita warna ruangan tetap ada, tapi posisinya **di bawah batang** (cincin
`room.accent` di y 1.46), bukan di wajah.

- `assets/gambar-penjaga-lama` diganti dengan gambar referensi baru (512×512, RGB —
  dipakai di banner kejar-kejaran di dalam bingkai bulat, jadi tanpa alpha
  tidak masalah). Gambar HD lain dan katalog 112 PNG transparan **tidak
  berubah** (dicek hash: 112/112 file katalog identik dengan v9).
- Perubahan v6–v9 tetap dipertahankan: hero row tetap dihapus dari start
  screen, dock di sisi kanan di atas tombol Ambil, tombol LARI tetap dihapus,
  tipografi HP tetap kecil, player Bondee + tombol 👗 OUTFIT, Three.js lokal
  `js/three.min.js`, dan katalog lewat `catImg()` →
  `assets/catalog/<base>_<mutasi>.png`.

**File yang berubah di ronde ini:**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 10.294 byte | 10.293 byte | Split ulang dari artifact terbaru (isi sama, hero row tetap tidak ada) |
| `css/style.css` | 27.143 byte | 27.142 byte | Split ulang dari artifact terbaru (isi sama) |
| `js/game.js` | 72.774 byte | 76.226 byte | `fungsi penjaga versi lama` baru total + pita `room.accent` di bawah batang |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah (hash MD5 sama) |
| `assets/gambar-penjaga-lama` | gambar lama | gambar referensi baru 512×512 | Penjaga Kayu sesuai foto referensi |
| `assets/` lain + `assets/catalog/` | tidak berubah | tidak berubah | 20 gambar HD lain + 112 katalog transparan tetap utuh |
| `README.md` | 19.040 byte | — (file ini, bertambah bagian ini) | Catatan perubahan v10 |

## Perubahan 2026-11-25 (v9: hero row di start screen dihapus)

Di bagian panduan awal (layar start, kartu "STEAL THE LEBARAN"), barisan
kotak gambar di atas judul — 5 gambar (lentera, ketupat, Penjaga Kayu, kado,
nastar) — sudah **dihapus total**. Judul sekarang langsung jadi hal pertama
yang terlihat di kartu start, tanpa barisan gambar di atasnya.

- Dihapus dari `index.html`: `<div class="heroRow">` beserta 5 `<img class="hd-hero">`
  di dalamnya (dulu baris 84–90). File gambarnya (`hd-lantern.png`,
  `hd-ketupat.png`, `gambar-penjaga-lama`, `hd-gift.png`, `hd-nastar.png`) **tetap ada**
  di `assets/` karena masih dipakai di tempat lain (banner kejar-kejaran,
  katalog, modal buka hadiah, dll.).
- Aturan CSS yang sudah tidak terpakai ikut dibersihkan dari `css/style.css`:
  `.heroRow`, `.heroRow .asset-img`, `.heroRow .hero-tung`, dan `.hd-hero`
  (termasuk di dalam blok `@media` HP). Tidak ada aturan lain yang berubah.
- `js/game.js` tidak berubah sama sekali di ronde ini (logika game identik
  dengan v8 — dicek dengan diff, 0 baris berbeda di luar path gambar).
- Perubahan v6/v7/v8 tetap dipertahankan: dock di sisi kanan di atas tombol
  Ambil, tombol LARI tetap dihapus, tipografi HP tetap kecil, player Bondee
  + tombol 👗 OUTFIT, Three.js lokal `js/three.min.js`, dan katalog 112 PNG
  transparan 480×480 di `assets/catalog/`.

**File yang berubah di ronde ini:**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 10.657 byte | 10.294 byte | Hero row (5 gambar) di atas judul start screen dihapus |
| `css/style.css` | 27.684 byte | 27.143 byte | Aturan `.heroRow` / `.hd-hero` yang sudah mati dihapus |
| `js/game.js` | 72.774 byte | 72.774 byte | Tidak berubah (hanya path katalog di `visualHTML()` kini lewat `catImg()`) |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah (hash MD5 sama) |
| `assets/` + `assets/catalog/` | tidak berubah | tidak berubah | 21 gambar HD + 112 gambar katalog transparan tetap utuh |
| `README.md` | 16.947 byte | — (file ini, bertambah bagian ini) | Catatan perubahan v9 |

## Perubahan 2026-11-25 (v8: katalog PNG transparan — semua aset diganti baru)

Semua aset katalog lama yang berbentuk kotak (background hijau/kotak di dalam
gambar, serpihan ikon tetangga di tepi) sudah **dihapus dan diganti total**
dengan 112 PNG transparan baru gaya clay 3D yang sama seperti gambar referensi
piring ayam (soft clay, warna lembut, bayangan halus). Setiap item bentuknya
sesuai isinya: kado = kotak kado 3D, nastar = tumpukan nastar 3D, baju = baju
koko 3D, dst. — bukan lagi gambar generik di dalam kotak.

- **Katalog baru: 112 file (16 base × 7 mutasi), 480×480 px, RGBA.**
  Base: ketupat, lantern, crescent, mosque, bedug, kentongan, nastar,
  kastengel, putrisalju, lidahkucing, giftbox, thr, baju, sarong, prayer,
  decor. Mutasi tiap base: Basic, Golden, Diamond, Rainbow, Neon, Galaxy,
  Celestial — mutasi mengikuti bentuk base-nya (mis. nastar Golden = nastar
  emas berkilau, ketupat Rainbow = ketupat pelangi). Jumlah katalog tetap
  **112, bukan 122** — tidak ada item baru yang ditambahkan.
- **Transparansi terverifikasi:** 112/112 file PNG valid, ukuran 480×480,
  mode RGBA, semua sudut alpha 0, dan 0% piksel tepi yang opaque — jadi di
  modal Buka Barang Curian, katalog, detail, dan carry bar yang tampil hanya
  bentuk itemnya saja, tanpa kotak/background. Catatan jujur: piksel isi
  gambar memakai alpha ~192 (75%), bukan 255 — tampilannya tetap solid di
  atas kartu, hanya sedikit lebih lembut/tembus pandang.
- **Gambar HD di `assets/` juga diganti semua (21 file):** nama baru
  `hd-*.png` mengikuti kode artifact (hd-ketupat, hd-lantern, hd-crescent,
  hd-mosque, hd-bedug, hd-kentongan, hd-nastar, hd-kastengel,
  hd-putrisalju, hd-lidahkucing, hd-gift, hd-thr, hd-baju, hd-sarung,
  hd-prayer, hd-decor, hd-chest, hd-crown, hd-speed, hd-portal, gambar-penjaga-lama).
  16 di antaranya transparan 480×480 RGBA; 5 ikon UI (hd-chest, hd-crown,
  hd-portal, hd-speed, gambar-penjaga-lama) adalah JPG-style RGB tanpa alpha, tapi
  semuanya tampil di dalam bingkai/bulat berk background (`.hd-ic`,
  `#chaseBanner img`), jadi tidak ada kotak yang kelihatan. 9 nama lama
  yang tidak lagi direferensikan sudah dihapus: hd-bulansabit, hd-giftbox,
  hd-lentera, hd-mahkota, hd-masjid, hd-peti, hd-petir, hd-sarong,
  gambar-penjaga-lama. Serpihan ikon tetangga di tepi (dulu paling parah di
  hd-masjid) sudah tidak ada di gambar baru — dicek visual di sampel
  mosque, giftbox, nastar, ketupat, dan baju.
- **Kode katalog:** path gambar sekarang lewat satu fungsi
  `catImg(base, mut)` di `js/game.js` (baris 70) →
  `assets/catalog/<base>_<mutasi>.png`, dipakai `visualHTML()` untuk
  katalog, detail, modal Buka Barang Curian, dan carry bar
  (`thumbHTML()` memakai `base.img` untuk gambar HD).
- Perubahan v6/v7 tetap dipertahankan: dock di sisi kanan di atas tombol
  Ambil, tombol LARI tetap dihapus, tipografi HP tetap kecil, player
  Bondee + tombol 👗 OUTFIT, Three.js lokal `js/three.min.js`.

**File yang berubah di ronde ini:**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 10.465 byte | 10.657 byte | Split ulang dari source artifact terbaru (font loader + link css/js) |
| `css/style.css` | 28.224 byte | 27.684 byte | Split ulang; komentar v8: gambar katalog shape-only transparan |
| `js/game.js` | 73.041 byte | 72.774 byte | Split ulang dari artifact terbaru + fungsi `catImg()` |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah (hash MD5 sama) |
| `assets/catalog/` | 112 file lama (320×320, boxy) | 112 file baru (480×480, RGBA transparan) | Semua diganti, 0 file lama tersisa |
| `assets/` HD | 21 file nama lama | 21 file nama baru | Semua diganti; 9 nama lama dihapus |
| `README.md` | 13.216 byte | 16.947 byte | Bagian v8 ini |

## Perubahan 2026-11-25 (v7: high-render — player Bondee, Penjaga Kayu baru, UI soft-3D)

Diambil dari export artifact terbaru. Gameplay, ruangan, harga speed, dan ekonomi
tidak diubah; yang berubah adalah tampilan dan model 3D-nya:

- **Player baru gaya Bondee (chibi clay):** kepala bulat besar, proporsi lembut,
  mata berkilau + pipi merona, 4 outfit yang bisa diganti lewat tombol **👗 OUTFIT**
  baru di dock kanan: Koko Biru, Sweater Merah (tas ransel), Puffer Hitam
  (topi + skateboard), Koko Hijau Emas. Bot rival juga memakai 2 outfit ini.
  Kode: `OUTFITS` di `js/game.js` baris 154, `setOutfit()` baris 692.
- **Penjaga Kayu (versi lama) dibuat ulang:** tekstur kayu procedural (`woodTexture()`),
  badan + kubah, mata besar dengan highlight, hidung, alis, dan tangan yang
  memegang pemukul. Kode: `js/game.js` baris 219 (`fungsi penjaga versi lama`).
- **Model item 3D di taman diperbaiki:** ketupat (pita diagonal), masjid
  (menara + pintu), bedug (cincin), kentongan (tekstur kayu + penyangga),
  nastar (piring emas + permata), kastengel (tumpukan 3 + piring), putri salju
  (bulan sabit), lidah kucing (kapsul), amplop THR (koin emas), baju (kancing
  + kerah), sarung (pita emas), mukena (wajah + renda), dekorasi (bulan sabit
  + lampu). Kode: `makeItemMesh()` di `js/game.js`.
- **Mutasi jadi transformasi 3D, bukan sekadar warna:** `applyMutation()`
  (`js/game.js` baris 286) sekarang menambah geometri aura — Golden (percikan
  emas), Diamond (kristal es), Rainbow (cincin pelangi beranimasi), Neon
  (cincin neon menyala), Galaxy (bintang-bintang), Celestial (halo emas).
  Aura ini juga muncul di etalase markas, karena etalase memakai
  `makeItemMesh()` + `applyMutation()` yang sama.
- **Langit & pencahayaan lebih halus:** awan low-poly yang bergerak pelan,
  matahari bersinar (`sunGlow`), bayangan lembut `PCFSoftShadowMap`, dan
  pixel ratio sampai 2 di layar HP.
- **UI soft-3D glossy:** blok baru `/* ===== v7: HIGH-RENDER 3D UI ===== */`
  di `css/style.css` baris 229 — panel/kartu/tombol dengan bayangan lembut,
  dan aura mutasi di kartu katalog, detail, dan modal buka hadiah
  (`.mut-golden`, `.mut-diamond`, `.mut-rainbow`, dst.).
- **Three.js sekarang lokal, bukan CDN:** bundle Three.js (r186, 865.452 byte)
  yang tadinya di-inline di export disimpan sebagai `js/three.min.js` dan
  dimuat dari `index.html`. Game tidak lagi butuh internet untuk Three.js
  (font Google masih butuh internet, tapi ada font cadangan).
- **Gambar HD baru:** 19 dari 21 gambar di `assets/` diganti dengan render
  baru dari export ini (2 tidak berubah karena byte-nya identik: petir,
  portal). Jujur: gambar-gambar baru ini adalah crop dari icon-sheet, jadi
  di beberapa gambar masih terlihat serpihan ikon tetangga di tepi — paling
  jelas di `hd-masjid.png` (serpihan di semua tepi) dan `gambar-penjaga-lama`
  (serpihan menara di tepi kanan). Ini cacat bawaan gambar dari artifact,
  bukan dari split folder ini; kalau mau dibersihkan, kabari saja.
- Perubahan v6 tetap dipertahankan: dock di sisi kanan di atas tombol Ambil,
  tombol LARI tetap dihapus, tipografi HP tetap kecil.

**File yang berubah di ronde ini:**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 10.025 byte | 10.465 byte | Tombol dock 👗 OUTFIT baru; Three.js dimuat dari `js/three.min.js` (bukan CDN) |
| `css/style.css` | 20.034 byte | 28.224 byte | Blok baru v7 high-render UI (baris 229): soft shadows, glossy, aura mutasi `.mut-*` |
| `js/game.js` | 60.480 byte | 73.041 byte | Player Bondee + `OUTFITS`/`setOutfit()`; `fungsi penjaga versi lama` baru; model item diperbaiki; `applyMutation()` tambah aura 3D + `rainbowFx`; awan + `sunGlow`; `PCFSoftShadowMap` |
| `js/three.min.js` | — (baru) | 865.452 byte | Bundle Three.js r186 dari export, diekstrak utuh |
| `assets/` (21 gambar HD) | render lama | render baru | 19 gambar diganti dengan render baru dari export; `hd-petir.png` dan `hd-portal.png` byte-identik, tidak berubah |
| `assets/catalog/` | tidak berubah | tidak berubah | 112 gambar katalog (16×7) tetap utuh; `catImg()` di `js/game.js` baris 72 tetap dipakai untuk katalog, detail, modal buka hadiah, dan carry bar |
| `README.md` | 8.669 byte | — (file ini, bertambah bagian ini) | Catatan perubahan v7 + nomor baris baru |

Catatan: nomor baris di tabel "Yang paling sering diubah" di bawah sudah
diperbarui dan dicek ulang setelah ronde v7 ini.

## Perubahan 2026-11-25 (v6: dock ke kanan, tombol LARI dihapus, tipografi HP dikecilkan)

Diambil dari export artifact terbaru — hanya perubahan UI, gameplay tidak diubah:

- **Dock/navbar (Katalog, Beli Speed, Ruangan, Markas) pindah ke sisi kanan** layar,
  di atas tombol Ambil. Sebelumnya dock ada di tengah bawah dan menutupi pandangan
  di HP. Tombol dock juga berubah dari susunan kolom (ikon di atas, teks di bawah)
  menjadi baris (ikon di kiri, teks di kanan) supaya lebih ramping.
- **Tombol 💨 LARI dihapus total** — dari `index.html`, `css/style.css`, dan
  listener-nya di `js/game.js`. Lari cepat tetap bisa pakai tombol **Shift** di
  keyboard (variabel `sprinting` di `js/game.js` memang sengaja dipertahankan
  untuk itu, bukan tombol LARI).
- **Tipografi HP diperkecil** — blok baru `/* ===== v6: mobile typography
  scale-down (HP) ===== */` di akhir `css/style.css` (`@media(max-width:560px)`):
  judul, teks, kartu katalog, sheet/modal, toast, dan banner dikejar semuanya
  dikecilkan supaya muat di layar HP. `#carryBar` juga digeser lebih ke bawah
  (dari 226px jadi 120px dari bawah) karena dock sudah tidak di tengah lagi.
- Teks petunjuk ikut disesuaikan: "tombolnya ada di tengah bawah 👇" jadi
  "tombolnya ada di sisi kanan 👉" (alert speed + teks upgrade di `js/game.js`).

**File yang berubah di ronde ini:**

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 10.083 byte | 10.025 byte | Tombol LARI dihapus; 2 teks "tengah bawah" jadi "sisi kanan" |
| `css/style.css` | 18.286 byte | 20.034 byte | Aturan `#btnSprint` dihapus; dock pindah ke kanan (kolom, di atas tombol Ambil); blok baru v6 tipografi HP |
| `js/game.js` | 60.605 byte | 60.480 byte | Listener `btnSprint` dihapus; teks upgrade "dock tengah bawah" jadi "sisi kanan layar" |
| `README.md` | 6.349 byte | — (file ini, bertambah bagian ini) | Catatan perubahan v6 |
| `assets/` + `assets/catalog/` | tidak berubah | tidak berubah | 21 gambar HD + 112 gambar katalog (16×7) tetap dipakai; `catImg()` di `js/game.js` baris 72 tidak disentuh |

Catatan: nomor baris di tabel "Yang paling sering diubah" di bawah tidak bergeser
oleh ronde ini — satu-satunya baris yang dihapus di `js/game.js` adalah baris 613
(listener `btnSprint`), di bawah semua baris yang dirujuk tabel itu.

## Cara buka

**Paling gampang (disarankan) — Live Server di VS Code:**
1. Buka folder `steal-the-lebaran` ini di VS Code (`File → Open Folder`).
2. Klik kanan `index.html` → **Open with Live Server** (butuh ekstensi Live Server).
3. Game terbuka di browser.

**Cara lain:** double-click `index.html` — bisa langsung jalan, tapi butuh internet
karena font dimuat dari Google Fonts (lihat catatan di bawah). Three.js sudah lokal di `js/three.min.js`.

## Struktur folder

```
steal-the-lebaran/
├── index.html        # kerangka halaman + HUD + semua modal/popup
├── css/
│   └── style.css     # semua tampilan (warna, tombol, dock, modal)
├── js/
│   ├── three.min.js  # bundle Three.js r186 (lokal, dari export)
│   ├── game.js       # aturan main, UI, kontrol, kamera, AI penjaga
│   └── visual/       # tampilan 3D saja, tanpa aturan main
│       ├── kit.js           # material, bentuk dasar, warna
│       ├── characters.js    # 6 character pemain + animasinya
│       ├── guardians.js     # 4 penjaga + animasinya
│       ├── collectibles.js  # 10 barang × mutasi
│       ├── world.js         # Zona Aman, 4 ruangan, gerbang, langit, cahaya
│       ├── fx.js            # partikel, ikon 3D, pratinjau di jendela
│       ├── opening.js       # animasi buka hadiah + sinar yang mengitari barang
│       └── papan.js         # gambar papan, kertas, kain, tombol (SVG)
├── assets/           # 15 gambar HD (.png) + assets/catalog/ (20 gambar katalog)
└── README.md         # file ini
```

## Yang paling sering diubah

| Mau ubah apa | Cari di (Ctrl+F) |
|---|---|
| Daftar ruangan, syarat buka, peluang rarity, kecepatan penjaga | `js/game.js`: `var ROOMS` |
| Daftar barang (nama, deskripsi) | `js/game.js`: `var BASES` |
| Hadiah koin per rarity | `js/game.js`: `var COIN_RANGES` |
| Harga, level maksimal, dan kenaikan speed | `js/game.js`: `speedCost`, `MAX_SPEED_LEVEL`, `speedMult` |
| Harga jimat dan etalase | `js/game.js`: `var UPGS` |
| Progres tersimpan | `js/game.js`: `saveProgress`, `loadProgress`, `doResetProgress` |
| Tutorial 6 langkah | `js/game.js`: `TUT_STEPS`, `updateTutorialFrame` |
| Gerak pemain dan tabrakan | `js/game.js`: `updatePlayer` |
| Kamera (jarak, tinggi, layar awal) | `js/game.js`: `updateCamera` |
| AI penjaga | `js/game.js`: `updateGuardian` |
| Tertangkap / barang diamankan / hadiah | `js/game.js`: `onCaught`, `onExtracted`, `doOpenAnimation` |
| Pembukaan ruangan rahasia | `js/game.js`: `startSecretReveal`, `updateSecretReveal` |
| Layar tamat dan main lagi | `js/game.js`: `showWinDone`, `resetRun` |
| Warna, langit, dan cahaya tiap ruangan | `js/visual/world.js`: `THEMES` |
| Dekorasi tiap ruangan | `js/visual/world.js`: `buildSafe`, `buildR1` … `buildR4` |
| Baju dan nama character | `js/visual/characters.js`: `OUTFITS` |
| Bentuk penjaga | `js/visual/guardians.js`: `makeGuardian` |
| Bentuk barang | `js/visual/collectibles.js` (satu fungsi per barang) |
| Ikon tombol | `js/visual/fx.js`: `IC` |
| Animasi buka hadiah | `js/visual/opening.js`: `O.start`, `O.reveal`, `tick` |
| Bentuk dan warna papan, kain, tombol | `js/visual/papan.js`: `C` (warna), `papan`, `kain`, `tombol` |
| Warna teks, font, dan ukuran UI | `css/style.css`: `:root` |

## Catatan penting

- **Three.js lokal (sejak v7).** `index.html` memuat `js/three.min.js`
  (bundle r186, 865.452 byte, diekstrak utuh dari export artifact). Tidak perlu
  internet untuk Three.js. Sebelum v7 folder ini memakai CDN 0.152.2 — itu
  sudah tidak berlaku lagi.
- **Font** Titan One & Poppins juga dimuat dari Google Fonts; tanpa internet game
  tetap jalan dengan font cadangan sistem.
- **Aset gambar:** ada 15 gambar di `assets/` (dipakai semua oleh kode)
  dan 20 gambar katalog di `assets/catalog/` (480×480 RGBA transparan).
  Sejak v12 tidak ada lagi gambar penjaga lama atau file katalog tak terpakai
  di folder ini.

## Aset Katalog (20 item)

Katalog berisi **20 gambar** di `assets/catalog/`, masing-masing 480×480 px
RGBA transparan (bentuk item saja, tanpa kotak/background), nama file
`<barang>_<mutasi>.png` (contoh: `ketupat_golden.png`,
`nastar_diamond.png`, `crescent_celestial.png`).

**15 Koleksi Utama (mutasi Basic / Golden / Diamond):** Ketupat, Nastar,
Lentera Ramadan, Kotak Hadiah Idul Fitri, Baju Lebaran.

**5 Secret (mutasi Celestial saja):** Bulan Sabit, Ornamen Masjid, Bedug,
Amplop THR, Dekorasi Idul Fitri. Kelimanya cuma muncul di Secret Room, yang
pintunya baru terbuka setelah 15 katalog dibuka.

**4 mutasi:** Basic (versi asli), Golden (emas mengilap), Diamond (kristal
berkilau), Celestial (putih-emas terang + halo). Rarity: Basic (koin 10–30),
Rare (50–120), Legendary (200–500), Secret (800–1500).

**Cara ganti satu gambar:** timpa file-nya di `assets/catalog/` dengan nama
yang sama (mis. ganti `ketupat_golden.png`). Kode mengambil gambar lewat
`catImg(base, mut)` di `js/game.js` baris 2 — katalog, detail koleksi, modal
buka hadiah, dan carry bar semuanya memakai gambar ini. Objek 3D di taman
tetap memakai model Three.js seperti semula, jadi gameplay tidak berubah.
Begitu 20 / 20 katalog lengkap dan hadiah terakhir ditekan KOLEKSI, muncul
dialog GAME SELESAI — TAMAT! berisi ringkasan putaran; tombol MAIN LAGI DARI
AWAL mengulang game dari nol (lihat bagian v20 di atas).

- **Progres tidak tersimpan permanen.** Koin, koleksi, dan level speed hanya
  berlaku selama halaman terbuka; reload akan mengulang dari nol. Itu perilaku
  versi aslinya, bukan karena split file ini.

---

## Perubahan 2026-11-26 (v11 — UI mobile diperkecil + tombol OUTFIT jadi CHARACTER)

Dari screenshot HP pengguna (26 Nov): semua tombol dan font di mobile terlalu
besar, dan shadow hitam di bawah tombol terlalu tebal.

- **Tombol & font mobile diperkecil** — blok CSS v11 baru di `css/style.css`
  (di akhir file, menimpa v5/v6): `@media(max-width:560px)` + landscape
  `@media(orientation:landscape) and (max-height:540px)`. Pill HUD, dock,
  joystick, tombol AMBIL, toast, banner, modal, kartu katalog, dan semua font
  diperkecil (mis. dock label 10.5px, sub-label 8px, joystick 84px,
  tombol AMBIL 68px).
- **Shadow hitam di bawah tombol ditipiskan** — dari `0 4px 0 rgba(43,33,24,.88)`
  jadi `0 2px 0 rgba(43,33,24,.45)` di v11 (portrait dan landscape).
- **Tombol OUTFIT jadi CHARACTER** — `index.html`: tombol dock sekarang
  `<b>🧒 CHARACTER</b><small id="dockOutfitSub">GANTI CHARACTER</small>`,
  ikonnya `assets/hd-character.png` (480×480 RGBA transparan, baru).
  `setOutfit()` di `js/game.js` TIDAK menimpa sub-label itu lagi, jadi
  tulisannya tetap "GANTI CHARACTER" setelah ganti gaya. Toast ganti gaya
  juga sudah "Character baru ... Ketuk CHARACTER lagi ...".
- Aturan CSS `.heroRow` yang sudah mati (div-nya dihapus di v9) ikut dibuang
  dari `css/style.css` di ronde ini.

### File yang berubah di ronde ini (v11)

| File | Sebelum | Sesudah | Yang berubah |
|---|---|---|---|
| `index.html` | 10.293 byte | 10.295 byte | Tombol dock: OUTFIT/Koko Biru/hd-baju.png → CHARACTER/GANTI CHARACTER/hd-character.png |
| `css/style.css` | 27.142 byte | 32.253 byte | Blok v11 mobile compact + hapus aturan `.heroRow` mati |
| `js/game.js` | 76.226 byte | 76.196 byte | Split ulang dari artifact; `setOutfit()` tidak lagi menimpa `dockOutfitSub`; `catImg()` tetap dipakai `visualHTML()` |
| `js/three.min.js` | 865.452 byte | 865.452 byte | Tidak berubah |
| `assets/hd-character.png` | — (baru) | 163.611 byte | Ikon character baru, 480×480 RGBA transparan |
| `assets/` lain + `assets/catalog/` | tidak berubah | tidak berubah | 21 gambar HD lain + 112 katalog transparan 480×480 tetap utuh |
| `README.md` | 21.368 byte | — | Bagian v11 ini |

Catatan: nama variabel/kode `OUTFITS`/`btnOutfit` di `js/game.js` tetap
dipakai (itu nama kode, bukan label yang tampil). Label yang tampil di
layar sudah "CHARACTER" / "GANTI CHARACTER".
