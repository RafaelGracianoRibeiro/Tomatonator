import {
  DEFAULT_TOMATO_STYLE,
  drawStyledFlyingTomato,
  drawStyledSplat,
  type DripSpec,
  type Droplet,
  type SeedSpec,
  type SplatLobe,
  type TomatoArtStyleId,
  type TomatoRenderEvent,
} from './tomatoStyles'

export const LOOP_DURATION_MS = 3800

function createPrng(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function computeCanvasDimensions(
  naturalWidth: number,
  naturalHeight: number,
  maxDimension = 720,
): { width: number; height: number } {
  if (!naturalWidth || !naturalHeight) {
    return { width: 640, height: 640 }
  }
  const scale = Math.min(1, maxDimension / Math.max(naturalWidth, naturalHeight))
  // Keep even dimensions for video encoders
  const width = Math.max(2, Math.round((naturalWidth * scale) / 2) * 2)
  const height = Math.max(2, Math.round((naturalHeight * scale) / 2) * 2)
  return { width, height }
}

const PRESET_TARGETS: ReadonlyArray<[number, number]> = [
  [0.52, 0.44],
  [0.34, 0.36],
  [0.67, 0.56],
  [0.42, 0.62],
  [0.62, 0.33],
]

const LAUNCH_TIMES_MS = [80, 560, 1080, 1620, 2140]

const cachedSequences = new Map<number, TomatoRenderEvent[]>()

function getTomatoSequence(seed: number): TomatoRenderEvent[] {
  const existing = cachedSequences.get(seed)
  if (existing) return existing

  const rand = createPrng(seed)
  const events: TomatoRenderEvent[] = LAUNCH_TIMES_MS.map((launchMs, index) => {
    const [baseTx, baseTy] = PRESET_TARGETS[index % PRESET_TARGETS.length]
    const targetX = Math.min(0.8, Math.max(0.2, baseTx + (rand() - 0.5) * 0.1))
    const targetY = Math.min(0.76, Math.max(0.22, baseTy + (rand() - 0.5) * 0.1))

    const fromLeft = index % 2 === 0
    const startX = fromLeft ? -0.14 + rand() * 0.25 : 0.89 + rand() * 0.25
    const startY = 1.12 + rand() * 0.14
    const flightMs = 320 + Math.round(rand() * 70)

    const lobeCount = 11
    const lobes: SplatLobe[] = Array.from({ length: lobeCount }, (_, i) => ({
      angle: (i / lobeCount) * Math.PI * 2 + (rand() - 0.5) * 0.18,
      radiusFactor: 0.72 + rand() * 0.65,
      ctrlOffset: (rand() - 0.5) * 0.35,
    }))

    const dropletCount = 10 + Math.floor(rand() * 6)
    const droplets: Droplet[] = Array.from({ length: dropletCount }, () => ({
      angle: rand() * Math.PI * 2,
      distFactor: 1.15 + rand() * 1.15,
      radius: 0.08 + rand() * 0.16,
    }))

    const seedCount = 5 + Math.floor(rand() * 4)
    const seeds: SeedSpec[] = Array.from({ length: seedCount }, () => ({
      angle: rand() * Math.PI * 2,
      distFactor: 0.2 + rand() * 0.6,
      rotation: rand() * Math.PI * 2,
    }))

    const dripCount = 3 + Math.floor(rand() * 2)
    const drips: DripSpec[] = Array.from({ length: dripCount }, (_, d) => ({
      offsetXFactor: -0.55 + (d / Math.max(1, dripCount - 1)) * 1.1 + (rand() - 0.5) * 0.15,
      width: 0.1 + rand() * 0.08,
      maxLength: 1.2 + rand() * 1.6,
      speed: 0.65 + rand() * 0.55,
      delayMs: 90 + rand() * 220,
    }))

    return {
      id: index,
      launchMs,
      flightMs,
      impactMs: launchMs + flightMs,
      startX,
      startY,
      targetX,
      targetY,
      baseRadiusFactor: 0.082 + rand() * 0.022,
      spinSpeed: (fromLeft ? 1 : -1) * (5 + rand() * 4),
      initialAngle: rand() * Math.PI * 2,
      lobes,
      droplets,
      seeds,
      drips,
      calyxAngle: rand() * Math.PI * 2,
    }
  })

  if (cachedSequences.size > 16) {
    cachedSequences.clear()
  }
  cachedSequences.set(seed, events)
  return events
}

export function renderTomatoFrame(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | HTMLCanvasElement,
  width: number,
  height: number,
  elapsedMs: number,
  seed = 42,
  style: TomatoArtStyleId = DEFAULT_TOMATO_STYLE,
): void {
  const loopTime = ((elapsedMs % LOOP_DURATION_MS) + LOOP_DURATION_MS) % LOOP_DURATION_MS
  const events = getTomatoSequence(seed)
  const minDim = Math.min(width, height)

  // Subtle camera shake on any recent impact
  let shakeX = 0
  let shakeY = 0
  for (const ev of events) {
    const dt = loopTime - ev.impactMs
    if (dt >= 0 && dt < 95) {
      const intensity = (1 - dt / 95) * Math.min(5, minDim * 0.008)
      shakeX += Math.sin(dt * 0.7 + ev.id) * intensity
      shakeY += Math.cos(dt * 0.9 + ev.id * 2) * intensity
    }
  }

  // Smooth fade-out at end of loop so loop restarts cleanly
  const fadeStartMs = LOOP_DURATION_MS - 460
  const fadeAlpha =
    loopTime > fadeStartMs
      ? Math.max(0, 1 - (loopTime - fadeStartMs) / 460)
      : 1

  ctx.save()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.clearRect(0, 0, width, height)

  // Draw base user photo edge-to-edge with dynamic overscan so micro-shake never reveals dark borders
  const overscan = Math.ceil(Math.max(Math.abs(shakeX), Math.abs(shakeY))) + 2
  ctx.drawImage(
    image,
    shakeX - overscan,
    shakeY - overscan,
    width + overscan * 2,
    height + overscan * 2,
  )

  // 1. Draw all landed splats first (oldest to newest)
  for (const ev of events) {
    if (loopTime >= ev.impactMs) {
      const tx = ev.targetX * width + shakeX
      const ty = ev.targetY * height + shakeY
      const radius = ev.baseRadiusFactor * minDim
      drawStyledSplat(
        ctx,
        style,
        ev,
        tx,
        ty,
        radius,
        loopTime - ev.impactMs,
        fadeAlpha,
      )
    }
  }

  // 2. Draw all currently flying tomatoes on top
  for (const ev of events) {
    if (loopTime >= ev.launchMs && loopTime < ev.impactMs) {
      const t = (loopTime - ev.launchMs) / ev.flightMs
      const sx = ev.startX * width
      const sy = ev.startY * height
      const tx = ev.targetX * width
      const ty = ev.targetY * height

      // Parabolic arc peaking upward
      const arcHeight = height * 0.28
      const x = sx + (tx - sx) * t
      const y = sy + (ty - sy) * t - Math.sin(t * Math.PI) * arcHeight

      // Perspective shrink as tomato travels from camera toward photo
      const perspective = 1.8 - 0.85 * t
      const radius = ev.baseRadiusFactor * minDim * perspective
      const angle = ev.initialAngle + ev.spinSpeed * t

      drawStyledFlyingTomato(ctx, style, x, y, radius, angle)
    }
  }

  ctx.restore()
}
