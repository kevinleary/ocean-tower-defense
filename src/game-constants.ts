import { Enemy, Tower } from './models';

export const TILE_SIZE = 50; // pixels
export const BOARD_WIDTH = 16;
export const BOARD_HEIGHT = 12;

export const INITIAL_HEALTH = 100;
export const INITIAL_MONEY = 250;

export const PATH: { x: number; y: number }[] = [
  { x: -1, y: 5 },
  { x: 2, y: 5 },
  { x: 2, y: 2 },
  { x: 6, y: 2 },
  { x: 6, y: 8 },
  { x: 10, y: 8 },
  { x: 10, y: 1 },
  { x: 13, y: 1 },
  { x: 13, y: 10 },
  { x: 16, y: 10 },
];

export const TOWER_STATS: { [key: string]: Omit<Tower, 'id' | 'position' | 'cooldown' | 'targetId'> & { cost: number } } = {
  clam: {
    type: 'clam',
    range: 2.5 * TILE_SIZE,
    damage: 11,
    fireRate: 2.0,
    cost: 100,
  },
  urchin: {
    type: 'urchin',
    range: 1.8 * TILE_SIZE,
    damage: 8, // per spike
    fireRate: 0.6,
    cost: 220,
  },
  eel: {
    type: 'eel',
    range: 3.0 * TILE_SIZE,
    damage: 14, // initial hit
    fireRate: 1.0,
    cost: 350,
  },
  mantis_shrimp: {
    type: 'mantis_shrimp',
    range: 6.0 * TILE_SIZE,
    damage: 50,
    fireRate: 0.4,
    cost: 400,
  }
};

export const ENEMY_STATS: { [key: string]: Omit<Enemy, 'id' | 'position' | 'pathIndex'> } = {
  pufferfish: {
    type: 'pufferfish',
    health: 75,
    maxHealth: 75,
    speed: 0.8 * TILE_SIZE,
    value: 5,
  },
  fast_fish: {
    type: 'fast_fish',
    health: 50,
    maxHealth: 50,
    speed: 1.5 * TILE_SIZE,
    value: 3
  }
};

export const WAVES: { type: 'pufferfish' | 'fast_fish', count: number }[][] = [
    [{type: 'pufferfish', count: 5}],
    [{type: 'pufferfish', count: 8}],
    [{type: 'pufferfish', count: 10}, {type: 'fast_fish', count: 5}],
    [{type: 'fast_fish', count: 20}],
    [{type: 'pufferfish', count: 25}, {type: 'fast_fish', count: 10}],
];

export const WAVE_SPAWN_INTERVAL = 0.5; // seconds between spawns
export const PROJECTILE_SPEED = 5 * TILE_SIZE;

export const EEL_MAX_CHAINS = 4; // Initial target + 3 chains
export const EEL_CHAIN_RANGE = 2.5 * TILE_SIZE;
export const EEL_DAMAGE_FALLOFF = 0.7;
export const URCHIN_SPIKE_COUNT = 8;