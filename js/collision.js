/**
 * Collision Detection System
 * Handles wheel-to-spore, active trace-to-spore, and barrier phase edge collision checks.
 */

export function pointToSegmentDist(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;

  const lenSq = vx * vx + vy * vy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);

  let t = (wx * vx + wy * vy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projX = ax + t * vx;
  const projY = ay + t * vy;
  return Math.hypot(px - projX, py - projY);
}

export class CollisionSystem {
  constructor() {
    this.wheelSporeThreshold = 0.36;
    this.traceSporeThreshold = 0.22;
  }

  /**
   * Check if the player's boundary wheel collides with any active spore obstacle.
   */
  checkWheelSporeCollisions(player, obstacles) {
    if (!obstacles || !obstacles.spores) return null;
    for (const spore of obstacles.spores) {
      if (!spore.active) continue;
      const d = Math.hypot(player.visualX - spore.x, player.visualY - spore.y);
      if (d <= this.wheelSporeThreshold) {
        return { hit: true, type: 'SPORE_WHEEL', spore };
      }
    }
    return null;
  }

  /**
   * Check if any active moving spore intersects the player's unclosed trace segments.
   */
  checkTraceSporeCollisions(territory, obstacles) {
    if (!territory || !territory.active || territory.path.length < 2) return null;
    if (!obstacles || !obstacles.spores) return null;

    for (const spore of obstacles.spores) {
      if (!spore.active || !spore.moving) continue;
      for (let i = 0; i < territory.path.length - 1; i++) {
        const a = territory.path[i];
        const b = territory.path[i + 1];
        const dist = pointToSegmentDist(spore.x, spore.y, a.x, a.y, b.x, b.y);
        if (dist <= this.traceSporeThreshold) {
          return { hit: true, type: 'SPORE_TRACE', spore };
        }
      }
    }
    return null;
  }

  /**
   * Check barrier state on an edge the player intends to traverse.
   */
  checkBarrierTraversal(edge, barriers) {
    if (!edge || !edge.barrierGroup || !barriers || !barriers.enabled) {
      return { allowed: true, penalty: false, extraEnergy: 0, phase: 'NONE' };
    }

    const phase = barriers.getPhaseForGroup(edge.barrierGroup);
    if (phase === 'RED') {
      return { allowed: false, penalty: true, extraEnergy: 0, phase: 'RED' };
    }
    if (phase === 'AMBER') {
      const amberAllowed = barriers.amberPassable;
      return {
        allowed: amberAllowed,
        penalty: !amberAllowed,
        extraEnergy: barriers.amberExtraEnergy || 1,
        phase: 'AMBER'
      };
    }
    return { allowed: true, penalty: false, extraEnergy: 0, phase: 'CYAN' };
  }
}
