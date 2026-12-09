import { Game } from './core/Game.js';

window.addEventListener('DOMContentLoaded', () => {
  const game = new Game();
  window.__takjilGame = game;
  game.init().catch((err) => {
    console.error('Failed to initialize Takjil Shooter:', err);
  });
});
