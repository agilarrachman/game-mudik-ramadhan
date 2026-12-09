export const BOARD_PATH_CONFIG = {
  boardWidth: 800,
  boardHeight: 1000,
  cannon: { x: 400, y: 555 },

  // Single 4:5 spiral + hairpin path used identically on desktop and mobile (~4,350 px)
  // Minimum spacing between parallel turns >= 96 px so balls never visually touch adjacent lanes
  waypoints: [
    { x: 75, y: 110 },
    { x: 260, y: 82 },
    { x: 540, y: 82 },
    { x: 710, y: 135 },
    { x: 725, y: 295 },
    { x: 718, y: 520 },
    { x: 710, y: 745 },
    { x: 645, y: 895 },
    { x: 400, y: 922 },
    { x: 155, y: 895 },
    { x: 82, y: 745 },
    { x: 78, y: 515 },
    { x: 88, y: 310 },
    { x: 205, y: 205 },
    { x: 430, y: 195 },
    { x: 595, y: 245 },
    { x: 615, y: 410 },
    { x: 605, y: 635 },
    { x: 525, y: 785 },
    { x: 300, y: 795 },
    { x: 192, y: 675 },
    { x: 192, y: 465 },
    { x: 265, y: 340 },
    { x: 445, y: 335 },
    { x: 495, y: 425 },
  ],

  // 3 strategic Ramadan Village tunnels along the single path
  tunnels: [
    { type: 'bridge', startRatio: 0.23, endRatio: 0.29 },
    { type: 'pendopo', startRatio: 0.56, endRatio: 0.62 },
    { type: 'gapura', startRatio: 0.84, endRatio: 0.90 },
  ],

  // Top-down village landmarks positioned inside board & outer margins (never overlapping path)
  landmarks: {
    pond: { x: 400, y: 420, rx: 58, ry: 34 },
    mosque: { x: 400, y: 40 },
    houses: [
      { x: -115, y: 180, w: 120, h: 86, rot: 0.08 },
      { x: -120, y: 540, w: 130, h: 92, rot: -0.05 },
      { x: 915, y: 210, w: 125, h: 88, rot: -0.07 },
      { x: 910, y: 620, w: 128, h: 90, rot: 0.06 },
    ],
    trees: [
      { x: -65, y: 70, r: 34 },
      { x: -80, y: 360, r: 40 },
      { x: -75, y: 810, r: 36 },
      { x: 870, y: 95, r: 38 },
      { x: 875, y: 430, r: 34 },
      { x: 865, y: 830, r: 40 },
      { x: 155, y: 955, r: 24 },
      { x: 645, y: 955, r: 24 },
    ],
  },
};
