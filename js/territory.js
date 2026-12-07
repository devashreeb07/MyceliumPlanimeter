/**
 * Territory Tracing & Planimeter Area Engine
 * Manages boundary trace paths, anchor points, backtracking, closed-loop detection,
 * and visual rendering of active traces.
 */
export class TerritoryManager {
  constructor() {
    this.active = false;
    this.path = []; // Array of { x, y } grid vertices
    this.captureCount = 0;
    this.pulseTime = 0;
  }

  reset() {
    this.active = false;
    this.path = [];
    this.captureCount = 0;
  }

  startTrace(nx, ny) {
    this.active = true;
    this.path = [{ x: nx, y: ny }];
  }

  cancelTrace() {
    this.active = false;
    this.path = [];
  }

  getAnchor() {
    return this.path.length > 0 ? this.path[0] : null;
  }

  getEdgeCount() {
    return Math.max(0, this.path.length - 1);
  }

  /**
   * Advance the active trace to vertex (nx, ny).
   * Returns:
   * - { action: 'backtrack' } if stepping back onto the immediate previous node
   * - { action: 'closed', cycle } if returning to an earlier node forming a closed loop (>= 4 edges)
   * - { action: 'extended' } if adding a new vertex to the trace
   */
  advanceTo(nx, ny) {
    if (!this.active || this.path.length === 0) {
      return { action: 'none' };
    }

    const len = this.path.length;
    if (len >= 2) {
      const prev = this.path[len - 2];
      if (prev.x === nx && prev.y === ny) {
        this.path.pop();
        return { action: 'backtrack' };
      }
    }

    const hitIndex = this.path.findIndex((p) => p.x === nx && p.y === ny);
    if (hitIndex !== -1) {
      const cycle = this.path.slice(hitIndex);
      if (cycle.length >= 4) {
        return { action: 'closed', cycle };
      }
      return { action: 'invalid_short_loop' };
    }

    this.path.push({ x: nx, y: ny });
    return { action: 'extended' };
  }

  /**
   * Check whether a world/grid vertex or segment overlaps the active trace line.
   */
  isNodeOnActiveTrace(nx, ny) {
    return this.path.some((p) => p.x === nx && p.y === ny);
  }

  update(dt) {
    this.pulseTime += dt;
  }

  render(ctx, grid) {
    if (!this.active || this.path.length === 0) return;

    ctx.save();
    const anchor = this.path[0];
    const anchorPos = grid.nodeToScreen(anchor.x, anchor.y);
    const pulse = 0.5 + 0.5 * Math.sin(this.pulseTime * 5);

    // Draw glowing traced path segments
    if (this.path.length >= 2) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.strokeStyle = 'rgba(192, 132, 252, 0.38)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      this.path.forEach((pt, idx) => {
        const sp = grid.nodeToScreen(pt.x, pt.y);
        if (idx === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      ctx.stroke();

      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      this.path.forEach((pt, idx) => {
        const sp = grid.nodeToScreen(pt.x, pt.y);
        if (idx === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      ctx.stroke();
    }

    // Anchor node beacon
    ctx.strokeStyle = `rgba(240, 171, 252, ${0.55 + pulse * 0.45})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(anchorPos.x, anchorPos.y, 11 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#f0abfc';
    ctx.beginPath();
    ctx.arc(anchorPos.x, anchorPos.y, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
