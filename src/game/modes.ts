export const GAME_MODE = {
  CLASSIC: 'classic',
  DAILY: 'daily',
  CARTOGRAPHER: 'cartographer',
} as const
export type GameMode = typeof GAME_MODE[keyof typeof GAME_MODE]
