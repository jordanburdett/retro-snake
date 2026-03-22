import type { BiomeId } from './types'

// Grid dimensions
export const COLS_DESKTOP = 30
export const ROWS_DESKTOP = 25
export const COLS_MOBILE = 20
export const ROWS_MOBILE = 28

// Speed
export const BASE_INTERVAL = 180
export const MIN_INTERVAL = 60

// Biome thresholds (foodEaten count)
export const JUNGLE_THRESHOLD = 15
export const OCEAN_THRESHOLD = 30

export interface BiomePalette {
  bg: string
  snake: string
  food: string
}

export const BIOME_COLORS: Record<BiomeId, BiomePalette> = {
  desert: { bg: '#F5E6C8', snake: '#C17D3C', food: '#E05C2A' },
  jungle: { bg: '#2D5A27', snake: '#8BC34A', food: '#FFD600' },
  ocean:  { bg: '#0D3B5E', snake: '#26C6DA', food: '#E040FB' },
}
