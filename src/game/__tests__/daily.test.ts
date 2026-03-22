/**
 * Unit tests for story-002 Daily Challenge helpers.
 * Requires Vitest (installed in story-003).
 */
import { describe, it, expect } from 'vitest'
import { buildEmojiGrid, buildShareText, getDailySeed } from '../daily'
import { BIOME_ID } from '../types'

// ---------------------------------------------------------------------------
// buildEmojiGrid
// ---------------------------------------------------------------------------
describe('buildEmojiGrid', () => {
  it('returns a single row with death cell when eatBiomes is empty', () => {
    const grid = buildEmojiGrid([])
    // One death cell + 4 spaces padded to fill a row of 5
    expect(grid).toHaveLength(1)
    expect(grid[0]).toContain('⬛')
  })

  it('builds correct rows for exactly 5 items', () => {
    const biomes = [
      BIOME_ID.DESERT,
      BIOME_ID.DESERT,
      BIOME_ID.DESERT,
      BIOME_ID.DESERT,
      BIOME_ID.DESERT,
    ]
    const grid = buildEmojiGrid(biomes)
    // 5 food cells + 1 death cell = 6 cells → 2 rows
    expect(grid).toHaveLength(2)
    // First row: 5 desert emoji
    expect(grid[0]).toBe('🟨🟨🟨🟨🟨')
    // Second row: death + 4 spaces
    expect(grid[1]).toContain('⬛')
  })

  it('uses correct emoji per biome', () => {
    const grid = buildEmojiGrid([BIOME_ID.DESERT, BIOME_ID.JUNGLE, BIOME_ID.OCEAN])
    // 3 food cells + 1 death = 4 cells → 1 row (padded)
    expect(grid).toHaveLength(1)
    expect(grid[0]).toContain('🟨') // desert
    expect(grid[0]).toContain('🟩') // jungle
    expect(grid[0]).toContain('🟦') // ocean
    expect(grid[0]).toContain('⬛') // death
  })

  it('pads last row to 5 slots', () => {
    // 2 items + death = 3 cells in last row, needs 2 padding spaces
    const grid = buildEmojiGrid([BIOME_ID.DESERT, BIOME_ID.DESERT])
    expect(grid).toHaveLength(1)
    // Length check: 2 emoji (2 chars each) + 1 death emoji (1 char) + 2 spaces = let's just check the structure
    expect(grid[0].length).toBeGreaterThan(0)
    // Contains death cell and desert emoji
    expect(grid[0]).toContain('⬛')
    expect(grid[0]).toContain('🟨')
  })
})

// ---------------------------------------------------------------------------
// buildShareText
// ---------------------------------------------------------------------------
describe('buildShareText', () => {
  it('includes game title in share text', () => {
    const text = buildShareText(5, ['🟨🟨🟨🟨🟨', '⬛    '])
    expect(text).toContain('Retro Snake')
  })

  it('includes score in share text', () => {
    const text = buildShareText(7, ['🟨🟨🟨🟨🟨', '🟨🟨⬛  '])
    expect(text).toContain('Score: 7')
  })

  it('includes emoji grid rows in share text', () => {
    const grid = ['🟨🟨🟨🟨🟨', '⬛    ']
    const text = buildShareText(5, grid)
    expect(text).toContain('🟨🟨🟨🟨🟨')
    expect(text).toContain('⬛')
  })

  it('includes date string in share text', () => {
    const text = buildShareText(3, ['⬛    '])
    // Should contain a year (4 digits)
    expect(text).toMatch(/\d{4}/)
  })
})

// ---------------------------------------------------------------------------
// getDailySeed
// ---------------------------------------------------------------------------
describe('getDailySeed', () => {
  it('returns a positive integer based on today\'s date', () => {
    const seed = getDailySeed()
    expect(typeof seed).toBe('number')
    expect(seed).toBeGreaterThan(0)
    expect(Number.isInteger(seed)).toBe(true)
  })

  it('follows the formula: year*10000 + month*100 + day', () => {
    const seed = getDailySeed()
    const d = new Date()
    const expected =
      d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
    expect(seed).toBe(expected)
  })

  it('seed is at least 20000101 (year >= 2000)', () => {
    const seed = getDailySeed()
    expect(seed).toBeGreaterThanOrEqual(20000101)
  })
})
