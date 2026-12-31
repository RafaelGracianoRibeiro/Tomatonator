import { useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { AlertCircle, Image as ImageIcon, Loader2, Upload } from 'lucide-react'
import { cn } from '../lib/cn'

interface UploadZoneProps {
  onFileSelected: (file: File) => void
  onUseSample: () => void
  isLoading: boolean
  error: string | null
}

export function UploadZone({
  onFileSelected,
  onUseSample,
  isLoading,
  error,
}: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return
    onFileSelected(files[0])
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    if (isLoading) return
    handleFiles(e.dataTransfer.files)
  }

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files)
    // Reset input value so selecting the same file again triggers onChange
    e.target.value = ''
  }

  return (
    <section aria-label="Enviar foto" className="w-full space-y-6">
      <div
        role="button"
        tabIndex={0}
        aria-disabled={isLoading}
        onClick={() => !isLoading && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!isLoading && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(e) => {
          e.preventDefault()
          if (!isLoading) setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'group relative flex min-h-[280px] w-full flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center transition-colors duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          isDragging
            ? 'border-accent bg-accent-subtle'
            : 'border-border-strong bg-surface hover:border-foreground/40 hover:bg-surface-subtle/60',
          isLoading && 'pointer-events-none opacity-70',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleChange}
          className="sr-only"
          aria-label="Escolher imagem do dispositivo"
        />

        <div
          className={cn(
            'mb-4 flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors duration-150',
            isDragging && 'border-accent/40 bg-surface text-accent',
          )}
        >
          {isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin" strokeWidth={1.6} />
          ) : (
            <Upload className="h-5 w-5" strokeWidth={1.6} />
          )}
        </div>

        <p className="text-base font-medium tracking-tight text-foreground">
          {isLoading
            ? 'Preparando imagem...'
            : isDragging
              ? 'Solte a imagem aqui'
              : 'Arraste uma foto ou clique para selecionar'}
        </p>

        <p className="mt-1.5 max-w-[42ch] text-sm leading-relaxed text-muted-foreground">
          PNG, JPG ou WebP. Os tomates começam a voar automaticamente assim que
          a foto carregar.
        </p>

        <span className="mt-6 inline-flex h-9 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground transition-colors duration-150 group-hover:bg-accent-hover">
          Escolher foto
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-accent/30 bg-accent-subtle px-4 py-3 text-sm text-accent"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-col items-center justify-between gap-3 border-t border-border pt-5 sm:flex-row">
        <p className="text-xs text-muted-foreground">
          Sem foto por perto? Teste o efeito agora mesmo.
        </p>
        <button
          type="button"
          disabled={isLoading}
          onClick={onUseSample}
          className={cn(
            'inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3.5 text-sm font-medium text-foreground transition-colors duration-150',
            'hover:border-border-strong hover:bg-surface-subtle active:bg-border/60 disabled:opacity-50',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          )}
        >
          <ImageIcon className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
          Usar foto de exemplo
        </button>
      </div>
    </section>
  )
}
