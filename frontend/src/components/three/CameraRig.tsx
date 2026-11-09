import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { dampK, nearAngle, ORBIT, portraitFactor, type CamPose } from './courtSpec'

/**
 * Critically damped orbit camera (prototype tick): eases {theta, phi, r, tx} toward the target with
 * k = 1 − 0.0015^dt, drag to orbit, auto-orbit after 2.5 s idle, portrait push-back. With reduced motion it
 * cuts to each new target and never auto-orbits. In demand mode it keeps invalidating until settled.
 */
export function CameraRig({
  target,
  intro,
  auto = false,
  autoSpeed = 0.09,
  reducedMotion,
  onTap,
}: {
  target: CamPose
  /** first frame pose (the prototype starts pulled back and glides in) */
  intro?: CamPose
  auto?: boolean
  autoSpeed?: number
  reducedMotion: boolean
  /** click/tap without dragging (< 6 px) */
  onTap?: () => void
}) {
  const { camera, gl, invalidate, size } = useThree()
  const cam = useRef<CamPose>({ ...(reducedMotion || !intro ? target : intro) })
  const goal = useRef<CamPose>({ ...target })
  const drag = useRef<{ x: number; y: number; m: number } | null>(null)
  const lastInput = useRef(0)
  const tapRef = useRef(onTap)
  tapRef.current = onTap

  useEffect(() => {
    goal.current = { ...target, theta: nearAngle(cam.current.theta, target.theta) }
    if (reducedMotion) cam.current = { ...goal.current }
    invalidate()
  }, [target.theta, target.phi, target.r, target.tx, reducedMotion, invalidate]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = gl.domElement
    el.style.touchAction = 'none'
    el.style.cursor = 'grab'
    const down = (e: PointerEvent) => {
      drag.current = { x: e.clientX, y: e.clientY, m: 0 }
      el.setPointerCapture?.(e.pointerId)
      el.style.cursor = 'grabbing'
      lastInput.current = performance.now()
    }
    const move = (e: PointerEvent) => {
      const d = drag.current
      if (!d) return
      const dx = e.clientX - d.x
      const dy = e.clientY - d.y
      d.x = e.clientX
      d.y = e.clientY
      d.m += Math.abs(dx) + Math.abs(dy)
      goal.current.theta -= dx * ORBIT.dragTheta
      goal.current.phi = Math.max(ORBIT.phiMin, Math.min(ORBIT.phiMax, goal.current.phi - dy * ORBIT.dragPhi))
      if (reducedMotion) cam.current = { ...goal.current }
      lastInput.current = performance.now()
      invalidate()
    }
    const up = () => {
      const d = drag.current
      drag.current = null
      el.style.cursor = 'grab'
      if (d && d.m < 6) tapRef.current?.()
    }
    const cancel = () => {
      drag.current = null
      el.style.cursor = 'grab'
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', cancel)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', cancel)
    }
  }, [gl, invalidate, reducedMotion])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const idle = performance.now() - lastInput.current > ORBIT.idleMs
    if (auto && !reducedMotion && idle && !drag.current) goal.current.theta += dt * autoSpeed
    const c = cam.current
    const g = goal.current
    const k = dampK(dt)
    let moving = false
    for (const key of ['theta', 'phi', 'r', 'tx'] as const) {
      const d = g[key] - c[key]
      if (Math.abs(d) > 1e-4) moving = true
      c[key] += d * k
    }
    const rr = c.r * portraitFactor(size.width / Math.max(1, size.height))
    camera.position.set(
      c.tx + rr * Math.sin(c.phi) * Math.sin(c.theta),
      rr * Math.cos(c.phi) + 0.5,
      rr * Math.sin(c.phi) * Math.cos(c.theta),
    )
    camera.lookAt(c.tx, 0.5, 0)
    if (moving || (auto && !reducedMotion)) invalidate()
  })

  return null
}
