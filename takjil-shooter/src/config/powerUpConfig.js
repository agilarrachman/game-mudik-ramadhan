export const SPECIAL_BALL_TYPES = {
  ICE: 'ice',
  BOMB: 'bomb',
  REWIND: 'rewind',
  DOUBLE: 'double',
};

export const POWERUP_CONFIG = {
  firstSpawnMinTime: 15,
  firstSpawnMaxTime: 25,
  spawnIntervalMin: 15,
  spawnIntervalMax: 25,
  maxSpecialsInChain: 2,
  minBallsBetweenSpecials: 12,

  debugSpawnInterval: 4.5,
  debugMaxSpecialsInChain: 4,
  debugMinBallsBetween: 4,

  types: {
    ice: { unlockTime: 0, weight: 0.35 },
    bomb: { unlockTime: 0, weight: 0.3 },
    double: { unlockTime: 30, weight: 0.2 },
    rewind: { unlockTime: 45, weight: 0.15 },
  },

  ice: {
    duration: 10,
    speedMultiplier: 0.4,
    recoveryDuration: 1,
    color: '#6CCFF6',
    shade: '#3E9BC4',
    label: 'Lambat!',
  },

  bomb: {
    radiusInBalls: 5,
    explosionDuration: 0.45,
    color: '#D8503F',
    shade: '#9A2E21',
    label: 'Boom!',
  },

  rewind: {
    ballsDistance: 14,
    duration: 2.2,
    minFrontDistance: 96,
    color: '#9B6BFF',
    shade: '#6A3EC9',
    label: 'Mundur!',
  },

  double: {
    shots: 5,
    color: '#2FB5A0',
    shade: '#1E8573',
    label: 'Tembak Ganda!',
  },
};

export const SPECIAL_CATALOG = [
  {
    id: 'ice',
    name: 'Slow (Es)',
    badgeSrc: 'assets/images/effects/badge-ice.svg',
    baseBallSrc: 'assets/images/balls/kurma.svg',
    description: `Memperlambat seluruh rantai menjadi ${Math.round(
      POWERUP_CONFIG.ice.speedMultiplier * 100
    )}% kecepatan selama ${POWERUP_CONFIG.ice.duration} detik. Aktif saat bola ini ikut terhapus dalam sebuah match.`,
    tip: 'Simpan untuk saat rantai sudah dekat gerbang agar punya waktu menyusun match.',
  },
  {
    id: 'bomb',
    name: 'Bomb (Bom)',
    badgeSrc: 'assets/images/effects/badge-bomb.svg',
    baseBallSrc: 'assets/images/balls/kolak.svg',
    description: `Meledak dan menghapus bola dalam radius ${POWERUP_CONFIG.bomb.radiusInBalls} bola di sekitarnya. Aktif saat bola ini ikut terhapus dalam sebuah match.`,
    tip: 'Paling efektif di tengah rantai yang padat. Ledakan dapat memicu chain reaction.',
  },
  {
    id: 'rewind',
    name: 'Rewind (Mundur)',
    badgeSrc: 'assets/images/effects/badge-rewind.svg',
    baseBallSrc: 'assets/images/balls/ketupat.svg',
    description: `Menarik seluruh rantai mundur sejauh sekitar ${POWERUP_CONFIG.rewind.ballsDistance} bola menjauhi gerbang selama ${POWERUP_CONFIG.rewind.duration} detik. Bola baru berhenti muncul sampai rantai maju kembali. Aktif saat bola ini ikut terhapus dalam sebuah match.`,
    tip: 'Penyelamat saat rantai hampir mencapai gerbang.',
  },
  {
    id: 'double',
    name: 'Double (Tembak Ganda)',
    badgeSrc: 'assets/images/effects/badge-double.svg',
    baseBallSrc: 'assets/images/balls/nastar.svg',
    description: `${POWERUP_CONFIG.double.shots} tembakan berikutnya keluar dua bola beruntun dalam satu garis (depan dan belakang). Bola kedua menyusul tepat di belakang bola pertama. Aktif saat bola ini ikut terhapus dalam sebuah match.`,
    tip: 'Bola kedua mengenai titik yang sama setelah bola pertama masuk, cocok untuk melengkapi match atau memicu chain reaction.',
  },
];