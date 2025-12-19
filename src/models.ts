export interface Vector2D {
  x: number;
  y: number;
}

export interface GameObject {
  id: number;
  position: Vector2D;
}

export interface Enemy extends GameObject {
  type: 'pufferfish' | 'fast_fish';
  health: number;
  maxHealth: number;
  speed: number;
  pathIndex: number;
  value: number; // money awarded on defeat
}

export interface Tower extends GameObject {
  type: 'clam' | 'urchin' | 'eel' | 'mantis_shrimp';
  range: number;
  damage: number;
  fireRate: number; // shots per second
  cooldown: number; // time until next shot
  targetId: number | null;
}

export interface Projectile extends GameObject {
  type: 'pearl' | 'urchin_spike' | 'eel_charge' | 'sonic_punch';
  targetId: number | null;
  speed: number;
  damage: number;
  direction?: Vector2D;
  distanceTraveled?: number;
}

export interface GameState {
  health: number;
  money: number;
  wave: number;
  gameStatus: 'idle' | 'wave-in-progress' | 'game-over' | 'victory';
  towers: Tower[];
  enemies: Enemy[];
  projectiles: Projectile[];
  waveSpawning: {
      spawned: number;
      total: number;
      cooldown: number;
  } | null;
  gameSpeed: number;
  lastRoundBonus: number | null;
  sandboxMode: boolean;
}