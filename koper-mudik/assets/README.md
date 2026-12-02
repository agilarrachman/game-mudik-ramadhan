# assets/ — 20 PNG merge (transparan, 256×256)

Folder ini berisi **20 file PNG transparan** untuk ikon merge — bukan lagi
SVG inline:

- `bedug_01.png`–`bedug_04.png` — Bedug Level 1–4
- `ketupat_01.png`–`ketupat_04.png` — Ketupat Level 1–4
- `mobil_mudik_01.png`–`mobil_mudik_04.png` — Mobil Mudik (Vehicle) Level 1–4
- `outfit_lebaran_01.png`–`outfit_lebaran_04.png` — Baju Lebaran (Outfit) Level 1–4
- `kue_lebaran_01.png`–`kue_lebaran_04.png` — Kue Lebaran (Cookies) Level 1–4

Semua PNG 256×256, latar transparan, tanpa teks di atas gambar. Dipakai
oleh `js/game.js` (objek `ART`) sebagai `<img src="assets/<nama>.png">`
di papan, di drag ghost, dan di panduan gabungan.

Yang masih SVG inline (tidak diganti):
- Koin (`COIN_SVG`), koper mudik (`SUITCASE_SVG`), dan ilustrasi Game Over
  (`GAMEOVER_SVG`) di `js/game.js`.
- Dekorasi langit di `index.html` (bulan sabit, lampion, ketupat, bintang).
