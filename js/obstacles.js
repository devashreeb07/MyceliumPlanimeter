/**
 * Dormant Spore Dead-Ends & Moving Obstacles
 * Manages stationary, inactive (sleeping), and patrolling spore obstacles
 * with predictable back-and-forth dead-end patrol patterns.
 */
export class ObstacleSystem {
  constructor() {
    this.spores = [];
    this.time = 0;
  }

  configure(sporeConfigs = []) {
    this.time = 0;
    this.spores = sporeConfigs.map((cfg, idx) => {
      const waypoints =
        cfg.waypoints && cfg.waypoints.length > 0
          ? cfg.waypoints.map((w) => ({ x: w.x, y: w.y }))
          : [{ x: cfg.x ?? 0, y: cfg.y ?? 0 }];

      return {
        id: cfg.id || `spore-${idx}`,
        active: cfg.active !== undefined ? cfg.active : true,
        moving: waypoints.length > 1 && (cfg.speed ?? 0) > 0,
        waypoints,
        speed: cfg.speed ?? 1.2,
        pauseDuration: cfg.pauseDuration ?? 0.45,
        pauseTimer: 0,
        segmentIndex: 0,
        direction: 1,
        progress: cfg.initialProgress ?? 0,
        x: waypoints[0].x,
        y: waypoints[0].y,
        phase: idx * 1.1
      };
    });
  }

  update(dt) {
    this.time += dt;
    for (const s of this.spores) {
      if (!s.active || !s.moving || s.waypoints.length < 2) continue;

      if (s.pauseTimer > 0) {
        s.pauseTimer = Math.max(0, s.pauseTimer - dt);
        continue;
      }

      const a = s.waypoints[s.segmentIndex];
      const nextIdx = s.segmentIndex + s.direction;
      if (nextIdx < 0 || nextIdx >= s.waypoints.length) {
        s.direction *= -1;
        s.pauseTimer = s.pauseDuration;
        continue;
      }

      const b = s.waypoints[nextIdx];
      const segLen = Math.max(0.001, Math.hypot(b.x - a.x, b.y - a.y));
      s.progress += (s.speed * dt) / segLen;

      if (s.progress >= 1) {
        s.x = b.x;
        s.y = b.y;
        s.progress = 0;
        s.segmentIndex = nextIdx;
        // Pause whenever hitting a dead-end terminus
        if (s.segmentIndex === 0 || s.segmentIndex === s.waypoints.length - 1) {
          s.direction *= -1;
          s.pauseTimer = s.pauseDuration;
        }
      } else {
        s.x = a.x + (b.x - a.x) * s.progress;
        s.y = a.y + (b.y - a.y) * s.progress;
      }
    }
  }

  render(ctx, grid) {
    ctx.save();

    // Draw patrol tracks first so spore bodies render cleanly on top
    for (const s of this.spores) {
      if (!s.active || !s.moving || s.waypoints.length < 2) continue;
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.25)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      s.waypoints.forEach((wp, i) => {
        const sp = grid.nodeToScreen(wp.x, wp.y);
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      ctx.stroke();

      // Dead-end terminus markers
      ctx.setLineDash([]);
      for (const wp of [s.waypoints[0], s.waypoints[s.waypoints.length - 1]]) {
        const sp = grid.nodeToScreen(wp.x, wp.y);
        ctx.fillStyle = 'rgba(244, 63, 94, 0.45)';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw spore pods
    for (const s of this.spores) {
      const pos = grid.nodeToScreen(s.x, s.y);
      const pulse = 0.5 + 0.5 * Math.sin(this.time * (s.active ? 4.5 : 1.6) + s.phase);
      const baseR = Math.max(9, Math.min(16, grid.cellSize * 0.22));

      ctx.save();
      ctx.translate(pos.x, pos.y);

      if (!s.active) {
        // Inactive sleeping spore (Level 1 tutorial)
        ctx.fillStyle = 'rgba(139, 92, 246, 0.28)';
        ctx.strokeStyle = 'rgba(167, 139, 250, 0.5)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(196, 181, 253, 0.65)';
        ctx.font = 'bold 10px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Z', 0, 0);
      } else {
        // Active dangerous spore dead-end
        const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, baseR * 2.1);
        halo.addColorStop(0, 'rgba(244, 63, 94, 0.45)');
        halo.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 2.1, 0, Math.PI * 2);
        ctx.fill();

        // Spore tendrils
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2;
        const spikes = 6;
        for (let i = 0; i < spikes; i++) {
          const angle = (Math.PI * 2 * i) / spikes + this.time * (s.moving ? 1.8 : 0.6);
          const inner = baseR * 0.75;
          const outer = baseR * (1.2 + pulse * 0.25);
          ctx.beginPath();
          ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
          ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
          ctx.stroke();
        }

        // Core sac
        ctx.fillStyle = '#4c0519';
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fda4af';
        ctx.beginPath();
        ctx.arc(0, 0, baseR * (0.3 + pulse * 0.12), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    ctx.restore();
  }
}
