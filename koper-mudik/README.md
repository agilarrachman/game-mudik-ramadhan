# Ramadan Merge — Koper Mudik Lebaran

Game merge Ramadan & Lebaran: buka Koper Mudik, kumpulkan bahan, seret dua
gambar yang sama untuk menggabungkannya, dan ketuk item tingkat terakhir
5× untuk memanen koin.

Versi folder dari artifact `ramadan-merge-game` (versi live terbaru, sudah
termasuk perbaikan bug Game Over: item Level 4 (emas) tidak lagi dihitung
sebagai merge yang masih mungkin, jadi papan penuh tanpa pasangan merge
benar-benar memunculkan pop-up Game Over — dan ukuran board terkunci sama
seperti desktop: wrap 386px, board 304px, frame 338px, shell 358px).
Gameplay tidak diubah — hanya file HTML tunggalnya yang dipecah jadi
`index.html` + `css/` + `js/` supaya mudah diedit di VS Code.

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
├── index.html          # halaman utama game (link ke css/style.css & js/game.js)
├── css/
│   └── style.css       # semua tampilan, termasuk blok @media max-width:480px untuk mobile
├── js/
│   └── game.js         # logika game: board, drag-merge, koper, panen koin, skor, game over
├── assets/
│   ├── bedug_01.png … bedug_04.png         # Bedug Level 1–4
│   ├── ketupat_01.png … ketupat_04.png     # Ketupat Level 1–4
│   ├── mobil_mudik_01.png … mobil_mudik_04.png # Mobil Mudik Level 1–4
│   ├── outfit_lebaran_01.png … outfit_lebaran_04.png # Baju Lebaran Level 1–4
│   ├── kue_lebaran_01.png … kue_lebaran_04.png   # Kue Lebaran Level 1–4
│   └── README.md       # daftar pemetaan 20 PNG merge di atas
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
  Level 4 tetap Game Over. Pop-up Game Over menampilkan skor akhir dan
  total koin; tombol **Main Lagi** mereset skor/koin ke 0 dan papan ke
  4 item starter.

## Ikon merge — 20 PNG transparan

Ikon merge bukan lagi SVG inline: tiap item dirender sebagai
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

Yang masih SVG inline: koin, koper mudik, ilustrasi Game Over, dan
dekorasi langit (bulan, lampion, ketupat, bintang).

## Catatan
- Ukuran board terkunci sama seperti desktop di semua layar: wrap 386px,
  board 304px, frame 338px, shell 358px — jadi tampilannya di HP sama
  seperti di desktop, muat di lebar 390px tanpa overflow horizontal.
- Font Fredoka & Nunito dimuat dari Google Fonts, jadi butuh internet
  sekali saat pertama buka untuk font-nya; gamenya sendiri (CSS, JS, ikon
  PNG) sudah lokal dan tetap jalan.
- Suara memakai WebAudio (tidak ada file audio).
