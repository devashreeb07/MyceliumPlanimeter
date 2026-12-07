export const BARRIER_PHASE = Object.freeze({
  CYAN: 'CYAN',
  AMBER: 'AMBER',
  RED: 'RED'
});

const PHASE_ORDER = [BARRIER_PHASE.CYAN, BARRIER_PHASE.AMBER, BARRIER_PHASE.RED];

/**
 * Chromatic Barrier Phase Controller
 * Cycles configured hyphae edges through CYAN (safe), AMBER (warning/costly),
 * and RED (dangerous/blocked) states with per-level timing.
 */
export class BarrierSystem {
  constructor() {
    this.enabled = false;
    this.durations = { CYAN: 5.0, AMBER: 2.0, RED: 3.5 };
    this.amberPassable = true;
    this.amberExtraEnergy = 1;
    this.elapsed = 0;
    this.currentPhase = BARRIER_PHASE.CYAN;
    this.onPhaseChange = null;
  }

  configure(config = {}) {
    this.enabled = Boolean(config.enabled);
    this.durations = {
      CYAN: config.durations?.CYAN ?? 5.0,
      AMBER: config.durations?.AMBER ?? 2.0,
      RED: config.durations?.RED ?? 3.5
    };
    this.amberPassable = config.amberPassable ?? true;
    this.amberExtraEnergy = config.amberExtraEnergy ?? 1;
    this.elapsed = 0;
    this.currentPhase = this.getPhaseAtTime(0);
  }

  getTotalCycleDuration() {
    return this.durations.CYAN + this.durations.AMBER + this.durations.RED;
  }

  getPhaseStateAtTime(t) {
    const total = this.getTotalCycleDuration();
    if (total <= 0) {
      return { phase: BARRIER_PHASE.CYAN, remaining: 0, progress: 1 };
    }
    let pos = ((t % total) + total) % total;
    for (const phase of PHASE_ORDER) {
      const dur = this.durations[phase];
      if (pos < dur) {
        return {
          phase,
          remaining: dur - pos,
          progress: 1 - pos / Math.max(0.001, dur)
        };
      }
      pos -= dur;
    }
    return { phase: BARRIER_PHASE.CYAN, remaining: this.durations.CYAN, progress: 1 };
  }

  getPhaseAtTime(t) {
    return this.getPhaseStateAtTime(t).phase;
  }

  getPhaseForGroup(group = 'primary') {
    if (!this.enabled) return BARRIER_PHASE.CYAN;
    if (group === 'secondary') {
      const offset = this.getTotalCycleDuration() * 0.5;
      return this.getPhaseAtTime(this.elapsed + offset);
    }
    return this.currentPhase;
  }

  getHudStatus() {
    if (!this.enabled) {
      return { enabled: false, phase: 'NONE', remaining: 0, progress: 1 };
    }
    const info = this.getPhaseStateAtTime(this.elapsed);
    return { enabled: true, ...info };
  }

  update(dt) {
    if (!this.enabled) return;
    this.elapsed += dt;
    const nextPhase = this.getPhaseAtTime(this.elapsed);
    if (nextPhase !== this.currentPhase) {
      const prev = this.currentPhase;
      this.currentPhase = nextPhase;
      if (typeof this.onPhaseChange === 'function') {
        this.onPhaseChange(nextPhase, prev);
      }
    }
  }

  render(ctx, grid) {
    if (!this.enabled) return;

    const palette = {
      CYAN: { stroke: '#22d3ee', glow: 'rgba(34, 211, 238, 0.35)' },
      AMBER: { stroke: '#f59e0b', glow: 'rgba(245, 158, 11, 0.38)' },
      RED: { stroke: '#f43f5e', glow: 'rgba(244, 63, 94, 0.45)' }
    };

    ctx.save();
    for (const edge of grid.edges.values()) {
      if (!edge.barrierGroup) continue;
      const phase = this.getPhaseForGroup(edge.barrierGroup);
      const colors = palette[phase];
      const p1 = grid.nodeToScreen(edge.a.x, edge.a.y);
      const p2 = grid.nodeToScreen(edge.b.x, edge.b.y);
      const mx = (p1.x + p2.x) * 0.5;
      const my = (p1.y + p2.y) * 0.5;

      // Glow aura
      ctx.strokeStyle = colors.glow;
      ctx.lineWidth = phase === BARRIER_PHASE.RED ? 11 : 8;
      ctx.lineCap = 'round';
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      // Core barrier filament
      ctx.strokeStyle = colors.stroke;
      ctx.lineWidth = 4;
      if (phase === BARRIER_PHASE.AMBER) {
        ctx.setLineDash([7, 5]);
      } else if (edge.barrierGroup === 'secondary') {
        ctx.setLineDash([10, 4]);
      } else {
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      // Midpoint indicator
      ctx.setLineDash([]);
      ctx.fillStyle = '#090f1d';
      ctx.strokeStyle = colors.stroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (edge.barrierGroup === 'secondary') {
        ctx.moveTo(mx, my - 7);
        ctx.lineTo(mx + 7, my);
        ctx.lineTo(mx, my + 7);
        ctx.lineTo(mx - 7, my);
        ctx.closePath();
      } else {
        ctx.arc(mx, my, 6.5, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();

      // RED X lock icon
      if (phase === BARRIER_PHASE.RED) {
        ctx.strokeStyle = '#fff1f2';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(mx - 3, my - 3);
        ctx.lineTo(mx + 3, my + 3);
        ctx.moveTo(mx + 3, my - 3);
        ctx.lineTo(mx - 3, my + 3);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
