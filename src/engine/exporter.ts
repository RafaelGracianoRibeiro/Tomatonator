import { GIFEncoder, applyPalette, quantize } from 'gifenc'
import {
  LOOP_DURATION_MS,
  computeCanvasDimensions,
  renderTomatoFrame,
} from './tomatoAnimation'

export type ExportFormat = 'gif' | 'webm'

export async function exportAnimatedGif(
  image: HTMLImageElement,
  seed: number,
  onProgress?: (progress: number) => void,
): Promise<Blob> {
  const { width, height } = computeCanvasDimensions(
    image.naturalWidth,
    image.naturalHeight,
    480,
  )

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) {
    throw new Error('Não foi possível inicializar o contexto 2D para gerar o GIF.')
  }

  const fps = 15
  const frameDelayMs = Math.round(1000 / fps)
  const totalFrames = Math.ceil(LOOP_DURATION_MS / frameDelayMs)

  const gif = GIFEncoder()

  for (let frame = 0; frame < totalFrames; frame++) {
    const elapsedMs = frame * frameDelayMs
    renderTomatoFrame(ctx, image, width, height, elapsedMs, seed)

    const { data } = ctx.getImageData(0, 0, width, height)
    const palette = quantize(data, 256)
    const index = applyPalette(data, palette)

    gif.writeFrame(index, width, height, {
      palette,
      delay: frameDelayMs,
      repeat: 0,
    })

    if (onProgress) {
      onProgress(Math.min(0.98, (frame + 1) / totalFrames))
    }

    // Yield periodically to keep UI responsive
    if (frame % 4 === 0) {
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
  }

  gif.finish()
  onProgress?.(1)

  const bytes = gif.bytes()
  return new Blob([bytes.slice().buffer], { type: 'image/gif' })
}

function attachSynthesizedBooToDestination(
  audioCtx: AudioContext,
  dest: MediaStreamAudioDestinationNode,
  durationSec: number,
) {
  const now = audioCtx.currentTime
  const master = audioCtx.createGain()
  master.gain.setValueAtTime(0.01, now)
  master.gain.linearRampToValueAtTime(0.32, now + 0.18)
  master.gain.setValueAtTime(0.32, now + Math.max(0.2, durationSec - 0.35))
  master.gain.linearRampToValueAtTime(0.001, now + durationSec)
  master.connect(dest)

  // Layered crowd "boooo" formants
  const baseFreqs = [138, 165, 192, 224, 260]
  baseFreqs.forEach((freq, idx) => {
    const osc = audioCtx.createOscillator()
    osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle'
    osc.frequency.setValueAtTime(freq * 1.06, now)
    osc.frequency.exponentialRampToValueAtTime(freq * 0.84, now + durationSec)

    const filter = audioCtx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(340 + idx * 55, now)
    filter.Q.setValueAtTime(3.2, now)

    const gain = audioCtx.createGain()
    gain.gain.value = 0.14

    osc.connect(filter)
    filter.connect(gain)
    gain.connect(master)

    osc.start(now)
    osc.stop(now + durationSec)
  })
}

async function createBooAudioTrack(
  durationMs: number,
): Promise<{ track: MediaStreamTrack | null; cleanup: () => void }> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext
  if (!AudioCtx) {
    return { track: null, cleanup: () => {} }
  }

  const audioCtx = new AudioCtx()
  const dest = audioCtx.createMediaStreamDestination()
  const durationSec = durationMs / 1000

  try {
    const res = await fetch('/audio/vaia.mp3')
    if (res.ok) {
      const arrayBuf = await res.arrayBuffer()
      if (arrayBuf.byteLength > 256) {
        const audioBuffer = await audioCtx.decodeAudioData(arrayBuf)
        const source = audioCtx.createBufferSource()
        source.buffer = audioBuffer
        source.loop = true
        source.connect(dest)
        source.start(audioCtx.currentTime)
        source.stop(audioCtx.currentTime + durationSec)
        return {
          track: dest.stream.getAudioTracks()[0] ?? null,
          cleanup: () => {
            void audioCtx.close()
          },
        }
      }
    }
  } catch {
    // Fall back to synthesized crowd boo
  }

  attachSynthesizedBooToDestination(audioCtx, dest, durationSec)
  return {
    track: dest.stream.getAudioTracks()[0] ?? null,
    cleanup: () => {
      void audioCtx.close()
    },
  }
}

export async function exportWebmVideo(
  image: HTMLImageElement,
  seed: number,
  includeAudio: boolean,
  onProgress?: (progress: number) => void,
): Promise<Blob> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Seu navegador não suporta exportação de vídeo WebM.')
  }

  const { width, height } = computeCanvasDimensions(
    image.naturalWidth,
    image.naturalHeight,
    720,
  )

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Não foi possível inicializar o canvas para gravar o vídeo.')
  }

  const videoStream = canvas.captureStream(30)
  let audioCleanup = () => {}

  if (includeAudio) {
    const audio = await createBooAudioTrack(LOOP_DURATION_MS)
    audioCleanup = audio.cleanup
    if (audio.track) {
      videoStream.addTrack(audio.track)
    }
  }

  const mimeCandidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ]
  const mimeType =
    mimeCandidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? ''

  const recorder = new MediaRecorder(
    videoStream,
    mimeType ? { mimeType, videoBitsPerSecond: 2_500_000 } : undefined,
  )

  const chunks: BlobPart[] = []
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data)
  }

  return new Promise<Blob>((resolve, reject) => {
    recorder.onerror = () => {
      audioCleanup()
      reject(new Error('Falha ao gravar o vídeo WebM.'))
    }

    recorder.onstop = () => {
      audioCleanup()
      videoStream.getTracks().forEach((t) => t.stop())
      onProgress?.(1)
      resolve(new Blob(chunks, { type: mimeType || 'video/webm' }))
    }

    recorder.start(100)
    const startTime = performance.now()

    const tick = (now: number) => {
      const elapsed = now - startTime
      renderTomatoFrame(ctx, image, width, height, elapsed, seed)
      onProgress?.(Math.min(0.98, elapsed / LOOP_DURATION_MS))

      if (elapsed < LOOP_DURATION_MS) {
        requestAnimationFrame(tick)
      } else {
        if (recorder.state !== 'inactive') {
          recorder.stop()
        }
      }
    }

    requestAnimationFrame(tick)
  })
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
