export const GAME_STATES = {
  TITLE: 'title',
  COUNTDOWN: 'countdown',
  PLAYING: 'playing',
  PAUSED: 'paused',
  FINISHING: 'finishing',
  RESULT: 'result',
};

export const TIME_PRESETS = [60, 120, 180, 300];
export const DEFAULT_DURATION = 120;

export const TRUCK_SKINS = {
  flame: {
    id: 'flame',
    name: '빨간 불꽃',
    body: '#ff4d4f',
    bodyDark: '#c92a2a',
    cab: '#ff922b',
    stripe: '#ffd43b',
    window: '#d0ebff',
    rim: '#ffe066',
    accent: '#ff6b6b',
  },
  shark: {
    id: 'shark',
    name: '파란 상어',
    body: '#1c7ed6',
    bodyDark: '#1864ab',
    cab: '#4dabf7',
    stripe: '#f8f9fa',
    window: '#e7f5ff',
    rim: '#74c0fc',
    accent: '#22b8cf',
  },
  dino: {
    id: 'dino',
    name: '노란 공룡',
    body: '#fcc419',
    bodyDark: '#e67700',
    cab: '#82c91e',
    stripe: '#5c940d',
    window: '#e6fcf5',
    rim: '#a9e34b',
    accent: '#94d82d',
  },
};

export const TRUCK_CONFIG = {
  width: 82,
  height: 112,
  minSpeed: 210,
  baseSpeed: 315,
  maxSpeed: 540,
  boostBonus: 200,
  boostDuration: 2.0,
  mudPenalty: 0.62,
  mudDuration: 0.9,
  accelRate: 300,
  decelRate: 340,
  naturalReturnRate: 120,
  lateralSpeed: 380,
  jumpDuration: 0.86,
  jumpPeakScale: 0.36,
  invulnDuration: 1.25,
  bounceDuration: 0.42,
};

export const ROAD_CONFIG = {
  lanes: 5,
  maxWidth: 740,
  minWidth: 340,
  shoulderWidth: 26,
  dashLength: 56,
  dashGap: 52,
};

export const SCORE_CONFIG = {
  crush: 10,
  jumpOver: 20,
  star: 15,
  boost: 10,
};

export const SPAWN_CONFIG = {
  minGapY: 165,
  maxGapY: 255,
  earlyPhaseRatio: 0.2,
  crushableChanceAfterEarly: 0.6,
  starChance: 0.55,
  boostChance: 0.14,
  logBarrierChance: 0.11,
};

export const COLORS = {
  grassA: '#69c14f',
  grassB: '#5eb346',
  road: '#4a5562',
  roadEdge: '#ffd166',
  laneLine: 'rgba(255, 255, 255, 0.72)',
  shoulderA: '#ff6b6b',
  shoulderB: '#fff9f0',
};
