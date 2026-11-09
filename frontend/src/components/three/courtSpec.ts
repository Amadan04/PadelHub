/**
 * Every dimension and colour of the 3D court, in metres (spec/08-3d.md, ported from
 * design_handoff_padelhub/design/padel-court.js, theme "padelpro"). Keep values in sync with the prototype.
 */

export const COURT = {
  W: 10,
  L: 20,
  serviceFromNet: 6.95,
  line: 0.05,
  slab: { w: 11.2, h: 0.14, l: 21.2, color: 0xa9b1ba, rough: 0.92 },
  turf: { h: 0.03, y: 0.155, bumpScale: 1.4, rough: 0.96 },
  lineY: 0.173,
  glassBase: 0.17,
  netHeight: { centre: 0.88, post: 0.92 },
  spacing: 13, // picker: courts side by side
} as const

export const THEME = {
  bg: 0xf4f6f9,
  ground: 0xe3e8ee,
  turf: 0x2459a8,
  line: 0xf6f8fa,
  frame: 0x0d1b2e,
  ball: 0xd7f23c,
  a: 0xd7f23c, // lime accent: shirts, outline, rings
  b: 0xd7f23c,
  c: 0xffffff,
  booked: 0x0d1b2e,
  sky: 0xffffff,
  gnd: 0xc9d3de,
  sun: 0xffffff,
  netMesh: 0x15202e,
  glassAttenuation: 0xcfe6e2,
  ballSheen: 0xf6ffc8,
  labelBg: '#0D1B2E',
  labelInk: '#FFFFFF',
  bookedInk: '#8FA0B5',
  freeInk: '#D7F23C',
  selInk: '#D7F23C',
} as const

export const LIGHT = {
  hemi: 0.35,
  key: 2.6,
  keyPos: [14, 26, 10] as const,
  shadowMap: 2048,
  shadowRadius: 3,
  normalBias: 0.02,
  bias: -0.0006,
  exposure: 0.95,
  fog: [60, 160] as const,
}

export interface CamPose {
  theta: number
  phi: number
  r: number
  tx: number
}

/** Hero / onboarding camera presets, view 0–3. */
export const VIEWS: Omit<CamPose, 'tx'>[] = [
  { theta: 0.8, phi: 1.0, r: 34 },
  { theta: 0.001, phi: 0.22, r: 38 },
  { theta: Math.PI / 2 - 0.15, phi: 1.34, r: 17 },
  { theta: 2.5, phi: 0.82, r: 27 },
]

export const BALL_R = 0.17 // true size × 2.6, kept for readability

export const ORBIT = { dragTheta: 0.008, dragPhi: 0.006, phiMin: 0.18, phiMax: 1.42, idleMs: 2500 }

/** Picker label states. */
export type CourtState = 'free' | 'booked' | 'blocked'

/** x position of court i of n (centred, 13 m apart). */
export function courtX(i: number, n: number): number {
  return (i - (n - 1) / 2) * COURT.spacing
}

/** Critically damped easing factor: k = 1 − 0.0015^dt. */
export function dampK(dt: number): number {
  return 1 - Math.pow(0.0015, dt)
}

/** Portrait screens push the camera back: r × min(1.55, 1.1 / aspect) below aspect 1.2 (prototype value). */
export function portraitFactor(aspect: number): number {
  return aspect < 1.2 ? Math.min(1.55, 1.1 / aspect) : 1
}

/** Shortest-way target angle near the current one (avoids spinning the long way round). */
export function nearAngle(current: number, target: number): number {
  return target + Math.PI * 2 * Math.round((current - target) / (Math.PI * 2))
}

/** Hero rally ball height for progress u ∈ [0,1): arc to the bounce at .72, then up to the racket. */
export function rallyHeight(u: number, ballR = BALL_R): number {
  const br = ballR + 0.17
  if (u < 0.72) {
    const v = u / 0.72
    return 1.1 + (br - 1.1) * v + 4 * 2.4 * v * (1 - v)
  }
  const v = (u - 0.72) / 0.28
  return br + (1.1 - br) * v + 4 * 0.9 * v * (1 - v)
}
