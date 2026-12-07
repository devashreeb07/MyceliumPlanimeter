import { ParticleSystem } from './particles.js';
import { Grid } from './grid.js';
import { PlayerWheel } from './player.js';
import { TerritoryManager } from './territory.js';
import { BarrierSystem } from './barriers.js';
import { ObstacleSystem } from './obstacles.js';
import { CollisionSystem } from './collision.js';
import { Controls } from './controls.js';
import { ScoringSystem } from './scoring.js';
import { getLevelConfig, applyLevelToGrid } from './levels.js';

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
 * level lifecycle, movement, territory validation, collisions, and state transitions.
 */
export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.state = GAME_STATES.MENU;

    this.particles = new ParticleSystem();
    this.grid = new Grid(6, 5);
    this.player = new PlayerWheel(0, 0);
    this.territory = new TerritoryManager();
    this.barriers = new BarrierSystem();
    this.obstacles = new ObstacleSystem();
    this.collision = new CollisionSystem();
    this.controls = new Controls(this);

    this.width = 1280;
    this.height = 720;
    this.dpr = 1;
    this.rafId = null;
    this.lastTimestamp = 0;

    // Active level session state
    this.currentLevelId = 1;
    this.currentLevel = null;
    this.objectiveIndex = 0;
    this.capturedAreaTotal = 0;
    this.targetAreaTotal = 0;
    this.energy = 0;
    this.maxEnergy = 1;
    this.attempts = 0;
    this.maxAttempts = 1;
    this.timeRemaining = null;
    this.levelScore = 0;
    this.invulnTimer = 0;
    this.mistakes = 0;
    this.failureReason = '';
    this.tutorialBannerText = '';
    this.lastScoreBreakdown = null;

    // External managers wired in later commits
    this.ui = null;
    this.audio = null;
    this.scoring = new ScoringSystem();
    this.storage = null;

    this.boundResize = () => this.resizeCanvas();
    this.boundLoop = (ts) => this.loop(ts);
  }

  init() {
    this.resizeCanvas();
    this.particles.init(this.width, this.height);
    this.controls.attach();
    window.addEventListener('resize', this.boundResize);

    this.barriers.onPhaseChange = (nextPhase) => {
      if (this.audio) this.audio.playBarrierShift(nextPhase);
    };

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
      const activeHud = this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED;
      let topInset = 24;
      let bottomInset = 24;
      if (activeHud) {
        const hudEl = document.getElementById('gameplay-hud');
        const footerEl = document.getElementById('hud-footer');
        const hudH = hudEl && !hudEl.classList.contains('hidden') ? hudEl.getBoundingClientRect().height : 64;
        const footH = footerEl && !footerEl.classList.contains('hidden') ? footerEl.getBoundingClientRect().height : 36;
        topInset = Math.max(68, Math.ceil(hudH) + 18);
        bottomInset = Math.max(40, Math.ceil(footH) + 18);
      }
      this.grid.computeLayout(this.width, this.height, topInset, bottomInset);
    }
  }

  setState(newState) {
    this.state = newState;
    if (this.ui) {
      this.ui.syncState(newState);
    }
    this.resizeCanvas();
  }

  startLevel(levelId) {
    const level = getLevelConfig(levelId);
    this.currentLevelId = level.id;
    this.currentLevel = level;
    this.objectiveIndex = 0;
    this.capturedAreaTotal = 0;
    this.targetAreaTotal = level.objectives.reduce((sum, o) => sum + o.targetArea, 0);
    this.energy = level.energy;
    this.maxEnergy = level.energy;
    this.attempts = level.attempts;
    this.maxAttempts = level.attempts;
    this.timeRemaining = level.timeLimit;
    this.levelScore = 0;
    this.invulnTimer = 0.6;
    this.mistakes = 0;
    this.failureReason = '';

    applyLevelToGrid(level, this.grid);
    this.player.reset(level.startNode.x, level.startNode.y);
    this.territory.reset();
    this.barriers.configure(level.barriers);
    this.obstacles.configure(level.spores);

    this.tutorialBannerText = level.tutorialHints ? level.tutorialHints[0] : '';
    this.setState(GAME_STATES.PLAYING);
    this.updateHud();
  }

  restartLevel() {
    if (this.audio) this.audio.playClick();
    this.startLevel(this.currentLevelId);
  }

  pauseGame() {
    if (this.state !== GAME_STATES.PLAYING) return;
    if (this.audio) this.audio.playClick();
    this.setState(GAME_STATES.PAUSED);
  }

  resumeGame() {
    if (this.state !== GAME_STATES.PAUSED) return;
    if (this.audio) this.audio.playClick();
    this.setState(GAME_STATES.PLAYING);
  }

  nextLevel() {
    if (this.audio) this.audio.playClick();
    const nextId = this.currentLevelId + 1;
    const nextCfg = getLevelConfig(nextId);
    if (nextCfg && nextCfg.id === nextId) {
      this.startLevel(nextId);
    } else {
      this.setState(GAME_STATES.GAME_COMPLETE);
    }
  }

  getCurrentObjective() {
    if (!this.currentLevel) return null;
    return this.currentLevel.objectives[this.objectiveIndex] || null;
  }

  toggleTraceAnchor() {
    if (this.state !== GAME_STATES.PLAYING) return;
    if (this.territory.active) {
      this.territory.cancelTrace();
      this.player.isTracing = false;
      this.showToast('Trace anchor lifted.', 'info');
      if (this.currentLevel?.tutorialHints) {
        this.tutorialBannerText = this.currentLevel.tutorialHints[0];
      }
    } else {
      this.territory.startTrace(this.player.nx, this.player.ny);
      this.player.isTracing = true;
      this.showToast(`Anchored at (${this.player.nx}, ${this.player.ny}) — trace a closed loop!`, 'info');
      if (this.currentLevel?.tutorialHints) {
        this.tutorialBannerText = this.currentLevel.tutorialHints[1];
      }
    }
    if (this.audio) this.audio.playClick();
    this.updateHud();
  }

  attemptPlayerStep(dx, dy) {
    if (this.state !== GAME_STATES.PLAYING || !this.currentLevel) return;
    if (!this.player.canStep(dx, dy, this.grid)) {
      this.showToast('No hyphae connection along that path.', 'error');
      return;
    }

    const tx = this.player.nx + dx;
    const ty = this.player.ny + dy;
    const edge = this.grid.getEdge(this.player.nx, this.player.ny, tx, ty);

    // Barrier traversal check
    const barrierCheck = this.collision.checkBarrierTraversal(edge, this.barriers);
    if (!barrierCheck.allowed) {
      this.handleHazardPenalty(`Blocked by ${barrierCheck.phase} barrier!`, 'BARRIER_COLLISION');
      return;
    }

    const moveCost = (this.currentLevel.energyPerMove ?? 1) + barrierCheck.extraEnergy;
    if (this.energy < moveCost) {
      this.triggerGameOver('Energy depleted before completing all territories.');
      return;
    }

    this.energy = Math.max(0, this.energy - moveCost);
    this.player.stepTo(tx, ty);
    if (this.audio) this.audio.playMove();

    if (barrierCheck.phase === 'AMBER') {
      this.showToast(`Amber warning: +${barrierCheck.extraEnergy} extra energy drained.`, 'info');
    }

    // Advance boundary trace if anchored
    if (this.territory.active) {
      const res = this.territory.advanceTo(tx, ty);
      if (res.action === 'closed') {
        this.resolveClosedBoundary(res.cycle);
      } else if (res.action === 'backtrack') {
        this.showToast('Stepped back one segment.', 'info');
      } else if (this.currentLevel.tutorialHints && this.objectiveIndex === 0) {
        this.tutorialBannerText = this.currentLevel.tutorialHints[2];
      }
    }

    if (this.state === GAME_STATES.PLAYING && this.energy <= 0) {
      this.triggerGameOver('Energy depleted before enclosing the target territory.');
      return;
    }

    this.updateHud();
  }

  resolveClosedBoundary(cycle) {
    const obj = this.getCurrentObjective();
    if (!obj) return;

    const evalResult = this.territory.evaluateEnclosure(cycle, this.grid, obj.targetArea);
    this.territory.cancelTrace();
    this.player.isTracing = false;

    if (!evalResult.valid) {
      const msgMap = {
        CONTAINS_BLOCKED: 'Invalid boundary: enclosed blocked chitin rock!',
        CONTAINS_SPORE_CELL: 'Invalid boundary: enclosed spore-occupied cell!',
        ALREADY_CAPTURED: 'Invalid boundary: territory already captured!',
        AREA_MISMATCH: `Area mismatch: enclosed ${evalResult.area} units (need ${obj.targetArea}).`,
        INVALID_BOUNDARY: 'Invalid boundary loop.',
        DEGENERATE_LOOP: 'Loop enclosed zero area.'
      };
      this.handleHazardPenalty(msgMap[evalResult.reason] || 'Invalid territory enclosure.', 'INVALID_TRACE');
      return;
    }

    // Successful exact territory capture!
    this.territory.commitCapture(evalResult.cells, this.grid);
    this.capturedAreaTotal = this.grid.getCapturedCount();

    const rewardEnergy = this.currentLevel.energyRewardPerCapture ?? 0;
    this.energy = Math.min(this.maxEnergy, this.energy + rewardEnergy);

    const centroidPx = {
      x: this.grid.originX + evalResult.centroid.x * this.grid.cellSize,
      y: this.grid.originY + evalResult.centroid.y * this.grid.cellSize
    };
    this.particles.spawnCaptureBurst(centroidPx.x, centroidPx.y, '#34d399', 28);
    if (this.audio) this.audio.playCapture();

    if (this.scoring) {
      this.levelScore += this.scoring.scoreCapture(evalResult.area, this.mistakes);
    } else {
      this.levelScore += evalResult.area * 100;
    }

    this.objectiveIndex += 1;
    if (this.objectiveIndex >= this.currentLevel.objectives.length) {
      this.handleLevelComplete();
    } else {
      const nextObj = this.getCurrentObjective();
      this.showToast(
        `Captured ${evalResult.area} units! Next target: ${nextObj.targetArea} units.`,
        'success'
      );
      if (this.currentLevel.tutorialHints && this.currentLevel.tutorialHints[3]) {
        this.tutorialBannerText = this.currentLevel.tutorialHints[3];
      }
    }
  }

  handleHazardPenalty(message, penaltyType) {
    this.attempts = Math.max(0, this.attempts - 1);
    this.mistakes += 1;
    this.invulnTimer = 1.0;
    this.territory.cancelTrace();
    this.player.isTracing = false;
    this.player.triggerHitFlash();

    const pos = this.player.getLogicalScreenPosition(this.grid);
    this.particles.spawnCollisionBurst(pos.x, pos.y);
    if (this.audio) this.audio.playCollision();

    if (this.scoring) {
      this.levelScore = Math.max(0, this.levelScore - this.scoring.getPenalty(penaltyType));
    } else {
      this.levelScore = Math.max(0, this.levelScore - 50);
    }

    this.showToast(`${message} (${this.attempts} attempts left)`, 'error');

    if (this.attempts <= 0) {
      this.triggerGameOver(message);
    } else {
      this.updateHud();
    }
  }

  handleLevelComplete() {
    if (this.scoring) {
      this.lastScoreBreakdown = this.scoring.computeBreakdown({
        baseScore: this.levelScore,
        energy: this.energy,
        attempts: this.attempts,
        timeRemaining: this.timeRemaining ?? 0,
        mistakes: this.mistakes,
        levelNumber: this.currentLevelId
      });
      this.levelScore = this.lastScoreBreakdown.total;
    }

    if (this.storage) {
      this.storage.recordLevelCompletion(this.currentLevelId, this.levelScore);
    }

    const totalLevels = 5;
    const hasNext = Boolean(getLevelConfig(this.currentLevelId + 1)?.id === this.currentLevelId + 1);
    if (this.currentLevelId >= totalLevels || !hasNext) {
      this.particles.spawnVictoryConfetti(this.width, this.height);
      if (this.audio) this.audio.playVictory();
      this.setState(this.currentLevelId >= totalLevels ? GAME_STATES.GAME_COMPLETE : GAME_STATES.LEVEL_COMPLETE);
    } else {
      if (this.audio) this.audio.playLevelComplete();
      this.setState(GAME_STATES.LEVEL_COMPLETE);
    }
  }

  triggerGameOver(reason) {
    this.failureReason = reason;
    this.territory.cancelTrace();
    this.player.isTracing = false;
    if (this.audio) this.audio.playGameOver();
    this.setState(GAME_STATES.GAME_OVER);
  }

  showToast(message, variant = 'info') {
    if (this.ui && typeof this.ui.showToast === 'function') {
      this.ui.showToast(message, variant);
    }
  }

  updateHud() {
    if (this.ui && typeof this.ui.updateHud === 'function') {
      this.ui.updateHud(this);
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
    if (this.state !== GAME_STATES.PLAYING) return;

    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }

    if (this.timeRemaining !== null) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining <= 0) {
        this.triggerGameOver('Countdown timer expired before all territories were enclosed.');
        return;
      }
    }

    this.barriers.update(dt);
    this.obstacles.update(dt);
    this.territory.update(dt);
    this.player.update(dt);

    // Active spore collision checks
    if (this.invulnTimer <= 0) {
      const wheelHit = this.collision.checkWheelSporeCollisions(this.player, this.obstacles);
      if (wheelHit) {
        this.handleHazardPenalty('Dormant spore collided with boundary wheel!', 'OBSTACLE_COLLISION');
        return;
      }
      const traceHit = this.collision.checkTraceSporeCollisions(this.territory, this.obstacles);
      if (traceHit) {
        this.handleHazardPenalty('Moving spore severed your active mycelium trace!', 'OBSTACLE_COLLISION');
        return;
      }
    }

    this.updateHud();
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
      this.barriers.render(ctx, this.grid);
      this.territory.render(ctx, this.grid);
      this.obstacles.render(ctx, this.grid);

      const neighbors = this.grid
        .getConnectedNeighbors(this.player.nx, this.player.ny)
        .map((n) => {
          const check = this.collision.checkBarrierTraversal(n.edge, this.barriers);
          return { x: n.x, y: n.y, blocked: !check.allowed };
        });
      this.player.render(ctx, this.grid, neighbors);

      if (this.state === GAME_STATES.PLAYING && this.tutorialBannerText && this.currentLevelId === 1) {
        this.renderTutorialCallout(ctx);
      }
    }

    this.particles.renderForeground(ctx);
  }

  renderTutorialCallout(ctx) {
    const text = this.tutorialBannerText;
    ctx.save();
    ctx.font = '600 13px Segoe UI, sans-serif';
    const textW = ctx.measureText(text).width;
    const boxW = Math.min(this.width - 40, textW + 32);
    const boxX = (this.width - boxW) * 0.5;
    const boxY = this.grid.originY + this.grid.rows * this.grid.cellSize + 18;

    if (boxY + 34 < this.height - 44) {
      ctx.fillStyle = 'rgba(11, 18, 32, 0.9)';
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
      ctx.lineWidth = 1.2;
      this.grid.roundRect(ctx, boxX, boxY, boxW, 30, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#a5f3fc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, this.width * 0.5, boxY + 15, boxW - 20);
    }
    ctx.restore();
  }
}
