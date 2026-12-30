# Bubble Shooter Ramadan

Game bubble shooter bertema Ramadan: bidik, pantulkan, dan ledakkan bubble
sewarna. Habiskan semua baris sebelum bubble menyentuh garis bahaya untuk
menang dan meraih bonus koin. Koin dipakai membeli dua extras: **Api** dan
**Bom**. Menang sekali, permainan berikutnya makin sulit (baris bertambah,
bonus membesar); kalah, kesulitan yang sama diulang.

Tampilannya 2D bertema Ramadan dan diutamakan untuk HP (potret), tetap pas di
desktop: menu pembuka satu pemandangan penuh dengan papan kayu Main,
Pengaturan, dan Keluar. Layar permainan, popup, dan toko memakai gaya yang
sama dengan menu pembuka: anak chibi berpeci yang sama, latar masjid dan taman
yang sama, papan kayu, tombol krem bergaris cokelat, dan hijau daun. Ada bedug,
meriam bambu bermotif ketupat sebagai pelontar, bubble glossy pure bulat,
extras Api & Bom dengan pratinjau lingkaran ledakan Bom, dan jiggle fisika
Matter.js.

## Cara menjalankan

Tidak ada build step dan tidak ada dependensi yang perlu diinstal.

- **Paling gampang:** buka folder ini di VS Code, klik kanan `index.html`,
  lalu **Open with Live Server** (ekstensi Live Server).
- Atau buka `index.html` langsung di browser (klik dua kali). Semua path
  relatif, jadi tetap jalan dari `file://`.
- Atau server lokal apa pun, misalnya `python3 -m http.server` di folder ini,
  lalu buka `http://localhost:8000`.

Satu-satunya dependensi online adalah font Google (Fredoka dan Nunito) di
`index.html`. Kalau offline, game tetap jalan dengan font fallback sistem.
Library Matter.js sudah disertakan sebagai file lokal (`js/matter.min.js`),
bukan CDN. Progres (koin, skor terbaik, tingkat kesulitan, stok Api/Bom yang
dibeli, suara/musik)
disimpan di `localStorage` browser dengan kunci berawalan `bsr_`.

## Struktur folder

```
bubble-shooter-ramadan/
├── index.html          Struktur halaman: HUD, menu, popup, toko, tombol Api/Bom
├── css/
│   └── style.css       Semua styling UI (menu pembuka, HUD, popup, toko)
├── js/
│   ├── game.js         Seluruh logika game (grid, tembakan, skor, koin, jiggle, suara)
│   └── matter.min.js   Matter.js 0.19.0 (fisika jiggle bubble, file lokal)
├── assets/             Aset lama (PNG), tidak lagi dipakai kode
│   └── ui/             Semua gambar yang dipakai game (WebP transparan + 2 SVG)
└── README.md           File ini
```

### Isi `assets/`

Yang dipakai game semuanya ada di `assets/ui/`:

- `home-portrait.webp` — latar menu pembuka untuk layar tegak (layar mendatar
  memakai `bg-game.webp`, sama dengan latar permainan); `home-duo.webp` — anak dan domba yang duduk;
  `logo.webp` — judul game.
- `boy-idle`, `boy-aim`, `boy-throw`, `boy-jump`, `boy-cheer`, `boy-worry`,
  `boy-sad` (`.webp`) — tujuh pose anak chibi: diam, membidik, melempar,
  melompat, bersorak, cemas, sedih.
- `launcher-base`, `launcher-barrel`, `launcher-rim` (`.webp`) — tiga bagian
  pelontar: roda, laras, dan bibir laras (digambar di depan bubble supaya
  bubble terlihat duduk di dalamnya).
- `bg-game.webp` — latar permainan (satu gambar untuk HP dan layar lebar);
  `leaf-left`, `leaf-right` (`.webp`) — daun di sudut atas pada layar tegak.
- `bedug` — hiasan di samping anak; `sheep`, `chicken` — di popup toko
  (semuanya `.webp`).
- `coin` (juga ikon tab browser), `fire`, `bomb`, `tip-shop` (`.webp`),
  `tip-aim.svg`, `tip-swap.svg` — ikon.

Semua file lain yang langsung ada di `assets/` (`boy-*.png`, `sheep.png`,
`chicken.png`, `bubble-*`, `blob-*`, `head-*`, `icon.webp`, dan seterusnya)
adalah aset lama yang **tidak** lagi dipakai kode.

Bubble normal digambar langsung di canvas (lingkaran glossy). Ikon tombol
(main, jeda, ulang, rumah, toko, suara, musik, tukar) adalah simbol SVG di
bagian atas `index.html` (`#i-play`, `#i-pause`, dan seterusnya). Papan kayu
menu dan ikonnya juga SVG di sana (`#plank`, `#h-play`, `#h-gear`, `#h-exit`).

Mengganti gambar cukup dengan menimpa filenya (nama sama). Gambar baru yang
digambar di canvas harus didaftarkan di `ASSETS` di `js/game.js`. Kalau ukuran
gambar anak atau pelontar berubah, sesuaikan juga tabel `POSE` atau `LAUNCH`.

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
- `FREE_STOCK={fire:1,bomb:1}` — stok gratis tiap permainan. Api/Bom yang
  dibeli disimpan terpisah (`owned`, kunci `bsr_stock`) dan tetap milik pemain
  sampai ditembakkan, jadi tidak hilang saat main lagi, mengulang, atau menutup
  halaman. Yang gratis selalu terpakai lebih dulu.
- Koin awal pemain baru: cari `bsr_coins` (60 koin).
- Koin yang didapat: `addCoins(...)` — +2 per bubble meletus (plus bonus
  combo), +4 per bubble yang jatuh lepas, +30 papan bersih, +25 tiap
  milestone skor 1000 (sekalian restock Api/Bom bergantian, lihat
  `addScore`), +1 per bubble yang dihancurkan Api/Bom.

### Warna bubble

- Array `COLORS` di bagian atas `js/game.js` — 6 warna (merah, biru, hijau,
  kuning, ungu, oranye), masing-masing `main`/`light`/`dark`/`edge` (`edge`
  untuk garis tepi). Bubble normal polos glossy tanpa ornamen; gradasi dan
  highlight-nya dibuat dari warna ini di `paintBall()`.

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

### Bidikan

- `trajectoryPoints()` menghitung jalur, sel pendaratan (`ghostCell`), dan
  bubble yang kena Bom (`blast`). `shoot()` menyimpan hasilnya dan bubble
  mengikuti jalur itu (`followPath()`), jadi pratinjau selalu sama dengan
  tempat mendaratnya. Kalau mengubah fisika tembakan, ubah di sini.

### Animasi anak & pelontar

- `drawBoy()` memilih pose menurut keadaan: membidik (condong ke arah
  bidikan), melempar ke arah tembakan, senang, combo, cemas saat bubble dekat
  garis bahaya, sedih saat kalah, dan melompat maju sambil bersorak saat
  menang.
- `THROW_TIME` — lama gerakan melempar (0,46 detik). `hopCycle()` — irama
  lompatan. `POSE` — ukuran dan titik tumpu tiap gambar.
- `drawLauncher()` — laras mengikuti bidikan, terdorong mundur saat menembak
  (`shotKick`), dan bubble baru muncul membesar (`loadPop`).
- Popup menang muncul 1,7 detik setelah menang supaya lompatannya terlihat;
  ubah di `winGame()`. Lompatan di popup: `.peek.jump` di `css/style.css`.
- Semua gerakan dikecilkan otomatis untuk `prefers-reduced-motion`.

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

- Menu pembuka ada di `index.html` pada `#homeOverlay`; label papan kayunya
  (Main, Pengaturan, Keluar) tinggal diganti di sana. Logonya gambar
  (`logo.webp`).
- Posisinya di `css/style.css`, bagian "Menu pembuka": 1em = 10 piksel gambar
  latar, jadi anak, papan, dan latar selalu sebanding. Ada tiga susunan: HP
  tinggi (`max-aspect-ratio:62/100`), potret biasa, dan layar mendatar dengan
  tiang penunjuk (`min-aspect-ratio:1/1`).
- **Pengaturan** (`#settingsOverlay`) berisi Suara, Musik, dan cara main.
  Kalimat tujuannya (`#homeDesc`) serta koin dan skor terbaik di atas menu
  (`#homeBest`, ketuk untuk membuka toko) ditulis oleh `refreshHomeText()` di
  `js/game.js`.
- **Keluar** (`#exitBtn` di `js/game.js`) membuka daftar game di
  `../index.html`. Kalau halaman itu tidak ada, game mencoba menutup tab lalu
  menampilkan pesan terima kasih (`#homeNote`).
- Latar selalu memenuhi layar. Semak di tepi bawah (`--hedge`) menempel di
  dasar layar, dan warna dasar halaman (`--ground`) sama dengan warna semaknya,
  jadi ruang di luar halaman (misalnya di balik bilah browser HP) terlihat
  menyambung. Kalau salah satu warnanya diganti, ganti keduanya. Safari di
  iPhone mewarnai area jam dan bilah alamat dari `background` milik
  `#homeOverlay` dan halaman, jadi keduanya harus tetap `var(--ground)`.
- Untuk ukuran menurut tinggi layar pakai `var(--vh)`, bukan `vh`. Di HP, `vh`
  tidak menghitung bilah browser sehingga popup bisa terpotong di bawah.
- Warna, font, dan motif UI: variabel di `:root` pada `css/style.css`
  (`--ink` garis cokelat, `--plank` kayu, `--cream`, `--leaf`, `--gold`,
  `--grain` serat kayu, `--sprout` tunas daun). Satu perubahan di sana berlaku
  untuk HUD, tombol, popup, dan toko.
- Tombol: kelas `.btn` dengan varian `.gold` (kuning, tombol utama), `.green`
  (papan kayu), `.cream` (krem).
- HUD: `.hudTop` (koin, skor, jeda) dan `.beam` (balok kayu berisi bilah
  kemajuan, tiga bintang `.star`, dan sisa baris). Balok ini juga menutupi
  baris baru sebelum turun, jadi tingginya jangan lebih kecil dari satu baris
  bubble.
- Popup dan toko: cari `.overlay`, `.panel`, `.tent` (papan judul; `.tent.red`
  untuk kalah), `.shopRow` di `css/style.css`.
- Ukuran HUD dan tombol Api/Bom memakai `em` yang mengikuti `--k`, skala dari
  lebar stage yang dihitung `unit()` dan dipasang di `resize()`.
- Latar permainan dipasang sekali di `buildScene()`; letaknya dihitung
  `bgPlace()`: punggung bukit selalu di garis bahaya, HP menampilkan bagian
  kiri gambar yang memuat masjid, layar lebar seluruh gambar. Yang bergerak digambar tiap frame: `drawBoy()`, `drawLauncher()`,
  `drawDangerLine()`. Selama menu pembuka terbuka, canvas tidak digambar.

## Catatan

- Suara dan musik dibuat dengan WebAudio langsung di kode (tanpa file audio);
  lihat bagian `SFX` di `js/game.js`.
- Untuk mengulang progres dari nol saat mengetes, hapus `localStorage`
  situsnya (DevTools → Application → Local Storage) atau hapus kunci
  `bsr_coins`, `bsr_best`, `bsr_loop`, `bsr_stock`, `bsr_sound`,
  `bsr_music`.
