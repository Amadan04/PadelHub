import { Instance, Instances } from '@react-three/drei'
import { useEffect, useMemo, type Ref } from 'react'
import * as THREE from 'three'
import { COURT, THEME } from './courtSpec'
import { repeated, type CourtTextures } from './textures'

export type Quality = 'high' | 'low'

const { W, L } = COURT
const Y0 = COURT.glassBase

interface Box {
  pos: [number, number, number]
  scale: [number, number, number]
  rotY?: number
}

/** Static layout of every repeated part, computed once. */
function layout() {
  const lines: Box[] = []
  const ln = (w: number, l: number, x: number, z: number) =>
    lines.push({ pos: [x, COURT.lineY, z], scale: [w, 0.006, l] })
  ln(W, 0.05, 0, L / 2 - 0.025)
  ln(W, 0.05, 0, -L / 2 + 0.025)
  ln(0.05, L, W / 2 - 0.025, 0)
  ln(0.05, L, -W / 2 + 0.025, 0)
  ln(W, 0.05, 0, COURT.serviceFromNet)
  ln(W, 0.05, 0, -COURT.serviceFromNet)
  ln(0.05, COURT.serviceFromNet * 2, 0, 0)

  const glass: Box[] = []
  const pane = (w: number, h: number, x: number, z: number, ry = 0) =>
    glass.push({ pos: [x, Y0 + h / 2, z], scale: [w - 0.04, h, 1], rotY: ry })
  for (let i = 0; i < 4; i++) {
    const x = -W / 2 + 1.25 + i * 2.5
    pane(2.5, 3, x, L / 2)
    pane(2.5, 3, x, -L / 2)
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      pane(2, 3, (sx * W) / 2, sz * (L / 2 - 1), Math.PI / 2)
      pane(2, 2, (sx * W) / 2, sz * (L / 2 - 3), Math.PI / 2)
    }
  }

  const posts: Box[] = []
  const post = (x: number, z: number, h: number) =>
    posts.push({ pos: [x, Y0 + h / 2, z], scale: [0.08, h, 0.08] })
  for (let x = -W / 2; x <= W / 2 + 0.01; x += 2.5) {
    post(x, L / 2 + 0.05, 4)
    post(x, -L / 2 - 0.05, 4)
  }
  for (let z = -L / 2 + 2; z <= L / 2 - 1.99; z += 2) {
    post(W / 2 + 0.05, z, 3)
    post(-W / 2 - 0.05, z, 3)
  }

  const rails: Box[] = []
  const rail = (w: number, x: number, y: number, z: number, ry = 0) =>
    rails.push({ pos: [x, y, z], scale: [w, 0.05, 0.05], rotY: ry })
  for (const z of [L / 2 + 0.05, -L / 2 - 0.05]) {
    rail(W, 0, 4.17, z)
    rail(W, 0, 3.17, z)
  }
  for (const x of [W / 2 + 0.05, -W / 2 - 0.05]) {
    rail(L - 4, x, 3.17, 0, Math.PI / 2)
    rail(L - 4, x, 0.2, 0, Math.PI / 2)
  }
  return { lines, glass, posts, rails }
}

const LAYOUT = layout()

function InstancedBoxes({
  items,
  material,
  castShadow,
  receiveShadow,
  depth = 1,
}: {
  items: Box[]
  depth?: number
  material: THREE.Material
  castShadow?: boolean
  receiveShadow?: boolean
}) {
  return (
    <Instances limit={items.length} material={material} castShadow={castShadow} receiveShadow={receiveShadow}>
      <boxGeometry args={[1, 1, depth]} />
      {items.map((b, i) => (
        <Instance key={i} position={b.pos} scale={b.scale} rotation={[0, b.rotY ?? 0, 0]} />
      ))}
    </Instances>
  )
}

/**
 * One real-dimension padel court: slab, textured turf, lines, glass (transmission on "high"), welded mesh,
 * instanced steel posts and rails, net with tape. `turfRef` exposes the turf material (picker glow).
 */
export function Court({
  textures: X,
  quality = 'high',
  turfRef,
  shadows = true,
}: {
  textures: CourtTextures
  quality?: Quality
  turfRef?: Ref<THREE.MeshStandardMaterial>
  shadows?: boolean
}) {
  const mats = useMemo(() => {
    const steel = new THREE.MeshStandardMaterial({ color: THEME.frame, roughness: 0.38, metalness: 0.85 })
    const line = new THREE.MeshStandardMaterial({ color: THEME.line, roughness: 0.7 })
    const glass =
      quality === 'high'
        ? new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            transmission: 1,
            thickness: 0.012,
            ior: 1.52,
            roughness: 0.04,
            metalness: 0,
            attenuationColor: new THREE.Color(THEME.glassAttenuation),
            attenuationDistance: 0.25,
            specularIntensity: 1,
            envMapIntensity: 1.2,
          })
        : new THREE.MeshStandardMaterial({
            color: 0xdce8f5,
            transparent: true,
            opacity: 0.22,
            roughness: 0.05,
            metalness: 0.2,
            depthWrite: false,
          })
    const meshMat = (rx: number, ry: number) =>
      new THREE.MeshStandardMaterial({
        color: THEME.frame,
        metalness: 0.7,
        roughness: 0.45,
        alphaMap: repeated(X.mesh, rx, ry),
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    const meshBack = meshMat(W / 0.1, 1 / 0.1)
    const meshSide = meshMat((L - 8) / 0.1, 3 / 0.1)
    const net = new THREE.MeshStandardMaterial({
      color: THEME.netMesh,
      roughness: 0.9,
      alphaMap: repeated(X.net, (W + 0.2) / 0.06, 0.84 / 0.06),
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
    return { steel, line, glass, meshBack, meshSide, net }
  }, [X, quality])

  useEffect(
    () => () => {
      for (const m of Object.values(mats)) {
        ;(m as THREE.MeshStandardMaterial).alphaMap?.dispose()
        m.dispose()
      }
    },
    [mats],
  )

  return (
    <group>
      <mesh position={[0, 0.07, 0]} receiveShadow castShadow={shadows}>
        <boxGeometry args={[COURT.slab.w, COURT.slab.h, COURT.slab.l]} />
        <meshStandardMaterial color={COURT.slab.color} roughness={COURT.slab.rough} />
      </mesh>
      <mesh position={[0, COURT.turf.y, 0]} receiveShadow>
        <boxGeometry args={[W, COURT.turf.h, L]} />
        <meshStandardMaterial
          ref={turfRef}
          map={X.turf}
          bumpMap={X.bump}
          bumpScale={COURT.turf.bumpScale}
          roughness={COURT.turf.rough}
          emissive={THEME.a}
          emissiveIntensity={0}
        />
      </mesh>
      <InstancedBoxes items={LAYOUT.lines} material={mats.line} receiveShadow />
      <InstancedBoxes items={LAYOUT.glass} material={mats.glass} depth={0.012} receiveShadow />
      <InstancedBoxes items={LAYOUT.posts} material={mats.steel} castShadow={shadows} />
      <InstancedBoxes items={LAYOUT.rails} material={mats.steel} castShadow={shadows} />
      {[L / 2 + 0.05, -L / 2 - 0.05].map((z) => (
        <mesh key={`mb${z}`} position={[0, 3.67, z]} material={mats.meshBack} castShadow={shadows}>
          <planeGeometry args={[W, 1]} />
        </mesh>
      ))}
      {[W / 2 + 0.05, -W / 2 - 0.05].map((x) => (
        <mesh
          key={`ms${x}`}
          position={[x, 1.67, 0]}
          rotation={[0, Math.PI / 2, 0]}
          material={mats.meshSide}
          castShadow={shadows}
        >
          <planeGeometry args={[L - 8, 3]} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh
          key={`np${s}`}
          position={[s * (W / 2 + 0.1), 0.68, 0]}
          material={mats.steel}
          castShadow={shadows}
        >
          <cylinderGeometry args={[0.045, 0.045, 1.02, 16]} />
        </mesh>
      ))}
      <mesh position={[0, 0.66, 0]} material={mats.net} castShadow={shadows}>
        <planeGeometry args={[W + 0.2, 0.84]} />
      </mesh>
      <mesh position={[0, 1.07, 0]} castShadow={shadows}>
        <boxGeometry args={[W + 0.2, 0.05, 0.015]} />
        <meshStandardMaterial color={0xffffff} roughness={0.6} />
      </mesh>
    </group>
  )
}
