import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../../services/game.service';
import { BOARD_HEIGHT, BOARD_WIDTH, PATH, TILE_SIZE, TOWER_STATS, WAVES } from '../../game-constants';
import { Projectile, Tower, Vector2D } from '../../models';

@Component({
  selector: 'app-game-board',
  templateUrl: './game-board.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  styles: [`
    .game-board {
      width: ${BOARD_WIDTH * TILE_SIZE}px;
      height: ${BOARD_HEIGHT * TILE_SIZE}px;
      background-image: url('data:image/svg+xml,%3Csvg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="%2360a5fa" fill-opacity="0.4" fill-rule="evenodd"%3E%3Cpath d="M0 40L40 0H20L0 20M40 40V20L20 40"/%3E%3C/g%3E%3C/svg%3E');
      background-color: #93c5fd; /* bg-blue-300 */
    }
    .tower-clam {
      background-image: url('data:image/svg+xml;charset=UTF-8,%3csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3e%3cdefs%3e%3cradialGradient id="grad_clam" cx="50%25" cy="80%25" r="70%25" fx="50%25" fy="90%25"%3e%3cstop offset="0%25" style="stop-color:rgb(241,245,249);stop-opacity:1" /%3e%3cstop offset="100%25" style="stop-color:rgb(203,213,225);stop-opacity:1" /%3e%3c/radialGradient%3e%3c/defs%3e%3cpath d="M 15 90 A 45 45 0 0 1 85 90 L 50 30 Z" fill="url(%23grad_clam)" stroke-width="4" stroke="rgb(100,116,139)" /%3e%3cpath d="M 22 88 A 38 38 0 0 1 78 88" stroke="rgb(71,85,105)" stroke-width="4" fill="none" /%3e%3cpath d="M 30 84 A 30 30 0 0 1 70 84" stroke="rgb(71,85,105)" stroke-width="4" fill="none" /%3e%3cpath d="M 38 78 A 22 22 0 0 1 62 78" stroke="rgb(71,85,105)" stroke-width="3" fill="none" /%3e%3cpath d="M 45 70 A 15 15 0 0 1 55 70" stroke="rgb(71,85,105)" stroke-width="2" fill="none" /%3e%3c/svg%3e');
      background-size: cover;
    }
    .tower-urchin {
      background-image: url('data:image/svg+xml;charset=UTF-8,%3csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3e%3cdefs%3e%3cradialGradient id="grad_urchin" cx="50%25" cy="50%25" r="50%25" fx="50%25" fy="50%25"%3e%3cstop offset="0%25" style="stop-color:rgb(76,29,149);stop-opacity:1" /%3e%3cstop offset="100%25" style="stop-color:rgb(49,46,129);stop-opacity:1" /%3e%3c/radialGradient%3e%3c/defs%3e%3ccircle cx="50" cy="50" r="45" fill="url(%23grad_urchin)"/%3e%3cpath d="M50 5 L50 25 M50 95 L50 75 M5 50 L25 50 M95 50 L75 50 M21 21 L35 35 M79 21 L65 35 M21 79 L35 65 M79 79 L65 65" stroke="%23c084fc" stroke-width="6" stroke-linecap="round"/%3e%3c/svg%3e');
      background-size: cover;
    }
    .tower-eel {
       background-image: url('data:image/svg+xml;charset=UTF-8,%3csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3e%3cdefs%3e%3cradialGradient id="grad_eel" cx="50%25" cy="50%25" r="50%25" fx="50%25" fy="50%25"%3e%3cstop offset="0%25" style="stop-color:rgb(59,130,246);stop-opacity:1" /%3e%3cstop offset="100%25" style="stop-color:rgb(29,78,216);stop-opacity:1" /%3e%3c/radialGradient%3e%3c/defs%3e%3ccircle cx="50" cy="50" r="48" fill="url(%23grad_eel)" stroke="%2393c5fd" stroke-width="4"/%3e%3cpath d="M55 20 L40 45 L50 45 L45 70 L65 40 L55 40 Z" fill="%23fef08a" stroke="%23facc15" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/%3e%3c/svg%3e');
       background-size: cover;
    }
    .tower-mantis_shrimp {
       background-image: url('data:image/svg+xml;charset=UTF-8,%3csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3e%3cdefs%3e%3cradialGradient id="grad_shrimp" cx="50%25" cy="50%25" r="50%25" fx="50%25" fy="50%25"%3e%3cstop offset="0%25" style="stop-color:rgb(249,115,22);stop-opacity:1" /%3e%3cstop offset="100%25" style="stop-color:rgb(217,70,239);stop-opacity:1" /%3e%3c/radialGradient%3e%3c/defs%3e%3cpath d="M 30 70 C 10 50, 20 20, 50 15 C 80 20, 90 50, 70 70 L 80 90 L 60 80 L 40 80 L 20 90 Z" fill="url(%23grad_shrimp)" stroke="%23f472b6" stroke-width="4" stroke-linejoin="round"/%3e%3ccircle cx="40" cy="30" r="8" fill="white"/%3e%3ccircle cx="40" cy="30" r="4" fill="black"/%3e%3ccircle cx="60" cy="30" r="8" fill="white"/%3e%3ccircle cx="60" cy="30" r="4" fill="black"/%3e%3c/svg%3e');
       background-size: cover;
    }
    .enemy-pufferfish {
      background-image: url('data:image/svg+xml;charset=UTF-8,%3csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3e%3ccircle cx="50" cy="50" r="40" fill="%23facc15"/%3e%3cpath d="M50 10 L40 30 M50 10 L60 30 M50 90 L40 70 M50 90 L60 70 M10 50 L30 40 M10 50 L30 60 M90 50 L70 40 M90 50 L70 60 M25 25 L40 40 M25 25 L40 40 M75 25 L60 40 M75 75 L60 60 M25 75 L40 60" stroke="%23f97316" stroke-width="4" stroke-linecap="round"/%3e%3ccircle cx="40" cy="40" r="5" fill="black"/%3e%3ccircle cx="60" cy="40" r="5" fill="black"/%3e%3c/svg%3e');
      background-size: contain;
    }
    .enemy-fast_fish {
        background-image: url('data:image/svg+xml;charset=UTF-8,%3csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 80"%3e%3cpath d="M 10 40 C 20 20, 80 20, 90 40 C 80 60, 20 60, 10 40 Z" fill="%2360a5fa" stroke="%231e3a8a" stroke-width="4"/%3e%3cpath d="M 80 40 L 110 20 L 110 60 Z" fill="%233b82f6" stroke="%231e3a8a" stroke-width="4"/%3e%3ccircle cx="30" cy="35" r="5" fill="black"/%3e%3c/svg%3e');
        background-size: contain;
    }
    .projectile-pearl {
      background: radial-gradient(circle, #ffffff 0%, #e2e8f0 100%);
      border: 1px solid #94a3b8;
    }
    .projectile-urchin_spike {
      background-color: #312e81;
      border: 1px solid #4f46e5;
      width: 6px;
      height: 14px;
    }
    .projectile-eel_charge {
      background: radial-gradient(circle, #fef9c3 0%, #fde047 100%);
      border: 1px solid #facc15;
      box-shadow: 0 0 8px #fde047;
    }
    .projectile-sonic_punch {
      background: radial-gradient(circle, #ffffff 0%, #60a5fa 100%);
      border: 2px solid #3b82f6;
      box-shadow: 0 0 10px #60a5fa;
    }
    .sell-candidate {
      cursor: pointer;
      border: 2px dashed #facc15; /* yellow-400 */
      box-sizing: border-box;
      animation: pulse-border 1.5s infinite;
    }
    .sell-candidate:hover {
      border-style: solid;
      border-color: #fbbf24; /* amber-400 */
      animation: none;
    }
    @keyframes pulse-border {
      0% { border-color: #facc15; }
      50% { border-color: #fbbf24; }
      100% { border-color: #facc15; }
    }
  `]
})
export class GameBoardComponent {
  gameService = inject(GameService);
  state = this.gameService.state;
  tileSize = TILE_SIZE;
  boardWidth = BOARD_WIDTH * TILE_SIZE;
  boardHeight = BOARD_HEIGHT * TILE_SIZE;
  towerStats = TOWER_STATS;
  totalWaves = WAVES.length;

  towerPlacementMode = signal<string | null>(null);
  sellMode = signal<boolean>(false);

  pathDefinition = computed(() => {
    let d = `M ${PATH[0].x * this.tileSize + this.tileSize / 2} ${PATH[0].y * this.tileSize + this.tileSize / 2}`;
    for (let i = 1; i < PATH.length; i++) {
      d += ` L ${PATH[i].x * this.tileSize + this.tileSize / 2} ${PATH[i].y * this.tileSize + this.tileSize / 2}`;
    }
    return d;
  });

  constructor() {
    this.gameService.startGameLoop();
    effect(() => {
      const status = this.state().gameStatus;
      if (status === 'game-over' || status === 'victory') {
        this.towerPlacementMode.set(null);
        this.sellMode.set(false);
      }
    });
  }

  ngOnDestroy() {
    this.gameService.stopGameLoop();
  }

  startWave() {
    this.gameService.startNextWave();
  }

  toggleSellMode() {
    this.sellMode.update(v => !v);
    this.towerPlacementMode.set(null); // Ensure we're not in placement mode
  }

  toggleSandbox() {
    this.gameService.toggleSandboxMode();
  }

  selectTowerToPlace(type: string) {
    if (this.state().gameStatus === 'game-over' || this.state().gameStatus === 'victory') return;
    
    this.sellMode.set(false); // Turn off sell mode when selecting a tower
    
    if (this.towerPlacementMode() === type) {
      this.towerPlacementMode.set(null);
      return;
    }
    if (this.state().sandboxMode || this.state().money >= this.towerStats[type].cost) {
      this.towerPlacementMode.set(type);
    }
  }

  onBoardClick(event: MouseEvent) {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    if (this.sellMode()) {
      const clickedTower = this.state().towers.find(tower => {
        const distance = Math.hypot(x - tower.position.x, y - tower.position.y);
        return distance < TILE_SIZE / 2; // Click radius for selling
      });

      if (clickedTower) {
        this.gameService.sellTower(clickedTower.id);
        this.sellMode.set(false); // Exit sell mode after successful sale
      }
      return;
    }
    
    const mode = this.towerPlacementMode();
    if (!mode) return;

    // Snap to grid and center in tile
    const gridX = Math.floor(x / this.tileSize) * this.tileSize + this.tileSize/2;
    const gridY = Math.floor(y / this.tileSize) * this.tileSize + this.tileSize/2;

    this.gameService.placeTower({x: gridX, y: gridY}, mode);
    this.towerPlacementMode.set(null);
  }

  toggleSpeed() {
    this.gameService.toggleGameSpeed();
  }

  getProjectileTransform(projectile: Projectile): string {
    let transform = 'translate(-50%, -50%)';
    if (projectile.direction) {
      const rotation = Math.atan2(projectile.direction.y, projectile.direction.x) * 180 / Math.PI + 90;
      transform += ` rotate(${rotation}deg)`;
    }
    return transform;
  }

  getSellPrice(towerType: string): number {
    return Math.floor(this.towerStats[towerType].cost * 0.75);
  }
}