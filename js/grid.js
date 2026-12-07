export const CELL_STATE = Object.freeze({
  SAFE: 'safe',
  BLOCKED: 'blocked',
  OCCUPIED: 'occupied',
  CAPTURED: 'captured'
});

/**
 * Normalize an undirected edge key between two grid vertices (x1,y1) and (x2,y2).
 */
export function makeEdgeKey(x1, y1, x2, y2) {
  if (x1 < x2 || (x1 === x2 && y1 <= y2)) {
    return `${x1},${y1}-${x2},${y2}`;
  }
  return `${x2},${y2}-${x1},${y1}`;
}

export function makeNodeKey(x, y) {
  return `${x},${y}`;
}

/**
 * 2D Grid & Cell Management
 * Manages territory cells (cols x rows), vertex lattice (cols+1 x rows+1),
 * responsive screen-space layout, and cell state tracking.
 */
export class Grid {
  constructor(cols = 6, rows = 5) {
    this.cols = cols;
    this.rows = rows;
    this.cells = [];
    this.edges = new Map(); // edgeKey -> { a: {x,y}, b: {x,y}, type, group }
    this.originX = 0;
    this.originY = 0;
    this.cellSize = 64;
    this.hoveredNode = null;
    this.time = 0;
    this.initCells(cols, rows);
  }

  initCells(cols, rows) {
    this.cols = cols;
    this.rows = rows;
    this.cells = [];
    for (let y = 0; y < rows; y++) {
      const row = [];
      for (let x = 0; x < cols; x++) {
        row.push({
          x,
          y,
          state: CELL_STATE.SAFE,
          captureOrder: 0,
          captureColor: null
        });
      }
      this.cells.push(row);
    }
    this.edges.clear();
  }

  /**
   * Build the hyphae network graph for the grid.
   * Starts with orthogonal edges unless customEdgesOnly is true,
   * then removes disconnectedEdges and attaches barrier metadata.
   */
  buildHyphaeNetwork({
    disconnectedEdges = [],
    extraEdges = [],
    customEdgesOnly = false,
    barrierEdges = []
  } = {}) {
    this.edges.clear();
    const disconnectedSet = new Set(
      disconnectedEdges.map(([x1, y1, x2, y2]) => makeEdgeKey(x1, y1, x2, y2))
    );

    if (!customEdgesOnly) {
      for (let y = 0; y <= this.rows; y++) {
        for (let x = 0; x <= this.cols; x++) {
          if (x < this.cols) {
            const key = makeEdgeKey(x, y, x + 1, y);
            if (!disconnectedSet.has(key)) {
              this.edges.set(key, {
                key,
                a: { x, y },
                b: { x: x + 1, y },
                barrierGroup: null
              });
            }
          }
          if (y < this.rows) {
            const key = makeEdgeKey(x, y, x, y + 1);
            if (!disconnectedSet.has(key)) {
              this.edges.set(key, {
                key,
                a: { x, y },
                b: { x, y: y + 1 },
                barrierGroup: null
              });
            }
          }
        }
      }
    }

    for (const [x1, y1, x2, y2] of extraEdges) {
      if (this.isNodeInBounds(x1, y1) && this.isNodeInBounds(x2, y2)) {
        const key = makeEdgeKey(x1, y1, x2, y2);
        if (!disconnectedSet.has(key)) {
          this.edges.set(key, {
            key,
            a: { x: x1, y: y1 },
            b: { x: x2, y: y2 },
            barrierGroup: null
          });
        }
      }
    }

    for (const b of barrierEdges) {
      const key = makeEdgeKey(b.x1, b.y1, b.x2, b.y2);
      const edge = this.edges.get(key);
      if (edge) {
        edge.barrierGroup = b.group || 'primary';
      }
    }
  }

  getEdge(x1, y1, x2, y2) {
    return this.edges.get(makeEdgeKey(x1, y1, x2, y2)) || null;
  }

  hasConnection(x1, y1, x2, y2) {
    if (!this.isNodeInBounds(x1, y1) || !this.isNodeInBounds(x2, y2)) return false;
    return this.edges.has(makeEdgeKey(x1, y1, x2, y2));
  }

  getConnectedNeighbors(nx, ny) {
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];
    const neighbors = [];
    for (const [dx, dy] of dirs) {
      const tx = nx + dx;
      const ty = ny + dy;
      const edge = this.getEdge(nx, ny, tx, ty);
      if (edge) {
        neighbors.push({ x: tx, y: ty, edge });
      }
    }
    return neighbors;
  }

  hasAnyConnectedEdgeAtNode(nx, ny) {
    return this.getConnectedNeighbors(nx, ny).length > 0;
  }

  getCell(cx, cy) {
    if (cx < 0 || cx >= this.cols || cy < 0 || cy >= this.rows) return null;
    return this.cells[cy][cx];
  }

  setCellState(cx, cy, state, meta = {}) {
    const cell = this.getCell(cx, cy);
    if (!cell) return false;
    cell.state = state;
    if (meta.captureOrder !== undefined) cell.captureOrder = meta.captureOrder;
    if (meta.captureColor !== undefined) cell.captureColor = meta.captureColor;
    return true;
  }

  isNodeInBounds(nx, ny) {
    return nx >= 0 && nx <= this.cols && ny >= 0 && ny <= this.rows;
  }

  computeLayout(viewportW, viewportH, topInset = 78, bottomInset = 44) {
    const padX = 48;
    const padY = 28;
    const availW = Math.max(200, viewportW - padX * 2);
    const availH = Math.max(200, viewportH - topInset - bottomInset - padY * 2);

    const sizeByW = Math.floor(availW / this.cols);
    const sizeByH = Math.floor(availH / this.rows);
    this.cellSize = Math.max(32, Math.min(88, Math.min(sizeByW, sizeByH)));

    const totalW = this.cols * this.cellSize;
    const totalH = this.rows * this.cellSize;
    this.originX = Math.round((viewportW - totalW) * 0.5);
    this.originY = Math.round(topInset + (viewportH - topInset - bottomInset - totalH) * 0.5);
  }

  nodeToScreen(nx, ny) {
    return {
      x: this.originX + nx * this.cellSize,
      y: this.originY + ny * this.cellSize
    };
  }

  cellCenterToScreen(cx, cy) {
    return {
      x: this.originX + (cx + 0.5) * this.cellSize,
      y: this.originY + (cy + 0.5) * this.cellSize
    };
  }

  screenToNode(px, py, maxDistRatio = 0.42) {
    const nx = Math.round((px - this.originX) / this.cellSize);
    const ny = Math.round((py - this.originY) / this.cellSize);
    if (!this.isNodeInBounds(nx, ny)) return null;
    const pos = this.nodeToScreen(nx, ny);
    const dist = Math.hypot(px - pos.x, py - pos.y);
    if (dist <= this.cellSize * maxDistRatio) {
      return { x: nx, y: ny };
    }
    return null;
  }

  getCapturedCount() {
    let count = 0;
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        if (this.cells[y][x].state === CELL_STATE.CAPTURED) count++;
      }
    }
    return count;
  }

  render(ctx, dt = 0.016) {
    this.time += dt;
    const boardW = this.cols * this.cellSize;
    const boardH = this.rows * this.cellSize;

    // Outer fungal chamber frame
    ctx.save();
    ctx.fillStyle = 'rgba(7, 13, 25, 0.86)';
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.24)';
    ctx.lineWidth = 2;
    this.roundRect(ctx, this.originX - 16, this.originY - 16, boardW + 32, boardH + 32, 16);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Render territory cells
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const cell = this.cells[y][x];
        const px = this.originX + x * this.cellSize;
        const py = this.originY + y * this.cellSize;
        this.renderCell(ctx, cell, px, py);
      }
    }

    // Subtle base lattice lines (disconnected background grid)
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    for (let x = 0; x <= this.cols; x++) {
      const sx = this.originX + x * this.cellSize;
      ctx.beginPath();
      ctx.moveTo(sx, this.originY);
      ctx.lineTo(sx, this.originY + boardH);
      ctx.stroke();
    }
    for (let y = 0; y <= this.rows; y++) {
      const sy = this.originY + y * this.cellSize;
      ctx.beginPath();
      ctx.moveTo(this.originX, sy);
      ctx.lineTo(this.originX + boardW, sy);
      ctx.stroke();
    }
    ctx.restore();

    // Render connected hyphae network filaments
    this.renderHyphaeNetwork(ctx);
  }

  renderHyphaeNetwork(ctx) {
    ctx.save();
    ctx.lineCap = 'round';

    // Outer bioluminescent filament glow
    for (const edge of this.edges.values()) {
      const p1 = this.nodeToScreen(edge.a.x, edge.a.y);
      const p2 = this.nodeToScreen(edge.b.x, edge.b.y);

      ctx.strokeStyle = edge.barrierGroup
        ? 'rgba(148, 163, 184, 0.25)'
        : 'rgba(34, 211, 238, 0.26)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      ctx.strokeStyle = edge.barrierGroup
        ? 'rgba(203, 213, 225, 0.4)'
        : 'rgba(103, 232, 249, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    // Junction nodes
    for (let y = 0; y <= this.rows; y++) {
      for (let x = 0; x <= this.cols; x++) {
        if (!this.hasAnyConnectedEdgeAtNode(x, y)) continue;
        const pos = this.nodeToScreen(x, y);
        const isHovered =
          this.hoveredNode && this.hoveredNode.x === x && this.hoveredNode.y === y;

        ctx.fillStyle = isHovered ? '#67e8f9' : '#0f172a';
        ctx.strokeStyle = isHovered ? '#ffffff' : 'rgba(34, 211, 238, 0.7)';
        ctx.lineWidth = isHovered ? 2.4 : 1.5;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, isHovered ? 5.5 : 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  renderCell(ctx, cell, px, py) {
    const s = this.cellSize;
    const pad = 3;
    ctx.save();

    if (cell.state === CELL_STATE.SAFE) {
      ctx.fillStyle = 'rgba(15, 28, 48, 0.65)';
      ctx.fillRect(px + pad, py + pad, s - pad * 2, s - pad * 2);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + pad, py + pad, s - pad * 2, s - pad * 2);
    } else if (cell.state === CELL_STATE.BLOCKED) {
      ctx.fillStyle = 'rgba(30, 27, 46, 0.92)';
      ctx.fillRect(px + pad, py + pad, s - pad * 2, s - pad * 2);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + pad, py + pad, s - pad * 2, s - pad * 2);
      // Chitin rock cross-hatch
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
      ctx.beginPath();
      ctx.moveTo(px + 8, py + 8);
      ctx.lineTo(px + s - 8, py + s - 8);
      ctx.moveTo(px + s - 8, py + 8);
      ctx.lineTo(px + 8, py + s - 8);
      ctx.stroke();
    } else if (cell.state === CELL_STATE.OCCUPIED) {
      ctx.fillStyle = 'rgba(76, 19, 44, 0.72)';
      ctx.fillRect(px + pad, py + pad, s - pad * 2, s - pad * 2);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + pad, py + pad, s - pad * 2, s - pad * 2);
    } else if (cell.state === CELL_STATE.CAPTURED) {
      const grad = ctx.createLinearGradient(px, py, px + s, py + s);
      grad.addColorStop(0, 'rgba(16, 185, 129, 0.36)');
      grad.addColorStop(1, 'rgba(34, 211, 238, 0.28)');
      ctx.fillStyle = grad;
      ctx.fillRect(px + pad, py + pad, s - pad * 2, s - pad * 2);
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(px + pad, py + pad, s - pad * 2, s - pad * 2);

      // Subtle fungal core dot
      ctx.fillStyle = 'rgba(110, 231, 183, 0.55)';
      ctx.beginPath();
      ctx.arc(px + s * 0.5, py + s * 0.5, Math.max(2.5, s * 0.08), 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle cell coordinate label on larger cells
    if (s >= 48) {
      ctx.fillStyle = cell.state === CELL_STATE.CAPTURED ? 'rgba(167, 243, 208, 0.65)' : 'rgba(148, 163, 184, 0.22)';
      ctx.font = `600 ${Math.max(9, Math.floor(s * 0.16))}px Consolas, monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`${cell.x},${cell.y}`, px + 6, py + 5);
    }

    ctx.restore();
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
