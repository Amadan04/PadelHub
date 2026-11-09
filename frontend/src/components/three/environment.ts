import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import * as THREE from 'three'

/** Generated PMREM "studio room" environment (prototype makeEnv): grey box, floor and four soft lamps. */
export function makeStudioEnv(gl: THREE.WebGLRenderer): THREE.Texture {
  const pm = new THREE.PMREMGenerator(gl)
  const s = new THREE.Scene()
  const room = new THREE.Mesh(
    new THREE.BoxGeometry(60, 30, 60),
    new THREE.MeshBasicMaterial({ color: 0xb9c2cc, side: THREE.BackSide }),
  )
  room.position.y = 12
  s.add(room)
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: 0x8c949c }))
  fl.rotation.x = -Math.PI / 2
  fl.position.y = -2.9
  s.add(fl)
  const lamp = (w: number, d: number, x: number, y: number, z: number, k: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(1, 1, 1).multiplyScalar(k),
        side: THREE.DoubleSide,
      }),
    )
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    s.add(m)
  }
  lamp(22, 8, 0, 26, 0, 4)
  lamp(10, 10, 24, 12, 10, 3.2)
  lamp(10, 10, -24, 10, -14, 2.2)
  lamp(14, 6, 6, 8, -28, 1.8)
  const target = pm.fromScene(s, 0.035)
  pm.dispose()
  s.traverse((o) => {
    const m = o as THREE.Mesh
    m.geometry?.dispose()
    ;(m.material as THREE.Material | undefined)?.dispose()
  })
  return target.texture
}

/** Sets scene.environment to the studio env for this canvas; disposes it on unmount. */
export function StudioEnvironment() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    const env = makeStudioEnv(gl)
    scene.environment = env
    return () => {
      scene.environment = null
      env.dispose()
    }
  }, [gl, scene])
  return null
}
