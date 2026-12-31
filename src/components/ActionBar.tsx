import {
  Download,
  Film,
  ImagePlus,
  RotateCcw,
  Sticker,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { ExportFormat } from '../engine/exporter'
import { cn } from '../lib/cn'

interface ActionBarProps {
  isMuted: boolean
  includeAudioInVideo: boolean
  exportingFormat: ExportFormat | null
  onDownloadGif: () => void
  onDownloadWebm: () => void
  onDownloadSticker: () => void
  onToggleIncludeAudioInVideo: () => void
  onRestart: () => void
  onToggleMute: () => void
  onChangePhoto: () => void
}

export function ActionBar({
  isMuted,
  includeAudioInVideo,
  exportingFormat,
  onDownloadGif,
  onDownloadWebm,
  onDownloadSticker,
  onToggleIncludeAudioInVideo,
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
      className="space-y-3 border-t border-border pt-4"
    >
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <button
            type="button"
            disabled={isBusy}
            onClick={onDownloadGif}
            className={cn(
              'col-span-2 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground transition-colors duration-150 sm:col-span-1',
              'hover:bg-accent-hover active:bg-accent-hover/90 disabled:pointer-events-none disabled:opacity-50',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background',
            )}
          >
            <Download className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span className="truncate">Baixar GIF</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={onDownloadWebm}
            className={secondaryBtn}
          >
            <Film
              className="h-4 w-4 shrink-0 text-muted-foreground"
              strokeWidth={1.6}
            />
            <span className="truncate">Baixar vídeo</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={onDownloadSticker}
            title="Exportar figurinha 512×512 para WhatsApp (sem áudio — o WhatsApp não suporta som em figurinhas)"
            className={secondaryBtn}
          >
            <Sticker
              className="h-4 w-4 shrink-0 text-muted-foreground"
              strokeWidth={1.6}
            />
            <span className="truncate">Figurinha (WebP)</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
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
            aria-pressed={!isMuted}
            title={isMuted ? 'Ativar som de vaia na prévia' : 'Desligar som de vaia na prévia'}
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
            ) : (
              <Volume2 className="h-4 w-4 text-accent" strokeWidth={1.6} />
            )}
            <span>{isMuted ? 'Vaia off' : 'Vaia on'}</span>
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

      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <label className="inline-flex cursor-pointer select-none items-center gap-2 text-xs text-muted-foreground transition-colors duration-150 hover:text-foreground">
          <input
            type="checkbox"
            checked={includeAudioInVideo}
            disabled={isBusy}
            onChange={onToggleIncludeAudioInVideo}
            className="h-3.5 w-3.5 rounded border border-border-strong accent-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          />
          <span>Incluir som de vaia ao baixar vídeo (WebM)</span>
        </label>
        <span className="text-xs text-muted-foreground">
          Figurinha 512×512 · WhatsApp não suporta áudio
        </span>
      </div>
    </div>
  )
}
