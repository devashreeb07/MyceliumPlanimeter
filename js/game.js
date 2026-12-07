import { ParticleSystem } from './particles.js';

export const GAME_STATES = Object.freeze({
  MENU: 'MENU',
  LEVEL_SELECT: 'LEVEL_SELECT',
  TUTORIAL: 'TUTORIAL',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
  GAME_COMPLETE: 'GAME_COMPLETE'
});

/**
 * Core Game Orchestrator
 * Manages requestAnimationFrame loop, delta-time updates, responsive Canvas scaling,
 * and state transitions across all game screens.
 */
export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.state = GAME_STATES.MENU;
    this.particles = new ParticleSystem();

    this.width = 1280;
    this.height = 720;
    this.dpr = 1;
    this.rafId = null;
    this.lastTimestamp = 0;

    // Subsystems (wired incrementally across modules)
    this.grid = null;
    this.player = null;
    this.territory = null;
    this.barriers = null;
    this.obstacles = null;
    this.controls = null;
    this.ui = null;
    this.audio = null;
    this.scoring = null;
    this.storage = null;

    this.boundResize = () => this.resizeCanvas();
    this.boundLoop = (ts) => this.loop(ts);
  }

  init() {
    this.resizeCanvas();
    this.particles.init(this.width, this.height);
    window.addEventListener('resize', this.boundResize);

    if (this.ui) {
      this.ui.syncState(this.state);
    }
    this.startLoop();
  }

  resizeCanvas() {
    const rect = this.canvas.parentElement
      ? this.canvas.parentElement.getBoundingClientRect()
      : { width: window.innerWidth, height: window.innerHeight };

    this.width = Math.max(320, Math.floor(rect.width));
    this.height = Math.max(320, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.particles.resize(this.width, this.height);

    if (this.grid) {
      const topInset = this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED ? 78 : 24;
      const bottomInset = this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED ? 42 : 24;
      this.grid.computeLayout(this.width, this.height, topInset, bottomInset);
    }
  }

  setState(newState) {
    this.state = newState;
    this.resizeCanvas();
    if (this.ui) {
      this.ui.syncState(newState);
    }
  }

  startLoop() {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.boundLoop);
  }

  stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  loop(timestamp) {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.boundLoop);
  }

  update(dt) {
    this.particles.update(dt);
    if (this.state === GAME_STATES.PLAYING) {
      if (this.barriers) this.barriers.update(dt);
      if (this.obstacles) this.obstacles.update(dt);
      if (this.player) this.player.update(dt);
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    this.particles.renderBackground(ctx);

    if (
      this.grid &&
      (this.state === GAME_STATES.PLAYING ||
        this.state === GAME_STATES.PAUSED ||
        this.state === GAME_STATES.LEVEL_COMPLETE ||
        this.state === GAME_STATES.GAME_OVER)
    ) {
      this.grid.render(ctx);
      if (this.barriers) this.barriers.render(ctx, this.grid);
      if (this.territory) this.territory.render(ctx, this.grid);
      if (this.obstacles) this.obstacles.render(ctx, this.grid);
      if (this.player) this.player.render(ctx, this.grid);
    }

    this.particles.renderForeground(ctx);
  }
}
