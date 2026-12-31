import { GIFEncoder, applyPalette, quantize } from 'gifenc'
import {
  LOOP_DURATION_MS,
  computeCanvasDimensions,
  renderTomatoFrame,
} from './tomatoAnimation'
import { DEFAULT_TOMATO_STYLE, type TomatoArtStyleId } from './tomatoStyles'

export type ExportFormat = 'gif' | 'webm' | 'webp'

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
    return { track: null, cleanup: () => { } }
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
    1080,
  )

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  let ctx: CanvasRenderingContext2D | null = null
  try {
    ctx = canvas.getContext('2d', { alpha: false, colorSpace: 'srgb' })
  } catch {
    ctx = null
  }
  if (!ctx) {
    ctx = canvas.getContext('2d', { alpha: false }) ?? canvas.getContext('2d')
  }
  if (!ctx) {
    throw new Error('Não foi possível inicializar o canvas para gravar o vídeo.')
  }

  // Render first frame before captureStream so the video track has immediate pixel data
  renderTomatoFrame(ctx, image, width, height, 0, seed, style)

  const videoStream = canvas.captureStream(30)
  let audioCleanup = () => { }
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
      ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
      : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']

    const mimeType =
      mimeCandidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? ''

    // Scale bitrate (6–10 Mbps) with frame area to preserve original brightness & color fidelity
    const pixelRatio = (width * height) / (720 * 720)
    const videoBitsPerSecond = Math.round(
      Math.min(10_000_000, Math.max(6_000_000, pixelRatio * 7_500_000)),
    )

    let recorder: MediaRecorder
    try {
      recorder = new MediaRecorder(
        videoStream,
        mimeType
          ? { mimeType, videoBitsPerSecond }
          : { videoBitsPerSecond },
      )
    } catch {
      recorder = new MediaRecorder(
        videoStream,
        mimeType ? { mimeType } : undefined,
      )
    }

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

// ---------------------------------------------------------------------------
// WhatsApp Sticker (512x512 Animated WebP with static WebP fallback)
// ---------------------------------------------------------------------------

const STICKER_SIZE = 512
const WHATSAPP_ANIMATED_MAX_BYTES = 500 * 1024
const WHATSAPP_STATIC_MAX_BYTES = 100 * 1024

function readFourCC(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(
    bytes[offset],
    bytes[offset + 1],
    bytes[offset + 2],
    bytes[offset + 3],
  )
}

function writeFourCC(target: Uint8Array, offset: number, fourCC: string): void {
  for (let i = 0; i < 4; i++) {
    target[offset + i] = fourCC.charCodeAt(i)
  }
}

function writeUint16LE(target: Uint8Array, offset: number, value: number): void {
  target[offset] = value & 0xff
  target[offset + 1] = (value >>> 8) & 0xff
}

function writeUint24LE(target: Uint8Array, offset: number, value: number): void {
  target[offset] = value & 0xff
  target[offset + 1] = (value >>> 8) & 0xff
  target[offset + 2] = (value >>> 16) & 0xff
}

function writeUint32LE(target: Uint8Array, offset: number, value: number): void {
  target[offset] = value & 0xff
  target[offset + 1] = (value >>> 8) & 0xff
  target[offset + 2] = (value >>> 16) & 0xff
  target[offset + 3] = (value >>> 24) & 0xff
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 24)) >>>
    0
  )
}

interface ExtractedWebpFrame {
  payload: Uint8Array
  hasAlpha: boolean
}

function extractWebpFrameChunks(bytes: Uint8Array): ExtractedWebpFrame | null {
  if (bytes.length < 12) return null
  if (readFourCC(bytes, 0) !== 'RIFF' || readFourCC(bytes, 8) !== 'WEBP') {
    return null
  }

  const keptChunks: Uint8Array[] = []
  let hasAlpha = false
  let hasImageData = false
  let offset = 12

  while (offset + 8 <= bytes.length) {
    const fourCC = readFourCC(bytes, offset)
    const chunkSize = readUint32LE(bytes, offset + 4)
    const paddedSize = chunkSize + (chunkSize % 2)
    const chunkEnd = offset + 8 + paddedSize
    if (chunkEnd > bytes.length) break

    if (fourCC === 'ALPH') {
      hasAlpha = true
      keptChunks.push(bytes.subarray(offset, chunkEnd))
    } else if (fourCC === 'VP8 ' || fourCC === 'VP8L') {
      if (fourCC === 'VP8L') hasAlpha = true
      hasImageData = true
      keptChunks.push(bytes.subarray(offset, chunkEnd))
    }

    offset = chunkEnd
  }

  if (!hasImageData) return null

  const totalLen = keptChunks.reduce((sum, c) => sum + c.length, 0)
  const payload = new Uint8Array(totalLen)
  let pos = 0
  for (const chunk of keptChunks) {
    payload.set(chunk, pos)
    pos += chunk.length
  }

  return { payload, hasAlpha }
}

function muxAnimatedWebp(
  frames: ExtractedWebpFrame[],
  width: number,
  height: number,
  frameDelayMs: number,
): Uint8Array {
  const hasAlpha = frames.some((f) => f.hasAlpha)

  // RIFF header (12) + VP8X (18) + ANIM (14) + ANMF chunks (8 + 16 + payload)
  const anmfTotalBytes = frames.reduce(
    (sum, f) => sum + 8 + 16 + f.payload.length + (f.payload.length % 2),
    0,
  )
  const fileSize = 12 + 18 + 14 + anmfTotalBytes
  const out = new Uint8Array(fileSize)

  // RIFF container header
  writeFourCC(out, 0, 'RIFF')
  writeUint32LE(out, 4, fileSize - 8)
  writeFourCC(out, 8, 'WEBP')

  // VP8X extended header chunk
  let pos = 12
  writeFourCC(out, pos, 'VP8X')
  writeUint32LE(out, pos + 4, 10)
  out[pos + 8] = 0x02 | (hasAlpha ? 0x10 : 0x00) // Animation + optional Alpha
  out[pos + 9] = 0
  out[pos + 10] = 0
  out[pos + 11] = 0
  writeUint24LE(out, pos + 12, width - 1)
  writeUint24LE(out, pos + 15, height - 1)
  pos += 18

  // ANIM global animation chunk (transparent bg, infinite loop)
  writeFourCC(out, pos, 'ANIM')
  writeUint32LE(out, pos + 4, 6)
  out[pos + 8] = 0
  out[pos + 9] = 0
  out[pos + 10] = 0
  out[pos + 11] = 0
  writeUint16LE(out, pos + 12, 0) // loop count 0 = infinite
  pos += 14

  // ANMF frame chunks
  for (const frame of frames) {
    const anmfPayloadSize = 16 + frame.payload.length
    writeFourCC(out, pos, 'ANMF')
    writeUint32LE(out, pos + 4, anmfPayloadSize)
    writeUint24LE(out, pos + 8, 0) // Frame X / 2
    writeUint24LE(out, pos + 11, 0) // Frame Y / 2
    writeUint24LE(out, pos + 14, width - 1)
    writeUint24LE(out, pos + 17, height - 1)
    writeUint24LE(out, pos + 20, frameDelayMs)
    out[pos + 23] = 0x02 // blending=1 (do not blend), disposal=0
    out.set(frame.payload, pos + 24)
    pos += 8 + anmfPayloadSize + (anmfPayloadSize % 2)
  }

  return out
}

function canvasToWebpBlob(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (blob && blob.type === 'image/webp') {
          resolve(blob)
        } else {
          resolve(null)
        }
      },
      'image/webp',
      quality,
    )
  })
}

const STICKER_CORNER_RADIUS = 40

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

export async function exportStickerWebp(
  image: HTMLImageElement,
  seed: number,
  style: TomatoArtStyleId = DEFAULT_TOMATO_STYLE,
  onProgress?: (progress: number) => void,
): Promise<Blob> {
  const natW = image.naturalWidth || STICKER_SIZE
  const natH = image.naturalHeight || STICKER_SIZE

  // Centered square cover crop — fills 512x512 completely with zero letterbox bars
  const sourceSide = Math.min(natW, natH)
  const sourceX = Math.round((natW - sourceSide) / 2)
  const sourceY = Math.round((natH - sourceSide) / 2)

  const croppedPhotoCanvas = document.createElement('canvas')
  croppedPhotoCanvas.width = STICKER_SIZE
  croppedPhotoCanvas.height = STICKER_SIZE
  const croppedPhotoCtx = croppedPhotoCanvas.getContext('2d')

  const workCanvas = document.createElement('canvas')
  workCanvas.width = STICKER_SIZE
  workCanvas.height = STICKER_SIZE
  const workCtx = workCanvas.getContext('2d')

  const stickerCanvas = document.createElement('canvas')
  stickerCanvas.width = STICKER_SIZE
  stickerCanvas.height = STICKER_SIZE
  const stickerCtx = stickerCanvas.getContext('2d')

  if (!croppedPhotoCtx || !workCtx || !stickerCtx) {
    throw new Error(
      'Não foi possível inicializar o canvas para gerar a figurinha WebP.',
    )
  }

  croppedPhotoCtx.imageSmoothingEnabled = true
  croppedPhotoCtx.clearRect(0, 0, STICKER_SIZE, STICKER_SIZE)
  croppedPhotoCtx.drawImage(
    image,
    sourceX,
    sourceY,
    sourceSide,
    sourceSide,
    0,
    0,
    STICKER_SIZE,
    STICKER_SIZE,
  )

  const drawFrameAt = (elapsedMs: number) => {
    renderTomatoFrame(
      workCtx,
      croppedPhotoCanvas,
      STICKER_SIZE,
      STICKER_SIZE,
      elapsedMs,
      seed,
      style,
    )

    // Clean transparent 512x512 canvas with subtle rounded sticker corners
    stickerCtx.clearRect(0, 0, STICKER_SIZE, STICKER_SIZE)
    stickerCtx.save()
    traceRoundedRect(
      stickerCtx,
      0,
      0,
      STICKER_SIZE,
      STICKER_SIZE,
      STICKER_CORNER_RADIUS,
    )
    stickerCtx.clip()
    stickerCtx.imageSmoothingEnabled = style !== 'pixel'
    stickerCtx.drawImage(workCanvas, 0, 0, STICKER_SIZE, STICKER_SIZE)
    stickerCtx.restore()
  }

  // Probe WebP support in the current browser
  drawFrameAt(2650)
  const probeBlob = await canvasToWebpBlob(stickerCanvas, 0.8)
  if (!probeBlob) {
    throw new Error(
      'Seu navegador não suporta exportação de figurinhas no formato WebP.',
    )
  }

  // 1. Try animated WebP (512x512, <= 500 KB WhatsApp animated sticker limit)
  const fps = 8
  const frameDelayMs = Math.round(1000 / fps)
  const totalFrames = Math.ceil(LOOP_DURATION_MS / frameDelayMs)
  const qualitySteps = [0.65, 0.45, 0.3]

  for (let pass = 0; pass < qualitySteps.length; pass++) {
    const quality = qualitySteps[pass]
    const extractedFrames: ExtractedWebpFrame[] = []
    let canMux = true

    for (let f = 0; f < totalFrames; f++) {
      drawFrameAt(f * frameDelayMs)
      const frameBlob = await canvasToWebpBlob(stickerCanvas, quality)
      if (!frameBlob) {
        canMux = false
        break
      }
      const bytes = new Uint8Array(await frameBlob.arrayBuffer())
      const extracted = extractWebpFrameChunks(bytes)
      if (!extracted) {
        canMux = false
        break
      }
      extractedFrames.push(extracted)

      if (onProgress) {
        const passWeight = pass === 0 ? 0.85 : 0.1
        const passBase = pass === 0 ? 0 : 0.85 + (pass - 1) * 0.05
        onProgress(
          Math.min(0.96, passBase + ((f + 1) / totalFrames) * passWeight),
        )
      }

      if (f % 4 === 0) {
        await new Promise((resolve) => setTimeout(resolve, 0))
      }
    }

    if (!canMux) break

    const muxed = muxAnimatedWebp(
      extractedFrames,
      STICKER_SIZE,
      STICKER_SIZE,
      frameDelayMs,
    )
    if (muxed.byteLength <= WHATSAPP_ANIMATED_MAX_BYTES) {
      onProgress?.(1)
      return new Blob([muxed.slice().buffer], { type: 'image/webp' })
    }
  }

  // 2. Clean fallback to static 512x512 WebP (peak splat frame, <= 100 KB target)
  drawFrameAt(2650)
  const staticQualities = [0.86, 0.72, 0.56, 0.42, 0.28]
  let bestBlob: Blob = probeBlob

  for (const q of staticQualities) {
    const candidate = await canvasToWebpBlob(stickerCanvas, q)
    if (!candidate) continue
    bestBlob = candidate
    if (candidate.size <= WHATSAPP_STATIC_MAX_BYTES) {
      break
    }
  }

  onProgress?.(1)
  return bestBlob
}
