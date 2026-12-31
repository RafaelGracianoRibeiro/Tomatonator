/**
 * Generates a clean, self-contained sample portrait image (100% client-side)
 * so "Usar foto de exemplo" works instantly without external network calls.
 */
export function createSamplePhotoDataUrl(): string {
  const canvas = document.createElement('canvas')
  canvas.width = 720
  canvas.height = 720
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  // Clean editorial neutral studio backdrop
  ctx.fillStyle = '#f4f4f5'
  ctx.fillRect(0, 0, 720, 720)

  // Subtle architectural grid lines
  ctx.strokeStyle = '#e4e4e7'
  ctx.lineWidth = 1
  for (let i = 120; i < 720; i += 120) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, 720)
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(0, i)
    ctx.lineTo(720, i)
    ctx.stroke()
  }

  // Minimalist podium / collar silhouette
  ctx.fillStyle = '#27272a'
  ctx.beginPath()
  ctx.ellipse(360, 670, 220, 150, 0, Math.PI, Math.PI * 2)
  ctx.fill()

  // Shirt collar V
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(315, 535)
  ctx.lineTo(360, 610)
  ctx.lineTo(405, 535)
  ctx.closePath()
  ctx.fill()

  // Neck
  ctx.fillStyle = '#e4c7a8'
  ctx.fillRect(326, 468, 68, 76)

  // Head
  ctx.fillStyle = '#f1d7ba'
  ctx.beginPath()
  ctx.ellipse(360, 348, 122, 148, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#d4b292'
  ctx.lineWidth = 3
  ctx.stroke()

  // Hair cap
  ctx.fillStyle = '#18181b'
  ctx.beginPath()
  ctx.arc(360, 310, 124, Math.PI * 1.04, Math.PI * 1.96)
  ctx.quadraticCurveTo(440, 245, 360, 255)
  ctx.quadraticCurveTo(280, 245, 236, 305)
  ctx.fill()

  // Glasses
  ctx.strokeStyle = '#18181b'
  ctx.lineWidth = 5
  ctx.strokeRect(276, 326, 68, 44)
  ctx.strokeRect(376, 326, 68, 44)
  ctx.beginPath()
  ctx.moveTo(344, 346)
  ctx.lineTo(376, 346)
  ctx.stroke()

  // Eyes (deadpan expression)
  ctx.fillStyle = '#18181b'
  ctx.beginPath()
  ctx.arc(310, 348, 6, 0, Math.PI * 2)
  ctx.arc(410, 348, 6, 0, Math.PI * 2)
  ctx.fill()

  // Unimpressed flat mouth
  ctx.strokeStyle = '#52525b'
  ctx.lineWidth = 5
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(334, 424)
  ctx.lineTo(386, 424)
  ctx.stroke()

  // Minimalist caption tag at bottom
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(196, 634, 328, 48)
  ctx.strokeStyle = '#d4d4d8'
  ctx.lineWidth = 1.5
  ctx.strokeRect(196, 634, 328, 48)

  ctx.fillStyle = '#52525b'
  ctx.font = '500 18px Inter, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('“Confia que vai dar certo.”', 360, 658)

  return canvas.toDataURL('image/png')
}
