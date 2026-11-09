import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type * as THREE from 'three'
import { Ball } from './Ball'
import { rallyHeight, THEME } from './courtSpec'
import { makePlayer } from './Player'

export interface RallyHandle {
  /** tap: shorten the current shot to 0.7 s */
  speedUp: () => void
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * Hero mode: four articulated players rally a scripted parabola (prototype tick). The receiving pair's nearer
 * player runs to the landing spot and swings when the ball is close (R.t > .62). With reduced motion the
 * rally keeps its normal pace (no tap speed-up).
 */
export function Rally({
  ballMap,
  handle,
  reducedMotion,
}: {
  ballMap: THREE.Texture
  handle?: React.MutableRefObject<RallyHandle | null>
  reducedMotion: boolean
}) {
  const players = useMemo(
    () =>
      (
        [
          [-2.6, -7.6, THEME.a],
          [2.6, -7.6, THEME.a],
          [-2.6, 7.6, 0xffffff],
          [2.6, 7.6, 0xffffff],
        ] as const
      ).map(([x, z, c]) => makePlayer(c, x, z)),
    [],
  )
  useEffect(() => () => players.forEach((p) => p.dispose()), [players])

  const ball = useRef<THREE.Mesh>(null)
  const R = useRef({ from: { x: -2, z: -7 }, to: { x: 2, z: 7.5 }, t: 0, dur: 1.3 })

  useEffect(() => {
    if (!handle) return
    handle.current = {
      speedUp: () => {
        if (!reducedMotion) R.current.dur = 0.7
      },
    }
    return () => {
      handle.current = null
    }
  }, [handle, reducedMotion])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    const r = R.current
    r.t += dt / r.dur
    if (r.t >= 1) {
      r.from = r.to
      r.to = { x: (Math.random() * 2 - 1) * 3.6, z: -Math.sign(r.from.z) * (6.2 + Math.random() * 2.6) }
      r.t = 0
      r.dur = 1.1 + Math.random() * 0.5
    }
    const u = r.t
    const b = ball.current
    if (b) {
      b.position.set(lerp(r.from.x, r.to.x, u), rallyHeight(u), lerp(r.from.z, r.to.z, u))
      b.rotation.x += dt * 14 * Math.sign(r.to.z - r.from.z)
      b.rotation.z += dt * 3
      const sq = Math.max(0, 1 - Math.abs(u - 0.72) * 30)
      b.scale.set(1 + sq * 0.12, 1 - sq * 0.18, 1 + sq * 0.12)
    }
    const side = Math.sign(r.to.z)
    for (const pairSide of [-1, 1]) {
      const ps = players.filter((p) => p.side === pairSide)
      const [p0, p1] = ps
      if (!p0 || !p1) continue
      const recv = p0.side === side
      const ci = Math.abs(p0.g.position.x - r.to.x) < Math.abs(p1.g.position.x - r.to.x) ? 0 : 1
      ps.forEach((p, i) => {
        const hitter = recv && i === ci
        const tx = hitter ? r.to.x - 0.32 * (p.side < 0 ? 1 : -1) : p.home
        const px = p.g.position.x
        const nx = px + (tx - px) * Math.min(1, dt * 2.4)
        p.vx = (nx - px) / Math.max(dt, 1e-4)
        p.g.position.x = nx
        const spd = Math.min(1, Math.abs(p.vx) / 3)
        const ph = t * 13 + i
        p.body.position.y = Math.abs(Math.sin(t * 5 + i * 2)) * 0.03 * (1 - spd) - spd * 0.05
        p.legs.forEach((l, k) => {
          const a = Math.sin(ph + k * Math.PI) * 0.7 * spd
          l.rotation.z = a * 0.6 * (p.side < 0 ? 1 : -1)
          l.rotation.x = -0.15
          l.userData.knee.rotation.x = 0.25 + Math.max(0, -Math.sin(ph + k * Math.PI)) * 0.6 * spd
        })
        p.body.rotation.z = -p.vx * 0.025 * (p.side < 0 ? 1 : -1)
        const target = hitter && r.t > 0.62 ? Math.min(1, (r.t - 0.62) / 0.38) : 0
        p.sw += (target - p.sw) * Math.min(1, dt * 14)
        const e = p.sw
        const back = Math.min(1, e / 0.6)
        const fwd = Math.max(0, (e - 0.6) / 0.4)
        p.armR.rotation.x = -0.5 + back * 1.3 - fwd * 2.6
        p.armR.rotation.z = -0.2 - back * 0.5 + fwd * 0.3
        p.body.rotation.y = back * 0.5 - fwd * 0.9
      })
    }
  })

  return (
    <>
      {players.map((p, i) => (
        <primitive key={i} object={p.g} />
      ))}
      <Ball ref={ball} map={ballMap} />
    </>
  )
}
