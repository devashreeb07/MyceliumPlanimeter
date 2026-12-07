import { GAME_STATES } from './game.js';

/**
 * Keyboard & Mouse Input Controller
 * Handles WASD/Arrows, Space, Enter, R, Escape, and Canvas mouse click/hover
 * without conflicting inputs.
 */
export class Controls {
  constructor(game) {
    this.game = game;
    this.canvas = game.canvas;
    this.lastMoveTime = 0;
    this.moveCooldownMs = 95;
    this.activeKey = null;

    this.onKeyDown = (e) => this.handleKeyDown(e);
    this.onKeyUp = (e) => this.handleKeyUp(e);
    this.onMouseMove = (e) => this.handleMouseMove(e);
    this.onMouseDown = (e) => this.handleMouseDown(e);
    this.onMouseLeave = () => {
      if (this.game.grid) this.game.grid.hoveredNode = null;
    };
  }

  attach() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    this.canvas.addEventListener('mouseleave', this.onMouseLeave);
  }

  detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    this.canvas.removeEventListener('mouseleave', this.onMouseLeave);
  }

  handleKeyUp(e) {
    if (this.activeKey === e.code) {
      this.activeKey = null;
    }
  }

  handleKeyDown(e) {
    const state = this.game.state;
    const code = e.code;

    // Global shortcuts
    if (code === 'Escape') {
      if (state === GAME_STATES.PLAYING) {
        e.preventDefault();
        this.game.pauseGame();
        return;
      }
      if (state === GAME_STATES.PAUSED) {
        e.preventDefault();
        this.game.resumeGame();
        return;
      }
    }

    if (code === 'KeyR' && !e.repeat) {
      if (
        state === GAME_STATES.PLAYING ||
        state === GAME_STATES.PAUSED ||
        state === GAME_STATES.GAME_OVER
      ) {
        e.preventDefault();
        this.game.restartLevel();
        return;
      }
    }

    if (code === 'Enter' && !e.repeat) {
      if (state === GAME_STATES.LEVEL_COMPLETE) {
        e.preventDefault();
        this.game.nextLevel();
        return;
      }
      if (state === GAME_STATES.GAME_OVER) {
        e.preventDefault();
        this.game.restartLevel();
        return;
      }
    }

    if (state !== GAME_STATES.PLAYING) return;

    if (code === 'Space' && !e.repeat) {
      e.preventDefault();
      if (typeof this.game.toggleTraceAnchor === 'function') {
        this.game.toggleTraceAnchor();
      }
      return;
    }

    // Movement keys (WASD + Arrows)
    let dx = 0;
    let dy = 0;
    if (code === 'ArrowUp' || code === 'KeyW') dy = -1;
    else if (code === 'ArrowDown' || code === 'KeyS') dy = 1;
    else if (code === 'ArrowLeft' || code === 'KeyA') dx = -1;
    else if (code === 'ArrowRight' || code === 'KeyD') dx = 1;
    else return;

    e.preventDefault();

    const now = performance.now();
    if (e.repeat && now - this.lastMoveTime < this.moveCooldownMs) {
      return;
    }
    if (this.activeKey && this.activeKey !== code && e.repeat) {
      return;
    }

    this.activeKey = code;
    this.lastMoveTime = now;
    if (typeof this.game.attemptPlayerStep === 'function') {
      this.game.attemptPlayerStep(dx, dy);
    }
  }

  getCanvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  handleMouseMove(e) {
    if (this.game.state !== GAME_STATES.PLAYING || !this.game.grid) return;
    const { x, y } = this.getCanvasCoords(e);
    const node = this.game.grid.screenToNode(x, y, 0.44);
    this.game.grid.hoveredNode = node;
  }

  handleMouseDown(e) {
    if (e.button !== 0) return;
    if (this.game.state !== GAME_STATES.PLAYING || !this.game.grid || !this.game.player) return;

    const { x, y } = this.getCanvasCoords(e);
    const node = this.game.grid.screenToNode(x, y, 0.45);
    if (!node) return;

    const px = this.game.player.nx;
    const py = this.game.player.ny;

    // Clicking the player's current node toggles Anchor / Trace
    if (node.x === px && node.y === py) {
      if (typeof this.game.toggleTraceAnchor === 'function') {
        this.game.toggleTraceAnchor();
      }
      return;
    }

    const dx = node.x - px;
    const dy = node.y - py;
    if (Math.abs(dx) + Math.abs(dy) === 1) {
      if (typeof this.game.attemptPlayerStep === 'function') {
        this.game.attemptPlayerStep(dx, dy);
      }
    }
  }
}
