import { PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useState } from 'react'
import CourtScene, { type CourtSceneProps } from './CourtScene'

export interface CourtStageProps extends CourtSceneProps {
  frameloop: 'always' | 'demand' | 'never'
  onReady: () => void
  /** 'lost': the GPU dropped the WebGL context (the caller may retry); 'slow': frame rate never recovered */
  onFail: (reason: 'lost' | 'slow') => void
  /** keep the canvas for screenshots (poster generation) */
  preserveDrawingBuffer?: boolean
}

/**
 * The WebGL part (lazy chunk with three / R3F / drei). Phones start on the light tier. DPR is capped at 1.75; PerformanceMonitor drops to
 * DPR 1, no shadows and simple glass when FPS falls, and gives up (poster) if it keeps flip-flopping.
 * A lost WebGL context is reported as 'lost' so the caller can mount a fresh canvas.
 */
export default function CourtStage({
  frameloop,
  onReady,
  onFail,
  preserveDrawingBuffer,
  ...scene
}: CourtStageProps) {
  // phones (coarse pointer) start on the light tier: DPR 1, no shadow maps, simple glass. Soft-shadow shader
  // compilation and 1.75x fill were most of the main-thread cost on slow mobile CPUs (Lighthouse, P8)
  const [low, setLow] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches,
  )
  return (
    <Canvas
      aria-hidden="true"
      tabIndex={-1}
      frameloop={frameloop}
      dpr={low ? 1 : [1, 1.75]}
      shadows={low ? false : 'soft'}
      camera={{ fov: 40, near: 0.1, far: 500, position: [20, 20, 20] }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: Boolean(preserveDrawingBuffer),
      }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault()
          onFail('lost')
        })
        requestAnimationFrame(() => onReady())
      }}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <PerformanceMonitor onDecline={() => setLow(true)} flipflops={3} onFallback={() => onFail('slow')} />
      <CourtScene {...scene} quality={low ? 'low' : 'high'} shadows={!low} />
    </Canvas>
  )
}
