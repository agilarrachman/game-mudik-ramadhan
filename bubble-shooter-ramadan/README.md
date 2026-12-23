# Bubble Shooter Ramadan

Game bubble shooter bertema Ramadan: bidik, pantulkan, dan ledakkan bubble
sewarna. Habiskan semua baris sebelum bubble menyentuh garis bahaya untuk
menang dan meraih bonus koin. Koin dipakai membeli dua extras: **Api** dan
**Bom**. Menang sekali, permainan berikutnya makin sulit (baris bertambah,
bonus membesar); kalah, kesulitan yang sama diulang.

Paket ini adalah salinan persis versi live saat diekspor: menu pembuka
landscape ringkas (desktop dua kolom, mobile lebar-pendek), bubble glossy
pure bulat, extras Api & Bom dengan pratinjau lingkaran ledakan Bom, dan
jiggle fisika Matter.js.

## Cara menjalankan

Tidak ada build step dan tidak ada dependensi yang perlu diinstal.

- **Paling gampang:** buka folder ini di VS Code, klik kanan `index.html`,
  lalu **Open with Live Server** (ekstensi Live Server).
- Atau buka `index.html` langsung di browser (klik dua kali). Semua path
  relatif, jadi tetap jalan dari `file://`.
- Atau server lokal apa pun, misalnya `python3 -m http.server` di folder ini,
  lalu buka `http://localhost:8000`.

Satu-satunya dependensi online adalah font Google (Fredoka + Nunito) di
`index.html`. Kalau offline, game tetap jalan dengan font fallback sistem.
Library Matter.js sudah disertakan sebagai file lokal (`js/matter.min.js`),
bukan CDN. Progres (koin, skor terbaik, tingkat kesulitan, suara/musik)
disimpan di `localStorage` browser dengan kunci berawalan `bsr_`.

## Struktur folder

```
bubble-shooter-ramadan/
├── index.html          Struktur halaman: HUD, menu, popup, toko, tombol Api/Bom
├── css/
│   └── style.css       Semua styling UI (panel menu landscape, HUD, popup, toko)
├── js/
│   ├── game.js         Seluruh logika game (grid, tembakan, skor, koin, jiggle, suara)
│   └── matter.min.js   Matter.js 0.19.0 (fisika jiggle bubble, file lokal)
├── assets/             Semua gambar sebagai file terpisah (PNG transparan)
└── README.md           File ini
```

### Isi `assets/`

- `boy-happy.png`, `boy-wave.png`, `boy-neutral.png`, `boy-run.png` — anak
  berpeci putih empat pose (menu, jeda, kalah, menang).
- `ketupat.png`, `book.png`, `chicken.png`, `sheep.png` — dekorasi sudut menu.
- `bedug.png`, `mosque.png` — dekorasi popup kalah.
- `blob-mosque.png`, `blob-ketupat.png`, `blob-bedug.png`, `blob-book.png` —
  ikon blob untuk tips menu dan kartu toko.
- `bubble-side-bedug.png` (ikon Api), `bubble-side-ketupat.png` (ikon Bom),
  `bubble-gold.png` (ikon koin) — dipakai di tombol extras, HUD, dan toko.
- `icon.webp` — ikon tab browser.
- Cadangan dari asset sheet yang saat ini **tidak** dipakai langsung oleh kode
  (disertakan supaya lengkap): `bubble-red/blue/green/yellow/purple/orange/
  cream.png`, `bubble-side-book.png`, `bubble-side-mosque.png`,
  `head-boy.png`, `head-chicken.png`, `head-sheep.png`, `bush.png`,
  `lantern.png`. Bubble normal digambar langsung di canvas (lingkaran glossy),
  sedangkan semak dan lentera digambar sebagai vektor di `js/game.js`
  (`drawBush`, `drawLantern`) supaya tetap tajam di semua ukuran layar.

Mengganti gambar cukup dengan menimpa file PNG-nya (nama sama, latar
transparan). Menambah gambar baru: taruh di `assets/`, lalu rujuk dengan path
relatif `assets/nama-file.png` dari `index.html` atau `js/game.js`.

## Titik edit utama

Semua di `js/game.js` kecuali disebutkan lain. Cari nama fungsinya dengan
Ctrl+F di VS Code.

### Jumlah baris & kesulitan

- `totalRowsFor(loop)` — total baris per permainan: mulai 15, naik 1 tiap
  kemenangan, maksimum 24. Ubah angka `15`/`24` untuk permainan lebih
  pendek/panjang.
- `INITIAL_ROWS` — baris yang sudah terpasang saat mulai (5).
- `shotsPerRow()` — baris baru turun tiap 7 → 6 → 5 tembakan (makin akhir
  makin cepat), dikurangi 1 tiap tingkat kemenangan, minimum 4.
- `startColorsFor(loop)` dan `activeColorCount()` — jumlah warna aktif:
  mulai 4 warna, naik jadi 5 lalu 6 di fase akhir; setelah menang sekali
  mulai dari 5.
- `winBonusFor(loop)` — bonus koin menang: 100, naik 25 tiap kemenangan.

### Harga Api/Bom dan koin

- Array `POWERS` di bagian atas `js/game.js` — harga Api (`price:60`) dan
  Bom (`price:40`), label, ikon, dan teks deskripsi toko.
- `inventory={fire:1,bomb:1}` di `resetGame()` — stok awal tiap permainan.
- Koin awal pemain baru: cari `bsr_coins` (60 koin).
- Koin yang didapat: `addCoins(...)` — +2 per bubble meletus (plus bonus
  combo), +4 per bubble yang jatuh lepas, +30 papan bersih, +25 tiap
  milestone skor 1000 (sekalian restock Api/Bom bergantian, lihat
  `addScore`), +1 per bubble yang dihancurkan Api/Bom.

### Warna bubble

- Array `COLORS` di bagian atas `js/game.js` — 6 warna (merah, biru, hijau,
  kuning, ungu, oranye), masing-masing `main`/`light`/`dark`. Bubble normal
  polos glossy tanpa ornamen; gradasi dan highlight-nya dibuat dari tiga
  warna ini di `buildSprites()`.

### Ukuran bubble

- `BUBBLE_FILL=0.95` — diameter lingkaran yang digambar sebagai fraksi
  diameter sel grid. Di bawah 1 supaya bubble tetangga tidak menutupi sisi
  bubble di atasnya (itu yang dulu bikin bubble terlihat ke-crop). Jangan
  dinaikkan melewati 1 kalau tidak mau sisi rata lagi.
- `BUBBLE_SPRITE_PAD=1.34` — padding transparan sprite supaya outline dan
  highlight tidak pernah terpotong tepi gambar.
- Ukuran selnya sendiri responsif: di `resize()`, `COLS` 10–12 kolom
  mengikuti lebar stage dan `R` (jari-jari sel) dihitung dari lebar itu.
  Stage-nya potret 9:16 di tengah layar lebar, full-screen di HP.

### Kekuatan Bom (dan Api)

- `BOMB_BLAST=2.3` — jari-jari lingkaran ledakan sebagai kelipatan jari-jari
  bubble. Nilai ini menghancurkan 5–7 bubble dalam lingkaran (bubble lepas
  di atasnya ikut jatuh, total bisa 5–10). Naikkan untuk ledakan lebih besar;
  pratinjau lingkaran saat membidik dan lencana jumlahnya mengikuti otomatis.
- Api membakar semua bubble di jalur tembakan sampai ke atas; logikanya di
  `stepProjectile()` (cabang `p.special==='fire'`).

### Jiggle

- Fisika visual Matter.js: tiap bubble grid diikat pegas lunak ke selnya
  (grid tetap yang menentukan logika permainan). Kekakuan pegas:
  `stiffness:0.015` di `createJiggleEntry()`; redaman udara
  `frictionAir:0.028`.
- Kekuatan gelombang saat bubble mendarat/meletus: `triggerJiggle()` —
  `squash` 0.3 untuk bubble terdekat, jangkauan `R*4.8`.
- Kalau Matter.js gagal dimuat, ada simulasi pegas bawaan sebagai cadangan,
  jadi game tetap jalan. Pengguna `prefers-reduced-motion` otomatis dapat
  jiggle lebih halus (`JIG.motion`).

### Teks menu & tampilan

- Teks menu pembuka ada di `index.html` pada `#homeOverlay` (judul, tombol
  MAIN, tiga tips). Baris tujuannya (`#homeDesc`) ditulis ulang oleh
  `refreshHomeText()` di `js/game.js` supaya angka baris dan bonus selalu mengikuti
  progres — ubah teksnya di sana.
- Ukuran dan warna panel menu landscape, HUD, popup, dan toko: `css/style.css`
  (cari `.homePanel`, `.overlay`, `#hud`, `.shopCard`). Panel desktop dua
  kolom; di layar sempit jadi satu kolom lebar-pendek lewat media query.
- Latar scene (langit krem, siluet masjid, semak, lentera, pasir) digambar di
  canvas: `makeBg()`, `drawBush()`, `drawLantern()` di `js/game.js`.

## Catatan

- Suara dan musik dibuat dengan WebAudio langsung di kode (tanpa file audio);
  lihat bagian `SFX` di `js/game.js`.
- Untuk mengulang progres dari nol saat mengetes, hapus `localStorage`
  situsnya (DevTools → Application → Local Storage) atau hapus kunci
  `bsr_coins`, `bsr_best`, `bsr_loop`, `bsr_sound`, `bsr_music`.
