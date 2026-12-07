import { CELL_STATE } from './grid.js';

/**
 * Centralized Level Configurations (Levels 1 - 5)
 * Each level defines independent grid dimensions, blocked/occupied cells,
 * hyphae connections, chromatic barriers, spore obstacles, resources, and sequential targets.
 */
export const LEVELS = [
  {
    id: 1,
    number: 1,
    title: 'The First Connection',
    difficulty: 'Easy Tutorial',
    description:
      'Master basic planimeter alignment. Anchor your wheel, trace closed loops on the hyphae lattice, and enclose exact target areas while spore dead-ends remain dormant.',
    cols: 6,
    rows: 5,
    startNode: { x: 1, y: 1 },
    objectives: [
      { targetArea: 4, label: 'Enclose a 4-unit territory (e.g. 2×2 loop)' },
      { targetArea: 6, label: 'Enclose a second 6-unit territory (no overlap)' }
    ],
    energy: 45,
    energyPerMove: 1,
    energyRewardPerCapture: 5,
    attempts: 5,
    timeLimit: null,
    barriers: {
      enabled: false,
      durations: { CYAN: 6, AMBER: 2, RED: 3 },
      amberPassable: true,
      amberExtraEnergy: 1
    },
    blockedCells: [],
    occupiedCells: [],
    disconnectedEdges: [],
    barrierEdges: [],
    spores: [
      { id: 'l1-sleep-1', active: false, x: 5, y: 1 },
      { id: 'l1-sleep-2', active: false, x: 1, y: 4 }
    ],
    tutorialHints: [
      'Welcome! Press SPACE (or click your wheel) to drop your Planimeter Anchor at (1,1).',
      'Move with WASD, Arrow keys, or Click adjacent nodes to trace a closed loop back to your anchor.',
      'Enclose exactly 4 cells (such as a 2×2 square). Step backward 1 node to undo if needed!',
      'Great! Now reposition and trace a separate 6-unit region without overlapping captured cells.'
    ]
  }
];

export function getLevelConfig(levelId) {
  return LEVELS.find((lvl) => lvl.id === levelId) || LEVELS[0];
}

export function applyLevelToGrid(level, grid) {
  grid.initCells(level.cols, level.rows);

  for (const [cx, cy] of level.blockedCells || []) {
    grid.setCellState(cx, cy, CELL_STATE.BLOCKED);
  }
  for (const [cx, cy] of level.occupiedCells || []) {
    grid.setCellState(cx, cy, CELL_STATE.OCCUPIED);
  }

  grid.buildHyphaeNetwork({
    disconnectedEdges: level.disconnectedEdges || [],
    extraEdges: level.extraEdges || [],
    customEdgesOnly: Boolean(level.customEdgesOnly),
    barrierEdges: level.barrierEdges || []
  });
}
