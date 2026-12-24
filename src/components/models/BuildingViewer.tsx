// BuildingViewer — responsive interactive Three.js architectural scene.
// Separated from analysis logic: receives an optional completed AnalysisResult
// and renders normal architectural materials unless a completed analysis mode
// (heat / solar / ventilation) is explicitly active.
import React, { useMemo, useRef, useState, useEffect, Suspense } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, ContactShadows, Environment, Lightformer, Gltf, Fbx } from '@react-three/drei'
import * as THREE from 'three'
import type { AnalysisResult, BuildingInfo, Materials, Openings } from '@/types'
import { BuildingFloor } from './BuildingFloor'
import { PitchedRoof, FlatRoof } from './Roof'
import { ThermalMaterial, getPalette } from './ThermalMaterial'
import { AirflowVisualization } from './AirflowVisualization'
import { SolarOverlay } from './SolarOverlay'
import { Button } from '@/components/common/Button'
import { RefreshCw } from 'lucide-react'
import {
  buildSurfaceCatalog,
  deriveModelKind,
  SUN_POSITIONS,
  type ModelKind,
  type TimeOfDay,
  type ViewerMode,
} from '@/utils/building-model'

export interface BuildingViewerProps {
  mode?: ViewerMode | 'overall' | 'cooling'
  building?: BuildingInfo
  materials?: Materials
  openings?: Openings
  modelKind?: ModelKind
  modelUrl?: string | null
  analysisResult?: AnalysisResult | null
  timeOfDay?: TimeOfDay
  selectedSurfaceId?: string | null
  highlightedSurfaceId?: string | null
  onSelectSurface?: (id: string, name: string) => void
  showAirflow?: boolean
  ventilationFloor?: number | 'all'
  showControls?: boolean
  className?: string
}

type CameraPreset = 'iso' | 'front' | 'side' | 'top'

const MODEL_DIMENSIONS: Record<ModelKind, { width: number; depth: number; floors: number; floorHeight: number }> = {
  residential: { width: 11.6, depth: 8.8, floors: 2, floorHeight: 3.2 },
  office: { width: 14.2, depth: 10.0, floors: 2, floorHeight: 3.75 },
  apartment: { width: 12.8, depth: 9.4, floors: 3, floorHeight: 3.1 },
}

function hasWebGL(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

interface SceneProps {
  modelKind: ModelKind
  width: number
  depth: number
  floors: number
  floorHeight: number
  palette: ReturnType<typeof import('./ThermalMaterial').getPalette>
  mode: ViewerMode
  analysisResult: AnalysisResult | null
  timeOfDay: TimeOfDay
  selectedSurfaceId: string | null
  highlightedSurfaceId: string | null
  onSelectSurface?: (id: string, name: string) => void
  showAirflow: boolean
  ventilationFloor: number | 'all'
  externalShading: boolean
  preset: CameraPreset
  zoomSignal: { dir: number; seq: number }
  resetSignal: number
}

function Scene({
  modelKind,
  width,
  depth,
  floors,
  floorHeight,
  palette,
  mode,
  analysisResult,
  timeOfDay,
  selectedSurfaceId,
  highlightedSurfaceId,
  onSelectSurface,
  showAirflow,
  ventilationFloor,
  externalShading,
  preset,
  zoomSignal,
  resetSignal,
}: SceneProps) {
  const controlsRef = useRef<React.ElementRef<typeof OrbitControls>>(null)
  const { camera } = useThree()
  const sun = SUN_POSITIONS[timeOfDay]
  const az = (sun.azimuth * Math.PI) / 180
  const alt = (sun.altitude * Math.PI) / 180
  const totalHeight = floors * floorHeight + (modelKind === 'residential' ? 1.9 : 2.2)
  const span = Math.max(width, depth, totalHeight)
  const sunPos: [number, number, number] = [
    Math.cos(alt) * Math.sin(az) * span * 1.5,
    Math.max(3.5, Math.sin(alt) * span * 1.5),
    Math.cos(alt) * Math.cos(az) * span * 1.5,
  ]
  const catalog = useMemo(() => buildSurfaceCatalog(floors), [floors])
  const roofSurface = catalog.find((s) => s.id === 'roof-main')!

  const presetPosition = (p: CameraPreset): [number, number, number] => {
    switch (p) {
      case 'front':
        return [0, totalHeight * 0.62, span * 1.75]
      case 'side':
        return [span * 1.75, totalHeight * 0.62, 0]
      case 'top':
        return [0.01, span * 1.9, 0.01]
      default:
        return [span * 1.25, totalHeight * 1.25 + 2.2, span * 1.35]
    }
  }

  useEffect(() => {
    if (preset === 'iso' && resetSignal === 0) return
    camera.position.set(...presetPosition(preset))
    camera.lookAt(0, totalHeight * 0.42, 0)
    controlsRef.current?.target.set(0, totalHeight * 0.42, 0)
    controlsRef.current?.update()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, resetSignal, span])

  useEffect(() => {
    if (zoomSignal.seq === 0) return
    const controls = controlsRef.current
    if (!controls) return
    const target = controls.target
    const offset = camera.position.clone().sub(target)
    const factor = zoomSignal.dir > 0 ? 0.82 : 1.22
    const nextLen = Math.max(6, Math.min(span * 3.2, offset.length() * factor))
    offset.setLength(nextLen)
    camera.position.copy(target).add(offset)
    controls.update()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomSignal.seq])

  const effectiveMode: ViewerMode =
    mode === 'heat' || mode === 'solar' || mode === 'ventilation'
      ? analysisResult
        ? mode
        : 'normal'
      : 'normal'

  return (
    <>
      <color attach="background" args={[effectiveMode === 'heat' ? '#eef3f8' : '#eaf0f5']} />
      <fog attach="fog" args={['#eaf0f5', span * 3.2, span * 7]} />

      <ambientLight intensity={effectiveMode === 'solar' ? 0.35 : 0.85} />
      <hemisphereLight args={['#e8f2ff', '#b8b0a2', 0.55]} />
      <directionalLight
        position={sunPos}
        intensity={sun.intensity * (effectiveMode === 'solar' ? 1.25 : 1)}
        color={timeOfDay === 'evening' ? '#ffb074' : timeOfDay === 'morning' ? '#fff0cb' : '#fffaf0'}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-span * 1.5}
        shadow-camera-right={span * 1.5}
        shadow-camera-top={span * 1.5}
        shadow-camera-bottom={-span * 1.5}
        shadow-camera-near={0.5}
        shadow-camera-far={span * 6}
        shadow-bias={-0.0003}
      />
      <Suspense fallback={null}>
        <Environment resolution={64}>
          <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[0, 12, 0]} scale={[20, 20, 1]} />
          <Lightformer form="ring" intensity={0.6} color="#dce8f6" position={[10, 6, -10]} scale={10} />
        </Environment>
      </Suspense>

      {/* Site ground & subtle landscaping context */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[span * 6, span * 6]} />
        <meshStandardMaterial color={palette.ground} roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
        <planeGeometry args={[width + 6.5, depth + 7]} />
        <meshStandardMaterial color="#d1d9df" roughness={0.92} />
      </mesh>
      {/* Driveway / approach path to the shaded north entrance */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -depth / 2 - 3.6]} receiveShadow>
        <planeGeometry args={[3.4, 6.4]} />
        <meshStandardMaterial color="#bfc6cc" roughness={0.9} />
      </mesh>
      {/* Site boundary planting */}
      {[
        [-width / 2 - 2.4, -depth / 2 - 1.6],
        [width / 2 + 2.4, -depth / 2 - 1.6],
        [-width / 2 - 2.4, depth / 2 + 1.8],
        [width / 2 + 2.4, depth / 2 + 1.8],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.55, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.12, 1.1, 8]} />
            <ThermalMaterial color="#80654b" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.65, 0]} castShadow>
            <sphereGeometry args={[0.72, 12, 10]} />
            <ThermalMaterial color="#6b8e5b" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Floors */}
      {Array.from({ length: floors }, (_, i) => (
        <BuildingFloor
          key={i}
          floorIndex={i}
          width={width}
          depth={depth}
          floorHeight={floorHeight}
          modelKind={modelKind}
          palette={palette}
          mode={effectiveMode}
          analysisResult={analysisResult}
          timeOfDay={timeOfDay}
          selectedSurfaceId={selectedSurfaceId}
          highlightedSurfaceId={highlightedSurfaceId}
          onSelectSurface={onSelectSurface}
          hasRoofAbove={i === floors - 1}
          externalShading={externalShading}
        />
      ))}

      {/* Distinct roof typology per model */}
      {modelKind === 'residential' ? (
        <PitchedRoof
          width={width}
          depth={depth}
          baseY={floors * floorHeight}
          palette={palette}
          mode={effectiveMode}
          analysisResult={analysisResult}
          timeOfDay={timeOfDay}
          roofSurface={roofSurface}
          onSelect={onSelectSurface}
        />
      ) : (
        <FlatRoof
          width={width}
          depth={depth}
          baseY={floors * floorHeight}
          palette={palette}
          mode={effectiveMode}
          analysisResult={analysisResult}
          timeOfDay={timeOfDay}
          roofSurface={roofSurface}
          onSelect={onSelectSurface}
          penthouse={modelKind === 'apartment'}
          pergola={modelKind === 'office'}
        />
      )}

      {/* Analysis-only overlays — never rendered before completion */}
      {effectiveMode === 'solar' && <SolarOverlay timeOfDay={timeOfDay} />}
      {effectiveMode === 'ventilation' && analysisResult?.ventilation && (
        <AirflowVisualization
          ventilation={analysisResult.ventilation}
          showAirflow={showAirflow}
          floor={ventilationFloor}
          floors={floors}
          floorHeight={floorHeight}
          width={width}
        />
      )}

      <ContactShadows
        position={[0, 0.02, 0]}
        opacity={0.42}
        scale={span * 2.4}
        blur={2.2}
        far={span}
        resolution={512}
        color="#3d4c5c"
      />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={span * 0.55}
        maxDistance={span * 3.2}
        maxPolarAngle={Math.PI / 2 - 0.03}
        target={[0, totalHeight * 0.42, 0]}
      />
    </>
  )
}

export function BuildingViewer({
  mode = 'normal',
  building,
  materials,
  openings,
  modelKind: explicitKind,
  modelUrl = null,
  analysisResult = null,
  timeOfDay = 'afternoon',
  selectedSurfaceId = null,
  highlightedSurfaceId = null,
  onSelectSurface,
  showAirflow = true,
  ventilationFloor = 'all',
  showControls = true,
  className = '',
}: BuildingViewerProps) {
  const modelKind = explicitKind ?? deriveModelKind(null, null)
  const dims = MODEL_DIMENSIONS[modelKind]
  const floors = Math.max(1, Math.min(5, building?.floors || dims.floors))
  const floorHeight = building?.height && building.height > floors * 2
    ? Math.min(4.2, Math.max(2.8, building.height / floors))
    : dims.floorHeight
  const palette = useMemo(() => getPalette(materials), [materials])
  const [preset, setPreset] = useState<CameraPreset>('iso')
  const [zoomSignal, setZoomSignal] = useState({ dir: 0, seq: 0 })
  const [resetSignal, setResetSignal] = useState(0)
  const [webglOk] = useState(() => hasWebGL())
  const [modelLoadError, setModelLoadError] = useState(false)
  const [webglContextLost, setWebglContextLost] = useState(false)
  const ext = modelUrl ? modelUrl.split('.').pop()?.toLowerCase() : ''
  const isGltf = ext === 'gltf' || ext === 'glb'
  const isFbx = ext === 'fbx'

  if (!webglOk) {
    return (
      <div className={`w-full h-full flex items-center justify-center bg-neutral-100 text-center p-6 ${className}`}>
        <div className="max-w-sm">
          <div className="text-sm font-semibold text-navy-900 mb-1">3D viewer unavailable</div>
          <p className="text-xs text-neutral-600">
            WebGL is not available in this browser. Enable hardware acceleration to view the interactive building.
            Simulated analysis results remain available below.
          </p>
        </div>
      </div>
    )
  }

  // WebGL context loss recovery — large FBX/GLB models can exhaust GPU memory.
  // Listen for context lost/restored so we can show a recovery message and
  // fall back to the procedural building instead of a blank canvas.
  useEffect(() => {
    const handleContextLost = (event: Event) => {
      event.preventDefault()
      setWebglContextLost(true)
      setModelLoadError(true)
    }
    const handleContextRestored = () => {
      setWebglContextLost(false)
    }

    const canvas = document.querySelector('canvas')
    if (canvas) {
      canvas.addEventListener('webglcontextlost', handleContextLost)
      canvas.addEventListener('webglcontextrestored', handleContextRestored)
    }
    return () => {
      if (canvas) {
        canvas.removeEventListener('webglcontextlost', handleContextLost)
        canvas.removeEventListener('webglcontextrestored', handleContextRestored)
      }
    }
  }, [])

  const normalisedMode: ViewerMode =
    mode === 'heat' || mode === 'solar' || mode === 'ventilation' ? mode : 'normal'

  const cameraPreset = (p: CameraPreset) => {
    setPreset(p)
    setResetSignal((s) => s + 1)
  }

  return (
    <div className={`relative w-full h-full bg-[#eaf0f5] overflow-hidden ${className}`}>
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [18, 13, 19], fov: 40, near: 0.1, far: 200 }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.08
        }}
      >
        {/* Real uploaded 3D model — shown in normal architectural view when a model URL exists */}
        {modelUrl && !modelLoadError && normalisedMode === 'normal' && (isGltf || isFbx) && (
          <Suspense fallback={null}>
            <ModelErrorBoundary onError={() => setModelLoadError(true)}>
              {isGltf ? <Gltf src={modelUrl} /> : <Fbx path={modelUrl} />}
            </ModelErrorBoundary>
          </Suspense>
        )}

        {/* Procedural architectural building — default, analysis modes, or when no real model */}
        {(!modelUrl || modelLoadError || normalisedMode !== 'normal') && (
          <Scene
            modelKind={modelKind}
            width={dims.width}
            depth={dims.depth}
            floors={floors}
            floorHeight={floorHeight}
            palette={palette}
            mode={normalisedMode}
            analysisResult={analysisResult}
            timeOfDay={timeOfDay}
            selectedSurfaceId={selectedSurfaceId}
            highlightedSurfaceId={highlightedSurfaceId}
            onSelectSurface={onSelectSurface}
            showAirflow={showAirflow}
            ventilationFloor={ventilationFloor}
            externalShading={openings?.externalShading ?? true}
            preset={preset}
            zoomSignal={zoomSignal}
            resetSignal={resetSignal}
          />
        )}
      </Canvas>

      {/* WebGL context lost recovery overlay */}
      {webglContextLost && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/90 backdrop-blur-sm text-center p-6">
          <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-600 mb-4">
            <RefreshCw className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-navy-900 mb-2">WebGL context lost</h3>
          <p className="text-xs text-neutral-600 mb-4 max-w-xs mx-auto">
            The graphics context was lost — this can happen with large 3D models
            that exceed GPU memory. Try a smaller or simplified model, then reload the page.
          </p>
          <Button
            variant="primary"
            onClick={() => {
              setWebglContextLost(false)
              setModelLoadError(false)
              window.location.reload()
            }}
          >
            Reload Page
          </Button>
        </div>
      )}

      {/* Viewer control toolbar */}
      {showControls && (
        <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-1 bg-white/92 backdrop-blur border border-neutral-200 rounded-lg p-1 shadow-sm">
            {(['iso', 'front', 'side', 'top'] as CameraPreset[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => cameraPreset(p)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded capitalize transition-colors ${
                  preset === p ? 'bg-navy-900 text-white' : 'text-neutral-700 hover:bg-neutral-100'
                }`}
                aria-label={`${p} camera view`}
              >
                {p === 'iso' ? 'Isometric' : p}
              </button>
            ))}
            <span className="w-px h-4 bg-neutral-200 mx-1" />
            <button
              type="button"
              onClick={() => setZoomSignal((z) => ({ dir: 1, seq: z.seq + 1 }))}
              className="px-2 py-1 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 rounded"
              aria-label="Zoom in"
              title="Zoom in"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => setZoomSignal((z) => ({ dir: -1, seq: z.seq + 1 }))}
              className="px-2 py-1 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 rounded"
              aria-label="Zoom out"
              title="Zoom out"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => cameraPreset('iso')}
              className="px-2.5 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100 rounded"
              aria-label="Reset camera"
            >
              Reset
            </button>
          </div>
          <div className="pointer-events-auto hidden sm:block bg-white/88 backdrop-blur border border-neutral-200 rounded-lg px-2.5 py-1.5 text-[10px] text-neutral-600 shadow-sm">
            Drag to rotate • Scroll to zoom • Right-drag to pan
          </div>
        </div>
      )}
    </div>
  )
}

// Error boundary for real model loading — falls back silently so the
// procedural building can render instead when an uploaded model fails.
class ModelErrorBoundary extends React.Component<
  { children: React.ReactNode; onError: () => void },
  { error: boolean }
> {
  state = { error: false }

  static getDerivedStateFromError() {
    return { error: true }
  }

  componentDidCatch() {
    this.props.onError()
  }

  render() {
    return this.state.error ? null : this.props.children
  }
}

export default BuildingViewer
