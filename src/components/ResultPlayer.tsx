import { useEffect, useRef } from 'react'
import { Loader2, Volume2, VolumeX } from 'lucide-react'
import {
  LOOP_DURATION_MS,
  computeCanvasDimensions,
  renderTomatoFrame,
} from '../engine/tomatoAnimation'
import type { ExportFormat } from '../engine/exporter'
import type { TomatoArtStyleId } from '../engine/tomatoStyles'
import { cn } from '../lib/cn'

interface ResultPlayerProps {
  image: HTMLImageElement
  seed: number
  artStyle: TomatoArtStyleId
  restartToken: number
  isMuted: boolean
  includeAudioInVideo: boolean
  isAutoplayBlocked: boolean
  exportingFormat: ExportFormat | null
  exportProgress: number
  onUnlockAudio: () => void
}

export function ResultPlayer({
  image,
  seed,
  artStyle,
  restartToken,
  isMuted,
  includeAudioInVideo,
  isAutoplayBlocked,
  exportingFormat,
  exportProgress,
  onUnlockAudio,
}: ResultPlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)
  const artStyleRef = useRef<TomatoArtStyleId>(artStyle)

  useEffect(() => {
    artStyleRef.current = artStyle
  }, [artStyle])

  const { width, height } = computeCanvasDimensions(
    image.naturalWidth,
    image.naturalHeight,
    720,
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    const startTime = performance.now()

    const render = (now: number) => {
      const elapsed = now - startTime
      renderTomatoFrame(
        ctx,
        image,
        width,
        height,
        elapsed,
        seed,
        artStyleRef.current,
      )

      if (progressBarRef.current) {
        const pct = ((elapsed % LOOP_DURATION_MS) / LOOP_DURATION_MS) * 100
        progressBarRef.current.style.width = `${pct.toFixed(2)}%`
      }

      rafId = requestAnimationFrame(render)
    }

    rafId = requestAnimationFrame(render)
    return () => cancelAnimationFrame(rafId)
  }, [image, width, height, seed, restartToken])

  const exportPct = Math.round(exportProgress * 100)

  return (
    <section aria-label="Prévia da animação" className="w-full space-y-3">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
          Loop automático
        </span>
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          {isMuted ? (
            <>
              <VolumeX className="h-3.5 w-3.5" strokeWidth={1.6} />
              Vaia desligada
            </>
          ) : isAutoplayBlocked ? (
            <>
              <VolumeX className="h-3.5 w-3.5 text-accent" strokeWidth={1.6} />
              Som pausado pelo navegador
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5 text-foreground" strokeWidth={1.6} />
              Vaia ativa
            </>
          )}
        </span>
      </div>

      <div className="neon-preview-frame relative overflow-hidden rounded-xl border border-border bg-surface-subtle transition-shadow duration-150">
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className="mx-auto block max-h-[62vh] w-full object-contain"
        />

        {/* Subtle loop progress indicator */}
        <div className="h-0.5 w-full bg-border">
          <div
            ref={progressBarRef}
            className="h-full bg-accent"
            style={{ width: '0%' }}
          />
        </div>

        {/* Autoplay blocked visual fallback */}
        {isAutoplayBlocked && !exportingFormat && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
            <button
              type="button"
              onClick={onUnlockAudio}
              className={cn(
                'inline-flex h-9 items-center gap-2 rounded-lg bg-foreground px-4 text-sm font-medium text-background transition-colors duration-150',
                'hover:bg-foreground/90 active:bg-foreground/80',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
              )}
            >
              <Volume2 className="h-4 w-4" strokeWidth={1.75} />
              Tocar vaia
            </button>
          </div>
        )}

        {/* Export progress overlay */}
        {exportingFormat && (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 flex flex-col items-center justify-center bg-background/85 px-6 text-center backdrop-blur-[2px]"
          >
            <Loader2
              className="mb-3 h-6 w-6 animate-spin text-accent"
              strokeWidth={1.75}
            />
            <p className="text-sm font-medium text-foreground">
              {exportingFormat === 'gif'
                ? 'Gerando GIF animado...'
                : exportingFormat === 'webp'
                  ? 'Gerando figurinha WebP...'
                  : includeAudioInVideo
                      ? 'Gravando vídeo com vaia...'
                      : 'Gravando vídeo...'}
            </p>
            <p className="mt-1 text-xs tabular-nums text-muted-foreground">
              {exportPct}%
            </p>
            <div className="mt-3 h-1 w-44 overflow-hidden rounded-full bg-border">
              <div
                className="h-full bg-accent transition-[width] duration-150"
                style={{ width: `${exportPct}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
