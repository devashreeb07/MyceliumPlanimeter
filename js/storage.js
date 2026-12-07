const STORAGE_KEY = 'hyphae_underground_territory_v1';

function createDefaultProgress() {
  return {
    unlockedLevel: 1,
    completedLevels: [],
    levelScores: {},
    soundEnabled: true
  };
}

/**
 * LocalStorage Progression & Settings Persistence
 */
export class StorageManager {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultProgress();
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: Math.max(1, Math.min(5, Number(parsed.unlockedLevel) || 1)),
        completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
        levelScores:
          parsed.levelScores && typeof parsed.levelScores === 'object' ? parsed.levelScores : {},
        soundEnabled: parsed.soundEnabled !== undefined ? Boolean(parsed.soundEnabled) : true
      };
    } catch {
      return createDefaultProgress();
    }
  }

  save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }

  isLevelUnlocked(levelId) {
    return levelId <= this.data.unlockedLevel;
  }

  isLevelCompleted(levelId) {
    return this.data.completedLevels.includes(levelId);
  }

  getBestScore(levelId) {
    return Number(this.data.levelScores[levelId] || 0);
  }

  getTotalScore() {
    return Object.values(this.data.levelScores).reduce((sum, val) => sum + Number(val || 0), 0);
  }

  getNextPlayableLevel() {
    for (let id = 1; id <= 5; id++) {
      if (this.isLevelUnlocked(id) && !this.isLevelCompleted(id)) {
        return id;
      }
    }
    return 1;
  }

  recordLevelCompletion(levelId, score) {
    if (!this.data.completedLevels.includes(levelId)) {
      this.data.completedLevels.push(levelId);
      this.data.completedLevels.sort((a, b) => a - b);
    }
    const prevBest = this.getBestScore(levelId);
    if (score > prevBest) {
      this.data.levelScores[levelId] = score;
    }
    if (levelId >= this.data.unlockedLevel && levelId < 5) {
      this.data.unlockedLevel = levelId + 1;
    }
    this.save();
  }

  setSoundEnabled(enabled) {
    this.data.soundEnabled = Boolean(enabled);
    this.save();
  }

  resetProgress() {
    const keepSound = this.data.soundEnabled;
    this.data = createDefaultProgress();
    this.data.soundEnabled = keepSound;
    this.save();
  }
}
