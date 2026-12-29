# Kue Tumpuk! — Tumpuk Kuenya, Seru Lebarannya!

Game merge kue Lebaran berbasis fisika (ala Drop Some Fruits).

## Cara main
Buka `index.html` di browser (double-click), atau jalankan server lokal:
```
python3 -m http.server
```
lalu buka http://localhost:8000

Game dibuka dengan kartu pembuka "Siap Mudik Sambil Main?" — tekan
MULAI MAIN untuk masuk ke papan. Gerakkan mouse / jari untuk mengarahkan,
klik / tap / Spasi untuk menjatuhkan kue. Dua kue yang sama akan menyatu
jadi kue level berikutnya.

## Struktur folder
```
kue-tumpuk/
├── index.html          # halaman utama game (kartu pembuka + papan)
├── css/
│   └── style.css       # semua tampilan (tray kayu, slot krem, tombol pill)
├── js/
│   ├── matter.min.js   # physics engine Matter.js 0.19.0 (offline, lokal)
│   └── game.js         # logika game: drop, merge, skor, game over
├── images/
│   ├── *.png           # 8 kue + 5 sprite papan stroke tipis + 4 lampu gantung
│   │                   # (PNG transparan HD, file asli yang dimuat game;
│   │                   #  kartu pembuka memakai ulang PNG kue sebagai hiasan)
│   └── *.svg           # salinan aset SVG di dalam game (ikon)
└── README.md
```

## Level kue (8)
1. Mini Nastar — 2. Jumbo Nastar — 3. Kastengel — 4. Putri Salju
5. Kue Semprit — 6. Lidah Kucing — 7. Lebaran Cookie Jar — 8. Lebaran Hampers

Skor merge: +10 / +20 / +40 / +80 / +150 / +250 / +500.
Skor terbaik tersimpan di localStorage browser.

Catatan: font Fredoka, Nunito & Titan One dimuat dari Google Fonts, jadi
butuh internet sekali saat pertama buka untuk font-nya; gamenya sendiri
tetap jalan offline karena Matter.js sudah lokal di js/matter.min.js.

## Aset PNG (images/)
Kue (urutan level): mini-nastar.png, jumbo-nastar.png, kastengel.png,
putri-salju.png, kue-semprit.png, lidah-kucing.png, toples-kue-lebaran.png,
hampers-lebaran.png — transparan, tanpa shadow, digambar dengan rasio aslinya.
Sprite khusus papan (stroke ditipiskan supaya seragam dengan kue kecil,
dipakai kue besar saat di papan; bar evolusi & pratinjau Berikutnya tetap
memakai sprite asli): putri-salju-board.png, kue-semprit-board.png,
lidah-kucing-board.png, toples-kue-lebaran-board.png,
hampers-lebaran-board.png.
Lampu gantung (2 kiri, 2 kanan): lantern-gold.png, lantern-diamond.png,
lantern-brown.png, lantern-green.png.

Judul "Kue Tumpuk!" memakai font Titan One dengan huruf krem seperti tombol
Suara/Jeda/Atur, outline cokelat, di atas papan kayu.
