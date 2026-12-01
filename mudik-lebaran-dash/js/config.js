const CONFIG = {
  CAMERA_POS: { x: 0, y: 4.2, z: 7.5 },
  CAMERA_TARGET: { x: 0, y: 0.8, z: -10 },
  FOV_BASE: 60,
  // Maksimum saat kecepatan tinggi
  FOV_MAX: 72,
  PIXEL_RATIO_MAX: 2,

  // Mode etalase halaman awal: mobil diam, jalan bergulir, kamera berayun
  MENU_SPEED: 12,
  MENU_CAM_FOV: 52,
  MENU_CAM_RADIUS: 6.4,
  MENU_CAM_HEIGHT: 2.5,
  MENU_CAM_SWAY: 0.55,
  MENU_CAM_RATE: 0.32,
  MENU_CAM_TARGET: { x: 0, y: 1.0, z: -0.4 },

  LANE_COUNT: 3,
  LANE_WIDTH: 2.2,
  ROAD_WIDTH: 8.0,
  ROAD_LENGTH: 240,
  ROAD_SEGMENTS: 4,
  // 1 km = 400 unit dunia
  UNIT_PER_KM: 400,

  SPEED_START: 18,
  SPEED_MAX: 52,
  ACCEL: 0.45,
  OBSTACLE_SPEED: 8,
  // Tampilan km/jam = speed * KMH_FACTOR
  KMH_FACTOR: 3.2,

  SPAWN_DISTANCE: 140,
  MIN_REACTION_T_START: 0.90,
  MIN_REACTION_T_END: 0.55,
  MIN_REACTION_T_MIN: 0.50,
  LANE_CHANGE_TIME: 0.15,
  OBSTACLE_MIN_LENGTH: 2.6,
  OBSTACLE_MAX_LENGTH: 4.6,
  OBSTACLE_MARGIN: 1.2,

  // Peluang 2 jalur terisi bersamaan
  DENSITY_MIN: 0.0,
  DENSITY_MAX: 0.4,

  HITBOX_SHRINK: 0.12,

  CHECKPOINT_INTERVAL_KM: 5,
  CHECKPOINTS: [
    { km: 0, nama: 'Jakarta', desc: 'Titik awal perjalanan' },
    { km: 5, nama: 'Cikampek', desc: 'Gerbang tol menuju timur' },
    { km: 10, nama: 'Cirebon', desc: 'Kota udang dan batik mega mendung' },
    { km: 15, nama: 'Brebes', desc: 'Sentra telur asin dan bawang merah' },
    { km: 20, nama: 'Semarang', desc: 'Kota Lawang Sewu' },
    { km: 25, nama: 'Surabaya', desc: 'Kota Pahlawan' },
    { km: 30, nama: 'Kampung Halaman', desc: 'Selamat datang, perjalanan mudik selesai' },
  ],

  LANE_ANIM_MS: 150,
  LANE_ROLL_MAX: 0.22,
  LANE_YAW_MAX: 0.18,

  SUSPENSION_FREQ: 2.4,
  SUSPENSION_AMP: 0.04,
  WHEEL_RADIUS: 0.34,

  CRASH_SLOW_FACTOR: 0.18,
  CRASH_SLOW_DURATION: 0.55,
  CRASH_SHAKE_AMP: 0.25,
  CRASH_SHAKE_FREQ: 18,
  CRASH_SPIN_SPEED: 4.5,
  CRASH_FLY_SPEED: 3.2,

  SPEED_SHAKE_AMP: 0.012,
  SPEED_SHAKE_FREQ: 14,

  DUST_COUNT: 12,
  DUST_LIFETIME: 0.6,

  DECORATION_POOL_SIZE: 60,
  TREE_TYPES: ['round', 'palm'],
  FOG_NEAR: 60,
  FOG_FAR: 180,

  ENGINE_FREQ_MIN: 110,
  ENGINE_FREQ_MAX: 420,
  MUSIC_VOLUME: 0.5,
  SFX_VOLUME: 0.8,
  ENGINE_VOLUME: 0.5,

  HUD_MAX_WIDTH: 480,
  MODAL_MAX_WIDTH: 420,
  BTN_MIN_SIZE: 44,

  COLOR: {
    PLAYER: '#FF9A3C',
    OBSTACLE: ['#5ED3A8', '#5BB8F5', '#FFD34D', '#FF7A8A', '#A98BF0', '#A8D84E', '#F0525C', '#3CC5C9'],
    SKY_TOP: '#7CC8FF',
    SKY_BTM: '#CBEBFF',
    GRASS: '#8FD14F',
    ROAD: '#4A5160',
    MARKING: '#FFF6E0',
    HILL_A: '#6FBF73',
    HILL_B: '#4FA36B',
    PADDY: '#F2C14E',
    ROOF_TONE: '#F6E3B8',
    NAVY: '#1F2A44',
    CREAM: '#FFF4DA',
    GREEN: '#2E9E6B',
    ORANGE: '#FF9A3C',
  },

  VEHICLE_TYPES: [
    { id: 'hatchback', label: 'Mini Hatchback', w: 1.55, h: 1.45, l: 2.6, minKm: 0 },
    { id: 'van', label: 'Mini Van', w: 1.60, h: 1.75, l: 3.2, minKm: 2 },
    { id: 'bus', label: 'Bus Mudik', w: 1.70, h: 2.00, l: 4.6, minKm: 5 },
    { id: 'truck', label: 'Truk Bak Mini', w: 1.60, h: 1.70, l: 3.8, minKm: 8 },
  ],

  // Batas atas delta time agar loop tidak loncat jauh
  DELTA_MAX: 0.050,

  SPAWN_SIM_COUNT: 1000,
};

CONFIG.getKotaState = function (jarakKm) {
  const cps = CONFIG.CHECKPOINTS;
  let index = 0;
  for (let i = cps.length - 1; i >= 0; i--) {
    if (jarakKm >= cps[i].km) { index = i; break; }
  }
  const isLast = (index === cps.length - 1);
  const awalKm = cps[index].km;
  const akhirKm = isLast ? awalKm : cps[index + 1].km;
  const progres = isLast
    ? 1.0
    : Math.max(0, Math.min(1, (jarakKm - awalKm) / (akhirKm - awalKm)));
  const sisaKm = isLast ? 0 : Math.max(0, akhirKm - jarakKm);
  const namaBerikutnya = isLast ? '' : cps[index + 1].nama;
  return { index, nama: cps[index].nama, desc: cps[index].desc, awalKm, akhirKm, progres, sisaKm, namaBerikutnya, isLast };
};

if (typeof module !== 'undefined') module.exports = CONFIG;