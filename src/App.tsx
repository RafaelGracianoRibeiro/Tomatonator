import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Moon, Sun } from 'lucide-react'
import { UploadZone } from './components/UploadZone'
import { ResultPlayer } from './components/ResultPlayer'
import { ActionBar } from './components/ActionBar'
import { TomatoIcon } from './components/TomatoIcon'
import { TomatoStyleSelector } from './components/TomatoStyleSelector'
import { useBooAudio } from './hooks/useBooAudio'
import { useTheme } from './hooks/useTheme'
import {
  exportAnimatedGif,
  exportStickerWebp,
  exportWebmVideo,
  triggerDownload,
  type ExportFormat,
} from './engine/exporter'
import {
  DEFAULT_TOMATO_STYLE,
  TOMATO_STYLE_STORAGE_KEY,
  isTomatoArtStyleId,
  type TomatoArtStyleId,
} from './engine/tomatoStyles'

interface LoadedPhoto {
  image: HTMLImageElement
  name: string
  objectUrl?: string
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Não foi possível ler esta imagem.'))
    img.src = src
  })
}

function buildExportFilename(prefix: string, extension: string): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  return `${prefix}-${stamp}.${extension}`
}

function getInitialTomatoStyle(): TomatoArtStyleId {
  if (typeof window === 'undefined') return DEFAULT_TOMATO_STYLE
  try {
    const saved = window.localStorage.getItem(TOMATO_STYLE_STORAGE_KEY)
    if (isTomatoArtStyleId(saved)) return saved
  } catch {
    // ignore storage access issues
  }
  return DEFAULT_TOMATO_STYLE
}

export default function App() {
  const [photo, setPhoto] = useState<LoadedPhoto | null>(null)
  const [isLoadingPhoto, setIsLoadingPhoto] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [seed, setSeed] = useState(() => 42)
  const [restartToken, setRestartToken] = useState(0)
  const [artStyle, setArtStyle] = useState<TomatoArtStyleId>(
    getInitialTomatoStyle,
  )

  useEffect(() => {
    try {
      window.localStorage.setItem(TOMATO_STYLE_STORAGE_KEY, artStyle)
    } catch {
      // ignore storage write issues
    }
  }, [artStyle])

  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(
    null,
  )
  const [exportProgress, setExportProgress] = useState(0)
  const [includeAudioInVideo, setIncludeAudioInVideo] = useState(false)

  const audio = useBooAudio(photo !== null)
  const { theme, toggleTheme } = useTheme()

  const clearCurrentPhoto = useCallback(() => {
    setPhoto((prev) => {
      if (prev?.objectUrl) {
        URL.revokeObjectURL(prev.objectUrl)
      }
      return null
    })
    setError(null)
    setExportingFormat(null)
    setExportProgress(0)
  }, [])

  const handleFileSelected = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Selecione um arquivo de imagem válido (PNG, JPG ou WebP).')
      return
    }

    setError(null)
    setIsLoadingPhoto(true)
    const objectUrl = URL.createObjectURL(file)

    try {
      const image = await loadImageElement(objectUrl)
      setPhoto((prev) => {
        if (prev?.objectUrl) URL.revokeObjectURL(prev.objectUrl)
        return {
          image,
          name: file.name.replace(/\.[^/.]+$/, '') || 'tomatomate-result',
          objectUrl,
        }
      })
      setSeed(Math.floor(Math.random() * 100_000) + 1)
      setRestartToken((n) => n + 1)
    } catch (err) {
      URL.revokeObjectURL(objectUrl)
      setError(
        err instanceof Error ? err.message : 'Erro ao carregar a imagem.',
      )
    } finally {
      setIsLoadingPhoto(false)
    }
  }, [])

  const handleUseSample = useCallback(async () => {
    setError(null)
    setIsLoadingPhoto(true)

    try {
      const image = await loadImageElement('/examples/gato-exemplo.jpg')
      setPhoto((prev) => {
        if (prev?.objectUrl) URL.revokeObjectURL(prev.objectUrl)
        return { image, name: 'tomatomate-result' }
      })
      setSeed(42)
      setRestartToken((n) => n + 1)
    } catch {
      setError('Não foi possível gerar a foto de exemplo.')
    } finally {
      setIsLoadingPhoto(false)
    }
  }, [])

  const handleRestart = useCallback(() => {
    setRestartToken((n) => n + 1)
    audio.restart()
  }, [audio])

  const handleDownloadGif = useCallback(async () => {
    if (!photo || exportingFormat) return
    setError(null)
    setExportingFormat('gif')
    setExportProgress(0)

    try {
      const blob = await exportAnimatedGif(
        photo.image,
        seed,
        artStyle,
        setExportProgress,
      )
      triggerDownload(blob, buildExportFilename('TomaTomate', 'gif'))
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Não foi possível gerar o GIF.',
      )
    } finally {
      setExportingFormat(null)
      setExportProgress(0)
    }
  }, [photo, seed, artStyle, exportingFormat])

  const handleDownloadWebm = useCallback(async () => {
    if (!photo || exportingFormat) return
    setError(null)
    setExportingFormat('webm')
    setExportProgress(0)

    try {
      const blob = await exportWebmVideo(
        photo.image,
        seed,
        includeAudioInVideo,
        artStyle,
        setExportProgress,
      )
      triggerDownload(blob, buildExportFilename('TomaTomate', 'webm'))
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível exportar o vídeo.',
      )
    } finally {
      setExportingFormat(null)
      setExportProgress(0)
    }
  }, [photo, seed, artStyle, exportingFormat, includeAudioInVideo])

  const handleDownloadSticker = useCallback(async () => {
    if (!photo || exportingFormat) return
    setError(null)
    setExportingFormat('webp')
    setExportProgress(0)

    try {
      const blob = await exportStickerWebp(
        photo.image,
        seed,
        artStyle,
        setExportProgress,
      )
      triggerDownload(blob, buildExportFilename('TomaTomate-sticker', 'webp'))
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar a figurinha WebP.',
      )
    } finally {
      setExportingFormat(null)
      setExportProgress(0)
    }
  }, [photo, seed, artStyle, exportingFormat])

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground transition-colors duration-150">
      <header className="bg-surface">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <TomatoIcon className="h-8 w-8 shrink-0" />
            <span className="text-base font-semibold tracking-tight text-foreground">
              TomaTomate
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">
              100% no navegador
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'
              }
              title={
                theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'
              }
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors duration-150 hover:border-border-strong hover:bg-surface-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" strokeWidth={1.6} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.6} />
              )}
            </button>
          </div>
        </div>
        <div className="neon-divider" aria-hidden="true" />
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-12">
        {!photo ? (
          <div className="space-y-8">
            <div className="space-y-2">
              <h1 className="text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
                Jogue tomates em qualquer um.
              </h1>
              <p className="max-w-[58ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
                Desabafe sua raiva jogando tomates em quem você quiser. O
                processamento é feito 100% no navegador, garantindo sua
                privacidade.
              </p>
            </div>

            <UploadZone
              onFileSelected={handleFileSelected}
              onUseSample={handleUseSample}
              isLoading={isLoadingPhoto}
              error={error}
            />
          </div>
        ) : (
          <div className="space-y-5">
            <ResultPlayer
              image={photo.image}
              seed={seed}
              artStyle={artStyle}
              restartToken={restartToken}
              isMuted={audio.isMuted}
              includeAudioInVideo={includeAudioInVideo}
              isAutoplayBlocked={audio.isAutoplayBlocked}
              exportingFormat={exportingFormat}
              exportProgress={exportProgress}
              onUnlockAudio={() => void audio.unlockAndPlay()}
            />

            <TomatoStyleSelector
              value={artStyle}
              disabled={exportingFormat !== null}
              onChange={setArtStyle}
            />

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-accent/30 bg-accent-subtle px-4 py-3 text-sm text-accent"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                />
                <span>{error}</span>
              </div>
            )}

            <ActionBar
              isMuted={audio.isMuted}
              includeAudioInVideo={includeAudioInVideo}
              exportingFormat={exportingFormat}
              onDownloadGif={() => void handleDownloadGif()}
              onDownloadWebm={() => void handleDownloadWebm()}
              onDownloadSticker={() => void handleDownloadSticker()}
              onToggleIncludeAudioInVideo={() =>
                setIncludeAudioInVideo((prev) => !prev)
              }
              onRestart={handleRestart}
              onToggleMute={audio.toggleMute}
              onChangePhoto={clearCurrentPhoto}
            />
          </div>
        )}
      </main>

      <footer>
        <div className="neon-divider" aria-hidden="true" />
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between px-4 py-4 text-xs text-muted-foreground sm:px-6">
          <span>Nenhuma foto é enviada para servidores.</span>
          <span className="tabular-nums">GIF · WebM · WebP</span>
        </div>
      </footer>
    </div>
  )
}
