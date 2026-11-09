import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { THEME } from './courtSpec'

/**
 * Court label sprite ("COURT 2" / "FREE"), drawn on a canvas in Archivo condensed so it matches the DOM type
 * exactly (troika SDF text can't use the variable width axis). Redrawn once fonts are ready.
 */
function drawLabel(title: string, sub: string, subInk: string): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 200
  const x = c.getContext('2d')
  if (x) {
    x.fillStyle = THEME.labelBg
    x.beginPath()
    if (x.roundRect) x.roundRect(8, 8, 496, 184, 10)
    else x.rect(8, 8, 496, 184)
    x.fill()
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    try {
      ;(x as CanvasRenderingContext2D & { fontStretch?: string }).fontStretch = 'condensed'
    } catch {
      /* older browsers: normal width */
    }
    x.fillStyle = THEME.labelInk
    x.font = `800 74px "Archivo Variable", Archivo, sans-serif`
    x.fillText(title.toUpperCase(), 256, 80)
    x.fillStyle = subInk
    x.font = `700 44px "Archivo Variable", Archivo, sans-serif`
    x.fillText(sub.toUpperCase(), 256, 148)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

export function CourtLabel({
  title,
  sub,
  ink,
  position,
  emphasis,
}: {
  title: string
  sub: string
  ink: string
  position: [number, number, number]
  emphasis: boolean
}) {
  const [fontsReady, setFontsReady] = useState(false)
  useEffect(() => {
    let live = true
    void document.fonts?.ready.then(() => live && setFontsReady(true))
    return () => {
      live = false
    }
  }, [])
  const map = useMemo(() => drawLabel(title, sub, ink), [title, sub, ink, fontsReady]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => map.dispose(), [map])
  const sprite = useRef<THREE.Sprite>(null)
  useFrame(({ invalidate }) => {
    const s = sprite.current
    if (!s) return
    const k = emphasis ? 1.12 : 1
    const dx = 6.4 * k - s.scale.x
    if (Math.abs(dx) > 1e-3) {
      s.scale.x += dx * 0.2
      s.scale.y += (2.5 * k - s.scale.y) * 0.2
      invalidate()
    }
  })
  return (
    <sprite ref={sprite} position={position} scale={[6.4, 2.5, 1]} renderOrder={10}>
      <spriteMaterial map={map} depthTest={false} transparent />
    </sprite>
  )
}
