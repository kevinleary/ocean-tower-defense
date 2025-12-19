import { Injectable, signal } from '@angular/core';
import { GameState, Tower, Enemy, Projectile, Vector2D } from '../models';
import { INITIAL_HEALTH, INITIAL_MONEY, PATH, TOWER_STATS, ENEMY_STATS, WAVES, WAVE_SPAWN_INTERVAL, PROJECTILE_SPEED, TILE_SIZE, URCHIN_SPIKE_COUNT, EEL_MAX_CHAINS, EEL_CHAIN_RANGE, EEL_DAMAGE_FALLOFF } from '../game-constants';

@Injectable({ providedIn: 'root' })
export class GameService {
  private lastTime = 0;
  private nextId = 0;
  private animationFrameId: number | null = null;

  private readonly _state = signal<GameState>({
    health: INITIAL_HEALTH,
    money: INITIAL_MONEY,
    wave: 0,
    gameStatus: 'idle',
    towers: [],
    enemies: [],
    projectiles: [],
    waveSpawning: null,
    gameSpeed: 1,
    lastRoundBonus: null,
    sandboxMode: false,
  });

  public readonly state = this._state.asReadonly();

  constructor() {}

  startGameLoop() {
    if (this.animationFrameId !== null) return;
    this.lastTime = performance.now();
    this.animationFrameId = requestAnimationFrame(this.gameLoop.bind(this));
  }

  stopGameLoop() {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }
  
  startNextWave() {
      if (this.state().gameStatus !== 'idle') return;
      const currentWaveIndex = this.state().wave;
      if (currentWaveIndex >= WAVES.length) return;

      const enemiesToSpawn = WAVES[currentWaveIndex].flatMap(group => Array(group.count).fill(group.type));
      
      this._state.update(s => ({
          ...s,
          wave: s.wave + 1,
          gameStatus: 'wave-in-progress',
          lastRoundBonus: null,
          waveSpawning: {
              spawned: 0,
              total: enemiesToSpawn.length,
              cooldown: 0,
          }
      }));
  }

  placeTower(position: Vector2D, towerType: string) {
      const stats = TOWER_STATS[towerType];
      if (!this.state().sandboxMode && this.state().money < stats.cost) return;

      const newTower: Tower = {
        ...(stats as Omit<Tower, 'id' | 'position' | 'cooldown' | 'targetId'>),
        id: this.nextId++,
        position,
        cooldown: 0,
        targetId: null,
      };

      this._state.update(s => ({
        ...s,
        money: s.sandboxMode ? s.money : s.money - stats.cost,
        towers: [...s.towers, newTower],
      }));
  }

  sellTower(towerId: number) {
    this._state.update(s => {
      const towerToSell = s.towers.find(t => t.id === towerId);
      if (!towerToSell) {
        return s;
      }

      const sellPrice = Math.floor(TOWER_STATS[towerToSell.type].cost * 0.75);
      const newMoney = s.sandboxMode ? s.money : s.money + sellPrice;
      const remainingTowers = s.towers.filter(t => t.id !== towerId);

      return {
        ...s,
        money: newMoney,
        towers: remainingTowers,
      };
    });
  }

  toggleGameSpeed() {
    this._state.update(s => ({
      ...s,
      gameSpeed: s.gameSpeed === 1 ? 2 : 1,
    }));
  }

  toggleSandboxMode() {
    this._state.update(s => {
        if (s.wave === 0 && !s.sandboxMode) { // Can only be enabled once, before game starts
            return {
                ...s,
                sandboxMode: true,
                money: 999999,
            };
        }
        return s;
    });
  }

  private gameLoop(timestamp: number) {
    const deltaTime = (timestamp - this.lastTime) / 1000;
    this.lastTime = timestamp;

    const effectiveDeltaTime = deltaTime * this.state().gameSpeed;

    this.updateWaveSpawning(effectiveDeltaTime);
    this.updateEnemies(effectiveDeltaTime);
    this.updateTowers(effectiveDeltaTime);
    this.updateProjectiles(effectiveDeltaTime);

    this.checkWaveCompletion();
    this.checkGameEnd();

    this.animationFrameId = requestAnimationFrame(this.gameLoop.bind(this));
  }

  private updateWaveSpawning(deltaTime: number) {
      this._state.update(s => {
          if (!s.waveSpawning || s.waveSpawning.spawned >= s.waveSpawning.total) {
              return s;
          }

          const waveSpawning = { ...s.waveSpawning };
          waveSpawning.cooldown -= deltaTime;
          if (waveSpawning.cooldown <= 0) {
              waveSpawning.cooldown = WAVE_SPAWN_INTERVAL;
              const enemyType = WAVES[s.wave - 1].flatMap(group => Array(group.count).fill(group.type))[waveSpawning.spawned];
              const stats = ENEMY_STATS[enemyType];
              const newEnemy: Enemy = {
                  ...stats,
                  id: this.nextId++,
                  position: { x: PATH[0].x * TILE_SIZE, y: PATH[0].y * TILE_SIZE },
                  pathIndex: 1,
              };
              waveSpawning.spawned++;
              return { ...s, enemies: [...s.enemies, newEnemy], waveSpawning };
          }
          return { ...s, waveSpawning };
      });
  }

  private updateEnemies(deltaTime: number) {
    this._state.update(s => {
      let health = s.health;
      const enemies = s.enemies.filter(enemy => {
        if (enemy.pathIndex >= PATH.length) {
          health -= 10;
          return false;
        }
        
        const targetPoint = { x: PATH[enemy.pathIndex].x * TILE_SIZE, y: PATH[enemy.pathIndex].y * TILE_SIZE };
        const direction = { x: targetPoint.x - enemy.position.x, y: targetPoint.y - enemy.position.y };
        const distance = Math.sqrt(direction.x ** 2 + direction.y ** 2);

        if (distance < enemy.speed * deltaTime) {
          enemy.position = targetPoint;
          enemy.pathIndex++;
        } else {
          const normDir = { x: direction.x / distance, y: direction.y / distance };
          enemy.position.x += normDir.x * enemy.speed * deltaTime;
          enemy.position.y += normDir.y * enemy.speed * deltaTime;
        }
        return true;
      });
      return { ...s, enemies, health };
    });
  }
  
  private updateTowers(deltaTime: number) {
      this._state.update(s => {
          const newProjectiles: Projectile[] = [];
          const towers = s.towers.map(tower => {
              tower.cooldown -= deltaTime;
              if (tower.cooldown <= 0) {
                  if (tower.type === 'urchin') {
                    const enemyInRange = s.enemies.some(e => Math.hypot(e.position.x - tower.position.x, e.position.y - tower.position.y) <= tower.range);
                    if (enemyInRange) {
                      for (let i = 0; i < URCHIN_SPIKE_COUNT; i++) {
                        const angle = (i / URCHIN_SPIKE_COUNT) * 2 * Math.PI;
                        const direction = { x: Math.cos(angle), y: Math.sin(angle) };
                        newProjectiles.push({
                          id: this.nextId++,
                          type: 'urchin_spike',
                          position: { ...tower.position },
                          targetId: null,
                          speed: PROJECTILE_SPEED * 0.7,
                          damage: tower.damage,
                          direction: direction,
                          distanceTraveled: 0,
                        });
                      }
                      tower.cooldown = 1 / tower.fireRate;
                    }
                  } else { // Clam, Eel, Mantis Shrimp use single-target logic
                    const target = s.enemies.find(enemy => Math.hypot(enemy.position.x - tower.position.x, enemy.position.y - tower.position.y) <= tower.range);
                    if (target) {
                        const projectileTypeMap = {
                            'clam': 'pearl',
                            'eel': 'eel_charge',
                            'mantis_shrimp': 'sonic_punch'
                        };
                        newProjectiles.push({
                          id: this.nextId++,
                          type: projectileTypeMap[tower.type as keyof typeof projectileTypeMap] as any,
                          position: { ...tower.position },
                          targetId: target.id,
                          speed: PROJECTILE_SPEED,
                          damage: tower.damage,
                        });
                        tower.cooldown = 1 / tower.fireRate;
                    }
                  }
              }
              return tower;
          });
          return { ...s, towers, projectiles: [...s.projectiles, ...newProjectiles] };
      });
  }

  private updateProjectiles(deltaTime: number) {
      this._state.update(s => {
        let money = s.money;
        const remainingProjectiles: Projectile[] = [];
        let enemies = [...s.enemies];

        for (const projectile of s.projectiles) {
            if (projectile.targetId !== null) { // Targeted projectile (Clam, Eel, Mantis Shrimp)
              const target = enemies.find(e => e.id === projectile.targetId);
              if (!target) continue;

              const dir = { x: target.position.x - projectile.position.x, y: target.position.y - projectile.position.y };
              const dist = Math.hypot(dir.x, dir.y);

              if (dist < projectile.speed * deltaTime) { // Hit
                  target.health -= projectile.damage;
                  let killed = target.health <= 0;

                  if (projectile.type === 'eel_charge') { // Eel chain logic
                    const chainedIds = new Set<number>([target.id]);
                    let lastTarget = target;
                    let currentDamage = projectile.damage;
                    for (let i = 0; i < EEL_MAX_CHAINS - 1; i++) {
                      currentDamage *= EEL_DAMAGE_FALLOFF;
                      const nextTarget = enemies.find(e => !chainedIds.has(e.id) && Math.hypot(e.position.x - lastTarget.position.x, e.position.y - lastTarget.position.y) <= EEL_CHAIN_RANGE);
                      if (nextTarget) {
                        nextTarget.health -= currentDamage;
                        if (nextTarget.health <= 0) money += nextTarget.value;
                        chainedIds.add(nextTarget.id);
                        lastTarget = nextTarget;
                      } else {
                        break;
                      }
                    }
                  }

                  if (killed) {
                    money += target.value;
                  }

              } else {
                  const normDir = { x: dir.x / dist, y: dir.y / dist };
                  projectile.position.x += normDir.x * projectile.speed * deltaTime;
                  projectile.position.y += normDir.y * projectile.speed * deltaTime;
                  remainingProjectiles.push(projectile);
              }
            } else if(projectile.direction) { // Untargeted projectile (Urchin)
                projectile.position.x += projectile.direction.x * projectile.speed * deltaTime;
                projectile.position.y += projectile.direction.y * projectile.speed * deltaTime;
                projectile.distanceTraveled! += projectile.speed * deltaTime;

                const hitTarget = enemies.find(e => Math.hypot(e.position.x - projectile.position.x, e.position.y - projectile.position.y) < TILE_SIZE / 2.5);

                if (hitTarget) {
                  hitTarget.health -= projectile.damage;
                  if (hitTarget.health <= 0) money += hitTarget.value;
                } else if (projectile.distanceTraveled! < TOWER_STATS['urchin'].range) {
                  remainingProjectiles.push(projectile);
                }
            }
        }

        const aliveEnemies = enemies.filter(e => e.health > 0);
        return { ...s, projectiles: remainingProjectiles, enemies: aliveEnemies, money };
      });
  }

  private checkWaveCompletion() {
      this._state.update(s => {
          if (s.gameStatus === 'wave-in-progress' && s.enemies.length === 0 && s.waveSpawning?.spawned === s.waveSpawning?.total) {
              const bonus = 100 + s.wave * 10;
              const newMoney = s.sandboxMode ? s.money : s.money + bonus;

              if (s.wave >= WAVES.length) {
                  return { 
                      ...s, 
                      gameStatus: 'victory', 
                      gameSpeed: 1,
                      money: newMoney,
                      lastRoundBonus: bonus,
                    };
              }
              return { 
                  ...s, 
                  gameStatus: 'idle', 
                  waveSpawning: null, 
                  gameSpeed: 1,
                  money: newMoney,
                  lastRoundBonus: bonus,
                };
          }
          return s;
      });
  }

  private checkGameEnd() {
    this._state.update(s => {
      if (s.health <= 0 && s.gameStatus !== 'game-over') {
        this.stopGameLoop();
        return { ...s, health: 0, gameStatus: 'game-over' };
      }
      return s;
    });
  }
}