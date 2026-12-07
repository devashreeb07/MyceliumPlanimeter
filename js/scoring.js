/**
 * Scoring & Resource Valuation System
 * Computes points for territory captures, precision, remaining energy/attempts/time,
 * and applies penalties for invalid traces, barriers, and spore collisions.
 */
export class ScoringSystem {
  constructor() {
    this.penalties = {
      INVALID_TRACE: 60,
      BARRIER_COLLISION: 75,
      OBSTACLE_COLLISION: 90
    };
  }

  scoreCapture(area, currentMistakes = 0) {
    const areaPoints = area * 120;
    const accuracyBonus = currentMistakes === 0 ? 100 : 40;
    return areaPoints + accuracyBonus;
  }

  getPenalty(type) {
    return this.penalties[type] ?? 50;
  }

  computeBreakdown({
    baseScore,
    energy,
    attempts,
    timeRemaining,
    mistakes,
    levelNumber
  }) {
    const capturePoints = Math.max(0, Math.round(baseScore));
    const energyBonus = Math.max(0, Math.round(energy * 12));
    const attemptBonus = Math.max(0, Math.round(attempts * 110));
    const timeBonus = Math.max(0, Math.round((timeRemaining || 0) * 6));
    const perfectionBonus = mistakes === 0 ? 250 : 0;
    const completionBonus = levelNumber * 200;

    const total =
      capturePoints +
      energyBonus +
      attemptBonus +
      timeBonus +
      perfectionBonus +
      completionBonus;

    return {
      capturePoints,
      energyBonus,
      attemptBonus,
      timeBonus,
      perfectionBonus,
      completionBonus,
      total
    };
  }

  finalizeLevelScore(params) {
    return this.computeBreakdown(params).total;
  }
}
