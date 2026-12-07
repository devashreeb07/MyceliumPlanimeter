import { CELL_STATE } from './grid.js';

/**
 * Compute exact polygon area using the discrete Green's Theorem (Shoelace formula).
 */
export function computePolygonArea(cycle) {
  if (!cycle || cycle.length < 4) return 0;
  let sum = 0;
  for (let i = 0; i < cycle.length; i++) {
    const curr = cycle[i];
    const next = cycle[(i + 1) % cycle.length];
    sum += curr.x * next.y - next.x * curr.y;
  }
  return Math.abs(sum) * 0.5;
}

/**
 * Exact even-odd ray-casting point-in-polygon check.
 * Cell centers sit at half-integers (cx + 0.5, cy + 0.5), avoiding integer vertices/edges.
 */
export function isPointInPolygon(px, py, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;

    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Territory Tracing & Planimeter Area Engine
 * Manages boundary trace paths, anchor points, backtracking, closed-loop detection,
 * exact area calculation, and visual rendering of active traces.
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

  /**
   * Enumerate all grid cells enclosed inside a closed vertex cycle.
   */
  getEnclosedCells(cycle, grid) {
    const enclosed = [];
    const safeCells = [];
    const blockedCells = [];
    const occupiedCells = [];
    const capturedCells = [];

    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < grid.cols; x++) {
        if (isPointInPolygon(x + 0.5, y + 0.5, cycle)) {
          const cell = grid.getCell(x, y);
          enclosed.push(cell);
          if (cell.state === CELL_STATE.BLOCKED) blockedCells.push(cell);
          else if (cell.state === CELL_STATE.OCCUPIED) occupiedCells.push(cell);
          else if (cell.state === CELL_STATE.CAPTURED) capturedCells.push(cell);
          else safeCells.push(cell);
        }
      }
    }

    return { enclosed, safeCells, blockedCells, occupiedCells, capturedCells };
  }

  /**
   * Evaluate a closed boundary cycle against grid constraints and exact targetArea.
   */
  evaluateEnclosure(cycle, grid, targetArea) {
    const polygonArea = computePolygonArea(cycle);
    if (polygonArea <= 0) {
      return { valid: false, reason: 'DEGENERATE_LOOP', area: 0, targetArea };
    }

    const { enclosed, safeCells, blockedCells, occupiedCells, capturedCells } =
      this.getEnclosedCells(cycle, grid);

    if (enclosed.length === 0 || enclosed.length !== polygonArea) {
      return { valid: false, reason: 'INVALID_BOUNDARY', area: 0, targetArea };
    }

    if (blockedCells.length > 0) {
      return {
        valid: false,
        reason: 'CONTAINS_BLOCKED',
        area: safeCells.length,
        targetArea
      };
    }

    if (occupiedCells.length > 0) {
      return {
        valid: false,
        reason: 'CONTAINS_SPORE_CELL',
        area: safeCells.length,
        targetArea
      };
    }

    if (capturedCells.length > 0) {
      return {
        valid: false,
        reason: 'ALREADY_CAPTURED',
        area: safeCells.length,
        targetArea
      };
    }

    const area = safeCells.length;
    let cx = 0;
    let cy = 0;
    for (const c of safeCells) {
      cx += c.x + 0.5;
      cy += c.y + 0.5;
    }
    const centroid = {
      x: cx / Math.max(1, safeCells.length),
      y: cy / Math.max(1, safeCells.length)
    };

    if (area !== targetArea) {
      return {
        valid: false,
        reason: 'AREA_MISMATCH',
        area,
        targetArea,
        centroid
      };
    }

    return {
      valid: true,
      area,
      cells: safeCells,
      centroid
    };
  }

  commitCapture(cells, grid) {
    this.captureCount += 1;
    for (const c of cells) {
      grid.setCellState(c.x, c.y, CELL_STATE.CAPTURED, {
        captureOrder: this.captureCount
      });
    }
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
