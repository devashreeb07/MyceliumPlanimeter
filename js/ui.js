import { GAME_STATES } from './game.js';
import { LEVELS } from './levels.js';

/**
 * UI & HUD Controller
 * Manages all overlay screens, Level Select grid, real-time HUD updates,
 * toast notifications, and screen button bindings.
 */
export class UIManager {
  constructor(game) {
    this.game = game;
    this.toastTimer = null;
    this.tutorialReturnState = GAME_STATES.MENU;

    this.screens = {
      [GAME_STATES.MENU]: document.getElementById('screen-menu'),
      [GAME_STATES.LEVEL_SELECT]: document.getElementById('screen-level-select'),
      [GAME_STATES.TUTORIAL]: document.getElementById('screen-tutorial'),
      [GAME_STATES.PAUSED]: document.getElementById('screen-pause'),
      [GAME_STATES.LEVEL_COMPLETE]: document.getElementById('screen-level-complete'),
      [GAME_STATES.GAME_OVER]: document.getElementById('screen-game-over'),
      [GAME_STATES.GAME_COMPLETE]: document.getElementById('screen-game-complete')
    };

    this.screenAbout = document.getElementById('screen-about');
    this.hudEl = document.getElementById('gameplay-hud');
    this.footerEl = document.getElementById('hud-footer');
    this.toastEl = document.getElementById('hud-toast');

    this.bindEvents();
  }

  bindEvents() {
    const on = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    };

    on('btn-play', () => {
      this.playClick();
      const targetId = this.game.storage ? this.game.storage.getNextPlayableLevel() : 1;
      this.game.startLevel(targetId);
    });

    on('btn-level-select', () => {
      this.playClick();
      this.game.setState(GAME_STATES.LEVEL_SELECT);
    });

    on('btn-tutorial', () => {
      this.playClick();
      this.tutorialReturnState = GAME_STATES.MENU;
      this.game.setState(GAME_STATES.TUTORIAL);
    });

    on('btn-about', () => {
      this.playClick();
      this.hideAllOverlays();
      if (this.screenAbout) this.screenAbout.classList.add('active');
    });

    on('btn-about-back', () => {
      this.playClick();
      if (this.screenAbout) this.screenAbout.classList.remove('active');
      this.game.setState(GAME_STATES.MENU);
    });

    on('btn-levels-back', () => {
      this.playClick();
      this.game.setState(GAME_STATES.MENU);
    });

    on('btn-reset-progress', () => {
      this.playClick();
      if (this.game.storage) {
        this.game.storage.resetProgress();
        this.renderLevelSelect();
        this.updateMenuStats();
        this.showToast('Expedition progress reset.', 'info');
      }
    });

    on('btn-tutorial-back', () => {
      this.playClick();
      this.game.setState(this.tutorialReturnState);
    });

    on('btn-tutorial-play', () => {
      this.playClick();
      this.game.startLevel(1);
    });

    // Gameplay HUD controls
    on('btn-trace-toggle', () => {
      this.game.toggleTraceAnchor();
    });

    on('btn-hud-restart', () => {
      this.game.restartLevel();
    });

    on('btn-hud-pause', () => {
      this.game.pauseGame();
    });

    // Sound buttons
    const toggleSound = () => {
      if (this.game.audio) {
        const enabled = this.game.audio.toggleMute();
        if (this.game.storage) this.game.storage.setSoundEnabled(enabled);
        this.syncSoundButtons();
        this.playClick();
      }
    };
    on('btn-menu-sound', toggleSound);
    on('btn-hud-sound', toggleSound);
    on('btn-pause-sound', toggleSound);

    // Pause menu
    on('btn-resume', () => this.game.resumeGame());
    on('btn-pause-restart', () => this.game.restartLevel());
    on('btn-pause-levels', () => {
      this.playClick();
      this.game.setState(GAME_STATES.LEVEL_SELECT);
    });
    on('btn-pause-menu', () => {
      this.playClick();
      this.game.setState(GAME_STATES.MENU);
    });

    // Level complete
    on('btn-next-level', () => this.game.nextLevel());
    on('btn-lc-replay', () => this.game.restartLevel());
    on('btn-lc-levels', () => {
      this.playClick();
      this.game.setState(GAME_STATES.LEVEL_SELECT);
    });

    // Game over
    on('btn-go-retry', () => this.game.restartLevel());
    on('btn-go-levels', () => {
      this.playClick();
      this.game.setState(GAME_STATES.LEVEL_SELECT);
    });
    on('btn-go-menu', () => {
      this.playClick();
      this.game.setState(GAME_STATES.MENU);
    });

    // Game complete
    on('btn-gc-replay', () => {
      this.playClick();
      this.game.startLevel(1);
    });
    on('btn-gc-levels', () => {
      this.playClick();
      this.game.setState(GAME_STATES.LEVEL_SELECT);
    });
    on('btn-gc-menu', () => {
      this.playClick();
      this.game.setState(GAME_STATES.MENU);
    });
  }

  playClick() {
    if (this.game.audio) this.game.audio.playClick();
  }

  hideAllOverlays() {
    Object.values(this.screens).forEach((el) => {
      if (el) el.classList.remove('active');
    });
    if (this.screenAbout) this.screenAbout.classList.remove('active');
  }

  syncState(state) {
    this.hideAllOverlays();
    const targetScreen = this.screens[state];
    if (targetScreen) {
      targetScreen.classList.add('active');
    }

    const showHud = state === GAME_STATES.PLAYING || state === GAME_STATES.PAUSED;
    if (this.hudEl) this.hudEl.classList.toggle('hidden', !showHud);
    if (this.footerEl) this.footerEl.classList.toggle('hidden', !showHud);

    this.syncSoundButtons();

    if (state === GAME_STATES.MENU) {
      this.updateMenuStats();
    } else if (state === GAME_STATES.LEVEL_SELECT) {
      this.renderLevelSelect();
    } else if (state === GAME_STATES.LEVEL_COMPLETE) {
      this.renderLevelComplete();
    } else if (state === GAME_STATES.GAME_OVER) {
      this.renderGameOver();
    } else if (state === GAME_STATES.GAME_COMPLETE) {
      this.renderGameComplete();
    } else if (state === GAME_STATES.PLAYING) {
      this.updateHud(this.game);
    }
  }

  syncSoundButtons() {
    const enabled = this.game.audio ? this.game.audio.enabled : true;
    const menuBtn = document.getElementById('btn-menu-sound');
    const pauseBtn = document.getElementById('btn-pause-sound');
    const hudBtn = document.getElementById('btn-hud-sound');
    if (menuBtn) menuBtn.textContent = `Sound Effects: ${enabled ? 'ON' : 'OFF'}`;
    if (pauseBtn) pauseBtn.textContent = `Sound Effects: ${enabled ? 'ON' : 'OFF'}`;
    if (hudBtn) hudBtn.textContent = `Sound: ${enabled ? 'ON' : 'OFF'}`;
  }

  updateMenuStats() {
    if (!this.game.storage) return;
    const totalEl = document.getElementById('menu-total-score');
    const clearedEl = document.getElementById('menu-levels-cleared');
    if (totalEl) totalEl.textContent = String(this.game.storage.getTotalScore());
    if (clearedEl) {
      clearedEl.textContent = `${this.game.storage.data.completedLevels.length} / ${LEVELS.length}`;
    }
  }

  renderLevelSelect() {
    const gridEl = document.getElementById('level-grid');
    if (!gridEl) return;
    gridEl.innerHTML = '';

    for (const lvl of LEVELS) {
      const unlocked = this.game.storage ? this.game.storage.isLevelUnlocked(lvl.id) : lvl.id === 1;
      const completed = this.game.storage ? this.game.storage.isLevelCompleted(lvl.id) : false;
      const best = this.game.storage ? this.game.storage.getBestScore(lvl.id) : 0;

      const card = document.createElement('article');
      card.className = `level-card ${unlocked ? 'unlocked' : 'locked'} ${completed ? 'completed' : ''}`;

      const targetsText = lvl.objectives.map((o) => o.targetArea).join(' → ');

      card.innerHTML = `
        <div>
          <div class="level-card-top">
            <span class="level-num">GROVE 0${lvl.number}</span>
            <span class="difficulty-pill">${lvl.difficulty}</span>
          </div>
          <h3>${lvl.title}</h3>
          <p>${lvl.description}</p>
        </div>
        <div>
          <div class="level-card-meta">
            <span>Targets: ${targetsText}</span>
            <span>Best: ${best}</span>
          </div>
          <div style="margin-top: 10px;">
            <button class="btn ${unlocked ? 'btn-primary' : 'btn-ghost'} btn-sm" style="width:100%" ${
              unlocked ? '' : 'disabled'
            }>
              ${!unlocked ? 'Locked' : completed ? 'Replay Grove' : 'Enter Grove'}
            </button>
          </div>
        </div>
      `;

      const btn = card.querySelector('button');
      if (btn && unlocked) {
        btn.addEventListener('click', () => {
          this.playClick();
          this.game.startLevel(lvl.id);
        });
      }

      gridEl.appendChild(card);
    }
  }

  updateHud(game) {
    if (!game.currentLevel) return;
    const obj = game.getCurrentObjective();

    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setText('hud-level', `${game.currentLevel.number} / ${LEVELS.length}`);
    setText('hud-score', String(game.levelScore));
    setText(
      'hud-objective',
      obj
        ? `(${game.objectiveIndex + 1}/${game.currentLevel.objectives.length}) ${obj.label}`
        : 'All complete!'
    );
    setText('hud-target-area', obj ? String(obj.targetArea) : '0');
    setText('hud-captured-area', `${game.capturedAreaTotal} / ${game.targetAreaTotal}`);
    setText('hud-attempts', `${game.attempts} / ${game.maxAttempts}`);
    setText('hud-energy-text', `${game.energy} / ${game.maxEnergy}`);

    const energyBar = document.getElementById('hud-energy-bar');
    if (energyBar) {
      const pct = Math.max(0, Math.min(100, (game.energy / Math.max(1, game.maxEnergy)) * 100));
      energyBar.style.width = `${pct}%`;
    }

    // Timer
    if (game.timeRemaining === null) {
      setText('hud-timer', '∞');
    } else {
      const secs = Math.ceil(game.timeRemaining);
      const mins = Math.floor(secs / 60);
      const rem = secs % 60;
      setText('hud-timer', `${mins}:${String(rem).padStart(2, '0')}`);
    }

    // Barrier phase
    const barrierStatus = game.barriers.getHudStatus();
    const badge = document.getElementById('hud-barrier-badge');
    const bar = document.getElementById('hud-barrier-bar');
    if (badge && bar) {
      badge.className = 'barrier-badge';
      bar.className = 'barrier-bar-fill';
      if (!barrierStatus.enabled) {
        badge.textContent = 'INACTIVE';
        badge.classList.add('phase-none');
        bar.classList.add('phase-none');
        bar.style.width = '100%';
      } else {
        const cls = `phase-${barrierStatus.phase.toLowerCase()}`;
        badge.textContent = `${barrierStatus.phase} (${barrierStatus.remaining.toFixed(1)}s)`;
        badge.classList.add(cls);
        bar.classList.add(cls);
        bar.style.width = `${Math.max(0, Math.min(100, barrierStatus.progress * 100))}%`;
      }
    }

    // Trace toggle button + mode status
    const traceBtn = document.getElementById('btn-trace-toggle');
    const modeStatus = document.getElementById('hud-mode-status');
    if (traceBtn) {
      traceBtn.textContent = game.territory.active ? 'Cancel Trace (Space)' : 'Anchor Trace (Space)';
      traceBtn.classList.toggle('active-trace', game.territory.active);
    }
    if (modeStatus) {
      modeStatus.textContent = game.territory.active
        ? `Mode: Tracing (${game.territory.getEdgeCount()} edges from anchor)`
        : `Mode: Navigating (${game.player.nx}, ${game.player.ny})`;
    }
  }

  renderLevelComplete() {
    const lvl = this.game.currentLevel;
    const titleEl = document.getElementById('lc-title');
    const subEl = document.getElementById('lc-subtitle');
    const statsEl = document.getElementById('lc-stats');
    const nextBtn = document.getElementById('btn-next-level');

    if (titleEl && lvl) titleEl.textContent = `Grove ${lvl.number}: ${lvl.title} Complete`;
    if (subEl) subEl.textContent = 'All sequential target territories enclosed accurately.';

    if (nextBtn && lvl) {
      nextBtn.style.display = lvl.id < LEVELS.length ? '' : 'none';
    }

    const bd = this.game.lastScoreBreakdown;
    if (statsEl) {
      statsEl.innerHTML = `
        <div class="stat-box"><div class="stat-label">Territory Captured</div><div class="stat-val">${this.game.capturedAreaTotal} units</div></div>
        <div class="stat-box"><div class="stat-label">Remaining Energy</div><div class="stat-val">${this.game.energy}</div></div>
        <div class="stat-box"><div class="stat-label">Remaining Attempts</div><div class="stat-val">${this.game.attempts}</div></div>
        <div class="stat-box"><div class="stat-label">Perfection Bonus</div><div class="stat-val">${bd ? bd.perfectionBonus : 0}</div></div>
        <div class="stat-box"><div class="stat-label">Level Score</div><div class="stat-val">${this.game.levelScore}</div></div>
      `;
    }
  }

  renderGameOver() {
    const reasonEl = document.getElementById('go-reason');
    const statsEl = document.getElementById('go-stats');
    if (reasonEl) reasonEl.textContent = this.game.failureReason || 'Expedition failed.';
    if (statsEl && this.game.currentLevel) {
      statsEl.innerHTML = `
        <div class="stat-box"><div class="stat-label">Grove</div><div class="stat-val">${this.game.currentLevel.number} - ${this.game.currentLevel.title}</div></div>
        <div class="stat-box"><div class="stat-label">Captured Area</div><div class="stat-val">${this.game.capturedAreaTotal} / ${this.game.targetAreaTotal}</div></div>
        <div class="stat-box"><div class="stat-label">Score Earned</div><div class="stat-val">${this.game.levelScore}</div></div>
      `;
    }
  }

  renderGameComplete() {
    const statsEl = document.getElementById('gc-stats');
    if (!statsEl) return;
    const totalScore = this.game.storage ? this.game.storage.getTotalScore() : this.game.levelScore;
    const levelBoxes = LEVELS.map((lvl) => {
      const score = this.game.storage ? this.game.storage.getBestScore(lvl.id) : 0;
      return `<div class="stat-box"><div class="stat-label">Grove ${lvl.number}</div><div class="stat-val">${score}</div></div>`;
    }).join('');

    statsEl.innerHTML = `
      <div class="stat-box"><div class="stat-label">Total Campaign Score</div><div class="stat-val">${totalScore}</div></div>
      <div class="stat-box"><div class="stat-label">Final Grove Score</div><div class="stat-val">${this.game.levelScore}</div></div>
      ${levelBoxes}
    `;
  }

  showToast(message, variant = 'info') {
    if (!this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.className = 'hud-toast';
    if (variant === 'error') this.toastEl.classList.add('toast-error');
    else if (variant === 'success') this.toastEl.classList.add('toast-success');

    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, 2800);
  }
}
