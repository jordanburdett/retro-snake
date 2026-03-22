// Direction constants — no enum keyword (erasableSyntaxOnly: true)
export const DIRECTION = {
  UP: 'UP',
  DOWN: 'DOWN',
  LEFT: 'LEFT',
  RIGHT: 'RIGHT',
} as const
export type Direction = typeof DIRECTION[keyof typeof DIRECTION]

// Biome constants
export const BIOME_ID = {
  DESERT: 'desert',
  JUNGLE: 'jungle',
  OCEAN: 'ocean',
} as const
export type BiomeId = typeof BIOME_ID[keyof typeof BIOME_ID]

export interface Cell {
  x: number
  y: number
}

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  color: string
  alpha: number
  ttl: number
  elapsed: number
}

export interface GameState {
  snake: Cell[]
  food: Cell
  direction: Direction
  nextDirection: Direction
  foodEaten: number
  isRunning: boolean
  isOver: boolean
  score: number
  particles: Particle[]
}
