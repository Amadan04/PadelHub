import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { Ball } from './Ball'
import { Court, type Quality } from './Court'
import { COURT, courtX, THEME, type CourtState } from './courtSpec'
import { CourtLabel } from './Label'
import type { CourtTextures } from './textures'

const finePointer = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches

/**
 * Picker mode (club page, manager floor): N courts 13 m apart. Booked/blocked courts get a 62 % ink overlay,
 * hover makes the turf glow (fine pointers), the selected court gets a pulsing lime outline (static with
 * reduced motion) and a bouncing ball. Clicks that moved < 6 px call onCourtPick (booked courts too: the page
 * opens the waitlist sheet). Animations run on demand: a 30 fps invalidate only while something moves.
 */
export function PickerCourts({
  textures,
  states,
  selected,
  bookedText,
  onCourtPick,
  reducedMotion,
  quality,
  shadows,
}: {
  textures: CourtTextures
  states: CourtState[]
  selected: number | null
  bookedText: string
  onCourtPick?: (index: number) => void
  reducedMotion: boolean
  quality: Quality
  shadows: boolean
}) {
  const n = Math.max(1, states.length)
  const [hover, setHover] = useState(-1)
  const turfs = useRef<Array<THREE.MeshStandardMaterial | null>>([])
  const ring = useRef<THREE.LineSegments>(null)
  const ball = useRef<THREE.Mesh>(null)
  const pending = useRef(false)

  const ringGeo = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(11.4, 0.5, 21.4)), [])
  useEffect(() => () => ringGeo.dispose(), [ringGeo])

  useFrame(({ clock, invalidate }) => {
    const t = clock.elapsedTime
    let busy = false
    turfs.current.forEach((m, i) => {
      if (!m) return
      const tgt =
        i === selected ? (reducedMotion ? 0.3 : 0.3 + Math.sin(t * 4) * 0.08) : i === hover ? 0.16 : 0
      const d = tgt - m.emissiveIntensity
      if (Math.abs(d) > 1e-3) busy = true
      m.emissiveIntensity += d * 0.15
    })
    if (ring.current) {
      ;(ring.current.material as THREE.LineBasicMaterial).opacity = reducedMotion
        ? 1
        : 0.55 + 0.45 * Math.sin(t * 5)
    }
    if (ball.current && selected !== null) {
      const x = courtX(selected, n)
      ball.current.position.set(x, reducedMotion ? 0.34 : 0.24 + Math.abs(Math.sin(t * 3.2)) * 2.6, 3)
    }
    if (selected !== null && !reducedMotion) busy = true
    // demand mode: keep animating at ~30 fps only while something moves
    if (busy && !pending.current) {
      pending.current = true
      window.setTimeout(() => {
        pending.current = false
        invalidate()
      }, 33)
    }
  })

  const pick = (i: number) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta < 6) onCourtPick?.(i)
  }

  return (
    <>
      {states.map((st, i) => {
        const x = courtX(i, n)
        const taken = st !== 'free'
        const isSel = i === selected
        const sub = taken ? (st === 'blocked' ? 'Closed' : bookedText) : isSel ? 'Selected' : 'Free'
        const ink = taken ? THEME.bookedInk : isSel ? THEME.selInk : THEME.freeInk
        return (
          <group key={i}>
            <group position={[x, 0, 0]}>
              <Court
                textures={textures}
                quality={quality}
                shadows={shadows}
                turfRef={(m) => {
                  turfs.current[i] = m
                }}
              />
              {/* hit area (the apron) */}
              <mesh
                position={[0, 0.15, 0]}
                onClick={pick(i)}
                onPointerOver={(e) => {
                  e.stopPropagation()
                  if (finePointer()) {
                    setHover(i)
                    ;(e.nativeEvent.target as HTMLElement).style.cursor = 'pointer'
                  }
                }}
                onPointerOut={(e) => {
                  setHover((h) => (h === i ? -1 : h))
                  ;(e.nativeEvent.target as HTMLElement).style.cursor = 'grab'
                }}
              >
                <boxGeometry args={[COURT.W + 1.2, 0.3, COURT.L + 1.2]} />
                <meshBasicMaterial visible={false} />
              </mesh>
              <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={taken}>
                <planeGeometry args={[COURT.W, COURT.L]} />
                <meshBasicMaterial color={THEME.booked} transparent opacity={0.62} depthWrite={false} />
              </mesh>
            </group>
            <CourtLabel
              title={`Court ${i + 1}`}
              sub={sub}
              ink={ink}
              position={[x, 5.4, -10.4]}
              emphasis={i === hover || isSel}
            />
          </group>
        )
      })}
      {selected !== null && selected < n && (
        <>
          <lineSegments ref={ring} geometry={ringGeo} position={[courtX(selected, n), 0.3, 0]}>
            <lineBasicMaterial color={THEME.a} transparent />
          </lineSegments>
          <Ball ref={ball} map={textures.ball} />
        </>
      )}
    </>
  )
}
