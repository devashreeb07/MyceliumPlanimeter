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
  },
  {
    id: 2,
    number: 2,
    title: 'The Spore Awakening',
    difficulty: 'Hard',
    description:
      'Dormant spore dead-ends awaken and patrol the grove as chromatic barriers cycle through Cyan, Amber, and Red phases under strict time pressure.',
    cols: 7,
    rows: 5,
    startNode: { x: 0, y: 2 },
    objectives: [
      { targetArea: 4, label: 'Enclose 4 units while timing CYAN barrier phases' },
      { targetArea: 6, label: 'Enclose 6 additional units while evading spores' }
    ],
    energy: 44,
    energyPerMove: 1,
    energyRewardPerCapture: 6,
    attempts: 3,
    timeLimit: 120,
    barriers: {
      enabled: true,
      durations: { CYAN: 5.0, AMBER: 2.0, RED: 3.0 },
      amberPassable: true,
      amberExtraEnergy: 1
    },
    blockedCells: [],
    occupiedCells: [],
    disconnectedEdges: [],
    barrierEdges: [
      { x1: 3, y1: 0, x2: 4, y2: 0, group: 'primary' },
      { x1: 3, y1: 1, x2: 4, y2: 1, group: 'primary' },
      { x1: 3, y1: 2, x2: 4, y2: 2, group: 'primary' },
      { x1: 3, y1: 3, x2: 4, y2: 3, group: 'primary' },
      { x1: 3, y1: 4, x2: 4, y2: 4, group: 'primary' },
      { x1: 3, y1: 5, x2: 4, y2: 5, group: 'primary' }
    ],
    spores: [
      {
        id: 'l2-spore-top',
        active: true,
        waypoints: [
          { x: 2, y: 1 },
          { x: 5, y: 1 }
        ],
        speed: 0.9,
        pauseDuration: 0.5
      },
      {
        id: 'l2-spore-bot',
        active: true,
        waypoints: [
          { x: 5, y: 4 },
          { x: 2, y: 4 }
        ],
        speed: 0.85,
        pauseDuration: 0.5
      }
    ]
  },
  {
    id: 3,
    number: 3,
    title: 'The Tangled Mycelium',
    difficulty: 'Advanced',
    description:
      'Navigate branching hyphae networks around solid chitin rock pillars and severed pathways to enclose three sequential territory targets.',
    cols: 7,
    rows: 6,
    startNode: { x: 0, y: 3 },
    objectives: [
      { targetArea: 3, label: 'Enclose an exact 3-unit fertile pocket' },
      { targetArea: 5, label: 'Enclose an exact 5-unit branching territory' },
      { targetArea: 4, label: 'Enclose a final 4-unit territory without overlap' }
    ],
    energy: 50,
    energyPerMove: 1,
    energyRewardPerCapture: 7,
    attempts: 3,
    timeLimit: 135,
    barriers: {
      enabled: true,
      durations: { CYAN: 4.5, AMBER: 1.8, RED: 3.0 },
      amberPassable: true,
      amberExtraEnergy: 1
    },
    blockedCells: [
      [2, 1],
      [4, 2],
      [1, 4],
      [5, 4]
    ],
    occupiedCells: [],
    disconnectedEdges: [
      [0, 1, 1, 1],
      [3, 0, 4, 0],
      [3, 6, 4, 6],
      [2, 3, 2, 4],
      [5, 2, 5, 3]
    ],
    barrierEdges: [
      { x1: 3, y1: 1, x2: 3, y2: 2, group: 'primary' },
      { x1: 3, y1: 3, x2: 4, y2: 3, group: 'primary' },
      { x1: 4, y1: 4, x2: 4, y2: 5, group: 'primary' },
      { x1: 2, y1: 5, x2: 3, y2: 5, group: 'primary' }
    ],
    spores: [
      { id: 'l3-static-1', active: true, x: 7, y: 6 },
      { id: 'l3-static-2', active: true, x: 0, y: 6 },
      {
        id: 'l3-move-1',
        active: true,
        waypoints: [
          { x: 1, y: 3 },
          { x: 4, y: 3 }
        ],
        speed: 0.9,
        pauseDuration: 0.55
      },
      {
        id: 'l3-move-2',
        active: true,
        waypoints: [
          { x: 6, y: 1 },
          { x: 6, y: 5 }
        ],
        speed: 0.95,
        pauseDuration: 0.55
      }
    ]
  },
  {
    id: 4,
    number: 4,
    title: 'The Chromatic Collapse',
    difficulty: 'Very Hard',
    description:
      'Rapid Red, Amber, and Cyan barrier shifts alternate across opposing channels while swift spores patrol compressed chambers.',
    cols: 8,
    rows: 6,
    startNode: { x: 0, y: 3 },
    objectives: [
      { targetArea: 4, label: 'Enclose 4 units before barriers collapse' },
      { targetArea: 6, label: 'Cross alternating barriers to enclose 6 units' },
      { targetArea: 5, label: 'Complete the final 5-unit territory enclosure' }
    ],
    energy: 48,
    energyPerMove: 1,
    energyRewardPerCapture: 6,
    attempts: 3,
    timeLimit: 115,
    barriers: {
      enabled: true,
      durations: { CYAN: 3.2, AMBER: 1.4, RED: 2.8 },
      amberPassable: true,
      amberExtraEnergy: 2
    },
    blockedCells: [
      [3, 1],
      [3, 4],
      [5, 2]
    ],
    occupiedCells: [],
    disconnectedEdges: [
      [0, 2, 1, 2],
      [4, 0, 4, 1],
      [4, 5, 4, 6],
      [7, 3, 8, 3]
    ],
    barrierEdges: [
      { x1: 2, y1: 0, x2: 3, y2: 0, group: 'primary' },
      { x1: 2, y1: 3, x2: 3, y2: 3, group: 'primary' },
      { x1: 5, y1: 1, x2: 6, y2: 1, group: 'primary' },
      { x1: 4, y1: 2, x2: 4, y2: 3, group: 'secondary' },
      { x1: 4, y1: 3, x2: 4, y2: 4, group: 'secondary' },
      { x1: 6, y1: 4, x2: 6, y2: 5, group: 'secondary' }
    ],
    spores: [
      {
        id: 'l4-move-1',
        active: true,
        waypoints: [
          { x: 1, y: 1 },
          { x: 1, y: 5 }
        ],
        speed: 1.15,
        pauseDuration: 0.4
      },
      {
        id: 'l4-move-2',
        active: true,
        waypoints: [
          { x: 4, y: 1 },
          { x: 7, y: 1 }
        ],
        speed: 1.1,
        pauseDuration: 0.4
      },
      {
        id: 'l4-move-3',
        active: true,
        waypoints: [
          { x: 7, y: 5 },
          { x: 5, y: 5 }
        ],
        speed: 1.05,
        pauseDuration: 0.45
      }
    ]
  },
  {
    id: 5,
    number: 5,
    title: 'The Heart of the Grove',
    difficulty: 'Expert / Final',
    description:
      'The subterranean sanctum. Thread multiple interconnected hyphae vaults, outmaneuver four patrolling spore dead-ends, and enclose four sequential territories including a final 8-unit sanctuary.',
    cols: 9,
    rows: 7,
    startNode: { x: 0, y: 3 },
    objectives: [
      { targetArea: 4, label: 'Enclose an outer 4-unit fungal chamber' },
      { targetArea: 6, label: 'Enclose a 6-unit upper vault around chitin rock' },
      { targetArea: 5, label: 'Enclose a 5-unit asymmetric mycelial bridge' },
      { targetArea: 8, label: 'Final Pattern: Enclose an exact 8-unit sanctuary' }
    ],
    energy: 64,
    energyPerMove: 1,
    energyRewardPerCapture: 7,
    attempts: 3,
    timeLimit: 150,
    barriers: {
      enabled: true,
      durations: { CYAN: 3.0, AMBER: 1.3, RED: 3.0 },
      amberPassable: true,
      amberExtraEnergy: 2
    },
    blockedCells: [
      [2, 2],
      [6, 2],
      [4, 3],
      [2, 5],
      [6, 5]
    ],
    occupiedCells: [],
    disconnectedEdges: [
      [1, 0, 1, 1],
      [7, 0, 7, 1],
      [4, 0, 5, 0],
      [4, 7, 5, 7],
      [0, 4, 1, 4],
      [8, 4, 9, 4]
    ],
    barrierEdges: [
      { x1: 3, y1: 1, x2: 3, y2: 2, group: 'primary' },
      { x1: 3, y1: 3, x2: 4, y2: 3, group: 'primary' },
      { x1: 6, y1: 1, x2: 6, y2: 2, group: 'primary' },
      { x1: 5, y1: 4, x2: 6, y2: 4, group: 'secondary' },
      { x1: 4, y1: 5, x2: 4, y2: 6, group: 'secondary' },
      { x1: 7, y1: 3, x2: 8, y2: 3, group: 'secondary' }
    ],
    spores: [
      { id: 'l5-static-1', active: true, x: 0, y: 0 },
      { id: 'l5-static-2', active: true, x: 9, y: 7 },
      {
        id: 'l5-move-1',
        active: true,
        waypoints: [
          { x: 2, y: 1 },
          { x: 2, y: 5 }
        ],
        speed: 1.2,
        pauseDuration: 0.4
      },
      {
        id: 'l5-move-2',
        active: true,
        waypoints: [
          { x: 7, y: 5 },
          { x: 7, y: 1 }
        ],
        speed: 1.2,
        pauseDuration: 0.4
      },
      {
        id: 'l5-move-3',
        active: true,
        waypoints: [
          { x: 3, y: 4 },
          { x: 6, y: 4 }
        ],
        speed: 1.1,
        pauseDuration: 0.45
      },
      {
        id: 'l5-move-4',
        active: true,
        waypoints: [
          { x: 3, y: 6 },
          { x: 6, y: 6 }
        ],
        speed: 1.05,
        pauseDuration: 0.45
      }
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
