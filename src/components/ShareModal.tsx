import { useState } from 'react'
import { buildShareText } from '../game/daily'

interface Props {
  score: number
  emojiGrid: string[]
  onClose: () => void
}

export default function ShareModal({ score, emojiGrid, onClose }: Props) {
  const [copied, setCopied] = useState(false)

  function handleCopy() {
    const text = buildShareText(score, emojiGrid)
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }).catch(() => {
      // Clipboard API unavailable — silently ignore, user can manually copy
    })
  }

  const d = new Date()
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  const dateStr = `${months[d.getMonth()]} ${d.getDate()} ${d.getFullYear()}`

  return (
    <div
      role="dialog"
      aria-label="Daily Challenge Result"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.75)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 200,
        fontFamily: 'monospace',
      }}
    >
      <div
        style={{
          background: '#1A1A2E',
          border: '2px solid #E05C2A',
          borderRadius: 12,
          padding: '28px 32px',
          maxWidth: 340,
          width: '90vw',
          textAlign: 'center',
          color: '#FFF8F0',
        }}
      >
        <h2
          style={{
            margin: '0 0 4px',
            fontSize: 'clamp(20px, 4vw, 26px)',
            letterSpacing: 2,
            color: '#E05C2A',
          }}
        >
          Retro Snake
        </h2>
        <p
          style={{
            margin: '0 0 16px',
            fontSize: 'clamp(12px, 2.5vw, 14px)',
            opacity: 0.7,
            letterSpacing: 1,
          }}
        >
          {dateStr}
        </p>

        <p
          style={{
            fontSize: 'clamp(22px, 5vw, 32px)',
            fontWeight: 'bold',
            margin: '0 0 20px',
            color: '#FFD600',
          }}
        >
          Score: {score}
        </p>

        <div
          style={{
            fontSize: 'clamp(20px, 5vw, 28px)',
            lineHeight: 1.4,
            marginBottom: 24,
            letterSpacing: 1,
          }}
          aria-label="Emoji grid"
        >
          {emojiGrid.map((row, i) => (
            <div key={i}>{row}</div>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            onClick={handleCopy}
            style={{
              padding: '12px 0',
              fontSize: 'clamp(14px, 3vw, 16px)',
              fontFamily: 'monospace',
              fontWeight: 'bold',
              background: copied ? '#4CAF50' : '#E05C2A',
              color: '#FFF8F0',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              letterSpacing: 1,
              transition: 'background 0.15s',
            }}
          >
            {copied ? 'Copied!' : 'Copy'}
          </button>

          <button
            onClick={onClose}
            style={{
              padding: '12px 0',
              fontSize: 'clamp(14px, 3vw, 16px)',
              fontFamily: 'monospace',
              background: 'transparent',
              color: '#FFF8F0',
              border: '1px solid rgba(255,255,255,0.3)',
              borderRadius: 6,
              cursor: 'pointer',
              letterSpacing: 1,
              opacity: 0.8,
            }}
          >
            Back to Menu
          </button>
        </div>
      </div>
    </div>
  )
}
