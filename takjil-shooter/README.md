# Takjil Shooter

Game web arcade puzzle bergaya Zuma bertema *Ramadan Village*, dibangun dengan **Vanilla JavaScript (ES Modules)**, **HTML5 Canvas 2D**, dan **CSS3** tanpa library, framework, atau build tool.

## Cara Menjalankan

Karena menggunakan ES Modules (`type="module"`), buka melalui static server lokal (tidak bisa langsung lewat `file://`):

```bash
# Menggunakan Python
python -m http.server 8080

# Atau menggunakan Node (npx serve)
npx serve .
```

Lalu buka `http://localhost:8080` di browser desktop atau mobile.

## Kontrol

- **Desktop**:
  - Gerakkan mouse untuk membidik meriam lentera.
  - **Klik Kiri** untuk menembak.
  - **Spasi / Shift / Q** atau tombol **Tukar** untuk menukar bola aktif dengan bola berikutnya.
  - **P / Esc** atau tombol **Jeda** untuk pause.
- **Mobile**:
  - Sentuh dan seret untuk membidik; lepas sentuhan untuk menembak.
  - Gunakan orientasi **Lanskap (mendatar)**; mode potret akan menampilkan pesan putar perangkat dan menjeda permainan otomatis.

## Keputusan Teknis & Asumsi Tambahan

- **Audio**: Efek suara dan musik latar pentatonik Ramadan disintesis secara prosedural melalui **Web Audio API** di `src/systems/AudioManager.js` agar berjalan 100% offline tanpa ketergantungan file eksternal, tetap mengikuti pengaturan volume musik & SFX terpisah di `localStorage`.
- **Font Lokal**: Menggunakan `Fredoka-Bold.woff2` dan `Nunito-Variable.woff2` yang disimpan lokal di `assets/fonts/` dan dimuat melalui `@font-face` tanpa CDN.
- **Aset SVG & Sprite Cache**: Seluruh 6 bola makanan (`kurma`, `nastar`, `ketupat`, `kolak`, `putri_salju`, `kastengel`), 6 bola spesial (`ice`, `bomb`, `rewind`, `rainbow`, `magnet`, `lucky`), meriam lentera, gerbang gapura, dan latar Ramadan Village dibuat sebagai SVG di `assets/images/` dan di-*pre-render* sekali ke offscreen canvas sesuai `devicePixelRatio` (maks. 2).
- **Jalur Spiral**: Kurva Catmull-Rom dengan panjang ±3.591 px mengelilingi meriam di pusat `(640, 385)` pada ruang virtual `1280×720`.
