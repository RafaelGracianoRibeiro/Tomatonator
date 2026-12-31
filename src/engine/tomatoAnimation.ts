export const LOOP_DURATION_MS = 3800

interface SplatLobe {
  angle: number
  radiusFactor: number
  ctrlOffset: number
}

interface Droplet {
  angle: number
  distFactor: number
  radius: number
}

interface SeedSpec {
  angle: number
  distFactor: number
  rotation: number
}

interface DripSpec {
  offsetXFactor: number
  width: number
  maxLength: number
  speed: number
  delayMs: number
}

interface TomatoEvent {
  id: number
  launchMs: number
  flightMs: number
  impactMs: number
  startX: number // normalized 0..1 (can be outside)
  startY: number
  targetX: number // normalized 0..1
  targetY: number
  baseRadiusFactor: number // relative to min(w, h)
  spinSpeed: number
  initialAngle: number
  lobes: SplatLobe[]
  droplets: Droplet[]
  seeds: SeedSpec[]
  drips: DripSpec[]
  calyxAngle: number
}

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

const cachedSequences = new Map<number, TomatoEvent[]>()

function getTomatoSequence(seed: number): TomatoEvent[] {
  const existing = cachedSequences.get(seed)
  if (existing) return existing

  const rand = createPrng(seed)
  const events: TomatoEvent[] = LAUNCH_TIMES_MS.map((launchMs, index) => {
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

function drawCalyx(ctx: CanvasRenderingContext2D, radius: number, angle: number) {
  ctx.save()
  ctx.rotate(angle)
  ctx.fillStyle = '#15803d'
  ctx.strokeStyle = '#14532d'
  ctx.lineWidth = Math.max(1, radius * 0.05)
  ctx.beginPath()
  const leaves = 5
  for (let i = 0; i < leaves * 2; i++) {
    const r = i % 2 === 0 ? radius * 0.52 : radius * 0.16
    const a = (i / (leaves * 2)) * Math.PI * 2
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

function drawFlyingTomato(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)

  // Subtle drop shadow in air
  ctx.beginPath()
  ctx.ellipse(radius * 0.08, radius * 0.14, radius * 1.02, radius * 0.92, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)'
  ctx.fill()

  // Main tomato body (slightly oblate)
  ctx.beginPath()
  ctx.ellipse(0, 0, radius * 1.04, radius * 0.94, 0, 0, Math.PI * 2)
  ctx.fillStyle = '#dc2626'
  ctx.fill()

  // Shading rim on bottom-right
  ctx.beginPath()
  ctx.ellipse(0, 0, radius * 1.04, radius * 0.94, 0, 0, Math.PI * 2)
  ctx.strokeStyle = '#991b1b'
  ctx.lineWidth = Math.max(1.5, radius * 0.08)
  ctx.stroke()

  // Crisp glossy highlight
  ctx.beginPath()
  ctx.ellipse(
    -radius * 0.34,
    -radius * 0.28,
    radius * 0.28,
    radius * 0.14,
    -Math.PI / 5,
    0,
    Math.PI * 2,
  )
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)'
  ctx.fill()

  // Green stem/calyx near top
  ctx.translate(0, -radius * 0.52)
  drawCalyx(ctx, radius * 0.85, 0.2)

  ctx.restore()
}

function drawSplat(
  ctx: CanvasRenderingContext2D,
  event: TomatoEvent,
  x: number,
  y: number,
  baseRadius: number,
  sinceImpactMs: number,
  fadeAlpha: number,
) {
  // Elastic burst on first 130ms
  const burstProgress = Math.min(1, sinceImpactMs / 130)
  const easeOutBack =
    burstProgress < 1
      ? 1 + 0.18 * Math.sin(burstProgress * Math.PI) * (1 - burstProgress * 0.4)
      : 1
  const scale = (0.55 + 0.45 * Math.min(1, sinceImpactMs / 75)) * easeOutBack
  const splatRadius = baseRadius * 1.38 * scale

  ctx.save()
  ctx.globalAlpha = fadeAlpha
  ctx.translate(x, y)

  // 1. Gravity drips behind main splat center
  for (const drip of event.drips) {
    const dripTime = Math.max(0, sinceImpactMs - drip.delayMs)
    if (dripTime <= 0) continue

    const dripProgress = Math.min(1, (dripTime / 1800) * drip.speed)
    const length = splatRadius * drip.maxLength * (1 - Math.pow(1 - dripProgress, 2))
    const dx = drip.offsetXFactor * splatRadius * 0.72
    const startY = splatRadius * 0.3
    const tipY = startY + length
    const w = Math.max(2.5, splatRadius * drip.width)

    ctx.fillStyle = '#b91c1c'
    ctx.beginPath()
    ctx.moveTo(dx - w * 0.55, startY)
    ctx.lineTo(dx + w * 0.55, startY)
    ctx.lineTo(dx + w * 0.38, tipY - w * 0.6)
    ctx.arc(dx, tipY, w * 0.62, 0, Math.PI, false)
    ctx.lineTo(dx - w * 0.38, tipY - w * 0.6)
    ctx.closePath()
    ctx.fill()

    // Tiny wet specular dot on drip tip
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)'
    ctx.beginPath()
    ctx.arc(dx - w * 0.18, tipY + w * 0.05, Math.max(1, w * 0.16), 0, Math.PI * 2)
    ctx.fill()
  }

  // 2. Radiating droplets (shoot outward rapidly on impact)
  const splashProgress = Math.min(1, sinceImpactMs / 160)
  const splashEase = 1 - Math.pow(1 - splashProgress, 3)
  ctx.fillStyle = '#dc2626'
  for (const drop of event.droplets) {
    const dist = splatRadius * drop.distFactor * splashEase
    const dx = Math.cos(drop.angle) * dist
    const dy = Math.sin(drop.angle) * dist
    const r = Math.max(1.5, splatRadius * drop.radius * (0.6 + 0.4 * splashEase))

    ctx.save()
    ctx.translate(dx, dy)
    ctx.rotate(drop.angle)
    ctx.beginPath()
    ctx.ellipse(0, 0, r * 1.25, r * 0.8, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // 3. Main organic splat polygon
  ctx.beginPath()
  const lobes = event.lobes
  const pts = lobes.map((l) => ({
    x: Math.cos(l.angle) * splatRadius * l.radiusFactor,
    y: Math.sin(l.angle) * splatRadius * l.radiusFactor,
  }))
  const last = pts[pts.length - 1]
  ctx.moveTo((last.x + pts[0].x) / 2, (last.y + pts[0].y) / 2)
  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i]
    const next = pts[(i + 1) % pts.length]
    const midX = (curr.x + next.x) / 2
    const midY = (curr.y + next.y) / 2
    ctx.quadraticCurveTo(curr.x, curr.y, midX, midY)
  }
  ctx.closePath()
  ctx.fillStyle = '#dc2626'
  ctx.fill()

  // Darker pulp core
  ctx.beginPath()
  ctx.arc(0, 0, splatRadius * 0.56, 0, Math.PI * 2)
  ctx.fillStyle = '#b91c1c'
  ctx.fill()

  // Pulp sheen
  ctx.beginPath()
  ctx.ellipse(
    -splatRadius * 0.2,
    -splatRadius * 0.22,
    splatRadius * 0.22,
    splatRadius * 0.1,
    -0.5,
    0,
    Math.PI * 2,
  )
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)'
  ctx.fill()

  // 4. Tomato seeds
  ctx.fillStyle = '#fef08a'
  for (const s of event.seeds) {
    const sx = Math.cos(s.angle) * splatRadius * s.distFactor
    const sy = Math.sin(s.angle) * splatRadius * s.distFactor
    ctx.save()
    ctx.translate(sx, sy)
    ctx.rotate(s.rotation)
    ctx.beginPath()
    ctx.ellipse(0, 0, Math.max(1.8, splatRadius * 0.085), Math.max(1, splatRadius * 0.045), 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // 5. Crushed green calyx stuck in the splat
  ctx.save()
  ctx.translate(splatRadius * 0.14, -splatRadius * 0.12)
  drawCalyx(ctx, splatRadius * 0.42, event.calyxAngle)
  ctx.restore()

  // 6. Brief impact shock ring (first 140ms)
  if (sinceImpactMs < 140) {
    const ringT = sinceImpactMs / 140
    ctx.beginPath()
    ctx.arc(0, 0, splatRadius * (0.9 + ringT * 0.9), 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(220, 38, 38, ${(1 - ringT) * 0.45})`
    ctx.lineWidth = Math.max(1.5, splatRadius * 0.07 * (1 - ringT))
    ctx.stroke()
  }

  ctx.restore()
}

export function renderTomatoFrame(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
  elapsedMs: number,
  seed = 42,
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
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = '#09090b'
  ctx.fillRect(0, 0, width, height)

  // Draw base user photo (slightly overscanned during micro-shake so edges never show)
  ctx.drawImage(image, shakeX - 2, shakeY - 2, width + 4, height + 4)

  // 1. Draw all landed splats first (oldest to newest)
  for (const ev of events) {
    if (loopTime >= ev.impactMs) {
      const tx = ev.targetX * width + shakeX
      const ty = ev.targetY * height + shakeY
      const radius = ev.baseRadiusFactor * minDim
      drawSplat(ctx, ev, tx, ty, radius, loopTime - ev.impactMs, fadeAlpha)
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

      drawFlyingTomato(ctx, x, y, radius, angle)
    }
  }

  ctx.restore()
}
