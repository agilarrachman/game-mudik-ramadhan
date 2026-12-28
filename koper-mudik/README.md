# Ramadan Merge! — Koper Mudik Lebaran

Game merge Ramadan & Lebaran: buka Koper Mudik, kumpulkan bahan, seret dua
gambar yang sama untuk menggabungkannya, dan ketuk item tingkat terakhir
5× untuk memanen koin.

Versi folder dari artifact `ramadan-merge-game` (UI terbaru dari asset sheet
HD `Ramadan_Merge_Game_Asset_Sheet.png`): logo "Ramadan Merge!", ketupat, koper hijau, dan ikon
koin/bintang/suara/restart/bantuan/home adalah crop komponen
transparan dari sheet tersebut (bukan crop kotak — sudut transparan, tidak
ada potongan elemen tetangga). Angka KOIN/SKOR dan label tombol adalah teks
HTML dinamis, bukan teks yang menempel di gambar sheet. Logika game dan
20 gambar merge tidak diubah. File HTML tunggal artifact dipecah jadi
`index.html` + `css/` + `js/` supaya mudah diedit di VS Code, dan semua
gambar direferensikan dengan path relatif `assets/...` agar jalan di
GitHub Pages maupun dibuka lokal.

## Home page

Game dibuka di **home page** ringkas satu layar HP (bukan opening panjang),
di dalam **panel board coklat/krem** seperti frame "Papan Merge" supaya
rapih dan tidak menyatu dengan background: isinya bersih — logo besar,
tagline pendek, tombol hijau **Mulai Main** dan tombol krem **Cara Main**
(masjid tengah, pratinjau ketupat–koper–hadiah, dan hiasan
bunting/bulan/lampion di atas logo sudah dihapus; hiasan awan senyum di
latar home dan layar game juga dihapus tanpa pengganti), jadi panelnya
bersih logo + tagline + tombol. Gap antar elemen dibuat lebih lega
(judul → chip KOIN/SKOR → petunjuk → board → kartu koper; logo/tagline/
tombol/tepi panel home dilonggarkan), board disesuaikan secukupnya tetap
besar dan muat satu layar HP 390×844 tanpa scroll. Home page dan layar papan rata tengah vertikal memenuhi viewport
(safe-area), jadi panel/board tidak nempel atas dan gap atasnya lebih lega.
Klik **Mulai Main** untuk masuk ke papan (4/12 terisi); **Cara Main**
membuka panduan gabungan. Di layar papan, logo "Ramadan Merge!" tampil
besar (lebar hingga 238px) benar-benar di tengah di atas board; ikon
rumah/bantuan di sudut kiri dan suara/restart di sudut kanan tidak
menjepit logo, dan ikon rumah kembali ke home page.

## Cara membuka
Cara paling mudah: double-click `index.html` di browser.

Atau jalankan server lokal dari dalam folder ini:
```
python3 -m http.server 8000
```
lalu buka http://localhost:8000

Atau pakai Live Server di VS Code (klik kanan `index.html` → Open with
Live Server).

## Cara main
- Ketuk **Buka Koper** / kopernya — 1 bahan dasar acak melompat ke slot kosong.
- Seret item ke gambar yang **sama persis** untuk menggabungkannya.
  Seret ke slot kosong untuk memindahkan, seret ke item berbeda untuk menukar.
- Item tingkat terakhir (Level 4) berkilau emas — **ketuk 5×**, tiap ketukan
  +10 koin, setelah ketukan ke-5 item hilang dan slotnya kosong lagi.
- Kalau 12 slot penuh dan tidak ada lagi pasangan yang bisa digabung,
  permainan berakhir — tekan **Main Lagi** untuk mulai dari awal.
  Item Level 4 (emas) tidak dihitung sebagai pasangan merge: papan penuh
  tanpa pasangan merge memunculkan Game Over walaupun masih ada item emas
  (item emas tetap bisa dipanen 5×, tapi tidak bisa digabung lagi).

## Struktur folder
```
ramadan-merge-game-folder/
├── index.html          # home page + layar papan (link ke css/style.css & js/game.js)
├── css/
│   └── style.css       # semua tampilan UI asset-sheet, termasuk home page & board responsif
├── js/
│   └── game.js         # logika game: board, drag-merge, koper, panen koin, skor, game over
├── assets/
│   ├── bedug_01.png … bedug_04.png         # Bedug Level 1–4 (gambar merge, tidak diubah)
│   ├── ketupat_01.png … ketupat_04.png     # Ketupat Level 1–4
│   ├── mobil_mudik_01.png … mobil_mudik_04.png # Mobil Mudik Level 1–4
│   ├── outfit_lebaran_01.png … outfit_lebaran_04.png # Baju Lebaran Level 1–4
│   ├── kue_lebaran_01.png … kue_lebaran_04.png   # Kue Lebaran Level 1–4
│   ├── ui-logo.png, ui-moon.png, ui-grass.png, ui-ketupat.png,
│   │   ui-suitcase.png, ui-coin.png, ui-star.png, ui-sound.png,
│   │   ui-restart.png, ui-help.png, ui-home.png
│   │                   # 11 PNG UI crop asset sheet (transparan)
│   └── README.md       # daftar pemetaan 20 PNG merge + 11 PNG UI
└── README.md
```

## Gameplay (tidak berubah)
- 5 kategori × 4 level: Bedug, Ketupat, Mobil Mudik, Baju Lebaran, Kue Lebaran.
- Papan tepat 12 slot (3 kolom × 4 baris).
- Skor merge: membuat Level 1 +10, Level 2 +25, Level 3 +50, membuat
  Level 4 +40 tambahan; tiap ketukan panen +5 skor dan +10 koin.
- Level 4 diketuk 5× untuk +50 koin total, lalu hilang.
- Koper mengeluarkan tepat 1 bahan dasar acak per ketukan.
- Game Over saat 12 slot penuh tanpa pasangan yang bisa digabung.
  Hanya pasangan dua item sama di bawah Level 4 yang dihitung — dua item
  Level 4 yang sama tidak bisa digabung, jadi papan penuh berisi item
  Level 4 tetap Game Over. Pop-up "Papan Penuh!" menampilkan skor akhir dan
  total koin; tombol **Main Lagi** mereset skor/koin ke 0 dan papan ke
  4 item starter.

## Ikon merge — 20 PNG transparan (tidak diubah)

Ikon merge bukan SVG inline: tiap item dirender sebagai
`<img src="assets/<nama>.png">` dari `js/game.js` (objek `ART`), dipakai
di papan, di drag ghost saat diseret, dan di panduan gabungan.
CSS `.item-art img` memakai `width/height:100%` + `object-fit:contain`,
jadi gambar tidak terpotong dan tetap muat di dalam sel.

Pemetaan (Level 1 → Level 4):
- Bedug: `bedug_01.png` → `bedug_04.png`
- Ketupat: `ketupat_01.png` → `ketupat_04.png`
- Mobil Mudik: `mobil_mudik_01.png` → `mobil_mudik_04.png`
- Baju Lebaran: `outfit_lebaran_01.png` → `outfit_lebaran_04.png`
- Kue Lebaran: `kue_lebaran_01.png` → `kue_lebaran_04.png`

## PNG UI — 11 crop asset sheet (transparan)

Semua elemen UI lain (logo, koper, ikon
chip/tombol) memakai PNG `assets/ui-*.png` hasil crop komponen dari
`Ramadan_Merge_Game_Asset_Sheet.png` — sama persis dengan yang dipakai
artifact. Daftar lengkapnya ada di `assets/README.md`. Chip KOIN/SKOR
adalah HTML krem outline coklat dengan angka dinamis; frame "Papan Merge"
coklat–krem dengan slot dashed dan label `x / 12 terisi`, diperbesar
mengisi lebar HP dengan padding frame sama rata; kartu
"Koper Mudik Lebaran" dengan teks pendek "Ketuk untuk bahan acak!"
(setelah dibuka: "Bahan baru masuk papan!") dan tombol pill oranye
satu baris **Buka Koper**.

## Catatan
- Board responsif mengikuti lebar/tinggi layar (`--board-w` di
  `css/style.css`, maksimum 372px) supaya home page dan layar papan muat
  satu layar HP tanpa overflow horizontal (dicek di lebar 390px); di HP
  board mengisi lebar layar dengan sel/gambar lebih besar, 4 baris utuh
  bersama HUD dan kartu koper.
- Font Fredoka & Nunito dimuat dari Google Fonts, jadi butuh internet
  sekali saat pertama buka untuk font-nya; gamenya sendiri (CSS, JS, ikon
  PNG) sudah lokal dan tetap jalan.
- Suara memakai WebAudio (tidak ada file audio).
- Animasi merge disesuaikan dengan ukuran board: item hasil merge
  nge-pop sampai skala 1,12 saja (easing tanpa overshoot, memantul kecil
  0,96 → 1,03 → 1) dan selama animasi selnya `overflow: visible`,
  jadi gambar tampil utuh tidak ke-crop sel/frame, termasuk di sel sudut.
