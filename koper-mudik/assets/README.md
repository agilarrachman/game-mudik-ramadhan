# assets/ — 20 PNG merge + 11 PNG UI (semua transparan)

## 20 PNG merge (256×256, tidak diubah)

Ikon merge — bukan SVG inline:

- `bedug_01.png`–`bedug_04.png` — Bedug Level 1–4
- `ketupat_01.png`–`ketupat_04.png` — Ketupat Level 1–4
- `mobil_mudik_01.png`–`mobil_mudik_04.png` — Mobil Mudik (Vehicle) Level 1–4
- `outfit_lebaran_01.png`–`outfit_lebaran_04.png` — Baju Lebaran (Outfit) Level 1–4
- `kue_lebaran_01.png`–`kue_lebaran_04.png` — Kue Lebaran (Cookies) Level 1–4

Semua PNG 256×256, latar transparan, tanpa teks di atas gambar. Dipakai
oleh `js/game.js` (objek `ART`) sebagai `<img src="assets/<nama>.png">`
di papan, di drag ghost, dan di panduan gabungan.

## 11 PNG UI — crop asset sheet `Ramadan_Merge_Game_Asset_Sheet.png`

Crop komponen (bukan crop kotak biasa) dari sheet HD tersebut — sama
persis dengan yang dipakai artifact `ramadan-merge-game`. Semua RGBA,
sudut alpha 0 / transparan, tanpa kotak putih/kotak-kotak dan tanpa
fragmen elemen tetangga:

- `ui-logo.png` — logo "Ramadan Merge!" (judul game, home page + topbar papan)
- `ui-moon.png` — bulan sabit emas + bintang (hanya popup Game Over)
- `ui-grass.png` — semak/rumput bawah (dekorasi langit)
- `ui-ketupat.png` — ketupat hijau (panduan)
- `ui-suitcase.png` — koper hijau Koper Mudik Lebaran (kartu koper, Game Over, panduan)
- `ui-coin.png` — ikon koin bintang (chip KOIN, animasi koin terbang, Game Over, panduan)
- `ui-star.png` — ikon bintang (chip SKOR, tombol Buka Koper, Game Over, panduan)
- `ui-sound.png` — ikon tombol suara nyala/mati
- `ui-restart.png` — ikon tombol mulai ulang
- `ui-help.png` — ikon tombol bantuan / Cara Main / panduan
- `ui-home.png` — ikon tombol kembali ke home page

Angka KOIN/SKOR, label `x / 12 terisi`, dan label semua tombol adalah
teks HTML dinamis — bukan teks yang menempel (bake) di gambar sheet.
Semua file direferensikan dengan path relatif `assets/...` dari
`index.html` dan `js/game.js`, jadi jalan di GitHub Pages dan dibuka lokal.

Catatan: `ui-mosque.png`, `ui-lantern2.png`, dan `ui-gift.png` sudah
dihapus dari folder karena tidak dipakai lagi (masjid tengah dan
pratinjau ketupat–koper–hadiah di home page dibersihkan).
`ui-cloud.png`, `ui-bunting.png`, dan `ui-lantern.png` juga sudah
dihapus: hiasan bunting/bulan/lampion di atas logo home dan hiasan
awan senyum di latar home/layar game dihapus tanpa pengganti.
