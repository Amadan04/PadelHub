import * as THREE from 'three'
import { THEME } from './courtSpec'

/**
 * Procedural canvas textures (turf with fibres + sand infill, bump, concrete, diamond mesh alpha, net alpha,
 * felt ball with seam). Created once and shared by every court; disposed when the last canvas unmounts.
 * A seeded RNG keeps the look identical between renders and the poster.
 */

export interface CourtTextures {
  turf: THREE.CanvasTexture
  bump: THREE.CanvasTexture
  conc: THREE.CanvasTexture
  mesh: THREE.CanvasTexture
  net: THREE.CanvasTexture
  ball: THREE.CanvasTexture
}

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0')

function canvas(w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  if (ctx) draw(ctx, w, h)
  return c
}

function tex(c: HTMLCanvasElement, rx: number, ry: number, srgb = false) {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(rx, ry)
  t.anisotropy = 8
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}

function build(): CourtTextures {
  const r = rng(20261110)
  const col = new THREE.Color(THEME.turf)
  const turfC = canvas(512, 512, (x, w, h) => {
    x.fillStyle = hex(THEME.turf)
    x.fillRect(0, 0, w, h)
    for (let i = 0; i < 26000; i++) {
      const v = (r() - 0.5) * 0.22
      const c2 = col.clone().offsetHSL(0, v * 0.2, v)
      x.strokeStyle = '#' + c2.getHexString()
      x.globalAlpha = 0.55
      const px = r() * w
      const py = r() * h
      const a = r() * 6.28
      x.beginPath()
      x.moveTo(px, py)
      x.lineTo(px + Math.cos(a) * 3, py + Math.sin(a) * 3)
      x.stroke()
    }
    x.globalAlpha = 0.18
    for (let i = 0; i < 2600; i++) {
      x.fillStyle = r() < 0.5 ? '#d9c9a6' : '#9a8a6c'
      x.fillRect(r() * w, r() * h, 1.4, 1.4)
    }
  })
  const bumpC = canvas(256, 256, (x, w, h) => {
    x.fillStyle = '#808080'
    x.fillRect(0, 0, w, h)
    for (let i = 0; i < 9000; i++) {
      const g = (90 + r() * 120) | 0
      x.fillStyle = `rgb(${g},${g},${g})`
      x.fillRect(r() * w, r() * h, 1.5, 1.5)
    }
  })
  const concC = canvas(256, 256, (x, w, h) => {
    x.fillStyle = hex(THEME.ground)
    x.fillRect(0, 0, w, h)
    for (let i = 0; i < 7000; i++) {
      x.globalAlpha = 0.06 + r() * 0.06
      x.fillStyle = r() < 0.5 ? '#ffffff' : '#7d8794'
      x.fillRect(r() * w, r() * h, 2, 2)
    }
  })
  const meshC = canvas(128, 128, (x, w, h) => {
    x.strokeStyle = '#fff'
    x.lineWidth = 9
    x.beginPath()
    x.moveTo(0, 0)
    x.lineTo(w, h)
    x.moveTo(w, 0)
    x.lineTo(0, h)
    x.stroke()
  })
  const netC = canvas(64, 64, (x, w, h) => {
    x.strokeStyle = '#fff'
    x.lineWidth = 14
    x.strokeRect(0, 0, w, h)
  })
  const ballC = canvas(512, 256, (x, w, h) => {
    x.fillStyle = hex(THEME.ball)
    x.fillRect(0, 0, w, h)
    for (let i = 0; i < 14000; i++) {
      x.globalAlpha = 0.08
      x.fillStyle = r() < 0.5 ? '#ffffff' : '#6f7d00'
      x.fillRect(r() * w, r() * h, 2, 2)
    }
    x.globalAlpha = 1
    x.strokeStyle = '#f4f6ee'
    x.lineWidth = 9
    x.beginPath()
    for (let i = 0; i <= w; i += 4) {
      const y = h / 2 + Math.sin((i / w) * Math.PI * 4) * h * 0.26
      if (i) x.lineTo(i, y)
      else x.moveTo(i, y)
    }
    x.stroke()
  })
  const ball = tex(ballC, 1, 1, true)
  ball.wrapS = ball.wrapT = THREE.ClampToEdgeWrapping
  return {
    turf: tex(turfC, 5, 10, true),
    bump: tex(bumpC, 18, 36),
    conc: tex(concC, 40, 40, true),
    mesh: tex(meshC, 1, 1),
    net: tex(netC, 1, 1),
    ball,
  }
}

let cache: CourtTextures | null = null
let users = 0

export function acquireTextures(): CourtTextures {
  users += 1
  if (!cache) cache = build()
  return cache
}

export function releaseTextures(): void {
  users = Math.max(0, users - 1)
  if (users === 0 && cache) {
    Object.values(cache).forEach((t: THREE.Texture) => t.dispose())
    cache = null
  }
}

/** A repeat-adjusted clone sharing the same image (mesh / net panels need their own repeat). */
export function repeated(t: THREE.Texture, rx: number, ry: number): THREE.Texture {
  const c = t.clone()
  c.needsUpdate = true
  c.repeat.set(rx, ry)
  return c
}
