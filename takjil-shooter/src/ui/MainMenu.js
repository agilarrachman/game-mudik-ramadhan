export class MainMenu {
  constructor(container, { onPlay, onHowToPlay, onCatalog, onSettings }) {
    const stars = Array.from({ length: 24 }, (_, i) => {
      const size = i % 3 === 0 ? 4 : i % 2 === 0 ? 3 : 2;
      return `<span class="menu-star" style="left:${(i * 37 + 9) % 100}%;top:${(i * 53 + 6) % 58}%;width:${size}px;height:${size}px;animation-delay:${((i * 7) % 40) / 10}s"></span>`;
    }).join('');

    this.countFrame = 0;
    this.el = document.createElement('div');
    this.el.className = 'screen-overlay menu-overlay hidden';
    this.el.innerHTML = `
      <div class="menu-decor" aria-hidden="true">
        <div class="decor-layer decor-stars">
          ${stars}
          <span class="shooting-star"></span>
        </div>

        <div class="decor-layer decor-village">
          <!-- Desktop / Landscape 3-Layer Kampung Silhouette -->
          <svg class="village-svg village-desktop" viewBox="0 0 1920 300" preserveAspectRatio="xMidYMax slice">
            <!-- 1. Lapisan Belakang: Bukit rendah & pepohonan (paling pudar) -->
            <g fill="#18244E">
              <path d="M0,222 Q210,182 430,214 T880,204 T1340,212 T1740,188 T1920,210 L1920,300 L0,300 Z" />
              <!-- Pepohonan belakang kiri -->
              <circle cx="95" cy="196" r="24" />
              <circle cx="128" cy="192" r="28" />
              <circle cx="162" cy="198" r="22" />
              <circle cx="340" cy="204" r="20" />
              <circle cx="370" cy="198" r="26" />
              <circle cx="525" cy="206" r="24" />
              <circle cx="556" cy="202" r="20" />
              <!-- Pepohonan belakang tengah-kanan -->
              <circle cx="1165" cy="202" r="22" />
              <circle cx="1195" cy="196" r="28" />
              <circle cx="1228" cy="203" r="22" />
              <circle cx="1810" cy="194" r="26" />
              <circle cx="1845" cy="198" r="22" />
            </g>

            <!-- 2. Lapisan Tengah: Masjid utuh (kanan), deretan rumah atap pelana & pohon kelapa -->
            <g>
              <!-- Pohon kelapa kiri 1 -->
              <g transform="translate(52, 118)">
                <path d="M18,142 Q12,86 24,36" stroke="#0F1736" stroke-width="8" stroke-linecap="round" fill="none" />
                <path d="M24,36 Q-4,24 -16,42 Q4,38 24,36 Z" fill="#0F1736" />
                <path d="M24,36 Q4,10 -8,14 Q10,24 24,36 Z" fill="#0F1736" />
                <path d="M24,36 Q38,8 56,18 Q36,24 24,36 Z" fill="#0F1736" />
                <path d="M24,36 Q52,26 62,48 Q40,40 24,36 Z" fill="#0F1736" />
                <path d="M24,36 Q26,56 10,66 Q20,48 24,36 Z" fill="#0F1736" />
              </g>

              <!-- Deretan rumah atap pelana sisi kiri -->
              <g transform="translate(108, 178)">
                <rect x="0" y="28" width="84" height="58" fill="#0F1736" />
                <polygon points="-8,28 42,-6 92,28" fill="#131D42" />
                <rect class="win-glow win-d1" x="15" y="42" width="14" height="16" rx="2" />
                <rect class="win-glow win-d3" x="55" y="42" width="14" height="16" rx="2" />
              </g>
              <g transform="translate(214, 192)">
                <rect x="0" y="24" width="70" height="48" fill="#0F1736" />
                <polygon points="-6,24 35,-4 76,24" fill="#131D42" />
                <rect class="win-glow win-d2" x="14" y="36" width="12" height="14" rx="2" />
                <rect class="win-glow win-d4" x="44" y="36" width="12" height="14" rx="2" />
              </g>
              <g transform="translate(306, 184)">
                <rect x="0" y="26" width="78" height="54" fill="#0F1736" />
                <polygon points="-7,26 39,-6 85,26" fill="#131D42" />
                <rect class="win-glow win-d3" x="14" y="39" width="13" height="15" rx="2" />
                <rect class="win-glow win-d1" x="51" y="39" width="13" height="15" rx="2" />
              </g>
              <g transform="translate(410, 198)">
                <rect x="0" y="22" width="64" height="44" fill="#0F1736" />
                <polygon points="-6,22 32,-4 70,22" fill="#131D42" />
                <rect class="win-glow win-d4" x="12" y="33" width="11" height="13" rx="2" />
                <rect class="win-glow win-d2" x="41" y="33" width="11" height="13" rx="2" />
              </g>

              <!-- Pohon kelapa kiri 2 -->
              <g transform="translate(492, 128)">
                <path d="M16,132 Q24,80 12,32" stroke="#0F1736" stroke-width="7" stroke-linecap="round" fill="none" />
                <path d="M12,32 Q-14,22 -24,38 Q-4,34 12,32 Z" fill="#0F1736" />
                <path d="M12,32 Q-4,8 -16,14 Q2,22 12,32 Z" fill="#0F1736" />
                <path d="M12,32 Q28,8 44,18 Q26,24 12,32 Z" fill="#0F1736" />
                <path d="M12,32 Q38,24 48,44 Q28,36 12,32 Z" fill="#0F1736" />
              </g>

              <!-- Masjid Utuh (sisi kanan, kubah besar + bulan sabit, 2 menara lengkap) -->
              <g transform="translate(1310, 32)">
                <!-- Badan utama masjid -->
                <rect x="64" y="130" width="176" height="104" fill="#0F1736" />
                <!-- Kubah besar -->
                <path d="M88,130 C88,68 216,68 216,130 Z" fill="#0F1736" />
                <!-- Puncak & bulan sabit kubah -->
                <rect x="150" y="52" width="4" height="22" fill="#F6B93B" />
                <path d="M156,34 a10,10 0 1,0 8,16 A8,8 0 0,1 156,34Z" fill="#FFE27A" />
                <!-- Kubah kecil samping -->
                <path d="M68,130 A16,14 0 0,1 100,130 Z" fill="#131D42" />
                <path d="M204,130 A16,14 0 0,1 236,130 Z" fill="#131D42" />
                <!-- Menara kiri lengkap -->
                <rect x="28" y="68" width="22" height="166" fill="#0F1736" />
                <rect x="24" y="96" width="30" height="6" rx="2" fill="#131D42" />
                <polygon points="24,68 39,34 54,68" fill="#0F1736" />
                <rect x="37.5" y="22" width="3" height="14" fill="#F6B93B" />
                <path d="M41,12 a5.5,5.5 0 1,0 4.5,9 A4.5,4.5 0 0,1 41,12Z" fill="#FFE27A" />
                <!-- Menara kanan lengkap -->
                <rect x="254" y="68" width="22" height="166" fill="#0F1736" />
                <rect x="250" y="96" width="30" height="6" rx="2" fill="#131D42" />
                <polygon points="250,68 265,34 280,68" fill="#0F1736" />
                <rect x="263.5" y="22" width="3" height="14" fill="#F6B93B" />
                <path d="M267,12 a5.5,5.5 0 1,0 4.5,9 A4.5,4.5 0 0,1 267,12Z" fill="#FFE27A" />
                <!-- Jendela masjid & menara -->
                <rect class="win-glow win-d1" x="35" y="78" width="8" height="14" rx="3" />
                <rect class="win-glow win-d2" x="261" y="78" width="8" height="14" rx="3" />
                <path class="win-glow win-d3" d="M98,184 A10,10 0 0,1 118,184 V212 H98 Z" />
                <path class="win-glow win-d1" d="M140,176 A12,12 0 0,1 164,176 V212 H140 Z" />
                <path class="win-glow win-d4" d="M186,184 A10,10 0 0,1 206,184 V212 H186 Z" />
              </g>

              <!-- Rumah atap pelana & pohon kelapa sisi kanan masjid -->
              <g transform="translate(1636, 184)">
                <rect x="0" y="26" width="78" height="54" fill="#0F1736" />
                <polygon points="-7,26 39,-6 85,26" fill="#131D42" />
                <rect class="win-glow win-d2" x="15" y="40" width="13" height="15" rx="2" />
                <rect class="win-glow win-d4" x="50" y="40" width="13" height="15" rx="2" />
              </g>
              <g transform="translate(1742, 194)">
                <rect x="0" y="22" width="68" height="46" fill="#0F1736" />
                <polygon points="-6,22 34,-4 74,22" fill="#131D42" />
                <rect class="win-glow win-d1" x="13" y="34" width="12" height="14" rx="2" />
                <rect class="win-glow win-d3" x="43" y="34" width="12" height="14" rx="2" />
              </g>
              <g transform="translate(1828, 120)">
                <path d="M22,140 Q30,86 18,34" stroke="#0F1736" stroke-width="8" stroke-linecap="round" fill="none" />
                <path d="M18,34 Q-10,22 -22,40 Q0,36 18,34 Z" fill="#0F1736" />
                <path d="M18,34 Q-2,10 -14,16 Q4,24 18,34 Z" fill="#0F1736" />
                <path d="M18,34 Q36,8 54,18 Q34,24 18,34 Z" fill="#0F1736" />
                <path d="M18,34 Q46,26 56,48 Q34,38 18,34 Z" fill="#0F1736" />
              </g>
            </g>

            <!-- 3. Lapisan Depan: Pagar, obor bambu, dan untaian lampu hangat (paling gelap) -->
            <g>
              <!-- Untaian kabel & lampu kecil hangat -->
              <path d="M0,256 Q160,274 320,252 T640,254 T960,258 T1280,252 T1600,256 T1920,254" fill="none" stroke="#070B1C" stroke-width="2.5" />
              <g class="string-lights">
                <circle class="string-bulb win-d1" cx="70" cy="262" r="3.5" />
                <circle class="string-bulb win-d2" cx="150" cy="265" r="3.5" />
                <circle class="string-bulb win-d3" cx="235" cy="261" r="3.5" />
                <circle class="string-bulb win-d4" cx="395" cy="245" r="3.5" />
                <circle class="string-bulb win-d1" cx="480" cy="243" r="3.5" />
                <circle class="string-bulb win-d2" cx="565" cy="247" r="3.5" />
                <circle class="string-bulb win-d3" cx="720" cy="262" r="3.5" />
                <circle class="string-bulb win-d4" cx="810" cy="264" r="3.5" />
                <circle class="string-bulb win-d1" cx="895" cy="261" r="3.5" />
                <circle class="string-bulb win-d2" cx="1045" cy="250" r="3.5" />
                <circle class="string-bulb win-d3" cx="1130" cy="246" r="3.5" />
                <circle class="string-bulb win-d4" cx="1215" cy="249" r="3.5" />
                <circle class="string-bulb win-d1" cx="1365" cy="260" r="3.5" />
                <circle class="string-bulb win-d2" cx="1450" cy="263" r="3.5" />
                <circle class="string-bulb win-d3" cx="1535" cy="260" r="3.5" />
                <circle class="string-bulb win-d4" cx="1685" cy="248" r="3.5" />
                <circle class="string-bulb win-d1" cx="1775" cy="246" r="3.5" />
                <circle class="string-bulb win-d2" cx="1855" cy="250" r="3.5" />
              </g>

              <!-- Pagar kampung -->
              <rect x="0" y="274" width="1920" height="26" fill="#070B1C" />
              <rect x="0" y="264" width="1920" height="5" fill="#070B1C" />
              <path d="M40,256 v20 M90,256 v20 M140,256 v20 M190,256 v20 M240,256 v20 M290,256 v20 M340,256 v20 M390,256 v20 M440,256 v20 M490,256 v20 M540,256 v20 M590,256 v20 M640,256 v20 M690,256 v20 M740,256 v20 M790,256 v20 M840,256 v20 M890,256 v20 M940,256 v20 M990,256 v20 M1040,256 v20 M1090,256 v20 M1140,256 v20 M1190,256 v20 M1240,256 v20 M1290,256 v20 M1340,256 v20 M1390,256 v20 M1440,256 v20 M1490,256 v20 M1540,256 v20 M1590,256 v20 M1640,256 v20 M1690,256 v20 M1740,256 v20 M1790,256 v20 M1840,256 v20 M1890,256 v20" stroke="#070B1C" stroke-width="6" stroke-linecap="round" />

              <!-- Obor bambu dengan api hangat -->
              <g transform="translate(316, 232)">
                <rect x="0" y="14" width="7" height="36" fill="#070B1C" />
                <path class="torch-flame win-d1" d="M3.5,-4 C9,4 9,12 3.5,14 C-2,12 -2,4 3.5,-4 Z" />
              </g>
              <g transform="translate(636, 232)">
                <rect x="0" y="14" width="7" height="36" fill="#070B1C" />
                <path class="torch-flame win-d2" d="M3.5,-4 C9,4 9,12 3.5,14 C-2,12 -2,4 3.5,-4 Z" />
              </g>
              <g transform="translate(1276, 232)">
                <rect x="0" y="14" width="7" height="36" fill="#070B1C" />
                <path class="torch-flame win-d3" d="M3.5,-4 C9,4 9,12 3.5,14 C-2,12 -2,4 3.5,-4 Z" />
              </g>
              <g transform="translate(1596, 232)">
                <rect x="0" y="14" width="7" height="36" fill="#070B1C" />
                <path class="torch-flame win-d4" d="M3.5,-4 C9,4 9,12 3.5,14 C-2,12 -2,4 3.5,-4 Z" />
              </g>
            </g>
          </svg>

          <!-- Mobile Portrait 3-Layer Kampung Silhouette (masjid utuh di kanan) -->
          <svg class="village-svg village-portrait" viewBox="0 0 430 240" preserveAspectRatio="xMidYMax slice">
            <!-- 1. Lapisan Belakang: Bukit rendah & pepohonan -->
            <g fill="#18244E">
              <path d="M0,174 Q110,148 215,170 T430,162 L430,240 L0,240 Z" />
              <circle cx="48" cy="156" r="18" />
              <circle cx="72" cy="152" r="22" />
              <circle cx="190" cy="164" r="18" />
              <circle cx="215" cy="160" r="15" />
            </g>

            <!-- 2. Lapisan Tengah: Pohon kelapa, deretan rumah atap pelana (kiri) & Masjid utuh (kanan) -->
            <g>
              <g transform="translate(8, 100)">
                <path d="M12,110 Q8,66 16,28" stroke="#0F1736" stroke-width="5.5" stroke-linecap="round" fill="none" />
                <path d="M16,28 Q-4,20 -12,32 Q2,30 16,28 Z" fill="#0F1736" />
                <path d="M16,28 Q2,10 -6,14 Q6,20 16,28 Z" fill="#0F1736" />
                <path d="M16,28 Q28,8 40,16 Q26,20 16,28 Z" fill="#0F1736" />
                <path d="M16,28 Q36,22 44,36 Q28,30 16,28 Z" fill="#0F1736" />
              </g>
              <g transform="translate(46, 146)">
                <rect x="0" y="20" width="56" height="40" fill="#0F1736" />
                <polygon points="-5,20 28,-4 61,20" fill="#131D42" />
                <rect class="win-glow win-d1" x="10" y="30" width="9" height="11" rx="1.5" />
                <rect class="win-glow win-d3" x="37" y="30" width="9" height="11" rx="1.5" />
              </g>
              <g transform="translate(114, 154)">
                <rect x="0" y="18" width="50" height="36" fill="#0F1736" />
                <polygon points="-4,18 25,-3 54,18" fill="#131D42" />
                <rect class="win-glow win-d2" x="9" y="27" width="8" height="10" rx="1.5" />
                <rect class="win-glow win-d4" x="33" y="27" width="8" height="10" rx="1.5" />
              </g>

              <!-- Masjid utuh (kanan) -->
              <g transform="translate(216, 46)">
                <rect x="44" y="92" width="114" height="68" fill="#0F1736" />
                <path d="M58,92 C58,48 144,48 144,92 Z" fill="#0F1736" />
                <rect x="99.5" y="34" width="3" height="16" fill="#F6B93B" />
                <path d="M104,21 a7,7 0 1,0 5.5,11.5 A5.8,5.8 0 0,1 104,21Z" fill="#FFE27A" />
                <!-- Menara kiri -->
                <rect x="20" y="48" width="16" height="112" fill="#0F1736" />
                <rect x="17" y="68" width="22" height="4.5" rx="1.5" fill="#131D42" />
                <polygon points="17,48 28,24 39,48" fill="#0F1736" />
                <rect x="27" y="15" width="2.2" height="10" fill="#F6B93B" />
                <path d="M29.5,8 a4,4 0 1,0 3.2,6.5 A3.2,3.2 0 0,1 29.5,8Z" fill="#FFE27A" />
                <!-- Menara kanan -->
                <rect x="166" y="48" width="16" height="112" fill="#0F1736" />
                <rect x="163" y="68" width="22" height="4.5" rx="1.5" fill="#131D42" />
                <polygon points="163,48 174,24 185,48" fill="#0F1736" />
                <rect x="173" y="15" width="2.2" height="10" fill="#F6B93B" />
                <path d="M175.5,8 a4,4 0 1,0 3.2,6.5 A3.2,3.2 0 0,1 175.5,8Z" fill="#FFE27A" />
                <!-- Jendela masjid -->
                <rect class="win-glow win-d1" x="25" y="55" width="6" height="10" rx="2" />
                <rect class="win-glow win-d2" x="171" y="55" width="6" height="10" rx="2" />
                <path class="win-glow win-d3" d="M66,128 A7,7 0 0,1 80,128 V146 H66 Z" />
                <path class="win-glow win-d1" d="M93,122 A8,8 0 0,1 109,122 V146 H93 Z" />
                <path class="win-glow win-d4" d="M122,128 A7,7 0 0,1 136,128 V146 H122 Z" />
              </g>
            </g>

            <!-- 3. Lapisan Depan: Pagar, obor bambu & untaian lampu hangat -->
            <g>
              <path d="M0,204 Q72,216 144,202 T288,204 T430,202" fill="none" stroke="#070B1C" stroke-width="2" />
              <circle class="string-bulb win-d1" cx="36" cy="209" r="2.8" />
              <circle class="string-bulb win-d2" cx="74" cy="211" r="2.8" />
              <circle class="string-bulb win-d3" cx="112" cy="207" r="2.8" />
              <circle class="string-bulb win-d4" cx="182" cy="197" r="2.8" />
              <circle class="string-bulb win-d1" cx="220" cy="196" r="2.8" />
              <circle class="string-bulb win-d2" cx="256" cy="199" r="2.8" />
              <circle class="string-bulb win-d3" cx="326" cy="209" r="2.8" />
              <circle class="string-bulb win-d4" cx="364" cy="210" r="2.8" />
              <circle class="string-bulb win-d1" cx="400" cy="206" r="2.8" />

              <rect x="0" y="218" width="430" height="22" fill="#070B1C" />
              <rect x="0" y="210" width="430" height="4" fill="#070B1C" />
              <path d="M18,204 v16 M46,204 v16 M74,204 v16 M102,204 v16 M130,204 v16 M158,204 v16 M186,204 v16 M214,204 v16 M242,204 v16 M270,204 v16 M298,204 v16 M326,204 v16 M354,204 v16 M382,204 v16 M410,204 v16" stroke="#070B1C" stroke-width="4.5" stroke-linecap="round" />

              <g transform="translate(141, 184)">
                <rect x="0" y="12" width="5.5" height="28" fill="#070B1C" />
                <path class="torch-flame win-d2" d="M2.7,-3 C7,3 7,10 2.7,12 C-1.5,10 -1.5,3 2.7,-3 Z" />
              </g>
              <g transform="translate(285, 184)">
                <rect x="0" y="12" width="5.5" height="28" fill="#070B1C" />
                <path class="torch-flame win-d4" d="M2.7,-3 C7,3 7,10 2.7,12 C-1.5,10 -1.5,3 2.7,-3 Z" />
              </g>
            </g>
          </svg>
        </div>

        <div class="decor-layer decor-lanterns">
          <div class="menu-lantern menu-lantern-left">
            <svg viewBox="0 0 64 148" width="56" height="130">
              <line x1="32" y1="0" x2="32" y2="28" stroke="#F6B93B" stroke-width="3.5" />
              <circle cx="32" cy="28" r="5" fill="#E5A93B" stroke="#331F16" stroke-width="2.5" />
              <path d="M18 33 h28 l6 12 H12 z" fill="#8C5714" stroke="#331F16" stroke-width="3" stroke-linejoin="round" />
              <rect x="14" y="45" width="36" height="48" rx="12" fill="#F6B93B" stroke="#331F16" stroke-width="3" />
              <rect x="21" y="51" width="22" height="36" rx="7" fill="#FFF3D9" opacity="0.92" />
              <path d="M24 56 v26 M40 56 v26" stroke="#E5A93B" stroke-width="2" opacity="0.7" />
              <path d="M16 93 h32 l-8 12 H24 z" fill="#8C5714" stroke="#331F16" stroke-width="3" stroke-linejoin="round" />
              <line x1="32" y1="105" x2="32" y2="132" stroke="#C84534" stroke-width="4" stroke-linecap="round" />
              <circle cx="32" cy="134" r="4" fill="#FFE27A" stroke="#331F16" stroke-width="2" />
            </svg>
          </div>
          <div class="menu-lantern menu-lantern-right">
            <svg viewBox="0 0 64 148" width="56" height="130">
              <line x1="32" y1="0" x2="32" y2="28" stroke="#F6B93B" stroke-width="3.5" />
              <circle cx="32" cy="28" r="5" fill="#E5A93B" stroke="#331F16" stroke-width="2.5" />
              <path d="M18 33 h28 l6 12 H12 z" fill="#8C5714" stroke="#331F16" stroke-width="3" stroke-linejoin="round" />
              <rect x="14" y="45" width="36" height="48" rx="12" fill="#F6B93B" stroke="#331F16" stroke-width="3" />
              <rect x="21" y="51" width="22" height="36" rx="7" fill="#FFF3D9" opacity="0.92" />
              <path d="M24 56 v26 M40 56 v26" stroke="#E5A93B" stroke-width="2" opacity="0.7" />
              <path d="M16 93 h32 l-8 12 H24 z" fill="#8C5714" stroke="#331F16" stroke-width="3" stroke-linejoin="round" />
              <line x1="32" y1="105" x2="32" y2="132" stroke="#279A6A" stroke-width="4" stroke-linecap="round" />
              <circle cx="32" cy="134" r="4" fill="#FFE27A" stroke="#331F16" stroke-width="2" />
            </svg>
          </div>
        </div>
      </div>

      <div class="menu-shell">
        <header class="menu-title">
          <span class="edition-badge">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M14 3a9 9 0 1 0 7 14.5A7.5 7.5 0 0 1 14 3z" fill="#FFE27A" stroke="#331F16" stroke-width="2.6" stroke-linejoin="round" />
            </svg>
            Edisi Hari Raya
          </span>

          <div class="game-logo-wrap">
            <svg class="logo-ornament logo-ornament-left" viewBox="0 0 48 48" width="42" height="42" aria-hidden="true">
              <polygon points="24,4 44,24 24,44 4,24" fill="#49CF92" stroke="#331F16" stroke-width="3.5" stroke-linejoin="round" />
              <polygon points="24,11 37,24 24,37 11,24" fill="#279A6A" stroke="#FFE27A" stroke-width="2" stroke-linejoin="round" />
              <path d="M17 17 L31 31 M31 17 L17 31" stroke="#FFF3D9" stroke-width="2" opacity="0.65" />
            </svg>

            <h1 class="game-logo" aria-label="Takjil Shooter">
              <span class="logo-top">
                <span class="logo-top-stroke" aria-hidden="true">TAKJIL</span>
                <span class="logo-top-fill">TAKJIL</span>
              </span>
              <span class="logo-ribbon-wrap">
                <span class="logo-ribbon">SHOOTER</span>
              </span>
            </h1>

            <svg class="logo-ornament logo-ornament-right" viewBox="0 0 48 48" width="42" height="42" aria-hidden="true">
              <path d="M28 6a17 17 0 1 0 14 27.5A14 14 0 0 1 28 6z" fill="#FFE27A" stroke="#331F16" stroke-width="3.5" stroke-linejoin="round" />
              <polygon points="36,11 38,16 43,16.5 39,20 40,25 36,22.5 32,25 33,20 29,16.5 34,16" fill="#FFF3D9" stroke="#331F16" stroke-width="2" stroke-linejoin="round" />
            </svg>
          </div>

          <p class="game-tagline">Cocokkan takjil, jaga gerbang kampung!</p>
        </header>

        <div class="menu-stage-mascot" aria-hidden="true">
          <div class="mascot-glow"></div>
          <img class="float-ball fb-1" src="assets/images/balls/kurma.svg" alt="">
          <img class="float-ball fb-2" src="assets/images/balls/ketupat.svg" alt="">
          <div class="mascot-cannon-pedestal">
            <img class="mascot-cannon" src="assets/images/cannon/lantern-cannon.svg" alt="">
          </div>
          <img class="float-ball fb-3" src="assets/images/balls/nastar.svg" alt="">
          <img class="float-ball fb-4" src="assets/images/balls/kolak.svg" alt="">
          <img class="float-ball fb-5" src="assets/images/balls/lapis.svg" alt="">
        </div>

        <div class="menu-actions">
          <button id="btn-play" class="arcade-btn btn-primary btn-play-hero">Main</button>

          <div class="menu-secondary-grid">
            <button id="btn-howto" class="arcade-btn btn-secondary btn-menu-sec">Cara Main</button>
            <button id="btn-catalog" class="arcade-btn btn-secondary btn-menu-sec">Katalog</button>
            <button id="btn-settings" class="arcade-btn btn-secondary btn-menu-sec">Atur</button>
          </div>

          <div class="menu-footer-row">
            <a href="../index.html" id="btn-back-catalog" class="menu-link">
              <svg width="22" height="22" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <path d="M4 13L14 5L24 13V23C24 24.1 23.1 25 22 25H6C4.9 25 4 24.1 4 23V13Z" fill="#D4954B" stroke="#331F16" stroke-width="2.6" stroke-linejoin="round" />
                <path d="M2.5 13.5L14 4L25.5 13.5" stroke="#FFE27A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
                <path d="M2.5 13.5L14 4L25.5 13.5" stroke="#331F16" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
                <path d="M11 25V17.5C11 15.8 12.3 14.5 14 14.5C15.7 14.5 17 15.8 17 17.5V25H11Z" fill="#279A6A" stroke="#331F16" stroke-width="2.4" stroke-linejoin="round" />
                <circle cx="15.2" cy="20" r="1" fill="#FFE27A" />
              </svg>
              <span>Beranda</span>
            </a>

            <div class="menu-record" aria-label="Skor Rekor Terbaik">
              <span class="trophy-emblem" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
                  <path d="M8 5H20V12.5C20 15.8 17.3 18.5 14 18.5C10.7 18.5 8 15.8 8 12.5V5Z" fill="#FFD24A" stroke="#331F16" stroke-width="2.6" stroke-linejoin="round" />
                  <path d="M14 5H20V12.5C20 15.8 17.3 18.5 14 18.5V5Z" fill="#FFAE1F" />
                  <path d="M8 5H20V12.5C20 15.8 17.3 18.5 14 18.5C10.7 18.5 8 15.8 8 12.5V5Z" stroke="#331F16" stroke-width="2.6" stroke-linejoin="round" />
                  <path d="M8 7.5H5.2C4.1 7.5 3.2 8.4 3.2 9.5V10.8C3.2 12.7 4.7 14.2 6.6 14.2H8" stroke="#331F16" stroke-width="2.4" stroke-linecap="round" />
                  <path d="M20 7.5H22.8C23.9 7.5 24.8 8.4 24.8 9.5V10.8C24.8 12.7 23.3 14.2 21.4 14.2H20" stroke="#331F16" stroke-width="2.4" stroke-linecap="round" />
                  <rect x="12" y="18" width="4" height="4" fill="#F6B93B" stroke="#331F16" stroke-width="2.2" />
                  <rect x="8.5" y="21.5" width="11" height="3.5" rx="1.5" fill="#C98216" stroke="#331F16" stroke-width="2.4" />
                  <path d="M15.2 8.2a3.2 3.2 0 1 0 2.5 5.1A2.7 2.7 0 0 1 15.2 8.2Z" fill="#FFF3D9" />
                </svg>
              </span>
              <span class="record-label">Rekor</span>
              <strong id="menu-best-score">0</strong>
            </div>
          </div>
        </div>
      </div>
    `;

    container.appendChild(this.el);
    this.bestScoreEl = this.el.querySelector('#menu-best-score');

    this.el.querySelector('#btn-play').addEventListener('click', onPlay);
    this.el.querySelector('#btn-howto').addEventListener('click', onHowToPlay);
    this.el.querySelector('#btn-catalog').addEventListener('click', onCatalog);
    this.el.querySelector('#btn-settings').addEventListener('click', onSettings);
  }

  show(bestScore) {
    this.el.classList.remove('hidden');
    this._countUp(bestScore);
  }

  hide() {
    cancelAnimationFrame(this.countFrame);
    this.el.classList.add('hidden');
  }

  _countUp(target) {
    cancelAnimationFrame(this.countFrame);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion || target <= 0) {
      this.bestScoreEl.textContent = target.toLocaleString('id-ID');
      return;
    }

    const delay = 500;
    const duration = 850;
    const startTime = performance.now() + delay;
    this.bestScoreEl.textContent = '0';

    const tick = (now) => {
      const progress = Math.min(1, Math.max(0, (now - startTime) / duration));
      const eased = 1 - Math.pow(1 - progress, 3);
      this.bestScoreEl.textContent = Math.round(target * eased).toLocaleString('id-ID');
      if (progress < 1) this.countFrame = requestAnimationFrame(tick);
    };

    this.countFrame = requestAnimationFrame(tick);
  }
}