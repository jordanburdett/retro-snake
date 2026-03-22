export const GAME_MODE = {
  CLASSIC: 'classic',
  DAILY: 'daily',
} as const
export type GameMode = typeof GAME_MODE[keyof typeof GAME_MODE]
