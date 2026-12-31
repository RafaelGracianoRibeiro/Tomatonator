export type TomatoArtStyleId = 'realistic' | 'cartoon' | 'pixel' | 'comic'

export const DEFAULT_TOMATO_STYLE: TomatoArtStyleId = 'realistic'

export const TOMATO_STYLE_STORAGE_KEY = 'tomatomate-art-style'

export interface TomatoStyleOption {
  id: TomatoArtStyleId
  label: string
  shortLabel: string
  description: string
}

export const TOMATO_STYLES: ReadonlyArray<TomatoStyleOption> = [
  {
    id: 'realistic',
    label: 'Realista',
    shortLabel: 'Realista',
    description: 'Casca com brilho natural, polpa translúcida e sementes detalhadas.',
  },
  {
    id: 'cartoon',
    label: 'Cartoon',
    shortLabel: 'Cartoon',
    description: 'Contornos escuros marcantes, cores chapadas e highlights exagerados.',
  },
  {
    id: 'pixel',
    label: 'Pixel Art',
    shortLabel: 'Pixel',
    description: 'Visual retrô 8-bit/16-bit com bordas quadriculadas e paleta limitada.',
  },
  {
    id: 'comic',
    label: 'HQ / Comic',
    shortLabel: 'HQ / Comic',
    description: 'Traço de quadrinhos com halftone, hachuras e impacto estilizado.',
  },
]

export function isTomatoArtStyleId(value: unknown): value is TomatoArtStyleId {
  return (
    value === 'realistic' ||
    value === 'cartoon' ||
    value === 'pixel' ||
    value === 'comic'
  )
}

export interface SplatLobe {
  angle: number
  radiusFactor: number
  ctrlOffset: number
}

export interface Droplet {
  angle: number
  distFactor: number
  radius: number
}

export interface SeedSpec {
  angle: number
  distFactor: number
  rotation: number
}

export interface DripSpec {
  offsetXFactor: number
  width: number
  maxLength: number
  speed: number
  delayMs: number
}

export interface TomatoRenderEvent {
  id: number
  launchMs: number
  flightMs: number
  impactMs: number
  startX: number
  startY: number
  targetX: number
  targetY: number
  baseRadiusFactor: number
  spinSpeed: number
  initialAngle: number
  lobes: SplatLobe[]
  droplets: Droplet[]
  seeds: SeedSpec[]
  drips: DripSpec[]
  calyxAngle: number
}

// ---------------------------------------------------------------------------
// Shared geometry helpers
// ---------------------------------------------------------------------------

function traceOrganicSplatPath(
  ctx: CanvasRenderingContext2D,
  lobes: SplatLobe[],
  splatRadius: number,
  radiusScale = 1,
) {
  ctx.beginPath()
  const pts = lobes.map((l) => ({
    x: Math.cos(l.angle) * splatRadius * l.radiusFactor * radiusScale,
    y: Math.sin(l.angle) * splatRadius * l.radiusFactor * radiusScale,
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
}

function computeSplatTransform(baseRadius: number, sinceImpactMs: number) {
  const burstProgress = Math.min(1, sinceImpactMs / 130)
  const easeOutBack =
    burstProgress < 1
      ? 1 + 0.18 * Math.sin(burstProgress * Math.PI) * (1 - burstProgress * 0.4)
      : 1
  const scale = (0.55 + 0.45 * Math.min(1, sinceImpactMs / 75)) * easeOutBack
  return {
    splatRadius: baseRadius * 1.38 * scale,
    splashEase: 1 - Math.pow(1 - Math.min(1, sinceImpactMs / 160), 3),
  }
}

// ---------------------------------------------------------------------------
// 1. REALISTIC STYLE
// ---------------------------------------------------------------------------

function drawRealisticCalyx(
  ctx: CanvasRenderingContext2D,
  radius: number,
  angle: number,
) {
  ctx.save()
  ctx.rotate(angle)

  // Soft cast shadow on tomato skin
  ctx.save()
  ctx.translate(radius * 0.06, radius * 0.09)
  ctx.fillStyle = 'rgba(20, 8, 8, 0.34)'
  ctx.beginPath()
  const leaves = 5
  for (let i = 0; i < leaves * 2; i++) {
    const r = i % 2 === 0 ? radius * 0.54 : radius * 0.16
    const a = (i / (leaves * 2)) * Math.PI * 2
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  // Shaded serrated green leaves
  const grad = ctx.createRadialGradient(
    -radius * 0.12,
    -radius * 0.12,
    radius * 0.04,
    0,
    0,
    radius * 0.56,
  )
  grad.addColorStop(0, '#4ade80')
  grad.addColorStop(0.45, '#15803d')
  grad.addColorStop(1, '#14532d')

  ctx.fillStyle = grad
  ctx.strokeStyle = 'rgba(10, 46, 24, 0.7)'
  ctx.lineWidth = Math.max(0.8, radius * 0.035)
  ctx.beginPath()
  for (let i = 0; i < leaves * 2; i++) {
    const r = i % 2 === 0 ? radius * 0.54 : radius * 0.15
    const a = (i / (leaves * 2)) * Math.PI * 2
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Center woody stem nub
  ctx.beginPath()
  ctx.arc(0, 0, Math.max(1.2, radius * 0.11), 0, Math.PI * 2)
  ctx.fillStyle = '#3f6212'
  ctx.fill()
  ctx.beginPath()
  ctx.arc(-radius * 0.03, -radius * 0.03, Math.max(0.7, radius * 0.045), 0, Math.PI * 2)
  ctx.fillStyle = '#a3e635'
  ctx.fill()

  ctx.restore()
}

function drawRealisticFlyingTomato(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)

  const rx = radius * 1.06
  const ry = radius * 0.94

  // Soft depth shadow
  const shadowGrad = ctx.createRadialGradient(
    radius * 0.14,
    radius * 0.2,
    radius * 0.2,
    radius * 0.14,
    radius * 0.2,
    radius * 1.15,
  )
  shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.34)')
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = shadowGrad
  ctx.beginPath()
  ctx.ellipse(radius * 0.12, radius * 0.18, rx * 1.08, ry * 1.06, 0, 0, Math.PI * 2)
  ctx.fill()

  // Main photographic tomato body with multi-stop radial lighting
  ctx.save()
  ctx.beginPath()
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
  ctx.clip()

  const bodyGrad = ctx.createRadialGradient(
    -radius * 0.32,
    -radius * 0.34,
    radius * 0.06,
    radius * 0.06,
    radius * 0.08,
    radius * 1.28,
  )
  bodyGrad.addColorStop(0, '#ff7854')
  bodyGrad.addColorStop(0.22, '#ef2d2d')
  bodyGrad.addColorStop(0.55, '#c8161d')
  bodyGrad.addColorStop(0.84, '#880e16')
  bodyGrad.addColorStop(1, '#4c070b')

  ctx.fillStyle = bodyGrad
  ctx.fillRect(-rx * 1.1, -ry * 1.1, rx * 2.2, ry * 2.2)

  // Warm subsurface bounce rim on bottom-right
  const bounceGrad = ctx.createRadialGradient(
    radius * 0.52,
    radius * 0.54,
    radius * 0.05,
    radius * 0.52,
    radius * 0.54,
    radius * 0.65,
  )
  bounceGrad.addColorStop(0, 'rgba(255, 165, 130, 0.24)')
  bounceGrad.addColorStop(1, 'rgba(255, 165, 130, 0)')
  ctx.fillStyle = bounceGrad
  ctx.fillRect(-rx, -ry, rx * 2, ry * 2)

  // Natural stem dimple depression shadow near top
  const dimpleGrad = ctx.createRadialGradient(
    0,
    -radius * 0.54,
    radius * 0.04,
    0,
    -radius * 0.54,
    radius * 0.42,
  )
  dimpleGrad.addColorStop(0, 'rgba(69, 10, 10, 0.55)')
  dimpleGrad.addColorStop(1, 'rgba(69, 10, 10, 0)')
  ctx.fillStyle = dimpleGrad
  ctx.fillRect(-rx, -ry, rx * 2, ry * 2)

  // Broad soft studio sheen
  const sheenGrad = ctx.createRadialGradient(
    -radius * 0.36,
    -radius * 0.3,
    0,
    -radius * 0.36,
    -radius * 0.3,
    radius * 0.5,
  )
  sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0.42)')
  sheenGrad.addColorStop(0.5, 'rgba(255, 240, 235, 0.14)')
  sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = sheenGrad
  ctx.beginPath()
  ctx.ellipse(-radius * 0.36, -radius * 0.3, radius * 0.48, radius * 0.3, -0.55, 0, Math.PI * 2)
  ctx.fill()

  // Crisp glossy specular highlight
  ctx.beginPath()
  ctx.ellipse(
    -radius * 0.38,
    -radius * 0.32,
    radius * 0.24,
    radius * 0.1,
    -Math.PI / 5,
    0,
    Math.PI * 2,
  )
  ctx.fillStyle = 'rgba(255, 255, 255, 0.68)'
  ctx.fill()

  // Secondary micro catchlight
  ctx.beginPath()
  ctx.arc(-radius * 0.14, -radius * 0.46, Math.max(1, radius * 0.05), 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
  ctx.fill()

  ctx.restore()

  // Subtle rim definition
  ctx.beginPath()
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(69, 10, 10, 0.38)'
  ctx.lineWidth = Math.max(1, radius * 0.03)
  ctx.stroke()

  // Realistic green calyx
  ctx.translate(0, -radius * 0.52)
  drawRealisticCalyx(ctx, radius * 0.88, 0.2)

  ctx.restore()
}

function drawRealisticSplat(
  ctx: CanvasRenderingContext2D,
  event: TomatoRenderEvent,
  x: number,
  y: number,
  baseRadius: number,
  sinceImpactMs: number,
  fadeAlpha: number,
) {
  const { splatRadius, splashEase } = computeSplatTransform(baseRadius, sinceImpactMs)

  ctx.save()
  ctx.globalAlpha = fadeAlpha
  ctx.translate(x, y)

  // 1. Translucent outer juice halo stain
  traceOrganicSplatPath(ctx, event.lobes, splatRadius, 1.1)
  ctx.fillStyle = 'rgba(185, 28, 28, 0.28)'
  ctx.fill()

  // 2. Organic glossy gravity drips
  for (const drip of event.drips) {
    const dripTime = Math.max(0, sinceImpactMs - drip.delayMs)
    if (dripTime <= 0) continue

    const dripProgress = Math.min(1, (dripTime / 1800) * drip.speed)
    const length = splatRadius * drip.maxLength * (1 - Math.pow(1 - dripProgress, 2))
    const dx = drip.offsetXFactor * splatRadius * 0.72
    const startY = splatRadius * 0.28
    const tipY = startY + length
    const w = Math.max(2.5, splatRadius * drip.width)

    const dripGrad = ctx.createLinearGradient(dx - w * 0.6, startY, dx + w * 0.6, tipY)
    dripGrad.addColorStop(0, 'rgba(153, 27, 27, 0.88)')
    dripGrad.addColorStop(0.5, 'rgba(220, 38, 38, 0.82)')
    dripGrad.addColorStop(1, 'rgba(127, 29, 29, 0.94)')

    ctx.fillStyle = dripGrad
    ctx.beginPath()
    ctx.moveTo(dx - w * 0.55, startY)
    ctx.lineTo(dx + w * 0.55, startY)
    ctx.lineTo(dx + w * 0.34, tipY - w * 0.65)
    ctx.arc(dx, tipY, w * 0.64, 0, Math.PI, false)
    ctx.lineTo(dx - w * 0.34, tipY - w * 0.65)
    ctx.closePath()
    ctx.fill()

    // Wet specular highlight streak along drip
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)'
    ctx.beginPath()
    ctx.ellipse(
      dx - w * 0.16,
      tipY - w * 0.05,
      Math.max(1, w * 0.16),
      Math.max(1.5, w * 0.26),
      0,
      0,
      Math.PI * 2,
    )
    ctx.fill()
  }

  // 3. Radiating glossy juice droplets
  for (const drop of event.droplets) {
    const dist = splatRadius * drop.distFactor * splashEase
    const dx = Math.cos(drop.angle) * dist
    const dy = Math.sin(drop.angle) * dist
    const r = Math.max(1.6, splatRadius * drop.radius * (0.6 + 0.4 * splashEase))

    ctx.save()
    ctx.translate(dx, dy)
    ctx.rotate(drop.angle)

    const dropGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.2, r * 0.1, 0, 0, r * 1.3)
    dropGrad.addColorStop(0, 'rgba(248, 113, 113, 0.92)')
    dropGrad.addColorStop(0.55, 'rgba(220, 38, 38, 0.88)')
    dropGrad.addColorStop(1, 'rgba(127, 29, 29, 0.92)')
    ctx.fillStyle = dropGrad
    ctx.beginPath()
    ctx.ellipse(0, 0, r * 1.28, r * 0.8, 0, 0, Math.PI * 2)
    ctx.fill()

    // Tiny wet glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
    ctx.beginPath()
    ctx.arc(-r * 0.25, -r * 0.18, Math.max(0.8, r * 0.22), 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
  }

  // 4. Main organic pulp body with rich radial shading
  ctx.save()
  ctx.translate(splatRadius * 0.03, splatRadius * 0.05)
  traceOrganicSplatPath(ctx, event.lobes, splatRadius, 1)
  ctx.fillStyle = 'rgba(40, 6, 6, 0.24)'
  ctx.fill()
  ctx.restore()

  traceOrganicSplatPath(ctx, event.lobes, splatRadius, 1)
  const pulpGrad = ctx.createRadialGradient(
    -splatRadius * 0.2,
    -splatRadius * 0.2,
    splatRadius * 0.08,
    0,
    0,
    splatRadius * 1.25,
  )
  pulpGrad.addColorStop(0, 'rgba(239, 68, 68, 0.95)')
  pulpGrad.addColorStop(0.45, 'rgba(204, 24, 30, 0.92)')
  pulpGrad.addColorStop(0.85, 'rgba(153, 27, 27, 0.86)')
  pulpGrad.addColorStop(1, 'rgba(127, 29, 29, 0.78)')
  ctx.fillStyle = pulpGrad
  ctx.fill()

  // Translucent inner flesh / jelly pockets
  const coreGrad = ctx.createRadialGradient(
    -splatRadius * 0.08,
    -splatRadius * 0.08,
    splatRadius * 0.05,
    0,
    0,
    splatRadius * 0.62,
  )
  coreGrad.addColorStop(0, 'rgba(127, 29, 29, 0.7)')
  coreGrad.addColorStop(0.65, 'rgba(185, 28, 28, 0.45)')
  coreGrad.addColorStop(1, 'rgba(252, 165, 165, 0)')
  ctx.fillStyle = coreGrad
  ctx.beginPath()
  ctx.arc(0, 0, splatRadius * 0.62, 0, Math.PI * 2)
  ctx.fill()

  // Wet pulp specular highlights
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)'
  ctx.beginPath()
  ctx.ellipse(
    -splatRadius * 0.24,
    -splatRadius * 0.24,
    splatRadius * 0.24,
    splatRadius * 0.09,
    -0.5,
    0,
    Math.PI * 2,
  )
  ctx.fill()

  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)'
  ctx.beginPath()
  ctx.ellipse(
    splatRadius * 0.28,
    splatRadius * 0.2,
    splatRadius * 0.14,
    splatRadius * 0.055,
    0.45,
    0,
    Math.PI * 2,
  )
  ctx.fill()

  // 5. Realistic translucent gel + teardrop seeds
  for (const s of event.seeds) {
    const sx = Math.cos(s.angle) * splatRadius * s.distFactor
    const sy = Math.sin(s.angle) * splatRadius * s.distFactor
    const sw = Math.max(2, splatRadius * 0.095)
    const sh = Math.max(1.2, splatRadius * 0.052)

    ctx.save()
    ctx.translate(sx, sy)
    ctx.rotate(s.rotation)

    // Translucent gel pocket around seed
    ctx.fillStyle = 'rgba(254, 202, 202, 0.28)'
    ctx.beginPath()
    ctx.ellipse(0, 0, sw * 1.65, sh * 1.75, 0, 0, Math.PI * 2)
    ctx.fill()

    // Cream-yellow seed body
    ctx.fillStyle = '#fef3c7'
    ctx.beginPath()
    ctx.ellipse(0, 0, sw, sh, 0, 0, Math.PI * 2)
    ctx.fill()

    // Amber inner core
    ctx.fillStyle = '#d97706'
    ctx.beginPath()
    ctx.ellipse(sw * 0.12, 0, sw * 0.45, sh * 0.45, 0, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
  }

  // 6. Crushed realistic calyx
  ctx.save()
  ctx.translate(splatRadius * 0.14, -splatRadius * 0.12)
  drawRealisticCalyx(ctx, splatRadius * 0.44, event.calyxAngle)
  ctx.restore()

  // 7. Subtle wet mist shock ring
  if (sinceImpactMs < 140) {
    const ringT = sinceImpactMs / 140
    ctx.beginPath()
    ctx.arc(0, 0, splatRadius * (0.9 + ringT * 0.9), 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(220, 38, 38, ${(1 - ringT) * 0.4})`
    ctx.lineWidth = Math.max(1.5, splatRadius * 0.06 * (1 - ringT))
    ctx.stroke()
  }

  ctx.restore()
}

// ---------------------------------------------------------------------------
// 2. CARTOON STYLE
// ---------------------------------------------------------------------------

function drawCartoonCalyx(
  ctx: CanvasRenderingContext2D,
  radius: number,
  angle: number,
  inkWidth: number,
) {
  ctx.save()
  ctx.rotate(angle)
  ctx.fillStyle = '#22c55e'
  ctx.strokeStyle = '#18181b'
  ctx.lineWidth = inkWidth
  ctx.lineJoin = 'round'

  ctx.beginPath()
  const leaves = 5
  for (let i = 0; i < leaves * 2; i++) {
    const r = i % 2 === 0 ? radius * 0.56 : radius * 0.18
    const a = (i / (leaves * 2)) * Math.PI * 2
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Cute curved cartoon stem
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(radius * 0.1, -radius * 0.34, radius * 0.24, -radius * 0.42)
  ctx.strokeStyle = '#18181b'
  ctx.lineWidth = inkWidth * 1.35
  ctx.lineCap = 'round'
  ctx.stroke()
  ctx.strokeStyle = '#4ade80'
  ctx.lineWidth = inkWidth * 0.65
  ctx.stroke()

  ctx.restore()
}

function drawCartoonFlyingTomato(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)

  const rx = radius * 1.08
  const ry = radius * 0.94
  const ink = Math.max(2.2, radius * 0.11)

  // Flat cartoon drop shadow
  ctx.beginPath()
  ctx.ellipse(radius * 0.12, radius * 0.16, rx, ry, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)'
  ctx.fill()

  // Flat bright red fill + hard cel-shaded crescent inside
  ctx.save()
  ctx.beginPath()
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
  ctx.fillStyle = '#ff2a2a'
  ctx.fill()
  ctx.clip()

  // Hard cel shadow on bottom-right
  ctx.beginPath()
  ctx.ellipse(radius * 0.36, radius * 0.34, rx * 0.96, ry * 0.94, 0, 0, Math.PI * 2)
  ctx.fillStyle = '#d90429'
  ctx.fill()

  // Re-cut inner bright area to leave crisp cel crescent
  ctx.beginPath()
  ctx.ellipse(-radius * 0.14, -radius * 0.16, rx * 0.94, ry * 0.9, 0, 0, Math.PI * 2)
  ctx.fillStyle = '#ff2a2a'
  ctx.fill()
  ctx.restore()

  // Exaggerated white cartoon specular bean + dot
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.ellipse(
    -radius * 0.4,
    -radius * 0.26,
    radius * 0.28,
    radius * 0.14,
    -Math.PI / 4,
    0,
    Math.PI * 2,
  )
  ctx.fill()
  ctx.beginPath()
  ctx.arc(-radius * 0.12, -radius * 0.48, Math.max(1.5, radius * 0.085), 0, Math.PI * 2)
  ctx.fill()

  // Bold dark cartoon outline
  ctx.beginPath()
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
  ctx.strokeStyle = '#18181b'
  ctx.lineWidth = ink
  ctx.stroke()

  // Chunky cartoon calyx
  ctx.translate(0, -radius * 0.54)
  drawCartoonCalyx(ctx, radius * 0.88, 0.15, Math.max(1.8, ink * 0.78))

  ctx.restore()
}

function drawCartoonSplat(
  ctx: CanvasRenderingContext2D,
  event: TomatoRenderEvent,
  x: number,
  y: number,
  baseRadius: number,
  sinceImpactMs: number,
  fadeAlpha: number,
) {
  const { splatRadius, splashEase } = computeSplatTransform(baseRadius, sinceImpactMs)
  const ink = Math.max(2, splatRadius * 0.068)

  ctx.save()
  ctx.globalAlpha = fadeAlpha
  ctx.translate(x, y)

  // 1. Chunky outlined cartoon drips
  for (const drip of event.drips) {
    const dripTime = Math.max(0, sinceImpactMs - drip.delayMs)
    if (dripTime <= 0) continue

    const dripProgress = Math.min(1, (dripTime / 1700) * drip.speed)
    const length = splatRadius * drip.maxLength * (1 - Math.pow(1 - dripProgress, 2))
    const dx = drip.offsetXFactor * splatRadius * 0.72
    const startY = splatRadius * 0.25
    const tipY = startY + length
    const w = Math.max(3.5, splatRadius * drip.width * 1.15)

    ctx.fillStyle = '#ff2a2a'
    ctx.strokeStyle = '#18181b'
    ctx.lineWidth = ink * 0.85
    ctx.lineJoin = 'round'

    ctx.beginPath()
    ctx.moveTo(dx - w * 0.55, startY)
    ctx.lineTo(dx + w * 0.55, startY)
    ctx.lineTo(dx + w * 0.42, tipY - w * 0.55)
    ctx.arc(dx, tipY, w * 0.66, 0, Math.PI, false)
    ctx.lineTo(dx - w * 0.42, tipY - w * 0.55)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Crisp cartoon white highlight dot
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.ellipse(dx - w * 0.2, tipY - w * 0.05, Math.max(1.2, w * 0.16), Math.max(2, w * 0.28), 0, 0, Math.PI * 2)
    ctx.fill()
  }

  // 2. Stylized bubbly outlined droplets
  for (const drop of event.droplets) {
    const dist = splatRadius * drop.distFactor * splashEase
    const dx = Math.cos(drop.angle) * dist
    const dy = Math.sin(drop.angle) * dist
    const r = Math.max(2.4, splatRadius * drop.radius * 1.08 * (0.6 + 0.4 * splashEase))

    ctx.save()
    ctx.translate(dx, dy)
    ctx.rotate(drop.angle)
    ctx.fillStyle = '#ff2a2a'
    ctx.strokeStyle = '#18181b'
    ctx.lineWidth = Math.max(1.6, ink * 0.7)
    ctx.beginPath()
    ctx.ellipse(0, 0, r * 1.2, r * 0.86, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(-r * 0.25, -r * 0.2, Math.max(1, r * 0.26), 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // 3. Main cartoon splat blob with thick dark outline
  traceOrganicSplatPath(ctx, event.lobes, splatRadius, 1.02)
  ctx.fillStyle = '#ff2a2a'
  ctx.fill()
  ctx.strokeStyle = '#18181b'
  ctx.lineWidth = ink
  ctx.lineJoin = 'round'
  ctx.stroke()

  // Flat cel-shaded inner puddle
  ctx.beginPath()
  ctx.arc(splatRadius * 0.05, splatRadius * 0.05, splatRadius * 0.56, 0, Math.PI * 2)
  ctx.fillStyle = '#d90429'
  ctx.fill()

  // Exaggerated white cartoon shine arcs
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.ellipse(
    -splatRadius * 0.28,
    -splatRadius * 0.26,
    splatRadius * 0.24,
    splatRadius * 0.1,
    -0.55,
    0,
    Math.PI * 2,
  )
  ctx.fill()
  ctx.beginPath()
  ctx.arc(-splatRadius * 0.02, -splatRadius * 0.44, Math.max(1.8, splatRadius * 0.065), 0, Math.PI * 2)
  ctx.fill()

  // 4. Bold outlined yellow cartoon seeds
  for (const s of event.seeds) {
    const sx = Math.cos(s.angle) * splatRadius * s.distFactor
    const sy = Math.sin(s.angle) * splatRadius * s.distFactor
    ctx.save()
    ctx.translate(sx, sy)
    ctx.rotate(s.rotation)
    ctx.fillStyle = '#fde047'
    ctx.strokeStyle = '#18181b'
    ctx.lineWidth = Math.max(1.2, ink * 0.45)
    ctx.beginPath()
    ctx.ellipse(0, 0, Math.max(2.4, splatRadius * 0.1), Math.max(1.4, splatRadius * 0.055), 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  // 5. Cartoon calyx
  ctx.save()
  ctx.translate(splatRadius * 0.14, -splatRadius * 0.12)
  drawCartoonCalyx(ctx, splatRadius * 0.46, event.calyxAngle, Math.max(1.5, ink * 0.65))
  ctx.restore()

  // 6. Playful cartoon impact pop lines (first 170ms)
  if (sinceImpactMs < 170) {
    const popT = sinceImpactMs / 170
    const innerR = splatRadius * (1.05 + popT * 0.45)
    const outerR = splatRadius * (1.35 + popT * 0.65)
    ctx.strokeStyle = '#18181b'
    ctx.lineWidth = Math.max(2, ink * 0.85 * (1 - popT * 0.5))
    ctx.lineCap = 'round'
    const rays = 8
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + 0.25
      ctx.beginPath()
      ctx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR)
      ctx.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR)
      ctx.stroke()
    }
  }

  ctx.restore()
}

// ---------------------------------------------------------------------------
// 3. PIXEL ART STYLE (8-bit / 16-bit retro)
// ---------------------------------------------------------------------------

// 16x16 hand-crafted pixel-art tomato sprite
const PIXEL_TOMATO_GRID = [
  '.......GG.......',
  '......GLLG......',
  '....GG.GG.GG....',
  '...GLLGGGGLLG...',
  '....OOGGGGOO....',
  '..OORRRGGRRROO..',
  '.ORRHHRRRRROORO.',
  '.ORHWWWRRRRRRRO.',
  'ORRHWRRRRRRRRDRO',
  'ORRRRRRRRRRRDDRO',
  'ORRRRRRRRRRRDDRO',
  'ORRRRRRRRRRDDDDO',
  '.ORRRRRRRRDDDDO.',
  '.OORRRRRRDDDDOO.',
  '..OORRRRDDDDDO..',
  '....OOOOOOOO....',
]

const PIXEL_PALETTE: Record<string, string> = {
  O: '#26070a', // dark pixel outline
  D: '#991b1b', // deep shadow red
  R: '#ef233c', // core retro red
  H: '#ff6b6b', // light highlight red
  W: '#ffffff', // crisp specular white
  G: '#15803d', // dark green calyx
  L: '#4ade80', // bright green calyx
}

let cachedPixelSprite: HTMLCanvasElement | null = null

function getPixelTomatoSprite(): HTMLCanvasElement | null {
  if (cachedPixelSprite) return cachedPixelSprite
  if (typeof document === 'undefined') return null

  const c = document.createElement('canvas')
  c.width = 16
  c.height = 16
  const pctx = c.getContext('2d')
  if (!pctx) return null

  for (let row = 0; row < 16; row++) {
    const line = PIXEL_TOMATO_GRID[row]
    for (let col = 0; col < 16; col++) {
      const ch = line[col]
      const color = PIXEL_PALETTE[ch]
      if (color) {
        pctx.fillStyle = color
        pctx.fillRect(col, row, 1, 1)
      }
    }
  }

  cachedPixelSprite = c
  return c
}

function drawPixelFlyingTomato(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number,
) {
  const sprite = getPixelTomatoSprite()
  ctx.save()
  ctx.imageSmoothingEnabled = false

  // Quantize position & rotation slightly for authentic retro feel
  const pxStep = Math.max(2, Math.round(radius / 7))
  const qx = Math.round(x / pxStep) * pxStep
  const qy = Math.round(y / pxStep) * pxStep
  const qAngle = Math.round(angle / (Math.PI / 8)) * (Math.PI / 8)

  ctx.translate(qx, qy)
  ctx.rotate(qAngle)

  const size = Math.max(16, Math.round((radius * 2.2) / 16) * 16)

  // Blocky pixel shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)'
  const shadowSize = Math.round(size * 0.72)
  ctx.fillRect(
    Math.round(-shadowSize / 2 + pxStep),
    Math.round(-shadowSize / 2 + pxStep * 1.5),
    shadowSize,
    shadowSize,
  )

  if (sprite) {
    ctx.drawImage(sprite, Math.round(-size / 2), Math.round(-size / 2), size, size)
  }

  ctx.restore()
}

function evalLobeRadiusFactor(lobes: SplatLobe[], angle: number): number {
  const norm = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
  const n = lobes.length
  const idxFloat = (norm / (Math.PI * 2)) * n
  const i0 = Math.floor(idxFloat) % n
  const i1 = (i0 + 1) % n
  const frac = idxFloat - Math.floor(idxFloat)
  return lobes[i0].radiusFactor * (1 - frac) + lobes[i1].radiusFactor * frac
}

function drawPixelSplat(
  ctx: CanvasRenderingContext2D,
  event: TomatoRenderEvent,
  x: number,
  y: number,
  baseRadius: number,
  sinceImpactMs: number,
  fadeAlpha: number,
) {
  const { splatRadius, splashEase } = computeSplatTransform(baseRadius, sinceImpactMs)
  const px = Math.max(3, Math.round(splatRadius / 10))
  const originX = Math.round(x / px) * px
  const originY = Math.round(y / px) * px

  ctx.save()
  ctx.imageSmoothingEnabled = false
  ctx.globalAlpha = fadeAlpha
  ctx.translate(originX, originY)

  // 1. Blocky pixel gravity drips (stepped in discrete px increments)
  for (const drip of event.drips) {
    const dripTime = Math.max(0, sinceImpactMs - drip.delayMs)
    if (dripTime <= 0) continue

    const dripProgress = Math.min(1, (dripTime / 1800) * drip.speed)
    const length = splatRadius * drip.maxLength * (1 - Math.pow(1 - dripProgress, 2))
    const colX = Math.round((drip.offsetXFactor * splatRadius * 0.7) / px) * px
    const startY = Math.round((splatRadius * 0.25) / px) * px
    const rows = Math.max(1, Math.floor(length / px))
    const colW = Math.max(1, Math.round((splatRadius * drip.width) / px)) * px

    // Dark pixel border around drip column
    ctx.fillStyle = '#26070a'
    ctx.fillRect(colX - px, startY, colW + px * 2, (rows + 1) * px)
    // Main retro red drip
    ctx.fillStyle = '#ef233c'
    ctx.fillRect(colX, startY, colW, rows * px)
    // Bottom darker shade block
    ctx.fillStyle = '#991b1b'
    ctx.fillRect(colX, startY + Math.max(0, rows - 1) * px, colW, px)
    // 1px specular white dot near bottom
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(colX, startY + Math.max(0, rows - 2) * px, px, px)
  }

  // 2. Square pixel droplets
  for (const drop of event.droplets) {
    const dist = splatRadius * drop.distFactor * splashEase
    const dx = Math.round((Math.cos(drop.angle) * dist) / px) * px
    const dy = Math.round((Math.sin(drop.angle) * dist) / px) * px
    const big = drop.radius > 0.16
    const size = big ? px * 2 : px

    ctx.fillStyle = '#26070a'
    ctx.fillRect(dx - px, dy, size + px * 2, size)
    ctx.fillRect(dx, dy - px, size, size + px * 2)
    ctx.fillStyle = big ? '#ef233c' : '#ff6b6b'
    ctx.fillRect(dx, dy, size, size)
  }

  // 3. Rasterized blocky pixel splat on integer grid
  const gridRadius = Math.min(16, Math.max(7, Math.ceil((splatRadius * 1.45) / px)))
  const inside = new Set<string>()
  const cellKey = (gx: number, gy: number) => `${gx},${gy}`

  for (let gy = -gridRadius; gy <= gridRadius; gy++) {
    for (let gx = -gridRadius; gx <= gridRadius; gx++) {
      const dist = Math.hypot(gx * px, gy * px)
      const ang = Math.atan2(gy, gx)
      const limit = splatRadius * evalLobeRadiusFactor(event.lobes, ang)
      if (dist <= limit) {
        inside.add(cellKey(gx, gy))
      }
    }
  }

  for (let gy = -gridRadius; gy <= gridRadius; gy++) {
    for (let gx = -gridRadius; gx <= gridRadius; gx++) {
      if (!inside.has(cellKey(gx, gy))) continue

      const isEdge =
        !inside.has(cellKey(gx + 1, gy)) ||
        !inside.has(cellKey(gx - 1, gy)) ||
        !inside.has(cellKey(gx, gy + 1)) ||
        !inside.has(cellKey(gx, gy - 1))

      const distNorm = Math.hypot(gx * px, gy * px) / Math.max(1, splatRadius)
      if (isEdge) {
        ctx.fillStyle = '#26070a'
      } else if (gx < -1 && gy < -1 && distNorm < 0.55) {
        ctx.fillStyle = gx === -2 && gy === -2 ? '#ffffff' : '#ff6b6b'
      } else if (distNorm < 0.52) {
        ctx.fillStyle = '#991b1b'
      } else {
        ctx.fillStyle = '#ef233c'
      }
      ctx.fillRect(gx * px, gy * px, px, px)
    }
  }

  // 4. Square retro yellow seeds
  for (const s of event.seeds) {
    const sx = Math.round((Math.cos(s.angle) * splatRadius * s.distFactor) / px) * px
    const sy = Math.round((Math.sin(s.angle) * splatRadius * s.distFactor) / px) * px
    ctx.fillStyle = '#fde047'
    ctx.fillRect(sx, sy, px, px)
  }

  // 5. Tiny 5x5 pixel-art green calyx
  const cx = Math.round((splatRadius * 0.14) / px) * px
  const cy = Math.round((-splatRadius * 0.12) / px) * px
  const calyxCoords: ReadonlyArray<[number, number, string]> = [
    [0, -2, '#4ade80'],
    [-2, 0, '#15803d'],
    [2, 0, '#15803d'],
    [-1, -1, '#4ade80'],
    [1, -1, '#4ade80'],
    [0, 0, '#15803d'],
    [-1, 1, '#15803d'],
    [1, 1, '#15803d'],
    [0, 1, '#14532d'],
  ]
  for (const [ox, oy, color] of calyxCoords) {
    ctx.fillStyle = color
    ctx.fillRect(cx + ox * px, cy + oy * px, px, px)
  }

  // 6. Retro 8-bit pixel spark burst (first 150ms)
  if (sinceImpactMs < 150) {
    const t = sinceImpactMs / 150
    const sparkDist = Math.round((splatRadius * (1.1 + t * 0.7)) / px) * px
    const dirs: ReadonlyArray<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [0.7, 0.7],
      [-0.7, 0.7],
      [0.7, -0.7],
      [-0.7, -0.7],
    ]
    ctx.fillStyle = t < 0.5 ? '#ffffff' : '#fde047'
    for (const [dx, dy] of dirs) {
      const sx = Math.round((dx * sparkDist) / px) * px
      const sy = Math.round((dy * sparkDist) / px) * px
      ctx.fillRect(sx, sy, px, px)
    }
  }

  ctx.restore()
}

// ---------------------------------------------------------------------------
// 4. HQ / COMIC STYLE
// ---------------------------------------------------------------------------

let cachedHalftoneTile: HTMLCanvasElement | null = null
const halftonePatternCache = new WeakMap<CanvasRenderingContext2D, CanvasPattern>()

function getComicHalftonePattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  const existing = halftonePatternCache.get(ctx)
  if (existing) return existing
  if (typeof document === 'undefined') return null

  if (!cachedHalftoneTile) {
    const tile = document.createElement('canvas')
    tile.width = 8
    tile.height = 8
    const tctx = tile.getContext('2d')
    if (!tctx) return null

    tctx.fillStyle = 'rgba(9, 9, 11, 0.32)'
    tctx.beginPath()
    tctx.arc(2, 2, 1.35, 0, Math.PI * 2)
    tctx.arc(6, 6, 1.35, 0, Math.PI * 2)
    tctx.fill()
    cachedHalftoneTile = tile
  }

  const pattern = ctx.createPattern(cachedHalftoneTile, 'repeat')
  if (pattern) {
    halftonePatternCache.set(ctx, pattern)
  }
  return pattern
}

function drawComicCalyx(
  ctx: CanvasRenderingContext2D,
  radius: number,
  angle: number,
  inkWidth: number,
) {
  ctx.save()
  ctx.rotate(angle)
  ctx.fillStyle = '#16a34a'
  ctx.strokeStyle = '#09090b'
  ctx.lineWidth = inkWidth
  ctx.lineJoin = 'miter'

  ctx.beginPath()
  const leaves = 5
  for (let i = 0; i < leaves * 2; i++) {
    const r = i % 2 === 0 ? radius * 0.58 : radius * 0.14
    const a = (i / (leaves * 2)) * Math.PI * 2
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Hard black shadow wedge on one half of calyx
  ctx.beginPath()
  ctx.arc(0, 0, radius * 0.14, 0, Math.PI * 2)
  ctx.fillStyle = '#09090b'
  ctx.fill()

  ctx.restore()
}

function drawComicFlyingTomato(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)

  const rx = radius * 1.06
  const ry = radius * 0.94
  const ink = Math.max(2.4, radius * 0.12)

  // Hard solid black comic ink offset shadow
  ctx.beginPath()
  ctx.ellipse(radius * 0.14, radius * 0.18, rx, ry, 0, 0, Math.PI * 2)
  ctx.fillStyle = '#09090b'
  ctx.fill()

  // Comic red body with halftone & cross-hatching clipped inside
  ctx.save()
  ctx.beginPath()
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
  ctx.fillStyle = '#e11d48'
  ctx.fill()
  ctx.clip()

  // Ben-Day halftone dots on lower-right shadow half
  const pattern = getComicHalftonePattern(ctx)
  if (pattern) {
    ctx.beginPath()
    ctx.ellipse(radius * 0.32, radius * 0.32, rx * 0.95, ry * 0.95, 0, 0, Math.PI * 2)
    ctx.fillStyle = pattern
    ctx.fill()
  }

  // Deep ink shadow crescent + cross-hatching strokes
  ctx.beginPath()
  ctx.ellipse(radius * 0.62, radius * 0.56, rx * 0.78, ry * 0.78, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(9, 9, 11, 0.72)'
  ctx.fill()

  ctx.strokeStyle = '#09090b'
  ctx.lineWidth = Math.max(1.2, radius * 0.045)
  for (let i = -2; i <= 3; i++) {
    const offset = i * radius * 0.18
    ctx.beginPath()
    ctx.moveTo(radius * 0.1 + offset, radius * 0.85)
    ctx.lineTo(radius * 0.85, radius * 0.1 + offset)
    ctx.stroke()
  }

  // Stark angular comic white highlight flash
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(-radius * 0.58, -radius * 0.18)
  ctx.lineTo(-radius * 0.22, -radius * 0.52)
  ctx.lineTo(-radius * 0.1, -radius * 0.34)
  ctx.lineTo(-radius * 0.44, -radius * 0.04)
  ctx.closePath()
  ctx.fill()

  ctx.restore()

  // Heavy black ink outline
  ctx.beginPath()
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
  ctx.strokeStyle = '#09090b'
  ctx.lineWidth = ink
  ctx.stroke()

  // Inked comic calyx
  ctx.translate(0, -radius * 0.54)
  drawComicCalyx(ctx, radius * 0.86, 0.22, Math.max(1.8, ink * 0.75))

  ctx.restore()
}

function drawComicStarburst(
  ctx: CanvasRenderingContext2D,
  outerR: number,
  innerR: number,
  spikes: number,
  rotation: number,
) {
  ctx.beginPath()
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR * (0.9 + (i % 4 === 0 ? 0.18 : 0)) : innerR
    const a = rotation + (i / (spikes * 2)) * Math.PI * 2
    const px = Math.cos(a) * r
    const py = Math.sin(a) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
}

function drawComicSplat(
  ctx: CanvasRenderingContext2D,
  event: TomatoRenderEvent,
  x: number,
  y: number,
  baseRadius: number,
  sinceImpactMs: number,
  fadeAlpha: number,
) {
  const { splatRadius, splashEase } = computeSplatTransform(baseRadius, sinceImpactMs)
  const ink = Math.max(2.2, splatRadius * 0.07)

  ctx.save()
  ctx.globalAlpha = fadeAlpha
  ctx.translate(x, y)

  // 1. Dramatic jagged comic starburst behind the impact
  const burstScale = sinceImpactMs < 220 ? 1.48 - (sinceImpactMs / 220) * 0.22 : 1.26
  ctx.save()
  // Hard black offset shadow for starburst
  ctx.save()
  ctx.translate(ink * 1.1, ink * 1.2)
  drawComicStarburst(
    ctx,
    splatRadius * burstScale,
    splatRadius * 0.74,
    11,
    event.calyxAngle * 0.4,
  )
  ctx.fillStyle = '#09090b'
  ctx.fill()
  ctx.restore()

  drawComicStarburst(
    ctx,
    splatRadius * burstScale,
    splatRadius * 0.74,
    11,
    event.calyxAngle * 0.4,
  )
  ctx.fillStyle = '#facc15'
  ctx.fill()
  ctx.strokeStyle = '#09090b'
  ctx.lineWidth = ink * 0.9
  ctx.lineJoin = 'miter'
  ctx.stroke()
  ctx.restore()

  // 2. Bold comic-inked gravity drips
  for (const drip of event.drips) {
    const dripTime = Math.max(0, sinceImpactMs - drip.delayMs)
    if (dripTime <= 0) continue

    const dripProgress = Math.min(1, (dripTime / 1750) * drip.speed)
    const length = splatRadius * drip.maxLength * (1 - Math.pow(1 - dripProgress, 2))
    const dx = drip.offsetXFactor * splatRadius * 0.72
    const startY = splatRadius * 0.28
    const tipY = startY + length
    const w = Math.max(3.2, splatRadius * drip.width * 1.1)

    // Hard ink offset shadow
    ctx.fillStyle = '#09090b'
    ctx.beginPath()
    ctx.moveTo(dx - w * 0.5 + ink * 0.7, startY)
    ctx.lineTo(dx + w * 0.5 + ink * 0.7, startY)
    ctx.lineTo(dx + w * 0.4 + ink * 0.7, tipY)
    ctx.arc(dx + ink * 0.7, tipY, w * 0.62, 0, Math.PI, false)
    ctx.closePath()
    ctx.fill()

    // Comic red drip with thick ink outline
    ctx.fillStyle = '#e11d48'
    ctx.strokeStyle = '#09090b'
    ctx.lineWidth = ink * 0.8
    ctx.beginPath()
    ctx.moveTo(dx - w * 0.52, startY)
    ctx.lineTo(dx + w * 0.52, startY)
    ctx.lineTo(dx + w * 0.36, tipY - w * 0.55)
    ctx.arc(dx, tipY, w * 0.62, 0, Math.PI, false)
    ctx.lineTo(dx - w * 0.36, tipY - w * 0.55)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Stark white highlight slash
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = Math.max(1.2, w * 0.2)
    ctx.beginPath()
    ctx.moveTo(dx - w * 0.16, startY + w * 0.4)
    ctx.lineTo(dx - w * 0.16, tipY - w * 0.3)
    ctx.stroke()
  }

  // 3. Sharp ink-outlined teardrop droplets
  for (const drop of event.droplets) {
    const dist = splatRadius * drop.distFactor * 1.08 * splashEase
    const dx = Math.cos(drop.angle) * dist
    const dy = Math.sin(drop.angle) * dist
    const r = Math.max(2.2, splatRadius * drop.radius * (0.6 + 0.4 * splashEase))

    ctx.save()
    ctx.translate(dx, dy)
    ctx.rotate(drop.angle)
    ctx.fillStyle = '#e11d48'
    ctx.strokeStyle = '#09090b'
    ctx.lineWidth = Math.max(1.5, ink * 0.65)
    ctx.beginPath()
    ctx.moveTo(r * 1.5, 0)
    ctx.quadraticCurveTo(0, r * 0.95, -r * 1.1, 0)
    ctx.quadraticCurveTo(0, -r * 0.95, r * 1.5, 0)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  // 4. Main comic splat with hard black offset shadow, halftone core, and cross-hatching
  ctx.save()
  ctx.translate(ink * 1.05, ink * 1.15)
  traceOrganicSplatPath(ctx, event.lobes, splatRadius, 1)
  ctx.fillStyle = '#09090b'
  ctx.fill()
  ctx.restore()

  ctx.save()
  traceOrganicSplatPath(ctx, event.lobes, splatRadius, 1)
  ctx.fillStyle = '#e11d48'
  ctx.fill()
  ctx.clip()

  // Halftone dot shading over core
  const pattern = getComicHalftonePattern(ctx)
  if (pattern) {
    ctx.beginPath()
    ctx.arc(splatRadius * 0.14, splatRadius * 0.14, splatRadius * 0.72, 0, Math.PI * 2)
    ctx.fillStyle = pattern
    ctx.fill()
  }

  // Diagonal comic ink cross-hatching lines on lower-right
  ctx.strokeStyle = '#09090b'
  ctx.lineWidth = Math.max(1.2, splatRadius * 0.032)
  for (let i = 0; i < 6; i++) {
    const step = i * splatRadius * 0.15
    ctx.beginPath()
    ctx.moveTo(splatRadius * 0.05 + step, splatRadius * 0.9)
    ctx.lineTo(splatRadius * 0.9, splatRadius * 0.05 + step)
    ctx.stroke()
  }

  // Stark white angular comic highlight
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(-splatRadius * 0.44, -splatRadius * 0.12)
  ctx.lineTo(-splatRadius * 0.16, -splatRadius * 0.44)
  ctx.lineTo(-splatRadius * 0.06, -splatRadius * 0.3)
  ctx.lineTo(-splatRadius * 0.34, -splatRadius * 0.02)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  // Thick black ink border on splat
  traceOrganicSplatPath(ctx, event.lobes, splatRadius, 1)
  ctx.strokeStyle = '#09090b'
  ctx.lineWidth = ink
  ctx.lineJoin = 'round'
  ctx.stroke()

  // 5. Inked comic seeds
  for (const s of event.seeds) {
    const sx = Math.cos(s.angle) * splatRadius * s.distFactor
    const sy = Math.sin(s.angle) * splatRadius * s.distFactor
    ctx.save()
    ctx.translate(sx, sy)
    ctx.rotate(s.rotation)
    ctx.fillStyle = '#fef08a'
    ctx.strokeStyle = '#09090b'
    ctx.lineWidth = Math.max(1.2, ink * 0.45)
    ctx.beginPath()
    ctx.ellipse(0, 0, Math.max(2.2, splatRadius * 0.095), Math.max(1.3, splatRadius * 0.05), 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  // 6. Inked comic calyx
  ctx.save()
  ctx.translate(splatRadius * 0.14, -splatRadius * 0.12)
  drawComicCalyx(ctx, splatRadius * 0.46, event.calyxAngle, Math.max(1.6, ink * 0.65))
  ctx.restore()

  // 7. Radiating comic action speed-lines on impact (first 200ms)
  if (sinceImpactMs < 200) {
    const t = sinceImpactMs / 200
    const innerR = splatRadius * (1.28 + t * 0.25)
    const outerR = splatRadius * (1.72 + t * 0.55)
    ctx.strokeStyle = '#09090b'
    ctx.lineWidth = Math.max(1.8, ink * 0.75 * (1 - t * 0.45))
    const lines = 12
    for (let i = 0; i < lines; i++) {
      const a = (i / lines) * Math.PI * 2
      ctx.beginPath()
      ctx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR)
      ctx.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR)
      ctx.stroke()
    }
  }

  ctx.restore()
}

// ---------------------------------------------------------------------------
// Public style dispatchers
// ---------------------------------------------------------------------------

export function drawStyledFlyingTomato(
  ctx: CanvasRenderingContext2D,
  style: TomatoArtStyleId,
  x: number,
  y: number,
  radius: number,
  angle: number,
): void {
  switch (style) {
    case 'realistic':
      drawRealisticFlyingTomato(ctx, x, y, radius, angle)
      return
    case 'cartoon':
      drawCartoonFlyingTomato(ctx, x, y, radius, angle)
      return
    case 'pixel':
      drawPixelFlyingTomato(ctx, x, y, radius, angle)
      return
    case 'comic':
      drawComicFlyingTomato(ctx, x, y, radius, angle)
      return
  }
}

export function drawStyledSplat(
  ctx: CanvasRenderingContext2D,
  style: TomatoArtStyleId,
  event: TomatoRenderEvent,
  x: number,
  y: number,
  baseRadius: number,
  sinceImpactMs: number,
  fadeAlpha: number,
): void {
  switch (style) {
    case 'realistic':
      drawRealisticSplat(ctx, event, x, y, baseRadius, sinceImpactMs, fadeAlpha)
      return
    case 'cartoon':
      drawCartoonSplat(ctx, event, x, y, baseRadius, sinceImpactMs, fadeAlpha)
      return
    case 'pixel':
      drawPixelSplat(ctx, event, x, y, baseRadius, sinceImpactMs, fadeAlpha)
      return
    case 'comic':
      drawComicSplat(ctx, event, x, y, baseRadius, sinceImpactMs, fadeAlpha)
      return
  }
}
