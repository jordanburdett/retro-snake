import type { BiomeId } from './types'

// ---------------------------------------------------------------------------
// Daily Challenge localStorage helpers
// ---------------------------------------------------------------------------

export interface DailyResult {
  played: boolean
  score: number
  emojiGrid: string[]
}

/** Build a date key string like "20260321" from today's date */
export function getDailyDateStr(): string {
  const d = new Date()
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}${mm}${dd}`
}

/** The localStorage key for today's daily result */
export function getDailyKey(): string {
  return `retro-snake-daily-${getDailyDateStr()}`
}

/** Compute today's PRNG seed */
export function getDailySeed(): number {
  const d = new Date()
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
}

/** Read today's stored daily result, or null if not played */
export function getDailyResult(key: string): DailyResult | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as DailyResult
    if (parsed.played) return parsed
    return null
  } catch {
    return null
  }
}

/** Persist today's daily result */
export function saveDailyResult(key: string, result: DailyResult): void {
  localStorage.setItem(key, JSON.stringify(result))
}

// ---------------------------------------------------------------------------
// Emoji grid builder
// ---------------------------------------------------------------------------

const BIOME_EMOJI: Record<BiomeId, string> = {
  desert: '🟨',
  jungle: '🟩',
  ocean: '🟦',
}
const DEATH_EMOJI = '⬛'

/**
 * Build emoji grid rows (5 per row) from the ordered list of eaten biomes.
 * Appends a death cell, pads the last row with spaces to 5 chars.
 */
export function buildEmojiGrid(eatBiomes: BiomeId[]): string[] {
  const cells: string[] = eatBiomes.map(b => BIOME_EMOJI[b])
  cells.push(DEATH_EMOJI)

  const rows: string[] = []
  for (let i = 0; i < cells.length; i += 5) {
    const chunk = cells.slice(i, i + 5)
    // Pad last row with spaces (each emoji is roughly one "slot")
    while (chunk.length < 5) chunk.push(' ')
    rows.push(chunk.join(''))
  }
  return rows
}

/**
 * Format the share text block for clipboard copying.
 */
export function buildShareText(score: number, emojiGrid: string[]): string {
  const d = new Date()
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  const dateStr = `${months[d.getMonth()]} ${d.getDate()} ${d.getFullYear()}`
  const gridText = emojiGrid
    .map(row => row.trimEnd()) // trim trailing spaces for clean copy
    .join('\n')
  return `Retro Snake \u2014 ${dateStr}\nScore: ${score}\n${gridText}`
}
