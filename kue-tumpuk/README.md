# Kue Tumpuk! — Tumpuk Kuenya, Seru Lebarannya!

Game merge kue Lebaran berbasis fisika (ala Drop Some Fruits).

## Cara main
Buka `index.html` di browser (double-click), atau jalankan server lokal:
```
python3 -m http.server
```
lalu buka http://localhost:8000

Tekan **Main** di beranda. Geser jari / mouse untuk mengarahkan, lepas (atau
tap / Spasi) untuk menjatuhkan kue. Dua kue yang sama menyatu jadi kue level
berikutnya. Kue yang diam di atas garis selama 3 detik = permainan selesai.

Bantuan:
- **Palu** — hancurkan satu kue pilihan. Mulai dengan 2, tambah 1 setiap
  berhasil membuat Toples (maksimal 3).
- **Goyang** — guncang isi kotak, siap lagi setelah 60 detik.

Tombol keyboard: Spasi/Enter jatuhkan, panah kiri/kanan geser, S goyang,
P/Esc jeda.

## Struktur folder
```
kue-tumpuk/
├── index.html          # beranda, layar main, popup (jeda, cara main, selesai)
├── css/
│   └── style.css       # semua tampilan, termasuk tata letak HP/tablet/desktop
├── js/
│   ├── matter.min.js   # physics engine Matter.js 0.19.0 (offline, lokal)
│   └── game.js         # logika game: drop, merge, skor, bantuan, anti-zoom
├── images/
│   ├── *.png           # kue, sprite papan, lampu gantung
│   ├── latar.svg       # pemandangan masjid, bukit, dan bedug
│   └── awan.svg        # awan
└── README.md
```

## Catatan teknis
- Fisika memakai langkah tetap 1/120 detik yang mengejar waktu nyata, jadi
  kecepatan jatuh sama di HP 30, 60, maupun 120 fps. Jangan dikembalikan ke
  "satu langkah per frame": itu yang dulu membuat game lambat di HP.
- Kue dicetak sekali ke canvas kecil (`sprite()`), tidak mengecilkan PNG
  512px di setiap frame.
- Anti-zoom: semua `touchend` dihentikan lalu klik tombol dijalankan sendiri.
  Tombol baru cukup memakai `<button>`, `<label>`, atau `<a>`.

## Level kue (8)
1. Mini Nastar — 2. Jumbo Nastar — 3. Kastengel — 4. Putri Salju
5. Kue Semprit — 6. Lidah Kucing — 7. Lebaran Cookie Jar — 8. Lebaran Hampers

Skor merge: +10 / +20 / +40 / +80 / +150 / +250 / +500.
Skor terbaik tersimpan di localStorage browser.

Catatan: font Titan One & Nunito dimuat dari Google Fonts, jadi butuh
internet sekali saat pertama buka; gamenya sendiri tetap jalan offline.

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
Bagian atas lantern-green.png juga dipakai sebagai tudung pembawa kue di
papan (`makeCap()` di game.js).
