import type { PointerEvent } from 'react'
import { DIRECTION } from '../game/types'
import type { Direction } from '../game/types'
import { isTouchDevice } from '../utils/device'

interface DPadProps {
  onDirection: (dir: Direction) => void
}

const BTN_STYLE: React.CSSProperties = {
  minWidth: 56,
  minHeight: 56,
  background: 'rgba(193,125,60,0.3)',
  border: '1px solid rgba(193,125,60,0.5)',
  borderRadius: 8,
  color: '#fff',
  fontSize: 22,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  userSelect: 'none',
  WebkitUserSelect: 'none',
  touchAction: 'none',
}

export default function DPad({ onDirection }: DPadProps) {
  if (!isTouchDevice()) return null

  function handlePointerDown(dir: Direction) {
    return (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault()
      onDirection(dir)
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 56px)',
        gridTemplateRows: 'repeat(3, 56px)',
        gap: 4,
        zIndex: 30,
      }}
      aria-label="D-pad directional controls"
      role="group"
    >
      {/* Row 1: empty, up, empty */}
      <div />
      <button
        style={{ ...BTN_STYLE, gridColumn: 2, gridRow: 1 }}
        onPointerDown={handlePointerDown(DIRECTION.UP)}
        onContextMenu={e => e.preventDefault()}
        aria-label="Up"
      >
        ▲
      </button>
      <div />

      {/* Row 2: left, empty (center), right */}
      <button
        style={{ ...BTN_STYLE, gridColumn: 1, gridRow: 2 }}
        onPointerDown={handlePointerDown(DIRECTION.LEFT)}
        onContextMenu={e => e.preventDefault()}
        aria-label="Left"
      >
        ◀
      </button>
      <div />
      <button
        style={{ ...BTN_STYLE, gridColumn: 3, gridRow: 2 }}
        onPointerDown={handlePointerDown(DIRECTION.RIGHT)}
        onContextMenu={e => e.preventDefault()}
        aria-label="Right"
      >
        ▶
      </button>

      {/* Row 3: empty, down, empty */}
      <div />
      <button
        style={{ ...BTN_STYLE, gridColumn: 2, gridRow: 3 }}
        onPointerDown={handlePointerDown(DIRECTION.DOWN)}
        onContextMenu={e => e.preventDefault()}
        aria-label="Down"
      >
        ▼
      </button>
      <div />
    </div>
  )
}
