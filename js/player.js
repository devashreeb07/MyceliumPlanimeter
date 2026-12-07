/**
 * Boundary Wheel (Player)
 * Controls grid-node position, smooth visual movement interpolation,
 * rotation physics for the planimeter wheel, and valid adjacent node highlighting.
 */
export class PlayerWheel {
  constructor(startX = 0, startY = 0) {
    this.nx = startX;
    this.ny = startY;
    this.visualX = startX;
    this.visualY = startY;
    this.wheelAngle = 0;
    this.isTracing = false;
    this.pulseTime = 0;
    this.hitFlash = 0;
  }

  reset(nx, ny) {
    this.nx = nx;
    this.ny = ny;
    this.visualX = nx;
    this.visualY = ny;
    this.isTracing = false;
    this.hitFlash = 0;
  }

  triggerHitFlash() {
    this.hitFlash = 0.6;
  }

  getScreenPosition(grid) {
    return grid.nodeToScreen(this.visualX, this.visualY);
  }

  getLogicalScreenPosition(grid) {
    return grid.nodeToScreen(this.nx, this.ny);
  }

  /**
   * Move one orthogonal grid step (dx, dy) if connected and valid.
   */
  canStep(dx, dy, grid) {
    if (Math.abs(dx) + Math.abs(dy) !== 1) return false;
    const tx = this.nx + dx;
    const ty = this.ny + dy;
    if (!grid.isNodeInBounds(tx, ty)) return false;
    if (typeof grid.hasConnection === 'function') {
      return grid.hasConnection(this.nx, this.ny, tx, ty);
    }
    return true;
  }

  stepTo(nx, ny) {
    const dx = nx - this.nx;
    const dy = ny - this.ny;
    this.nx = nx;
    this.ny = ny;
    this.wheelAngle += (dx + dy * 0.7) * (Math.PI * 0.5);
  }

  update(dt) {
    this.pulseTime += dt;
    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt);
    }
    const lerpSpeed = 18;
    const t = 1 - Math.exp(-lerpSpeed * dt);
    this.visualX += (this.nx - this.visualX) * t;
    this.visualY += (this.ny - this.visualY) * t;
  }

  render(ctx, grid, validNeighbors = []) {
    const pos = this.getScreenPosition(grid);
    const radius = Math.max(10, Math.min(18, grid.cellSize * 0.24));

    // Highlight valid adjacent nodes the player can move to
    for (const neighbor of validNeighbors) {
      const np = grid.nodeToScreen(neighbor.x, neighbor.y);
      ctx.save();
      const pulse = 0.5 + 0.5 * Math.sin(this.pulseTime * 4);
      ctx.strokeStyle = neighbor.blocked
        ? 'rgba(244, 63, 94, 0.5)'
        : `rgba(103, 232, 249, ${0.32 + pulse * 0.25})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(np.x, np.y, radius * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(pos.x, pos.y);

    // Outer aura
    const auraColor =
      this.hitFlash > 0
        ? 'rgba(244, 63, 94, 0.55)'
        : this.isTracing
          ? 'rgba(168, 85, 247, 0.45)'
          : 'rgba(34, 211, 238, 0.4)';

    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, radius * 2.1);
    grad.addColorStop(0, auraColor);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Mechanical planimeter wheel rim
    ctx.rotate(this.wheelAngle);
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle =
      this.hitFlash > 0 ? '#f43f5e' : this.isTracing ? '#e879f9' : '#67e8f9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Spokes
    ctx.strokeStyle = this.isTracing ? '#c084fc' : '#22d3ee';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -radius * 0.72, Math.sin(a) * -radius * 0.72);
      ctx.lineTo(Math.cos(a) * radius * 0.72, Math.sin(a) * radius * 0.72);
      ctx.stroke();
    }

    // Center hub
    ctx.fillStyle = this.isTracing ? '#f0abfc' : '#34d399';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
