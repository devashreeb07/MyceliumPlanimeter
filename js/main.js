import { Game } from './game.js';

document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    console.error('Game canvas element #game-canvas not found.');
    return;
  }

  const game = new Game(canvas);
  game.init();
  window.__HYPHAE_GAME__ = game;
});
