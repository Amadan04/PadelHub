import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Ball } from './Ball'
import { THEME } from './courtSpec'

export interface CelebrationHandle {
  burst: () => void
}

const N = 340

interface Bit {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  rx: number
  ry: number
  rz: number
  wx: number
  wy: number
  wz: number
}

/**
 * Celebrate mode (booking confirmed): the ball bounces, each bounce sends a lime shockwave ring
 * (scale 1 + a·9, fade .9 − a·1.1, gone after .85 s); 340 instanced confetti quads burst 450 ms in and on
 * every tap. Reduced motion: one resting ball and a single static ring, no confetti.
 */
export function Celebration({
  ballMap,
  handle,
  reducedMotion,
}: {
  ballMap: THREE.Texture
  handle?: React.MutableRefObject<CelebrationHandle | null>
  reducedMotion: boolean
}) {
  const ball = useRef<THREE.Mesh>(null)
  const inst = useRef<THREE.InstancedMesh>(null)
  const ringGroup = useRef<THREE.Group>(null)
  const bits = useRef<Bit[]>(
    Array.from({ length: N }, () => ({
      x: 0,
      y: -20,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      wx: 0,
      wy: 0,
      wz: 0,
    })),
  )
  const waves = useRef<Array<{ m: THREE.Mesh; a: number }>>([])
  const phase = useRef(0)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const ringGeo = useMemo(() => new THREE.RingGeometry(0.5, 0.7, 48), [])
  const confettiGeo = useMemo(() => new THREE.PlaneGeometry(0.34, 0.17), [])
  const confettiMat = useMemo(
    () => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }),
    [],
  )

  const burst = () => {
    if (reducedMotion) return
    for (const p of bits.current) {
      const a = Math.random() * Math.PI * 2
      const s = Math.random() * 7
      Object.assign(p, {
        x: (Math.random() - 0.5) * 2,
        y: 1.2,
        z: (Math.random() - 0.5) * 2,
        vx: Math.cos(a) * s,
        vz: Math.sin(a) * s,
        vy: 9 + Math.random() * 10,
        rx: Math.random() * 6,
        ry: Math.random() * 6,
        rz: Math.random() * 6,
        wx: (Math.random() - 0.5) * 14,
        wy: (Math.random() - 0.5) * 14,
        wz: (Math.random() - 0.5) * 14,
      })
    }
  }
  const burstRef = useRef(burst)
  burstRef.current = burst

  useEffect(() => {
    const m = inst.current
    if (m) {
      const cols = [THEME.a, THEME.b, THEME.c, THEME.ball, THEME.line]
      for (let i = 0; i < N; i++) m.setColorAt(i, new THREE.Color(cols[i % cols.length]))
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    const t = window.setTimeout(() => burstRef.current(), 450)
    if (handle) handle.current = { burst: () => burstRef.current() }
    return () => {
      window.clearTimeout(t)
      if (handle) handle.current = null
    }
  }, [handle])

  useEffect(
    () => () => {
      ringGeo.dispose()
      confettiGeo.dispose()
      confettiMat.dispose()
      waves.current.forEach((w) => (w.m.material as THREE.Material).dispose())
    },
    [ringGeo, confettiGeo, confettiMat],
  )

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    const b = ball.current
    if (reducedMotion) {
      b?.position.set(0, 0.34, 0)
      return
    }
    const ph = t * 2.6
    const bounce = Math.floor(ph / Math.PI)
    b?.position.set(0, 0.24 + Math.abs(Math.sin(ph)) * 4.4, 0)
    if (bounce !== phase.current && ringGroup.current) {
      phase.current = bounce
      const w = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: THEME.a,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      )
      w.rotation.x = -Math.PI / 2
      w.position.y = 0.2
      ringGroup.current.add(w)
      waves.current.push({ m: w, a: 0 })
    }
    waves.current = waves.current.filter((w) => {
      w.a += dt
      const s = 1 + w.a * 9
      w.m.scale.set(s, s, s)
      ;(w.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.9 - w.a * 1.1)
      if (w.a > 0.85) {
        w.m.removeFromParent()
        ;(w.m.material as THREE.Material).dispose()
        return false
      }
      return true
    })
    const m = inst.current
    if (!m) return
    bits.current.forEach((p, i) => {
      if (p.y > -10) {
        p.vy -= 15 * dt
        const dr = 1 - dt * 0.7
        p.vx *= dr
        p.vz *= dr
        p.vy *= p.vy < 0 ? 1 - dt * 1.6 : 1
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.z += p.vz * dt
        if (p.y < 0.18) {
          p.y = 0.18
          p.vx *= 0.4
          p.vz *= 0.4
          p.vy = 0
          p.wx *= 0.85
          p.wy *= 0.85
          p.wz *= 0.85
          p.rx = Math.PI / 2
        }
        p.rx += p.wx * dt
        p.ry += p.wy * dt
        p.rz += p.wz * dt
      }
      dummy.position.set(p.x, p.y, p.z)
      dummy.rotation.set(p.rx, p.ry, p.rz)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <Ball ref={ball} map={ballMap} />
      <group ref={ringGroup} />
      {reducedMotion ? (
        <mesh geometry={ringGeo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]} scale={3}>
          <meshBasicMaterial
            color={THEME.a}
            transparent
            opacity={0.6}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ) : (
        <instancedMesh ref={inst} args={[confettiGeo, confettiMat, N]} castShadow />
      )}
    </>
  )
}
