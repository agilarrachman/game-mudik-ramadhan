export const DIFFICULTY_CONFIG = {
  // Keyframes interpolated smoothly (ease-out / piecewise linear) by survival time in seconds
  keyframes: [
    { time: 0, speed: 40, spawnInterval: 0.60, initialBalls: 12, colorCount: 4 },
    { time: 60, speed: 44, spawnInterval: 0.56, initialBalls: 14, colorCount: 4 },
    { time: 90, speed: 49, spawnInterval: 0.53, initialBalls: 16, colorCount: 5 },
    { time: 180, speed: 60, spawnInterval: 0.46, initialBalls: 20, colorCount: 5 },
    { time: 210, speed: 65, spawnInterval: 0.44, initialBalls: 22, colorCount: 6 },
    { time: 360, speed: 82, spawnInterval: 0.36, initialBalls: 26, colorCount: 6 },
    { time: 540, speed: 95, spawnInterval: 0.32, initialBalls: 30, colorCount: 6 },
  ],
  maxChainRatioForColorUnlock: 0.6,
  maxColors: 6,
  minColors: 4,
  maxSpeed: 95,
  minSpawnInterval: 0.32,
  maxDifficultyTime: 540,
};
