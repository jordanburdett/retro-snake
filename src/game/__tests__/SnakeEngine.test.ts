/**
 * Unit tests for story-001 Classic Mode engine.
 * Requires Vitest (installed in story-003).
 * Run: npx vitest run
 */
import { describe, it, expect, beforeEach } from 'vitest'
import {
  SnakeEngine,
  getBiome,
  getTickInterval,
  hasSelfCollision,
  hasWallCollision,
  mulberry32,
} from '../SnakeEngine'
import { DIRECTION, BIOME_ID } from '../types'
import {
  BASE_INTERVAL,
  MIN_INTERVAL,
  JUNGLE_THRESHOLD,
  OCEAN_THRESHOLD,
  COLS_DESKTOP,
  ROWS_DESKTOP,
} from '../constants'

// ---------------------------------------------------------------------------
// getBiome
// ---------------------------------------------------------------------------
describe('getBiome', () => {
  it('returns DESERT for foodEaten = 0', () => {
    expect(getBiome(0)).toBe(BIOME_ID.DESERT)
  })

  it('returns DESERT for foodEaten just below JUNGLE_THRESHOLD', () => {
    expect(getBiome(JUNGLE_THRESHOLD - 1)).toBe(BIOME_ID.DESERT)
  })

  it('returns JUNGLE at exactly JUNGLE_THRESHOLD', () => {
    expect(getBiome(JUNGLE_THRESHOLD)).toBe(BIOME_ID.JUNGLE)
  })

  it('returns JUNGLE for foodEaten between thresholds', () => {
    expect(getBiome(JUNGLE_THRESHOLD + 1)).toBe(BIOME_ID.JUNGLE)
    expect(getBiome(OCEAN_THRESHOLD - 1)).toBe(BIOME_ID.JUNGLE)
  })

  it('returns OCEAN at exactly OCEAN_THRESHOLD', () => {
    expect(getBiome(OCEAN_THRESHOLD)).toBe(BIOME_ID.OCEAN)
  })

  it('returns OCEAN beyond OCEAN_THRESHOLD', () => {
    expect(getBiome(OCEAN_THRESHOLD + 10)).toBe(BIOME_ID.OCEAN)
    expect(getBiome(100)).toBe(BIOME_ID.OCEAN)
  })
})

// ---------------------------------------------------------------------------
// getTickInterval
// ---------------------------------------------------------------------------
describe('getTickInterval', () => {
  it('returns BASE_INTERVAL for foodEaten = 0', () => {
    expect(getTickInterval(0)).toBe(BASE_INTERVAL)
  })

  it('decreases by 10ms every 5 food eaten', () => {
    expect(getTickInterval(5)).toBe(BASE_INTERVAL - 10)
    expect(getTickInterval(10)).toBe(BASE_INTERVAL - 20)
    expect(getTickInterval(15)).toBe(BASE_INTERVAL - 30)
  })

  it('does not drop below MIN_INTERVAL', () => {
    expect(getTickInterval(10000)).toBe(MIN_INTERVAL)
    expect(getTickInterval(200)).toBe(MIN_INTERVAL)
  })

  it('MIN_INTERVAL is less than BASE_INTERVAL', () => {
    expect(MIN_INTERVAL).toBeLessThan(BASE_INTERVAL)
  })
})

// ---------------------------------------------------------------------------
// hasSelfCollision
// ---------------------------------------------------------------------------
describe('hasSelfCollision', () => {
  it('returns false for a normal snake with no overlap', () => {
    const snake = [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 3, y: 5 },
    ]
    expect(hasSelfCollision(snake)).toBe(false)
  })

  it('returns true when head overlaps a body segment', () => {
    const snake = [
      { x: 3, y: 5 }, // head moved back into the body
      { x: 4, y: 5 },
      { x: 3, y: 5 }, // overlap
    ]
    expect(hasSelfCollision(snake)).toBe(true)
  })

  it('returns false for a single-cell snake', () => {
    expect(hasSelfCollision([{ x: 0, y: 0 }])).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// hasWallCollision
// ---------------------------------------------------------------------------
describe('hasWallCollision', () => {
  const cols = 30
  const rows = 25

  it('returns false for a head well inside bounds', () => {
    expect(hasWallCollision({ x: 15, y: 12 }, cols, rows)).toBe(false)
  })

  it('returns false for head at last valid column and row', () => {
    expect(hasWallCollision({ x: cols - 1, y: rows - 1 }, cols, rows)).toBe(false)
  })

  it('returns true when x is negative', () => {
    expect(hasWallCollision({ x: -1, y: 5 }, cols, rows)).toBe(true)
  })

  it('returns true when x equals cols', () => {
    expect(hasWallCollision({ x: cols, y: 5 }, cols, rows)).toBe(true)
  })

  it('returns true when y is negative', () => {
    expect(hasWallCollision({ x: 5, y: -1 }, cols, rows)).toBe(true)
  })

  it('returns true when y equals rows', () => {
    expect(hasWallCollision({ x: 5, y: rows }, cols, rows)).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// mulberry32 PRNG
// ---------------------------------------------------------------------------
describe('mulberry32', () => {
  it('returns values in [0, 1)', () => {
    const rng = mulberry32(42)
    for (let i = 0; i < 100; i++) {
      const v = rng()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })

  it('is deterministic — same seed produces same sequence', () => {
    const rng1 = mulberry32(12345)
    const rng2 = mulberry32(12345)
    for (let i = 0; i < 20; i++) {
      expect(rng1()).toBe(rng2())
    }
  })

  it('different seeds produce different sequences', () => {
    const rng1 = mulberry32(1)
    const rng2 = mulberry32(2)
    const seq1 = Array.from({ length: 10 }, () => rng1())
    const seq2 = Array.from({ length: 10 }, () => rng2())
    expect(seq1).not.toEqual(seq2)
  })
})

// ---------------------------------------------------------------------------
// SnakeEngine — construction and initial state
// ---------------------------------------------------------------------------
describe('SnakeEngine construction', () => {
  it('starts with a 3-cell snake at grid center', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP)
    expect(engine.snake).toHaveLength(3)
    const midX = Math.floor(COLS_DESKTOP / 2)
    const midY = Math.floor(ROWS_DESKTOP / 2)
    expect(engine.snake[0]).toEqual({ x: midX, y: midY })
    expect(engine.snake[1]).toEqual({ x: midX - 1, y: midY })
    expect(engine.snake[2]).toEqual({ x: midX - 2, y: midY })
  })

  it('starts with direction RIGHT', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP)
    expect(engine.direction).toBe(DIRECTION.RIGHT)
    expect(engine.nextDirection).toBe(DIRECTION.RIGHT)
  })

  it('starts with isRunning=true, isOver=false, score=0', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP)
    expect(engine.isRunning).toBe(true)
    expect(engine.isOver).toBe(false)
    expect(engine.score).toBe(0)
    expect(engine.foodEaten).toBe(0)
  })

  it('starts in DESERT biome', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP)
    expect(engine.biome).toBe(BIOME_ID.DESERT)
  })

  it('spawns initial food not on the snake', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP)
    const snakeCells = new Set(engine.snake.map(c => `${c.x},${c.y}`))
    expect(snakeCells.has(`${engine.food.x},${engine.food.y}`)).toBe(false)
  })

  it('food is within grid bounds', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP)
    expect(engine.food.x).toBeGreaterThanOrEqual(0)
    expect(engine.food.x).toBeLessThan(COLS_DESKTOP)
    expect(engine.food.y).toBeGreaterThanOrEqual(0)
    expect(engine.food.y).toBeLessThan(ROWS_DESKTOP)
  })
})

// ---------------------------------------------------------------------------
// SnakeEngine — changeDirection
// ---------------------------------------------------------------------------
describe('SnakeEngine.changeDirection', () => {
  let engine: SnakeEngine

  beforeEach(() => {
    engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP)
    // engine starts moving RIGHT
  })

  it('accepts a valid 90° turn (RIGHT → UP)', () => {
    engine.changeDirection(DIRECTION.UP)
    expect(engine.nextDirection).toBe(DIRECTION.UP)
  })

  it('accepts a valid 90° turn (RIGHT → DOWN)', () => {
    engine.changeDirection(DIRECTION.DOWN)
    expect(engine.nextDirection).toBe(DIRECTION.DOWN)
  })

  it('ignores a 180° reversal (RIGHT → LEFT)', () => {
    engine.changeDirection(DIRECTION.LEFT)
    expect(engine.nextDirection).toBe(DIRECTION.RIGHT)
  })

  it('ignores UP → DOWN reversal', () => {
    // Simulate direction already being UP
    engine.direction = DIRECTION.UP
    engine.nextDirection = DIRECTION.UP
    engine.changeDirection(DIRECTION.DOWN)
    expect(engine.nextDirection).toBe(DIRECTION.UP)
  })

  it('ignores DOWN → UP reversal', () => {
    engine.direction = DIRECTION.DOWN
    engine.nextDirection = DIRECTION.DOWN
    engine.changeDirection(DIRECTION.UP)
    expect(engine.nextDirection).toBe(DIRECTION.DOWN)
  })

  it('ignores LEFT → RIGHT reversal', () => {
    engine.direction = DIRECTION.LEFT
    engine.nextDirection = DIRECTION.LEFT
    engine.changeDirection(DIRECTION.RIGHT)
    expect(engine.nextDirection).toBe(DIRECTION.LEFT)
  })
})

// ---------------------------------------------------------------------------
// SnakeEngine — tick: movement and growth
// ---------------------------------------------------------------------------
describe('SnakeEngine.tick movement', () => {
  let engine: SnakeEngine

  /** Advance the engine by exactly one tick interval to guarantee a step. */
  function forceTick(eng: SnakeEngine, cellSize = 20): void {
    const interval = getTickInterval(eng.foodEaten)
    // Set lastTick = 1 (non-zero) so the engine skips the "initialize lastTick" branch.
    // Then pass now = 1 + interval so (now - lastTick = interval) >= interval fires.
    eng['lastTick'] = 1
    eng.tick(1 + interval, 16, cellSize)
  }

  beforeEach(() => {
    // Use a fixed RNG so food placement is deterministic (avoids interference).
    engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP, mulberry32(99))
    // Move food somewhere it won't be hit on the first step
    engine.food = { x: 0, y: 0 }
  })

  it('does not tick while engine is over', () => {
    engine.isOver = true
    const snapSnake = [...engine.snake]
    forceTick(engine)
    expect(engine.snake).toEqual(snapSnake)
  })

  it('does not tick while engine is paused (isRunning=false)', () => {
    engine.isRunning = false
    const snapSnake = [...engine.snake]
    forceTick(engine)
    expect(engine.snake).toEqual(snapSnake)
  })

  it('moves head RIGHT by 1 each tick', () => {
    const headBefore = { ...engine.snake[0] }
    forceTick(engine)
    expect(engine.snake[0]).toEqual({ x: headBefore.x + 1, y: headBefore.y })
  })

  it('maintains snake length when not eating', () => {
    const len = engine.snake.length
    forceTick(engine)
    expect(engine.snake).toHaveLength(len)
  })

  it('grows snake by 1 on food eaten', () => {
    const lenBefore = engine.snake.length
    // Place food directly in front of the head
    engine.food = { x: engine.snake[0].x + 1, y: engine.snake[0].y }
    forceTick(engine)
    expect(engine.snake).toHaveLength(lenBefore + 1)
  })

  it('increments score on food eaten', () => {
    engine.food = { x: engine.snake[0].x + 1, y: engine.snake[0].y }
    forceTick(engine)
    expect(engine.score).toBe(1)
    expect(engine.foodEaten).toBe(1)
  })

  it('transitions biome to JUNGLE after JUNGLE_THRESHOLD food', () => {
    // Set foodEaten to threshold - 1, eat one more food, confirm biome updates
    engine.foodEaten = JUNGLE_THRESHOLD - 1
    engine.food = { x: engine.snake[0].x + 1, y: engine.snake[0].y }
    forceTick(engine)
    expect(engine.biome).toBe(BIOME_ID.JUNGLE)
  })

  it('transitions biome to OCEAN after OCEAN_THRESHOLD food', () => {
    engine.foodEaten = OCEAN_THRESHOLD - 1
    engine.food = { x: engine.snake[0].x + 1, y: engine.snake[0].y }
    forceTick(engine)
    expect(engine.biome).toBe(BIOME_ID.OCEAN)
  })

  it('does not tick if not enough time has elapsed', () => {
    const headBefore = { ...engine.snake[0] }
    // tick with too little elapsed time — set lastTick = 1, now = 2 (only 1ms elapsed, interval is 180ms)
    engine['lastTick'] = 1
    engine.tick(2, 1, 20)
    expect(engine.snake[0]).toEqual(headBefore)
  })
})

// ---------------------------------------------------------------------------
// SnakeEngine — wall collision
// ---------------------------------------------------------------------------
describe('SnakeEngine wall collision', () => {
  it('sets isOver when snake hits the right wall', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP, mulberry32(1))
    // Place head one cell from the right wall, moving RIGHT
    engine.snake = [
      { x: COLS_DESKTOP - 1, y: 5 },
      { x: COLS_DESKTOP - 2, y: 5 },
    ]
    engine.direction = DIRECTION.RIGHT
    engine.nextDirection = DIRECTION.RIGHT
    engine['lastTick'] = 1
    engine.tick(1 + BASE_INTERVAL, 16, 20)
    expect(engine.isOver).toBe(true)
    expect(engine.isRunning).toBe(false)
  })

  it('sets isOver when snake hits the top wall', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP, mulberry32(1))
    engine.snake = [
      { x: 5, y: 0 },
      { x: 5, y: 1 },
    ]
    engine.direction = DIRECTION.UP
    engine.nextDirection = DIRECTION.UP
    engine['lastTick'] = 1
    engine.tick(1 + BASE_INTERVAL, 16, 20)
    expect(engine.isOver).toBe(true)
  })

  it('sets isOver when snake hits the left wall', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP, mulberry32(1))
    engine.snake = [
      { x: 0, y: 5 },
      { x: 1, y: 5 },
    ]
    engine.direction = DIRECTION.LEFT
    engine.nextDirection = DIRECTION.LEFT
    engine['lastTick'] = 1
    engine.tick(1 + BASE_INTERVAL, 16, 20)
    expect(engine.isOver).toBe(true)
  })

  it('sets isOver when snake hits the bottom wall', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP, mulberry32(1))
    engine.snake = [
      { x: 5, y: ROWS_DESKTOP - 1 },
      { x: 5, y: ROWS_DESKTOP - 2 },
    ]
    engine.direction = DIRECTION.DOWN
    engine.nextDirection = DIRECTION.DOWN
    engine['lastTick'] = 1
    engine.tick(1 + BASE_INTERVAL, 16, 20)
    expect(engine.isOver).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// SnakeEngine — self-collision
// ---------------------------------------------------------------------------
describe('SnakeEngine self-collision', () => {
  it('sets isOver when head runs into body', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP, mulberry32(1))
    // Craft a snake that loops back into itself on next RIGHT tick:
    // Head at (5,5), body goes right then wraps up/down to hit head position.
    // Simpler: put a body segment at (6,5) which is exactly where head will move.
    engine.snake = [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 6, y: 5 }, // next RIGHT step (x=6) collides with this
    ]
    engine.direction = DIRECTION.RIGHT
    engine.nextDirection = DIRECTION.RIGHT
    engine['lastTick'] = 1
    engine.tick(1 + BASE_INTERVAL, 16, 20)
    expect(engine.isOver).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// SnakeEngine — reset
// ---------------------------------------------------------------------------
describe('SnakeEngine.reset', () => {
  it('resets score and foodEaten to 0', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP)
    engine.score = 10
    engine.foodEaten = 10
    engine.reset()
    expect(engine.score).toBe(0)
    expect(engine.foodEaten).toBe(0)
  })

  it('resets biome to DESERT', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP)
    engine.biome = BIOME_ID.OCEAN
    engine.reset()
    expect(engine.biome).toBe(BIOME_ID.DESERT)
  })

  it('resets isOver to false', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP)
    engine.isOver = true
    engine.isRunning = false
    engine.reset()
    expect(engine.isOver).toBe(false)
    expect(engine.isRunning).toBe(true)
  })

  it('resets direction to RIGHT', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP)
    engine.direction = DIRECTION.UP
    engine.reset()
    expect(engine.direction).toBe(DIRECTION.RIGHT)
  })

  it('clears particles', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP)
    engine.particles.push({ x: 0, y: 0, vx: 1, vy: 1, color: '#fff', alpha: 1, ttl: 400, elapsed: 0 })
    engine.reset()
    expect(engine.particles).toHaveLength(0)
  })
})

// ---------------------------------------------------------------------------
// SnakeEngine — updateDimensions
// ---------------------------------------------------------------------------
describe('SnakeEngine.updateDimensions', () => {
  it('updates cols and rows without resetting game state', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP)
    engine.score = 5
    engine.updateDimensions(20, 28)
    expect(engine.cols).toBe(20)
    expect(engine.rows).toBe(28)
    expect(engine.score).toBe(5) // unchanged
  })
})

// ---------------------------------------------------------------------------
// SnakeEngine — setRng
// ---------------------------------------------------------------------------
describe('SnakeEngine.setRng', () => {
  it('swaps in a new deterministic RNG', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP)
    const deterministicRng = mulberry32(777)
    engine.setRng(deterministicRng)
    // Eat food to trigger a spawnFood call
    engine.food = { x: engine.snake[0].x + 1, y: engine.snake[0].y }
    engine['lastTick'] = 1
    engine.tick(1 + BASE_INTERVAL, 16, 20)
    // Food should be placed somewhere valid
    expect(engine.food.x).toBeGreaterThanOrEqual(0)
    expect(engine.food.x).toBeLessThan(COLS_DESKTOP)
  })
})

// ---------------------------------------------------------------------------
// SnakeEngine — particles spawned on food eaten
// ---------------------------------------------------------------------------
describe('SnakeEngine particles on food eaten', () => {
  it('spawns 8 particles when food is eaten', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP, mulberry32(1))
    engine.food = { x: engine.snake[0].x + 1, y: engine.snake[0].y }
    engine['lastTick'] = 1
    engine.tick(1 + BASE_INTERVAL, 16, 20)
    expect(engine.particles).toHaveLength(8)
  })

  it('particles start with alpha=1 and elapsed=0', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP, mulberry32(1))
    engine.food = { x: engine.snake[0].x + 1, y: engine.snake[0].y }
    engine['lastTick'] = 1
    engine.tick(1 + BASE_INTERVAL, 16, 20)
    for (const p of engine.particles) {
      expect(p.alpha).toBe(1)
      expect(p.elapsed).toBe(0)
    }
  })
})
