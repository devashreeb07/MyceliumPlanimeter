import { Game } from './game.js';
import { StorageManager } from './storage.js';
import { AudioManager } from './audio.js';
import { UIManager } from './ui.js';

document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    console.error('Game canvas element #game-canvas not found.');
    return;
  }

  const game = new Game(canvas);
  game.storage = new StorageManager();
  game.audio = new AudioManager(game.storage.data.soundEnabled);
  game.ui = new UIManager(game);
  game.init();

  window.__HYPHAE_GAME__ = game;
});
