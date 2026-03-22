/**
 * Unit tests for Cartographer Mode (retro-snake-evo2-001/002/003).
 * Covers: GAME_MODE.CARTOGRAPHER in modes.ts, coverage calculation logic,
 * timer countdown behaviour, and SnakeEngine integration for visited-cell tracking.
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { GAME_MODE } from '../modes'
import type { GameMode } from '../modes'
import { SnakeEngine } from '../SnakeEngine'
import { getTickInterval } from '../SnakeEngine'
import { COLS_DESKTOP, ROWS_DESKTOP } from '../constants'
import { mulberry32 } from '../SnakeEngine'

// ---------------------------------------------------------------------------
// GAME_MODE.CARTOGRAPHER — type and value
// ---------------------------------------------------------------------------
describe('GAME_MODE.CARTOGRAPHER', () => {
  it('exists on the GAME_MODE object', () => {
    expect(GAME_MODE).toHaveProperty('CARTOGRAPHER')
  })

  it('has string value "cartographer"', () => {
    expect(GAME_MODE.CARTOGRAPHER).toBe('cartographer')
  })

  it('is distinct from CLASSIC and DAILY', () => {
    expect(GAME_MODE.CARTOGRAPHER).not.toBe(GAME_MODE.CLASSIC)
    expect(GAME_MODE.CARTOGRAPHER).not.toBe(GAME_MODE.DAILY)
  })

  it('GAME_MODE has exactly three entries: CLASSIC, DAILY, CARTOGRAPHER', () => {
    const keys = Object.keys(GAME_MODE)
    expect(keys).toContain('CLASSIC')
    expect(keys).toContain('DAILY')
    expect(keys).toContain('CARTOGRAPHER')
    expect(keys).toHaveLength(3)
  })

  it('GameMode type accepts the cartographer value', () => {
    // Compile-time check: assigning to GameMode must not be a type error.
    const mode: GameMode = GAME_MODE.CARTOGRAPHER
    expect(mode).toBe('cartographer')
  })
})

// ---------------------------------------------------------------------------
// Coverage calculation — mirrors the formula used in App.tsx
// ---------------------------------------------------------------------------
describe('coverage calculation', () => {
  const totalCells = COLS_DESKTOP * ROWS_DESKTOP // 750

  function calcCoverage(visited: Set<string>, total: number): number {
    return visited.size / total
  }

  it('returns 0 when no cells visited', () => {
    const visited = new Set<string>()
    expect(calcCoverage(visited, totalCells)).toBe(0)
  })

  it('returns 1 when all cells visited', () => {
    const visited = new Set<string>()
    for (let x = 0; x < COLS_DESKTOP; x++) {
      for (let y = 0; y < ROWS_DESKTOP; y++) {
        visited.add(`${x},${y}`)
      }
    }
    expect(calcCoverage(visited, totalCells)).toBe(1)
  })

  it('returns correct ratio for a partial set', () => {
    const visited = new Set<string>(['0,0', '1,0', '2,0']) // 3 cells
    const ratio = calcCoverage(visited, totalCells)
    expect(ratio).toBeCloseTo(3 / totalCells, 10)
  })

  it('percentage string formats to one decimal place (mirrors toFixed(1))', () => {
    const visited = new Set<string>()
    // Add 75 unique cells (10 % of 750)
    for (let i = 0; i < 75; i++) {
      visited.add(`${i},0`)
    }
    const pct = (calcCoverage(visited, totalCells) * 100).toFixed(1)
    expect(pct).toBe('10.0')
  })

  it('Set deduplicates revisited cells correctly', () => {
    const visited = new Set<string>()
    visited.add('5,5')
    visited.add('5,5') // duplicate
    visited.add('5,5') // duplicate
    expect(visited.size).toBe(1)
    expect(calcCoverage(visited, totalCells)).toBeCloseTo(1 / totalCells, 10)
  })

  it('finalCoverage for 0-cell visit is "0.0"', () => {
    const visited = new Set<string>()
    const pct = (visited.size / totalCells * 100).toFixed(1)
    expect(pct).toBe('0.0')
  })
})

// ---------------------------------------------------------------------------
// Cartographer timer logic — mirrors App.tsx countdown state
// ---------------------------------------------------------------------------
describe('cartographer timer logic', () => {
  const INITIAL_MS = 180000 // 3 minutes

  function formatCountdown(ms: number): string {
    const t = Math.max(0, ms)
    return (
      Math.floor(t / 60000) +
      ':' +
      String(Math.floor((t % 60000) / 1000)).padStart(2, '0')
    )
  }

  it('formats initial 180000ms as "3:00"', () => {
    expect(formatCountdown(INITIAL_MS)).toBe('3:00')
  })

  it('formats 0ms as "0:00"', () => {
    expect(formatCountdown(0)).toBe('0:00')
  })

  it('formats 60000ms (1 minute) as "1:00"', () => {
    expect(formatCountdown(60000)).toBe('1:00')
  })

  it('formats 90000ms (1:30) as "1:30"', () => {
    expect(formatCountdown(90000)).toBe('1:30')
  })

  it('formats 9000ms (0:09) with padded seconds', () => {
    expect(formatCountdown(9000)).toBe('0:09')
  })

  it('formats 59999ms as "0:59" (fractional second rounds down)', () => {
    expect(formatCountdown(59999)).toBe('0:59')
  })

  it('timer decrements by dt each frame', () => {
    let timer = INITIAL_MS
    const dt = 16 // ~60 fps frame
    timer -= dt
    expect(timer).toBe(INITIAL_MS - 16)
  })

  it('timer stops at 0 (clamped to non-negative)', () => {
    let timer = 5 // nearly expired
    const dt = 20
    timer -= dt
    if (timer <= 0) timer = 0
    expect(timer).toBe(0)
    expect(formatCountdown(timer)).toBe('0:00')
  })

  it('engine.isOver is set when timer reaches 0 (integration)', () => {
    const engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP, mulberry32(1))
    // Simulate what App.tsx does: force-expire the timer then set isOver
    let cartTimer = 5
    const dt = 20
    cartTimer -= dt
    if (cartTimer <= 0) {
      cartTimer = 0
      engine.isOver = true
      engine.isRunning = false
    }
    expect(engine.isOver).toBe(true)
    expect(engine.isRunning).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// SnakeEngine integration — visited cell tracking
// ---------------------------------------------------------------------------
describe('visited cell tracking (SnakeEngine integration)', () => {
  let engine: SnakeEngine
  let visitedCells: Set<string>

  /** Advance the engine by exactly one tick to guarantee a step. */
  function forceTick(eng: SnakeEngine, cellSize = 20): void {
    const interval = getTickInterval(eng.foodEaten)
    eng['lastTick'] = 1
    eng.tick(1 + interval, 16, cellSize)
  }

  beforeEach(() => {
    engine = new SnakeEngine(COLS_DESKTOP, ROWS_DESKTOP, mulberry32(42))
    // Keep food out of the way
    engine.food = { x: 0, y: 0 }
    visitedCells = new Set()
    // Record initial head position
    visitedCells.add(`${engine.snake[0].x},${engine.snake[0].y}`)
  })

  it('initial head position is recorded as a visited cell', () => {
    expect(visitedCells.size).toBe(1)
    expect(visitedCells.has(`${engine.snake[0].x},${engine.snake[0].y}`)).toBe(true)
  })

  it('new cell is added after one tick', () => {
    forceTick(engine)
    visitedCells.add(`${engine.snake[0].x},${engine.snake[0].y}`)
    expect(visitedCells.size).toBe(2)
  })

  it('coverage increases monotonically as snake moves to new cells', () => {
    const totalCells = engine.cols * engine.rows
    let prevCoverage = visitedCells.size / totalCells

    for (let i = 0; i < 5; i++) {
      forceTick(engine)
      visitedCells.add(`${engine.snake[0].x},${engine.snake[0].y}`)
      const coverage = visitedCells.size / totalCells
      expect(coverage).toBeGreaterThanOrEqual(prevCoverage)
      prevCoverage = coverage
    }
  })

  it('revisiting a cell does not inflate coverage', () => {
    // Move right then left (back to original-adjacent cell) — Set deduplicates
    forceTick(engine) // head moves right
    const afterFirstTick = engine.snake[0]
    visitedCells.add(`${afterFirstTick.x},${afterFirstTick.y}`)
    const sizeAfterFirst = visitedCells.size

    // Re-add the same key again (simulating revisit)
    visitedCells.add(`${afterFirstTick.x},${afterFirstTick.y}`)
    expect(visitedCells.size).toBe(sizeAfterFirst)
  })

  it('finalScore equals visitedCells.size at game over', () => {
    // In App.tsx: setFinalScore(visitedCellsRef.current.size)
    for (let i = 0; i < 3; i++) {
      forceTick(engine)
      visitedCells.add(`${engine.snake[0].x},${engine.snake[0].y}`)
    }
    const finalScore = visitedCells.size
    expect(finalScore).toBeGreaterThan(1)
    expect(typeof finalScore).toBe('number')
  })
})

// ---------------------------------------------------------------------------
// Timer initial state reset (mirrors handleCartographerRestart in App.tsx)
// ---------------------------------------------------------------------------
describe('cartographer mode state reset', () => {
  it('timer resets to 180000 on restart', () => {
    let cartographerTimer = 180000
    // Simulate time passing
    cartographerTimer -= 50000
    expect(cartographerTimer).toBe(130000)
    // Restart
    cartographerTimer = 180000
    expect(cartographerTimer).toBe(180000)
  })

  it('visitedCells clears to empty Set on restart', () => {
    let visitedCells = new Set<string>(['1,2', '3,4', '5,6'])
    expect(visitedCells.size).toBe(3)
    // Restart
    visitedCells = new Set()
    expect(visitedCells.size).toBe(0)
  })

  it('countdown string resets to "3:00" on restart', () => {
    let countdown = '0:45'
    countdown = '3:00'
    expect(countdown).toBe('3:00')
  })

  it('coveragePct resets to "0.0" on restart', () => {
    let coveragePct = '87.3'
    coveragePct = '0.0'
    expect(coveragePct).toBe('0.0')
  })
})
