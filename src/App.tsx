import { useCallback, useEffect, useRef, useState } from 'react'
import { SnakeEngine } from './game/SnakeEngine'
import { DIRECTION } from './game/types'
import type { Direction, BiomeId } from './game/types'
import {
  COLS_DESKTOP,
  ROWS_DESKTOP,
  COLS_MOBILE,
  ROWS_MOBILE,
  BIOME_COLORS,
} from './game/constants'
import { mulberry32 } from './game/prng'
import {
  getDailyKey,
  getDailySeed,
  saveDailyResult,
  buildEmojiGrid,
} from './game/daily'
import type { DailyResult } from './game/daily'
import ModeSelector from './components/ModeSelector'
import { GAME_MODE } from './game/modes'
import type { GameMode } from './game/modes'
import ShareModal from './components/ShareModal'
import DPad from './components/DPad'

// ---------------------------------------------------------------------------
// Screen type — no enum keyword
// ---------------------------------------------------------------------------
const SCREEN = {
  MODE_SELECT: 'mode-select',
  PLAYING: 'playing',
  GAME_OVER: 'game-over',
  SHARE: 'share',
} as const
type Screen = typeof SCREEN[keyof typeof SCREEN]

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getGridDims(): { cols: number; rows: number } {
  return window.innerWidth >= 600
    ? { cols: COLS_DESKTOP, rows: ROWS_DESKTOP }
    : { cols: COLS_MOBILE, rows: ROWS_MOBILE }
}

function getCellSize(cols: number, rows: number): number {
  return Math.floor(Math.min(window.innerWidth / cols, window.innerHeight / rows))
}

function getPersonalBest(): number {
  return parseInt(localStorage.getItem('retro-snake-best') ?? '0', 10)
}

function setPersonalBest(score: number): void {
  const best = getPersonalBest()
  if (score > best) localStorage.setItem('retro-snake-best', String(score))
}

// ---------------------------------------------------------------------------
// lerpColor — parse two #RRGGBB colors, lerp each channel, return rgb()
// ---------------------------------------------------------------------------
function lerpColor(a: string, b: string, t: number): string {
  const ra = parseInt(a.slice(1, 3), 16)
  const ga = parseInt(a.slice(3, 5), 16)
  const ba = parseInt(a.slice(5, 7), 16)
  const rb = parseInt(b.slice(1, 3), 16)
  const gb = parseInt(b.slice(3, 5), 16)
  const bb = parseInt(b.slice(5, 7), 16)
  const r = Math.round(ra + (rb - ra) * t)
  const g = Math.round(ga + (gb - ga) * t)
  const bl = Math.round(ba + (bb - ba) * t)
  return `rgb(${r},${g},${bl})`
}

// ---------------------------------------------------------------------------
// Biome fade state (tracked in a ref — mutated per frame)
// ---------------------------------------------------------------------------
interface BiomeFade {
  prevBiome: BiomeId
  nextBiome: BiomeId
  progress: number // 0 → 1
}

// ---------------------------------------------------------------------------
// Canvas renderer
// ---------------------------------------------------------------------------

function drawFrame(
  ctx: CanvasRenderingContext2D,
  engine: SnakeEngine,
  cellSize: number,
  fade: BiomeFade,
  dt: number,
  offscreenCanvas?: OffscreenCanvas | null,
): void {
  const { cols, rows, biome, snake, food, particles } = engine
  const W = cols * cellSize
  const H = rows * cellSize

  // Advance biome fade
  if (fade.nextBiome !== fade.prevBiome && fade.progress < 1) {
    fade.progress = Math.min(1, fade.progress + dt / 300)
  }

  // Detect biome change — reset fade when engine biome diverges from nextBiome
  if (biome !== fade.nextBiome) {
    fade.prevBiome = fade.nextBiome
    fade.nextBiome = biome
    fade.progress = 0
  }

  // Background color — lerp during transition
  const prevBg = BIOME_COLORS[fade.prevBiome].bg
  const nextBg = BIOME_COLORS[fade.nextBiome].bg
  const bgColor =
    fade.progress >= 1
      ? nextBg
      : lerpColor(prevBg, nextBg, fade.progress)

  ctx.fillStyle = bgColor
  ctx.fillRect(0, 0, W, H)

  // Background texture — cross-fade between biomes
  if (fade.progress < 1 && fade.prevBiome !== fade.nextBiome) {
    ctx.globalAlpha = 1 - fade.progress
    drawTexture(ctx, fade.prevBiome, cols, rows, cellSize)
    ctx.globalAlpha = fade.progress
    drawTexture(ctx, fade.nextBiome, cols, rows, cellSize)
    ctx.globalAlpha = 1
  } else {
    drawTexture(ctx, fade.nextBiome, cols, rows, cellSize)
  }

  // Ink trail — composite offscreen canvas at low opacity (Cartographer mode)
  if (offscreenCanvas) {
    ctx.save()
    ctx.globalAlpha = 0.25
    ctx.drawImage(offscreenCanvas as unknown as CanvasImageSource, 0, 0)
    ctx.restore()
  }

  const palette = BIOME_COLORS[biome]

  // Food
  const fx = (food.x + 0.5) * cellSize
  const fy = (food.y + 0.5) * cellSize
  const fr = cellSize * 0.4
  ctx.fillStyle = palette.food
  ctx.beginPath()
  ctx.arc(fx, fy, fr, 0, Math.PI * 2)
  ctx.fill()

  // Snake
  ctx.fillStyle = palette.snake
  for (const seg of snake) {
    const padding = 1
    ctx.fillRect(
      seg.x * cellSize + padding,
      seg.y * cellSize + padding,
      cellSize - padding * 2,
      cellSize - padding * 2,
    )
  }

  // Snake head — slightly brighter / outlined
  if (snake.length > 0) {
    const h = snake[0]
    ctx.fillStyle = palette.snake
    ctx.fillRect(h.x * cellSize + 1, h.y * cellSize + 1, cellSize - 2, cellSize - 2)
  }

  // Particles
  for (const p of particles) {
    ctx.globalAlpha = p.alpha
    ctx.fillStyle = p.color
    ctx.beginPath()
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

function drawTexture(
  ctx: CanvasRenderingContext2D,
  biome: string,
  cols: number,
  rows: number,
  cellSize: number,
): void {
  const H = rows * cellSize

  if (biome === 'desert') {
    // Dot grid every 4 cells
    ctx.fillStyle = 'rgba(0,0,0,0.08)'
    for (let gx = 0; gx < cols; gx += 4) {
      for (let gy = 0; gy < rows; gy += 4) {
        ctx.beginPath()
        ctx.arc(
          (gx + 0.5) * cellSize,
          (gy + 0.5) * cellSize,
          1,
          0,
          Math.PI * 2,
        )
        ctx.fill()
      }
    }
  } else if (biome === 'jungle') {
    // Vertical lines every 4 cells
    ctx.strokeStyle = 'rgba(0,0,0,0.1)'
    ctx.lineWidth = 1
    for (let gx = 0; gx < cols; gx += 4) {
      const px = gx * cellSize
      ctx.beginPath()
      ctx.moveTo(px, 0)
      ctx.lineTo(px, H)
      ctx.stroke()
    }
  } else {
    // Ocean: diagonal wave every 6 cells
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'
    ctx.lineWidth = 1
    for (let gx = 0; gx < cols; gx += 6) {
      for (let gy = 0; gy < rows; gy += 6) {
        const px = gx * cellSize
        const py = gy * cellSize
        const len = cellSize * 2
        ctx.beginPath()
        ctx.moveTo(px, py)
        ctx.lineTo(px + len, py + len)
        ctx.stroke()
      }
    }
  }
}

// ---------------------------------------------------------------------------
// App component
// ---------------------------------------------------------------------------

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<SnakeEngine | null>(null)
  const rafRef = useRef<number>(0)
  const prevTimeRef = useRef<number>(0)
  const cellSizeRef = useRef<number>(20)
  const biomeFadeRef = useRef<BiomeFade>({
    prevBiome: 'desert',
    nextBiome: 'desert',
    progress: 1,
  })
  const gameModeRef = useRef<GameMode>(GAME_MODE.CLASSIC)
  const cartographerTimerRef = useRef<number>(180000)
  const visitedCellsRef = useRef<Set<string>>(new Set())
  const offscreenCanvasRef = useRef<OffscreenCanvas | null>(null)
  const offscreenCtxRef = useRef<OffscreenCanvasRenderingContext2D | null>(null)
  const [gameMode, setGameMode] = useState<GameMode>(GAME_MODE.CLASSIC)

  const [screen, setScreen] = useState<Screen>(SCREEN.MODE_SELECT)
  const [score, setScore] = useState(0)
  const [personalBest, setPersonalBestState] = useState(getPersonalBest)
  const [finalScore, setFinalScore] = useState(0)
  const [shareData, setShareData] = useState<{ score: number; emojiGrid: string[] } | null>(null)
  const [coveragePct, setCoveragePct] = useState<string>('0.0')
  const [countdown, setCountdown] = useState<string>('3:00')
  const [finalCoverage, setFinalCoverage] = useState<string>('0.0')

  // ---------------------------------------------------------------------------
  // Responsive resize — debounced 150ms
  // ---------------------------------------------------------------------------

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null

    function handleResize() {
      if (timer !== null) clearTimeout(timer)
      timer = setTimeout(() => {
        const canvas = canvasRef.current
        const engine = engineRef.current
        if (!canvas || !engine) return

        const { cols, rows } = getGridDims()
        const cellSize = getCellSize(cols, rows)
        cellSizeRef.current = cellSize
        canvas.width = cols * cellSize
        canvas.height = rows * cellSize
        engine.updateDimensions(cols, rows)

        // Recreate offscreen canvas at new dimensions if active
        if (offscreenCanvasRef.current !== null) {
          offscreenCanvasRef.current = new OffscreenCanvas(canvas.width, canvas.height)
          offscreenCtxRef.current = offscreenCanvasRef.current.getContext('2d')
          // Reset coverage tracking to match the blank visual trail
          visitedCellsRef.current = new Set()
          setCoveragePct('0.0')
        }
      }, 150)
    }

    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
      if (timer !== null) clearTimeout(timer)
    }
  }, [])

  // ---------------------------------------------------------------------------
  // Game loop factory — extracted so we can restart without remounting
  // ---------------------------------------------------------------------------

  function startGameLoop(engine: SnakeEngine, ctx: CanvasRenderingContext2D) {
    cancelAnimationFrame(rafRef.current)
    prevTimeRef.current = 0
    // Reset biome fade to current biome at start
    biomeFadeRef.current = {
      prevBiome: engine.biome,
      nextBiome: engine.biome,
      progress: 1,
    }

    function loop(now: number) {
      const dt = prevTimeRef.current === 0 ? 16 : now - prevTimeRef.current
      prevTimeRef.current = now

      engine.tick(now, dt, cellSizeRef.current)

      if (gameModeRef.current === GAME_MODE.CARTOGRAPHER) {
        // Paint head cell onto ink trail offscreen canvas
        if (engine.snake.length > 0 && offscreenCtxRef.current) {
          const head = engine.snake[0]
          const cs = cellSizeRef.current
          offscreenCtxRef.current.fillStyle = BIOME_COLORS[engine.biome].snake
          offscreenCtxRef.current.fillRect(head.x * cs, head.y * cs, cs, cs)
        }
      }

      drawFrame(
        ctx,
        engine,
        cellSizeRef.current,
        biomeFadeRef.current,
        dt,
        gameModeRef.current === GAME_MODE.CARTOGRAPHER ? offscreenCanvasRef.current : null,
      )

      if (gameModeRef.current === GAME_MODE.CARTOGRAPHER) {
        // Track visited cells
        if (engine.snake.length > 0) {
          visitedCellsRef.current.add(`${engine.snake[0].x},${engine.snake[0].y}`)
        }
        // Count down timer
        cartographerTimerRef.current -= dt
        if (cartographerTimerRef.current <= 0) {
          cartographerTimerRef.current = 0
          engine.isOver = true
          engine.isRunning = false
        }
        // Update HUD state
        const t = cartographerTimerRef.current
        const totalCells = engine.cols * engine.rows
        setCoveragePct((visitedCellsRef.current.size / totalCells * 100).toFixed(1))
        setCountdown(
          Math.floor(t / 60000) + ':' + String(Math.floor((t % 60000) / 1000)).padStart(2, '0'),
        )
      } else {
        setScore(engine.score)
      }

      if (engine.isOver) {
        handleGameOver(engine)
        return
      }

      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)
  }

  function handleGameOver(engine: SnakeEngine) {
    const mode = gameModeRef.current

    if (mode === GAME_MODE.CLASSIC) {
      setPersonalBest(engine.score)
      setPersonalBestState(getPersonalBest())
      setFinalScore(engine.score)
      setScreen(SCREEN.GAME_OVER)
    } else if (mode === GAME_MODE.CARTOGRAPHER) {
      setFinalScore(visitedCellsRef.current.size)
      setFinalCoverage((visitedCellsRef.current.size / (engine.cols * engine.rows) * 100).toFixed(1))
      setScreen(SCREEN.GAME_OVER)
    } else {
      // Daily challenge — build emoji grid, save result, show share modal
      const emojiGrid = buildEmojiGrid(engine.eatBiomes)
      const result: DailyResult = {
        played: true,
        score: engine.score,
        emojiGrid,
      }
      saveDailyResult(getDailyKey(), result)
      setShareData({ score: engine.score, emojiGrid })
      setScreen(SCREEN.SHARE)
    }
  }

  // ---------------------------------------------------------------------------
  // Mode selector callback
  // ---------------------------------------------------------------------------

  function handleModeSelect(mode: GameMode, alreadyPlayed: boolean, result: DailyResult | null) {
    setGameMode(mode)
    gameModeRef.current = mode

    if (alreadyPlayed && result) {
      // Already played daily — show share modal immediately
      setShareData({ score: result.score, emojiGrid: result.emojiGrid })
      setScreen(SCREEN.SHARE)
      return
    }

    // Start the game
    const canvas = canvasRef.current
    if (!canvas) return

    const { cols, rows } = getGridDims()
    const cellSize = getCellSize(cols, rows)
    cellSizeRef.current = cellSize
    canvas.width = cols * cellSize
    canvas.height = rows * cellSize

    const engine = new SnakeEngine(cols, rows)
    if (mode === GAME_MODE.DAILY) {
      engine.setRng(mulberry32(getDailySeed()))
      engine.reset() // re-run reset so food uses seeded PRNG from start
    } else if (mode === GAME_MODE.CARTOGRAPHER) {
      // Reset cartographer tracking refs
      cartographerTimerRef.current = 180000
      visitedCellsRef.current = new Set()
      setCoveragePct('0.0')
      setCountdown('3:00')
      // Create offscreen canvas for ink trail
      offscreenCanvasRef.current = new OffscreenCanvas(canvas.width, canvas.height)
      offscreenCtxRef.current = offscreenCanvasRef.current.getContext('2d')
    }
    engineRef.current = engine

    setScore(0)
    setScreen(SCREEN.PLAYING)

    const ctx = canvas.getContext('2d')!
    startGameLoop(engine, ctx)
  }

  // ---------------------------------------------------------------------------
  // Input setup — runs once, reads from refs to avoid stale closures
  // ---------------------------------------------------------------------------

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    function handleKey(e: KeyboardEvent) {
      const engine = engineRef.current
      if (!engine) return
      const map: Record<string, Direction> = {
        ArrowUp: DIRECTION.UP, w: DIRECTION.UP, W: DIRECTION.UP,
        ArrowDown: DIRECTION.DOWN, s: DIRECTION.DOWN, S: DIRECTION.DOWN,
        ArrowLeft: DIRECTION.LEFT, a: DIRECTION.LEFT, A: DIRECTION.LEFT,
        ArrowRight: DIRECTION.RIGHT, d: DIRECTION.RIGHT, D: DIRECTION.RIGHT,
      }
      const dir = map[e.key]
      if (dir) {
        e.preventDefault()
        engine.changeDirection(dir)
      }
    }
    window.addEventListener('keydown', handleKey)

    let touchStartX = 0
    let touchStartY = 0
    function handleTouchStart(e: TouchEvent) {
      touchStartX = e.touches[0].clientX
      touchStartY = e.touches[0].clientY
    }
    function handleTouchEnd(e: TouchEvent) {
      const engine = engineRef.current
      if (!engine) return
      const dx = e.changedTouches[0].clientX - touchStartX
      const dy = e.changedTouches[0].clientY - touchStartY
      if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return
      if (Math.abs(dx) > Math.abs(dy)) {
        engine.changeDirection(dx > 0 ? DIRECTION.RIGHT : DIRECTION.LEFT)
      } else {
        engine.changeDirection(dy > 0 ? DIRECTION.DOWN : DIRECTION.UP)
      }
    }
    canvas.addEventListener('touchstart', handleTouchStart, { passive: true })
    canvas.addEventListener('touchend', handleTouchEnd, { passive: true })

    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('keydown', handleKey)
      canvas.removeEventListener('touchstart', handleTouchStart)
      canvas.removeEventListener('touchend', handleTouchEnd)
    }
  }, [])

  // ---------------------------------------------------------------------------
  // Classic mode restart
  // ---------------------------------------------------------------------------

  const handleRestart = useCallback(() => {
    const canvas = canvasRef.current
    const engine = engineRef.current
    if (!canvas || !engine) return

    const { cols, rows } = getGridDims()
    const cellSize = getCellSize(cols, rows)
    cellSizeRef.current = cellSize
    canvas.width = cols * cellSize
    canvas.height = rows * cellSize
    engine.updateDimensions(cols, rows)
    // Classic: reset RNG to Math.random
    engine.setRng(Math.random)
    engine.reset()

    setScreen(SCREEN.PLAYING)
    setScore(0)

    const ctx = canvas.getContext('2d')!
    startGameLoop(engine, ctx)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ---------------------------------------------------------------------------
  // Cartographer mode restart
  // ---------------------------------------------------------------------------

  const handleCartographerRestart = useCallback(() => {
    const canvas = canvasRef.current
    const engine = engineRef.current
    if (!canvas || !engine) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    engine.reset()
    cartographerTimerRef.current = 180000
    visitedCellsRef.current = new Set()
    offscreenCanvasRef.current = new OffscreenCanvas(canvas.width, canvas.height)
    offscreenCtxRef.current = offscreenCanvasRef.current.getContext('2d')
    setCoveragePct('0.0')
    setCountdown('3:00')
    setScreen(SCREEN.PLAYING)
    startGameLoop(engine, ctx)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Any key restarts from game-over screen (classic only)
  useEffect(() => {
    if (screen !== SCREEN.GAME_OVER) return
    function handleRestartKey() {
      if (gameModeRef.current === GAME_MODE.CARTOGRAPHER) return
      handleRestart()
    }
    window.addEventListener('keydown', handleRestartKey)
    return () => window.removeEventListener('keydown', handleRestartKey)
  }, [screen, handleRestart])

  // ---------------------------------------------------------------------------
  // Share modal close — go back to mode selector
  // ---------------------------------------------------------------------------

  function handleShareClose() {
    setShareData(null)
    setScreen(SCREEN.MODE_SELECT)
  }

  // ---------------------------------------------------------------------------
  // DPad direction handler
  // ---------------------------------------------------------------------------

  function handleDPadDirection(dir: Direction) {
    const engine = engineRef.current
    if (!engine) return
    engine.changeDirection(dir)
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div
      style={{
        position: 'relative',
        display: 'inline-block',
        lineHeight: 0,
      }}
    >
      {/* Mode selector — fullscreen overlay */}
      {screen === SCREEN.MODE_SELECT && (
        <ModeSelector onSelect={handleModeSelect} />
      )}

      {/* HUD — only while playing classic mode */}
      {screen === SCREEN.PLAYING && gameMode === GAME_MODE.CLASSIC && (
        <>
          <div
            style={{
              position: 'absolute',
              top: 8,
              left: 8,
              color: '#fff',
              fontFamily: 'monospace',
              fontSize: 18,
              fontWeight: 'bold',
              textShadow: '1px 1px 2px #000',
              zIndex: 10,
              pointerEvents: 'none',
            }}
          >
            {score}
          </div>
          <div
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              color: '#fff',
              fontFamily: 'monospace',
              fontSize: 18,
              fontWeight: 'bold',
              textShadow: '1px 1px 2px #000',
              zIndex: 10,
              pointerEvents: 'none',
            }}
          >
            Best: {personalBest}
          </div>
        </>
      )}

      {/* HUD — daily mode shows score only */}
      {screen === SCREEN.PLAYING && gameMode === GAME_MODE.DAILY && (
        <div
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
            color: '#FFD600',
            fontFamily: 'monospace',
            fontSize: 18,
            fontWeight: 'bold',
            textShadow: '1px 1px 2px #000',
            zIndex: 10,
            pointerEvents: 'none',
          }}
        >
          Daily: {score}
        </div>
      )}

      {/* HUD — cartographer mode shows coverage % and countdown */}
      {screen === SCREEN.PLAYING && gameMode === GAME_MODE.CARTOGRAPHER && (
        <>
          <div
            style={{
              position: 'absolute',
              top: 8,
              left: 8,
              color: '#26C6DA',
              fontFamily: 'monospace',
              fontSize: 18,
              fontWeight: 'bold',
              textShadow: '1px 1px 2px #000',
              zIndex: 10,
              pointerEvents: 'none',
            }}
          >
            MAP: {coveragePct}%
          </div>
          <div
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              color: '#26C6DA',
              fontFamily: 'monospace',
              fontSize: 18,
              fontWeight: 'bold',
              textShadow: '1px 1px 2px #000',
              zIndex: 10,
              pointerEvents: 'none',
            }}
          >
            {countdown}
          </div>
        </>
      )}

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        aria-label="Retro Snake game board"
        role="img"
        style={{ display: 'block' }}
      />

      {/* Game Over overlay */}
      {screen === SCREEN.GAME_OVER && (
        <div
          role="dialog"
          aria-label="Game Over"
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0,0,0,0.65)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 20,
            color: '#fff',
            fontFamily: 'monospace',
          }}
        >
          {gameMode !== GAME_MODE.CARTOGRAPHER && (
            <>
              <h2 style={{ margin: '0 0 12px', fontSize: 36, letterSpacing: 2 }}>
                GAME OVER
              </h2>
              <p style={{ margin: '4px 0', fontSize: 20 }}>Score: {finalScore}</p>
              <p style={{ margin: '4px 0 20px', fontSize: 16, opacity: 0.8 }}>
                Best: {personalBest}
              </p>
              <button
                onClick={handleRestart}
                style={{
                  padding: '10px 28px',
                  fontSize: 18,
                  fontFamily: 'monospace',
                  background: '#fff',
                  color: '#000',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                  marginBottom: 12,
                }}
              >
                RESTART
              </button>
              <p style={{ fontSize: 13, opacity: 0.6, margin: 0 }}>
                PRESS ANY KEY / TAP TO RESTART
              </p>
            </>
          )}
          {gameMode === GAME_MODE.CARTOGRAPHER && (
            <>
              <h2 style={{ margin: '0 0 12px', fontSize: 36, letterSpacing: 2, color: '#26C6DA' }}>
                MAP COMPLETE
              </h2>
              <p style={{ margin: '4px 0 20px', fontSize: 20, color: '#fff' }}>
                {finalCoverage}% explored
              </p>
              <button
                onClick={() => {
                  if (!offscreenCanvasRef.current) {
                    console.warn('Download Artwork: offscreenCanvas is null')
                    return
                  }
                  offscreenCanvasRef.current.convertToBlob({ type: 'image/png' }).then((blob) => {
                    const url = URL.createObjectURL(blob)
                    const anchor = document.createElement('a')
                    anchor.href = url
                    anchor.download = `retro-snake-map-${new Date().toISOString().slice(0, 10)}.png`
                    document.body.appendChild(anchor)
                    anchor.click()
                    document.body.removeChild(anchor)
                    URL.revokeObjectURL(url)
                  })
                }}
                disabled={offscreenCanvasRef.current === null}
                style={{
                  padding: '10px 28px',
                  fontSize: 18,
                  fontFamily: 'monospace',
                  background: '#26C6DA',
                  color: '#0D3B5E',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                  marginBottom: 8,
                }}
              >
                Download Artwork
              </button>
              <button
                onClick={handleCartographerRestart}
                style={{
                  padding: '10px 28px',
                  fontSize: 18,
                  fontFamily: 'monospace',
                  background: '#fff',
                  color: '#000',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                  marginBottom: 8,
                }}
              >
                Play Again
              </button>
            </>
          )}
        </div>
      )}

      {/* Daily Challenge share modal */}
      {screen === SCREEN.SHARE && shareData && (
        <ShareModal
          score={shareData.score}
          emojiGrid={shareData.emojiGrid}
          onClose={handleShareClose}
        />
      )}

      {/* D-pad — rendered only on touch devices (conditional, not CSS hide) */}
      {screen === SCREEN.PLAYING && (
        <DPad onDirection={handleDPadDirection} />
      )}
    </div>
  )
}
