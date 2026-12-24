import {
  useRef,
  useState,
  useEffect,
  useMemo,
} from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { BuildingInfo, Materials, Openings } from '@/types'

const SIM_LABEL = 'Simulated — Demonstration Data'

type ViewMode = 'overall' | 'heat' | 'solar' | 'ventilation' | 'cooling'

interface BuildingSurface {
  id: string
  name: string
  orientation: 'north' | 'south' | 'east' | 'west' | 'roof' | 'horizontal'
  position: [number, number, number]
  rotation: [number, number, number]
  size: [number, number, number]
  color: string
}

function generateBuildingSurfaces(
  building: BuildingInfo,
  materials: Materials,
): BuildingSurface[] {
  const floors = building.floors || 2
  const width = building.width || 10
  const depth = building.length || 14
  const height = building.height || 7.5
  const floorHeight = height / floors

  const surfaces: BuildingSurface[] = []

  const wallColour =
    materials.externalWall === 'reinforced-concrete' || materials.externalWall === 'concrete-block'
      ? '#94a3b8'
      : '#cbd5e1'

  const facades = [
    { name: 'North Wall', orientation: 'north' as const, x: 0, z: -depth / 2, rz: 0 },
    { name: 'South Wall', orientation: 'south' as const, x: 0, z: depth / 2, rz: Math.PI },
    { name: 'East Wall', orientation: 'east' as const, x: width / 2, z: 0, rz: Math.PI / 2 },
    { name: 'West Wall', orientation: 'west' as const, x: -width / 2, z: 0, rz: -Math.PI / 2 },
  ]

  facades.forEach((facade) => {
    for (let f = 0; f < floors; f++) {
      const y = floorHeight * f + floorHeight / 2
      surfaces.push({
        id: `wall-${facade.orientation}-f${f}`,
        name: `${facade.name} (Floor ${f + 1})`,
        orientation: facade.orientation,
        position: [facade.x, y, facade.z],
        rotation: [0, facade.rz, 0],
        size: [width, floorHeight, 0.2],
        color: wallColour,
      })
    }
  })

  surfaces.push({
    id: 'roof-surface',
    name: 'Roof Surface',
    orientation: 'roof',
    position: [0, height + 0.3, 0],
    rotation: [0, 0, 0],
    size: [width + 1, depth + 1, 0.3],
    color: materials.roofFinish === 'white-reflective' ? '#f8fafc' : '#64748b',
  })

  surfaces.push({
    id: 'ground-slab',
    name: 'Ground Slab',
    orientation: 'horizontal',
    position: [0, -0.2, 0],
    rotation: [-Math.PI / 2, 0, 0],
    size: [width + 2, depth + 2, 0.4],
    color: '#94a3b8',
  })

  return surfaces
}

function thermalColorHex(t: number, tMin: number, tMax: number): number {
  const ratio = Math.max(0, Math.min(1, (t - tMin) / (tMax - tMin || 1)))
  const stops: [number, number][] = [
    [0.0, 0x08306b],
    [0.2, 0x08589e],
    [0.4, 0x2b8cbe],
    [0.5, 0x7fcdbb],
    [0.6, 0xfd8d3c],
    [0.8, 0xf03b20],
    [1.0, 0xbd0026],
  ]
  for (let i = 0; i < stops.length - 1; i++) {
    if (ratio >= stops[i][0] && ratio <= stops[i + 1][0]) {
      const local = (ratio - stops[i][0]) / (stops[i + 1][0] - stops[i][0])
      const c1 = new THREE.Color(stops[i][1])
      const c2 = new THREE.Color(stops[i + 1][1])
      return c1.lerp(c2, local).getHex()
    }
  }
  return 0xbd0026
}

function AirflowParticle({ start, end, speed = 1 }: { start: number[]; end: number[]; speed?: number }) {
  const ref = useRef<THREE.Mesh>(null)
  const [progress, setProgress] = useState(Math.random())

  useFrame((_state, delta) => {
    const next = (progress + delta * speed * 0.5) % 1
    setProgress(next)
    if (ref.current) {
      ref.current.position.lerpVectors(
        new THREE.Vector3(...start),
        new THREE.Vector3(...end),
        next,
      )
    }
  })

  const color = useMemo(() => new THREE.Color('#38bdf8'), [])
  return (
    <mesh
      ref={ref}
      position={new THREE.Vector3(...start)}
    >
      <sphereGeometry args={[0.06, 8, 8]} />
      <meshBasicMaterial color={color} transparent opacity={0.8} />
    </mesh>
  )
}

function BuildingSurfaceMesh({
  surface,
  mode,
  surfaceData,
  onSelect,
  isHighlighted = false,
}: {
  surface: BuildingSurface
  mode: ViewMode
  surfaceData: Record<string, { temperature: number; exposure: string }>
  onSelect: (id: string) => void
  isHighlighted?: boolean
}) {
  const meshRef = useRef<THREE.Mesh>(null)
  const [isSelected, setIsSelected] = useState(false)
  const [baseColor] = useState(() => new THREE.Color(surface.color))

  useEffect(() => {
    const material = meshRef.current?.material as THREE.MeshStandardMaterial
    if (!material) return

    if (mode === 'heat') {
      const data = surfaceData[surface.id]
      const temp = data?.temperature ?? 28
      const temps = Object.values(surfaceData).map((d) => d.temperature)
      const tMin = Math.min(...temps)
      const tMax = Math.max(...temps)
      material.color.setHex(thermalColorHex(temp, tMin, tMax))
      material.emissive.setHex(thermalColorHex(temp, tMin, tMax))
      material.emissiveIntensity = 0.4
    } else if (mode === 'solar') {
      const data = surfaceData[surface.id]
      const intensity = data?.temperature ?? 5
      const ratio = Math.max(0, Math.min(1, (intensity - 1) / 8))
      const c1 = new THREE.Color('#7fcdbb')
      const c2 = new THREE.Color('#f03b20')
      material.color.setHex(c1.lerp(c2, ratio).getHex())
      material.emissive.setHex(0x000000)
      material.emissiveIntensity = 0
    } else {
      material.color.copy(baseColor)
      material.emissive.setHex(0x000000)
      material.emissiveIntensity = 0
    }

    // Selection highlight
    if (isSelected) {
      material.emissive.setHex(0xffff00)
      material.emissiveIntensity = 0.6
    }

    // External highlight from recommendations
    if (isHighlighted) {
      material.emissive.setHex(0xffd700)
      material.emissiveIntensity = 0.8
    }
  }, [mode, surface.id, surfaceData, isSelected, baseColor, isHighlighted])

  const handleClick = () => {
    onSelect(surface.id)
    window.dispatchEvent(new CustomEvent('deselect-others', { detail: surface.id }))
  }

  useEffect(() => {
    const handler = (e: CustomEvent) => {
      if (e.detail !== surface.id) setIsSelected(false)
    }
    window.addEventListener('deselect-others', handler as any)
    return () => window.removeEventListener('deselect-others', handler as any)
  }, [surface.id])

  return (
    <mesh
      ref={meshRef}
      position={surface.position}
      rotation={surface.rotation}
      onClick={handleClick}
      onPointerOver={() => setIsSelected(true)}
      onPointerOut={() => { if (!isSelected) setIsSelected(false) }}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[...surface.size]} />
      <meshStandardMaterial color={baseColor} flatShading={true} />
    </mesh>
  )
}

function BuildingWindow({
  position,
  rotation,
  size,
}: {
  position: [number, number, number]
  rotation: [number, number, number]
  size: [number, number, number]
}) {
  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={[...size]} />
      <meshStandardMaterial color='#0f172a' transparent opacity={0.85} />
    </mesh>
  )
}

function SunIndicator({ azimuth, altitude }: { azimuth: number; altitude: number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    const r = 25
    const az = ((azimuth || 180) * Math.PI) / 180
    const al = ((altitude || 60) * Math.PI) / 180
    const x = r * Math.cos(al) * Math.sin(az)
    const z = r * Math.cos(al) * Math.cos(az)
    const y = r * Math.sin(al)
    if (ref.current) {
      ref.current.position.set(x, y, z)
    }
  })
  return (
    <group ref={ref}>
      <pointLight color="#fbbf24" intensity={3} distance={60} />
      <mesh>
        <sphereGeometry args={[1.2, 16, 16]} />
        <meshBasicMaterial color="#fbbf24" />
      </mesh>
    </group>
  )
}

// Shadow plane that stretches based on sun position for solar mode
function ShadowPlane({ sunPosition, timeOfDay }: { sunPosition: { azimuth: number; altitude: number }; timeOfDay: string }) {
  const ref = useRef<THREE.Mesh>(null)

  // Shadow direction is opposite to sun; length depends on sun altitude
  useFrame(() => {
    const az = ((sunPosition.azimuth || 180) * Math.PI) / 180
    const al = Math.max(5, (sunPosition.altitude || 60) * Math.PI) / 180
    const shadowLen = 6 / Math.tan(al) // longer shadows when sun is low
    const dx = -shadowLen * Math.cos(al) * Math.sin(az)
    const dz = -shadowLen * Math.cos(al) * Math.cos(az)

    if (ref.current) {
      // Scale and rotate the shadow plane
      ref.current.scale.set(shadowLen / 4, shadowLen / 4, 1)
      ref.current.rotation.z = Math.atan2(dx, dz)
      ref.current.position.set(dx / 2, -0.19, dz / 2)
    }
  })

  const shadowColor = timeOfDay === 'evening' ? '#1e1b4b' : '#334155'
  return (
    <mesh ref={ref} position={[0, -0.19, 0]} rotation={[0, 0, 0]}>
      <planeGeometry args={[8, 8]} />
      <meshStandardMaterial color={shadowColor} transparent opacity={0.35} />
    </mesh>
  )
}

interface BuildingViewerProps {
  mode: ViewMode
  building?: BuildingInfo
  materials?: Materials
  openings?: Openings
  surfaceData?: Record<string, { temperature: number; exposure: string }>
  onSurfaceSelect?: (id: string, name: string) => void
  sunPosition?: { azimuth: number; altitude: number }
  timeOfDay?: 'morning' | 'afternoon' | 'evening'
  highlightedSurfaceId?: string | null
}

export function BuildingViewer({
  mode,
  building,
  materials,
  openings,
  surfaceData,
  onSurfaceSelect,
  sunPosition = { azimuth: 180, altitude: 65 },
  timeOfDay = 'afternoon',
  highlightedSurfaceId = null,
}: BuildingViewerProps) {
  const [surfaces, setSurfaces] = useState<BuildingSurface[]>([])
  const [externalHighlight, setExternalHighlight] = useState<string | null>(null)

  useEffect(() => {
    setExternalHighlight(highlightedSurfaceId ?? null)
  }, [highlightedSurfaceId])

  // Listen for highlight-surface events from the Recommendations page
  useEffect(() => {
    const handler = (e: CustomEvent) => {
      setExternalHighlight(e.detail.surfaceId ?? null)
    }
    window.addEventListener('highlight-surface', handler as any)
    return () => window.removeEventListener('highlight-surface', handler as any)
  }, [])

  useEffect(() => {
    if (!building || !materials) return
    setSurfaces(generateBuildingSurfaces(building, materials))
  }, [building, materials])

  const defaultSurfaceData = useMemo(() => {
    const data: Record<string, { temperature: number; exposure: string }> = {}
    surfaces.forEach((s) => {
      let temp = 28
      let exposure = 'moderate'
      if (s.orientation === 'west') { temp = 42; exposure = 'extreme' }
      else if (s.orientation === 'roof') { temp = 40; exposure = 'extreme' }
      else if (s.orientation === 'east') { temp = 34; exposure = 'high' }
      else if (s.orientation === 'south') { temp = 30; exposure = 'moderate' }
      else if (s.orientation === 'north') { temp = 22; exposure = 'low' }
      else { temp = 26; exposure = 'low' }
      data[s.id] = { temperature: temp, exposure }
    })
    return data
  }, [surfaces])

  const data = surfaceData || defaultSurfaceData

  return (
    <div className="relative w-full h-[500px] bg-neutral-100 rounded-t-lg border-b border-neutral-200 overflow-hidden">
      <Canvas shadows camera={{ position: [12, 10, 16], fov: 45 }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 20, 10]} intensity={1.2} castShadow />
        <OrbitControls makeDefault />

        <gridHelper args={[40, 40, 0x475569, 0x475569]} position={[0, -0.21, 0]} />

        {surfaces.map((s) => (
          <BuildingSurfaceMesh
            key={s.id}
            surface={s}
            mode={mode}
            surfaceData={data}
            isHighlighted={s.id === externalHighlight}
            onSelect={(id) => {
              onSurfaceSelect?.(id, s.name)
            }}
          />
        ))}

        {(openings?.numberOfOpenings || 0) > 0 && (
          <>
            <BuildingWindow position={[-4.8, 3.6, -0.11]} rotation={[0, -Math.PI / 2, 0]} size={[1.4, 1.4, 0.1]} />
            <BuildingWindow position={[-4.8, 1.8, -0.11]} rotation={[0, -Math.PI / 2, 0]} size={[1.4, 1.4, 0.1]} />
            <BuildingWindow position={[4.8, 3.6, 0.11]} rotation={[0, Math.PI / 2, 0]} size={[1.4, 1.4, 0.1]} />
            <BuildingWindow position={[4.8, 1.8, 0.11]} rotation={[0, Math.PI / 2, 0]} size={[1.4, 1.4, 0.1]} />
          </>
        )}

        {/* Shadow visualisation for solar mode */}
        {mode === 'solar' && (
          <ShadowPlane sunPosition={sunPosition} timeOfDay={timeOfDay} />
        )}

        {mode === 'ventilation' && (
          <>
            <AirflowParticle start={[-7, 2, 0]} end={[7, 3, 0]} speed={1} />
            <AirflowParticle start={[-6, 5, -2]} end={[6, 5, 2]} speed={0.8} />
            <AirflowParticle start={[-7, 3.5, 0]} end={[7, 3.5, 0]} speed={1.2} />
          </>
        )}

        {mode === 'solar' && <SunIndicator azimuth={sunPosition.azimuth} altitude={sunPosition.altitude} />}
      </Canvas>

      <div className="absolute top-4 left-4 z-10">
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold border ${
            mode === 'heat'
              ? 'bg-red-50 text-red-800 border-red-200'
              : mode === 'solar'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : mode === 'ventilation'
                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                  : mode === 'cooling'
                    ? 'bg-green-50 text-green-800 border-green-200'
                    : 'bg-neutral-50 text-neutral-600 border-neutral-200'
          }`}
        >
          {mode.toUpperCase()} MODE
        </span>
      </div>
      <div className="absolute bottom-4 right-4 z-10">
        <span className="text-[10px] text-neutral-400 bg-black/40 px-2 py-1 rounded backdrop-blur">
          {SIM_LABEL}
        </span>
      </div>
      <div className="absolute bottom-4 left-4 z-10 text-[10px] text-neutral-500 bg-white/80 px-2 py-1 rounded backdrop-blur border border-neutral-200">
        Rotate • Zoom • Pan • Click surface to inspect
      </div>
    </div>
  )
}

export default BuildingViewer
