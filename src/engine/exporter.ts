import { GIFEncoder, applyPalette, quantize } from 'gifenc'
import {
  LOOP_DURATION_MS,
  computeCanvasDimensions,
  renderTomatoFrame,
} from './tomatoAnimation'
import { DEFAULT_TOMATO_STYLE, type TomatoArtStyleId } from './tomatoStyles'

export type ExportFormat = 'gif' | 'webm'

export async function exportAnimatedGif(
  image: HTMLImageElement,
  seed: number,
  style: TomatoArtStyleId = DEFAULT_TOMATO_STYLE,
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
    renderTomatoFrame(ctx, image, width, height, elapsedMs, seed, style)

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
  if (audioCtx.state === 'suspended') {
    try {
      await audioCtx.resume()
    } catch {
      // continue even if resume is restricted
    }
  }
  const dest = audioCtx.createMediaStreamDestination()
  // Keep audio slightly longer than LOOP_DURATION_MS so the track never ends before recorder.stop()
  const durationSec = (durationMs + 500) / 1000

  try {
    const res = await fetch('/audio/vaias.mp3')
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
  style: TomatoArtStyleId = DEFAULT_TOMATO_STYLE,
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

  // Render first frame before captureStream so the video track has immediate pixel data
  renderTomatoFrame(ctx, image, width, height, 0, seed, style)

  const videoStream = canvas.captureStream(30)
  let audioCleanup = () => {}
  let hasAudioTrack = false

  const stopAllTracks = () => {
    videoStream.getTracks().forEach((track) => {
      try {
        track.stop()
      } catch {
        // ignore already stopped tracks
      }
    })
  }

  try {
    if (includeAudio) {
      const audio = await createBooAudioTrack(LOOP_DURATION_MS)
      audioCleanup = audio.cleanup
      if (audio.track) {
        videoStream.addTrack(audio.track)
        hasAudioTrack = true
      }
    }

    // Important: never request an opus audio codec when recording a video-only stream,
    // as Chromium's MediaRecorder can stall on stop() waiting for an absent audio track.
    const mimeCandidates = hasAudioTrack
      ? [
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm',
        ]
      : [
          'video/webm;codecs=vp9',
          'video/webm;codecs=vp8',
          'video/webm',
        ]

    const mimeType =
      mimeCandidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? ''

    const recorder = new MediaRecorder(
      videoStream,
      mimeType ? { mimeType, videoBitsPerSecond: 2_500_000 } : undefined,
    )

    const chunks: BlobPart[] = []

    return await new Promise<Blob>((resolve, reject) => {
      let settled = false
      let stopping = false
      let rafId = 0
      let durationTimerId: number | null = null
      let trackNudgeTimerId: number | null = null
      let safetyTimeoutId: number | null = null

      const cleanup = () => {
        if (rafId) {
          cancelAnimationFrame(rafId)
          rafId = 0
        }
        if (durationTimerId !== null) {
          window.clearTimeout(durationTimerId)
          durationTimerId = null
        }
        if (trackNudgeTimerId !== null) {
          window.clearTimeout(trackNudgeTimerId)
          trackNudgeTimerId = null
        }
        if (safetyTimeoutId !== null) {
          window.clearTimeout(safetyTimeoutId)
          safetyTimeoutId = null
        }
        recorder.ondataavailable = null
        recorder.onstop = null
        recorder.onerror = null
        stopAllTracks()
        audioCleanup()
      }

      const settleResolve = (blob: Blob) => {
        if (settled) return
        settled = true
        cleanup()
        onProgress?.(1)
        resolve(blob)
      }

      const settleReject = (err: Error) => {
        if (settled) return
        settled = true
        cleanup()
        reject(err)
      }

      const finishRecording = () => {
        if (stopping || settled) return
        stopping = true

        if (rafId) {
          cancelAnimationFrame(rafId)
          rafId = 0
        }
        if (durationTimerId !== null) {
          window.clearTimeout(durationTimerId)
          durationTimerId = null
        }

        // Push one final frame so the encoder flushes cleanly
        renderTomatoFrame(ctx, image, width, height, LOOP_DURATION_MS, seed, style)
        onProgress?.(0.99)

        try {
          if (recorder.state === 'recording') {
            try {
              recorder.requestData()
            } catch {
              // some implementations reject requestData right before stop
            }
            recorder.stop()
          } else if (recorder.state === 'inactive') {
            if (chunks.length > 0) {
              settleResolve(new Blob(chunks, { type: mimeType || 'video/webm' }))
            } else {
              settleReject(new Error('Nenhum dado de vídeo foi capturado.'))
            }
            return
          }
        } catch {
          settleReject(new Error('Não foi possível finalizar a gravação do vídeo.'))
          return
        }

        // Nudge EOF on tracks if onstop hasn't fired quickly
        trackNudgeTimerId = window.setTimeout(() => {
          if (!settled) {
            stopAllTracks()
          }
        }, 250)

        // Hard safety timeout so the UI never hangs indefinitely at 98%/99%
        safetyTimeoutId = window.setTimeout(() => {
          if (settled) return
          if (chunks.length > 0) {
            settleResolve(new Blob(chunks, { type: mimeType || 'video/webm' }))
          } else {
            settleReject(
              new Error(
                'A gravação do vídeo demorou mais do que o esperado. Tente novamente.',
              ),
            )
          }
        }, 3500)
      }

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data)
        }
      }

      recorder.onerror = () => {
        settleReject(new Error('Falha ao gravar o vídeo WebM.'))
      }

      recorder.onstop = () => {
        if (chunks.length === 0) {
          settleReject(
            new Error('Não foi possível capturar os quadros do vídeo WebM.'),
          )
          return
        }
        settleResolve(new Blob(chunks, { type: mimeType || 'video/webm' }))
      }

      try {
        // 250ms timeslice ensures periodic dataavailable flushes without excessive overhead
        recorder.start(250)
      } catch {
        settleReject(new Error('Não foi possível iniciar a gravação de vídeo WebM.'))
        return
      }

      const startTime = performance.now()

      // Deterministic wall-clock stop guard (works even if rAF is throttled in background tabs)
      durationTimerId = window.setTimeout(() => {
        finishRecording()
      }, LOOP_DURATION_MS + 60)

      const tick = (now: number) => {
        if (stopping || settled) return
        const elapsed = now - startTime
        renderTomatoFrame(ctx, image, width, height, elapsed, seed, style)
        onProgress?.(Math.min(0.98, elapsed / LOOP_DURATION_MS))

        if (elapsed < LOOP_DURATION_MS) {
          rafId = requestAnimationFrame(tick)
        } else {
          finishRecording()
        }
      }

      rafId = requestAnimationFrame(tick)
    })
  } catch (err) {
    stopAllTracks()
    audioCleanup()
    throw err
  }
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
