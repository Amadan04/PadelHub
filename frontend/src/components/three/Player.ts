import * as THREE from 'three'

export interface PlayerRig {
  g: THREE.Group
  body: THREE.Group
  armR: THREE.Group
  armL: THREE.Group
  legs: Array<THREE.Group & { userData: { knee: THREE.Group } }>
  home: number
  side: number
  vx: number
  sw: number
  dispose: () => void
}

/**
 * Articulated padel player (prototype `player()`): capsule legs with knees, shorts, torso, head + cap, arms,
 * racket with a rim in the shirt colour. Animated by the rally in Rally.tsx.
 */
export function makePlayer(shirt: number, x: number, z: number): PlayerRig {
  const skin = new THREE.MeshStandardMaterial({ color: 0xb98762, roughness: 0.6 })
  const sh = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.75 })
  const dk = new THREE.MeshStandardMaterial({ color: 0x14202e, roughness: 0.8 })
  const shoe = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.5 })
  const face = new THREE.MeshStandardMaterial({ color: 0x1a2533, roughness: 0.35, metalness: 0.2 })
  const rimM = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.4 })
  const geoms: THREE.BufferGeometry[] = []
  const track = <G extends THREE.BufferGeometry>(g: G) => (geoms.push(g), g)
  const cap = (r: number, l: number, m: THREE.Material) => {
    const x = new THREE.Mesh(track(new THREE.CapsuleGeometry(r, l, 4, 12)), m)
    x.castShadow = true
    return x
  }
  const g = new THREE.Group()
  const body = new THREE.Group()
  g.add(body)
  const legs = [-1, 1].map((s) => {
    const p = new THREE.Group() as PlayerRig['legs'][number]
    p.position.set(s * 0.11, 0.92, 0)
    const th = cap(0.085, 0.34, skin)
    th.position.y = -0.25
    const knee = new THREE.Group()
    knee.position.y = -0.47
    const sn = cap(0.065, 0.34, skin)
    sn.position.y = -0.2
    const so = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.08, 0.27)), shoe)
    so.position.set(0, -0.41, 0.05)
    so.castShadow = true
    knee.add(sn, so)
    p.add(th, knee)
    body.add(p)
    p.userData.knee = knee
    return p
  })
  const shorts = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.23, 0.3, 16)), dk)
  shorts.position.y = 0.86
  shorts.castShadow = true
  body.add(shorts)
  const torso = cap(0.18, 0.4, sh)
  torso.position.y = 1.3
  torso.scale.set(1.12, 1, 0.72)
  body.add(torso)
  const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.115, 20, 16)), skin)
  head.position.y = 1.83
  head.castShadow = true
  body.add(head)
  const hat = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.12, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2.1)),
    dk,
  )
  hat.position.y = 1.85
  body.add(hat)
  const arm = (s: number) => {
    const p = new THREE.Group()
    p.position.set(s * 0.27, 1.56, 0)
    const a = cap(0.048, 0.5, skin)
    a.position.y = -0.3
    p.add(a)
    body.add(p)
    return p
  }
  const armR = arm(1)
  const armL = arm(-1)
  const rk = new THREE.Group()
  rk.position.y = -0.58
  armR.add(rk)
  const handle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.02, 0.16, 10)), dk)
  handle.position.y = -0.06
  rk.add(handle)
  const fc = new THREE.Mesh(track(new THREE.CylinderGeometry(0.13, 0.13, 0.036, 32)), face)
  fc.scale.set(1, 1, 1.12)
  fc.rotation.x = Math.PI / 2
  fc.position.y = -0.31
  fc.castShadow = true
  rk.add(fc)
  const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.135, 0.012, 8, 40)), rimM)
  rim.scale.set(1, 1.12, 1)
  rim.position.y = -0.31
  rk.add(rim)
  armL.rotation.set(-0.5, 0, -0.25)
  armR.rotation.x = -0.5
  g.rotation.y = z < 0 ? 0 : Math.PI
  g.position.set(x, 0.17, z)
  return {
    g,
    body,
    armR,
    armL,
    legs,
    home: x,
    side: Math.sign(z),
    vx: 0,
    sw: 0,
    dispose: () => {
      geoms.forEach((x) => x.dispose())
      ;[skin, sh, dk, shoe, face, rimM].forEach((m) => m.dispose())
    },
  }
}
