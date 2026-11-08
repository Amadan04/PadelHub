import { forwardRef } from 'react'
import type * as THREE from 'three'
import { BALL_R, THEME } from './courtSpec'

/** Felt ball: physical material with sheen and the seam texture. Position/scale are driven by the parent. */
export const Ball = forwardRef<THREE.Mesh, { map: THREE.Texture; visible?: boolean }>(function Ball(
  { map, visible = true },
  ref,
) {
  return (
    <mesh ref={ref} castShadow visible={visible}>
      <sphereGeometry args={[BALL_R, 32, 20]} />
      <meshPhysicalMaterial
        map={map}
        roughness={0.95}
        sheen={1}
        sheenRoughness={0.6}
        sheenColor={THEME.ballSheen}
        envMapIntensity={0.6}
      />
    </mesh>
  )
})
