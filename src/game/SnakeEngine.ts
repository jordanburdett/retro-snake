import { DIRECTION, BIOME_ID } from './types'
import type { Direction, BiomeId, Cell, Particle } from './types'
import {
  BASE_INTERVAL,
  MIN_INTERVAL,
  JUNGLE_THRESHOLD,
  OCEAN_THRESHOLD,
  BIOME_COLORS,
} from './constants'
import { mulberry32 } from './prng'

// ---------------------------------------------------------------------------
// Pure helper functions (exported for unit tests in story-003)
// ---------------------------------------------------------------------------

export function getBiome(foodEaten: number): BiomeId {
  if (foodEaten >= OCEAN_THRESHOLD) return BIOME_ID.OCEAN
  if (foodEaten >= JUNGLE_THRESHOLD) return BIOME_ID.JUNGLE
  return BIOME_ID.DESERT
}

export function getTickInterval(foodEaten: number): number {
  return Math.max(MIN_INTERVAL, BASE_INTERVAL - Math.floor(foodEaten / 5) * 10)
}

export function hasSelfCollision(snake: Cell[]): boolean {
  const head = snake[0]
  for (let i = 1; i < snake.length; i++) {
    if (snake[i].x === head.x && snake[i].y === head.y) return true
  }
  return false
}

export function hasWallCollision(head: Cell, cols: number, rows: number): boolean {
  return head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows
}

// ---------------------------------------------------------------------------
// SnakeEngine
// ---------------------------------------------------------------------------

export class SnakeEngine {
  // Grid dimensions (may be updated on resize)
  cols: number
  rows: number

  // Public state
  snake: Cell[] = []
  food: Cell = { x: 0, y: 0 }
  direction: Direction = DIRECTION.RIGHT
  nextDirection: Direction = DIRECTION.RIGHT
  foodEaten: number = 0
  isRunning: boolean = false
  isOver: boolean = false
  score: number = 0
  /** Particles store pixel coords; spawn passes cellSize to convert */
  particles: Particle[] = []
  biome: BiomeId = BIOME_ID.DESERT
  /** Ordered list of biomes in which each food was eaten — used by daily challenge emoji grid */
  eatBiomes: BiomeId[] = []

  // Internal
  private lastTick: number = 0
  private rng: () => number

  constructor(cols: number, rows: number, rng?: () => number) {
    this.cols = cols
    this.rows = rows
    this.rng = rng ?? Math.random
    this.reset()
  }

  /** Swap in a new RNG (used by daily challenge mode in story-002) */
  setRng(rng: () => number): void {
    this.rng = rng
  }

  reset(): void {
    const midX = Math.floor(this.cols / 2)
    const midY = Math.floor(this.rows / 2)
    this.snake = [
      { x: midX, y: midY },
      { x: midX - 1, y: midY },
      { x: midX - 2, y: midY },
    ]
    this.direction = DIRECTION.RIGHT
    this.nextDirection = DIRECTION.RIGHT
    this.foodEaten = 0
    this.isRunning = true
    this.isOver = false
    this.score = 0
    this.particles = []
    this.biome = BIOME_ID.DESERT
    this.eatBiomes = []
    this.lastTick = 0
    this.spawnFood()
  }

  changeDirection(dir: Direction): void {
    // Ignore 180° reversals
    if (dir === DIRECTION.UP && this.direction === DIRECTION.DOWN) return
    if (dir === DIRECTION.DOWN && this.direction === DIRECTION.UP) return
    if (dir === DIRECTION.LEFT && this.direction === DIRECTION.RIGHT) return
    if (dir === DIRECTION.RIGHT && this.direction === DIRECTION.LEFT) return
    this.nextDirection = dir
  }

  /**
   * Called each animation frame.
   * @param now - current timestamp (ms)
   * @param dt - delta time since last frame (ms)
   * @param cellSize - current cell size in pixels (for particle spawning)
   */
  tick(now: number, dt: number, cellSize: number): void {
    if (!this.isRunning || this.isOver) return

    // Update particles regardless of tick rate
    this.updateParticles(dt)

    const interval = getTickInterval(this.foodEaten)
    if (this.lastTick === 0) this.lastTick = now

    if (now - this.lastTick < interval) return
    this.lastTick = now

    // Advance direction
    this.direction = this.nextDirection

    // Compute new head
    const head = this.snake[0]
    const newHead: Cell = { x: head.x, y: head.y }
    if (this.direction === DIRECTION.UP) newHead.y -= 1
    else if (this.direction === DIRECTION.DOWN) newHead.y += 1
    else if (this.direction === DIRECTION.LEFT) newHead.x -= 1
    else newHead.x += 1

    // Wall collision
    if (hasWallCollision(newHead, this.cols, this.rows)) {
      this.triggerGameOver()
      return
    }

    // Self collision (check new head against existing body)
    for (let i = 0; i < this.snake.length; i++) {
      if (this.snake[i].x === newHead.x && this.snake[i].y === newHead.y) {
        this.triggerGameOver()
        return
      }
    }

    // Did we eat food?
    const ate = newHead.x === this.food.x && newHead.y === this.food.y
    if (ate) {
      this.snake = [newHead, ...this.snake] // grow — keep tail
      this.foodEaten += 1
      this.score = this.foodEaten
      this.biome = getBiome(this.foodEaten)
      this.eatBiomes.push(this.biome)
      this.spawnParticles(
        this.food.x,
        this.food.y,
        BIOME_COLORS[this.biome].food,
        cellSize,
      )
      this.spawnFood()
    } else {
      this.snake = [newHead, ...this.snake.slice(0, -1)]
    }
  }

  private triggerGameOver(): void {
    this.isRunning = false
    this.isOver = true
  }

  private spawnFood(): void {
    const occupied = new Set(this.snake.map(c => `${c.x},${c.y}`))
    const free: Cell[] = []
    for (let x = 0; x < this.cols; x++) {
      for (let y = 0; y < this.rows; y++) {
        if (!occupied.has(`${x},${y}`)) free.push({ x, y })
      }
    }
    if (free.length === 0) return
    const idx = Math.floor(this.rng() * free.length)
    this.food = free[idx]
  }

  private spawnParticles(
    cellX: number,
    cellY: number,
    color: string,
    cellSize: number,
  ): void {
    const TTL = 400
    const SPEED = 60 // px/s
    const cx = (cellX + 0.5) * cellSize
    const cy = (cellY + 0.5) * cellSize
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * SPEED,
        vy: Math.sin(angle) * SPEED,
        color,
        alpha: 1,
        ttl: TTL,
        elapsed: 0,
      })
    }
  }

  private updateParticles(dt: number): void {
    const dtSec = dt / 1000
    this.particles = this.particles.filter(p => {
      p.elapsed += dt
      p.x += p.vx * dtSec
      p.y += p.vy * dtSec
      p.alpha = Math.max(0, 1 - p.elapsed / p.ttl)
      return p.elapsed < p.ttl
    })
  }

  /** Update grid dimensions without resetting game state (for story-003 resize) */
  updateDimensions(cols: number, rows: number): void {
    this.cols = cols
    this.rows = rows
  }
}

// Re-export mulberry32 for convenience
export { mulberry32 }
