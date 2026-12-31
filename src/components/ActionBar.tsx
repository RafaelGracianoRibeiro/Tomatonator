import {
  Download,
  Film,
  ImagePlus,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { ExportFormat } from '../engine/exporter'
import { cn } from '../lib/cn'

interface ActionBarProps {
  isMuted: boolean
  exportingFormat: ExportFormat | null
  onDownloadGif: () => void
  onDownloadWebm: () => void
  onRestart: () => void
  onToggleMute: () => void
  onChangePhoto: () => void
}

export function ActionBar({
  isMuted,
  exportingFormat,
  onDownloadGif,
  onDownloadWebm,
  onRestart,
  onToggleMute,
  onChangePhoto,
}: ActionBarProps) {
  const isBusy = exportingFormat !== null

  const secondaryBtn = cn(
    'inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-3.5 text-sm font-medium text-foreground transition-colors duration-150',
    'hover:border-border-strong hover:bg-surface-subtle active:bg-border/60 disabled:pointer-events-none disabled:opacity-50',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background',
  )

  return (
    <div
      aria-label="Ações"
      className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
        <button
          type="button"
          disabled={isBusy}
          onClick={onDownloadGif}
          className={cn(
            'inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground transition-colors duration-150',
            'hover:bg-accent-hover active:bg-accent-hover/90 disabled:pointer-events-none disabled:opacity-50',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          )}
        >
          <Download className="h-4 w-4" strokeWidth={1.75} />
          Baixar GIF
        </button>

        <button
          type="button"
          disabled={isBusy}
          onClick={onDownloadWebm}
          className={secondaryBtn}
        >
          <Film className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
          Baixar vídeo
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center">
        <button
          type="button"
          disabled={isBusy}
          onClick={onRestart}
          className={secondaryBtn}
          title="Reiniciar animação"
        >
          <RotateCcw className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
          <span>Reiniciar</span>
        </button>

        <button
          type="button"
          disabled={isBusy}
          onClick={onToggleMute}
          className={secondaryBtn}
          aria-pressed={isMuted}
          title={isMuted ? 'Ativar som' : 'Silenciar som'}
        >
          {isMuted ? (
            <VolumeX className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
          ) : (
            <Volume2 className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
          )}
          <span>{isMuted ? 'Mudo' : 'Som'}</span>
        </button>

        <button
          type="button"
          disabled={isBusy}
          onClick={onChangePhoto}
          className={secondaryBtn}
          title="Trocar foto"
        >
          <ImagePlus className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
          <span className="truncate">Trocar</span>
        </button>
      </div>
    </div>
  )
}
