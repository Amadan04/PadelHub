import { ContactShadows } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { CameraRig } from './CameraRig'
import { Celebration, type CelebrationHandle } from './Celebration'
import { Court, type Quality } from './Court'
import { COURT, courtX, LIGHT, THEME, VIEWS, type CamPose, type CourtState } from './courtSpec'
import { StudioEnvironment } from './environment'
import { PickerCourts } from './PickerCourts'
import { Rally, type RallyHandle } from './Rally'
import { acquireTextures, releaseTextures } from './textures'

export type CourtMode = 'hero' | 'picker' | 'celebrate'

export interface CourtSceneProps {
  mode: CourtMode
  /** hero only: onboarding camera preset 0–3 */
  view?: 0 | 1 | 2 | 3
  /** picker: one entry per court, in court order */
  courtStates?: CourtState[]
  selected?: number | null
  bookedText?: string
  onCourtPick?: (index: number) => void
  reducedMotion?: boolean
  quality?: Quality
  shadows?: boolean
}

function useTextures() {
  const tex = useMemo(() => acquireTextures(), [])
  useEffect(() => () => releaseTextures(), [])
  return tex
}

function Lights({ span, shadows }: { span: number; shadows: boolean }) {
  const b = Math.max(20, span / 2 + 10)
  return (
    <>
      <hemisphereLight args={[THEME.sky, THEME.gnd, LIGHT.hemi]} />
      <directionalLight
        color={THEME.sun}
        intensity={LIGHT.key}
        position={[...LIGHT.keyPos]}
        castShadow={shadows}
        shadow-mapSize={[LIGHT.shadowMap, LIGHT.shadowMap]}
        shadow-radius={LIGHT.shadowRadius}
        shadow-normalBias={LIGHT.normalBias}
        shadow-bias={LIGHT.bias}
        shadow-camera-left={-b}
        shadow-camera-right={b}
        shadow-camera-top={b}
        shadow-camera-bottom={-b}
        shadow-camera-near={1}
        shadow-camera-far={90}
      />
    </>
  )
}

function Ground({ map }: { map: THREE.Texture }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[200, 48]} />
      <meshStandardMaterial map={map} roughness={0.95} envMapIntensity={0.4} />
    </mesh>
  )
}

/** Background colour, fog, ACES tone mapping and exposure (spec/08 lighting). */
function Atmosphere() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping
    gl.toneMappingExposure = LIGHT.exposure
    gl.outputColorSpace = THREE.SRGBColorSpace
    scene.background = new THREE.Color(THEME.bg)
    scene.fog = new THREE.Fog(THEME.bg, LIGHT.fog[0], LIGHT.fog[1])
    return () => {
      scene.background = null
      scene.fog = null
    }
  }, [gl, scene])
  return null
}

/**
 * The 3D court in one of three modes (spec/08 component API). Rendered inside <CourtCanvas>, which owns the
 * WebGL context, poster, DPR and frame loop.
 */
export default function CourtScene({
  mode,
  view = 0,
  courtStates = ['free', 'free', 'free'],
  selected = null,
  bookedText = 'Booked',
  onCourtPick,
  reducedMotion = false,
  quality = 'high',
  shadows = true,
}: CourtSceneProps) {
  const X = useTextures()
  const rally = useRef<RallyHandle | null>(null)
  const party = useRef<CelebrationHandle | null>(null)
  const n = mode === 'picker' ? Math.max(1, courtStates.length) : 1
  const sel = selected !== null && selected >= 0 && selected < n ? selected : null

  let target: CamPose
  let intro: CamPose
  let auto = false
  let autoSpeed = 0.09
  if (mode === 'picker') {
    target = { theta: 0.42, phi: 0.92, r: 14 + n * 8.5, tx: 0 }
    if (sel !== null && n > 1) target = { ...target, tx: courtX(sel, n), r: 26 }
    intro = { ...target, r: target.r * 1.6, phi: 0.5 }
  } else if (mode === 'hero') {
    const v = VIEWS[view] ?? VIEWS[0]!
    target = { ...v, tx: 0 }
    intro = { ...target, r: target.r * 1.8, phi: 0.35 }
    auto = view === 0
  } else {
    target = { theta: 0.6, phi: 1.02, r: 22, tx: 0 }
    intro = { theta: -0.8, phi: 0.22, r: 75, tx: 0 }
    auto = true
    autoSpeed = 0.22
  }

  const onTap =
    mode === 'hero'
      ? () => rally.current?.speedUp()
      : mode === 'celebrate'
        ? () => party.current?.burst()
        : undefined

  return (
    <>
      <Atmosphere />
      <StudioEnvironment />
      <Lights span={n * COURT.spacing} shadows={shadows} />
      <Ground map={X.conc} />
      <CameraRig
        target={target}
        intro={intro}
        auto={auto}
        autoSpeed={autoSpeed}
        reducedMotion={reducedMotion}
        onTap={onTap}
      />
      {mode === 'picker' ? (
        <PickerCourts
          textures={X}
          states={courtStates}
          selected={sel}
          bookedText={bookedText}
          onCourtPick={onCourtPick}
          reducedMotion={reducedMotion}
          quality={quality}
          shadows={shadows}
        />
      ) : (
        <>
          <Court textures={X} quality={quality} shadows={shadows} />
          {/* polish (08-3d #1): soft contact shadow under the slab, rendered once (the court never moves) */}
          {quality === 'high' && (
            <ContactShadows
              frames={1}
              position={[0, 0.005, 0]}
              scale={[COURT.slab.w + 6, COURT.slab.l + 6]}
              opacity={0.35}
              blur={2.4}
              far={4}
              resolution={512}
            />
          )}
        </>
      )}
      {mode === 'hero' && <Rally ballMap={X.ball} handle={rally} reducedMotion={reducedMotion} />}
      {mode === 'celebrate' && <Celebration ballMap={X.ball} handle={party} reducedMotion={reducedMotion} />}
    </>
  )
}
