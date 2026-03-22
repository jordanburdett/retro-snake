import { useState } from 'react'
import { getDailyKey, getDailyResult } from '../game/daily'
import type { DailyResult } from '../game/daily'
import { GAME_MODE } from '../game/modes'
import type { GameMode } from '../game/modes'

export type { GameMode }

interface Props {
  onSelect: (mode: GameMode, alreadyPlayed: boolean, result: DailyResult | null) => void
}

export default function ModeSelector({ onSelect }: Props) {
  const [alreadyPlayed] = useState(() => !!getDailyResult(getDailyKey()))

  function handleClassic() {
    onSelect(GAME_MODE.CLASSIC, false, null)
  }

  function handleDaily() {
    const key = getDailyKey()
    const saved = getDailyResult(key)
    if (saved) {
      onSelect(GAME_MODE.DAILY, true, saved)
    } else {
      onSelect(GAME_MODE.DAILY, false, null)
    }
  }

  function handleCartographer() {
    onSelect(GAME_MODE.CARTOGRAPHER, false, null)
  }

  return (
    <div
      role="dialog"
      aria-label="Select game mode"
      style={{
        position: 'fixed',
        inset: 0,
        background: '#F5E6C8',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'monospace',
        zIndex: 100,
      }}
    >
      <h1
        style={{
          fontSize: 'clamp(28px, 6vw, 48px)',
          color: '#6B3A1F',
          marginBottom: 8,
          letterSpacing: 3,
          textTransform: 'uppercase',
        }}
      >
        Retro Snake
      </h1>
      <p
        style={{
          color: '#8B5E3C',
          fontSize: 'clamp(12px, 2.5vw, 16px)',
          marginBottom: 40,
          letterSpacing: 1,
        }}
      >
        Choose your mode
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%', maxWidth: 280 }}>
        <button
          onClick={handleClassic}
          style={{
            padding: '14px 0',
            fontSize: 'clamp(15px, 3vw, 18px)',
            fontFamily: 'monospace',
            fontWeight: 'bold',
            background: '#C17D3C',
            color: '#FFF8F0',
            border: 'none',
            borderRadius: 8,
            cursor: 'pointer',
            letterSpacing: 2,
            textTransform: 'uppercase',
          }}
        >
          Classic Mode
        </button>

        <button
          onClick={handleDaily}
          style={{
            padding: '14px 0',
            fontSize: 'clamp(15px, 3vw, 18px)',
            fontFamily: 'monospace',
            fontWeight: 'bold',
            background: '#E05C2A',
            color: '#FFF8F0',
            border: 'none',
            borderRadius: 8,
            cursor: 'pointer',
            letterSpacing: 2,
            textTransform: 'uppercase',
          }}
        >
          Daily Challenge
          {alreadyPlayed && (
            <span
              style={{
                display: 'block',
                fontSize: 'clamp(10px, 2vw, 12px)',
                opacity: 0.85,
                fontWeight: 'normal',
                letterSpacing: 0,
                textTransform: 'none',
                marginTop: 2,
              }}
            >
              (view today's result)
            </span>
          )}
        </button>

        <button
          onClick={handleCartographer}
          style={{
            padding: '14px 0',
            fontSize: 'clamp(15px, 3vw, 18px)',
            fontFamily: 'monospace',
            fontWeight: 'bold',
            background: '#0D3B5E',
            color: '#26C6DA',
            border: 'none',
            borderRadius: 8,
            cursor: 'pointer',
            letterSpacing: 2,
            textTransform: 'uppercase',
          }}
        >
          Cartographer Mode
        </button>
      </div>
    </div>
  )
}
