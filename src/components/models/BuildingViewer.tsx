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

// Create a detailed wall with windows and door cutouts
function WallWithOpenings({
  position,
  rotation,
  width,
  height,
  thickness = 0.25,
  wallColor = '#94a3b8',
  windowCount = 0,
  hasDoor = false,
  floorIndex = 0,
}: {
  position: [number, number, number]
  rotation: [number, number, number]
  width: number
  height: number
  thickness?: number
  wallColor?: string
  windowCount?: number
  hasDoor?: boolean
  floorIndex?: number
}) {
  const groupRef = useRef<THREE.Group>(null)

  // Main wall
  useEffect(() => {
    if (!groupRef.current) return
    groupRef.current.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        ;(child as THREE.Mesh).castShadow = true
        ;(child as THREE.Mesh).receiveShadow = true
      }
    })
  }, [])

  return (
    <group ref={groupRef} position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={[width, height, thickness]} />
        <meshStandardMaterial color={wallColor} flatShading={true} />
      </mesh>

      {/* Windows */}
      {windowCount > 0 && (
        <>
          {Array.from({ length: windowCount }).map((_, i) => {
            const winW = width * 0.22
            const winH = height * 0.35
            const winX = -width / 2 + winW + i * ((width - 2 * winW - 2 * 0.5) / Math.max(windowCount - 1, 1))
            const winY = -height / 2 + winH + 0.5
            return (
              <mesh key={i} position={[winX, winY, thickness / 2 + 0.01]}>
                <boxGeometry args={[winW, winH, 0.02]} />
                <meshStandardMaterial
                  color="#1e293b"
                  transparent={true}
                  opacity={0.85}
                  emissive="#0f172a"
                  emissiveIntensity={0.3}
                />
              </mesh>
            )
          })}
        </>
      )}

      {/* Door on ground floor */}
      {hasDoor && floorIndex === 0 && (
        <mesh position={[0, -height / 2 + 1.1, thickness / 2 + 0.01]}>
          <boxGeometry args={[width * 0.25, height * 0.45, 0.02]} />
          <meshStandardMaterial color="#374151" roughness={0.8} />
        </mesh>
      )}
    </group>
  )
}

// Roof with overhang
function RoofWithOverhang({
  position,
  rotation,
  width,
  depth,
  roofColor = '#64748b',
  roofType = 'flat',
}: {
  position: [number, number, number]
  rotation: [number, number, number]
  width: number
  depth: number
  roofColor?: string
  roofType?: 'flat' | 'pitched' | 'hip'
}) {
  return (
    <group position={position} rotation={rotation}>
      {roofType === 'pitched' && (
        <>
          {/* Main roof slopes */}
          <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[width + 1, 0.3, depth + 1]} />
            <meshStandardMaterial color={roofColor} flatShading={true} />
          </mesh>
          <mesh position={[0, 0, 0]} rotation={[0, 0, -Math.PI / 4]}>
            <boxGeometry args={[width + 1, 0.3, depth + 1]} />
            <meshStandardMaterial color={roofColor} flatShading={true} />
          </mesh>
        </>
      )}
      {roofType === 'hip' && (
        <mesh>
          <boxGeometry args={[width + 1.2, 0.4, depth + 1.2]} />
          <meshStandardMaterial color={roofColor} flatShading={true} />
        </mesh>
      )}
      {roofType === 'flat' && (
        <mesh>
          <boxGeometry args={[width + 1, 0.4, depth + 1]} />
          <meshStandardMaterial color={roofColor} flatShading={true} />
        </mesh>
      )}
    </group>
  )
}

// Foundation/base
function Foundation({
  position,
  width,
  depth,
  height = 0.6,
}: {
  position: [number, number, number]
  width: number
  depth: number
  height: number
}) {
  return (
    <mesh position={position}>
      <boxGeometry args={[width + 0.4, height, depth + 0.4]} />
      <meshStandardMaterial color="#475569" flatShading={true} />
    </mesh>
  )
}

// Detailed building generator
function generateDetailedBuilding(
  building: BuildingInfo,
  materials: Materials,
  _openings?: Openings,
): { meshes: React.ReactNode[]; surfaces: BuildingSurface[] } {
  const floors = building.floors || 2
  const width = building.width || 10
  const depth = building.length || 14
  const height = building.height || 7.5
  const floorHeight = height / floors

  const surfaces: BuildingSurface[] = []
  const wallColor =
    materials.externalWall === 'reinforced-concrete' || materials.externalWall === 'concrete-block'
      ? '#94a3b8'
      : '#cbd5e1'
  const roofColor =
    materials.roofFinish === 'white-reflective'
      ? '#f8fafc'
      : materials.roofFinish === 'dark-charcoal'
        ? '#475569'
        : '#94a3b8'

  const buildingType = building.buildingType || 'Residential'
  const isHouse = buildingType === 'Residential'
  const isOffice = buildingType === 'Office'

  // Determine roof type
  let roofType: 'flat' | 'pitched' | 'hip' = 'flat'
  if (isHouse) roofType = 'pitched'
  else if (isOffice) roofType = 'flat'

  // Window counts per facade per floor
  const windowCounts = {
    north: isHouse ? 2 : 3,
    south: isHouse ? 2 : 3,
    east: isHouse ? 1 : 2,
    west: isHouse ? 2 : 3,
  }

  const meshes: React.ReactNode[] = []

  // Foundation
  meshes.push(
    <Foundation key="foundation" position={[0, -height / 2 - 0.3, 0]} width={width} depth={depth} height={0.6} />,
  )

  // Build each floor
  for (let f = 0; f < floors; f++) {
    const y = -height / 2 + 0.3 + f * floorHeight + floorHeight / 2

    // Four walls
    const facades = [
      {
        name: 'North Wall',
        orientation: 'north' as const,
        x: 0,
        z: -depth / 2,
        ry: 0,
        sx: width,
        sz: depth,
      },
      {
        name: 'South Wall',
        orientation: 'south' as const,
        x: 0,
        z: depth / 2,
        ry: Math.PI,
        sx: width,
        sz: depth,
      },
      {
        name: 'East Wall',
        orientation: 'east' as const,
        x: width / 2,
        z: 0,
        ry: Math.PI / 2,
        sx: depth,
        sz: width,
      },
      {
        name: 'West Wall',
        orientation: 'west' as const,
        x: -width / 2,
        z: 0,
        ry: -Math.PI / 2,
        sx: depth,
        sz: width,
      },
    ]

    facades.forEach((facade) => {
      const winCount = windowCounts[facade.orientation as keyof typeof windowCounts] || 1
      const hasDoor = isHouse && f === 0 && facade.orientation === 'south'

      surfaces.push({
        id: `wall-${facade.orientation}-f${f}`,
        name: `${facade.name} (Floor ${f + 1})`,
        orientation: facade.orientation,
        position: [facade.x, y, facade.z],
        rotation: [0, facade.ry, 0],
        size: [facade.sx, floorHeight, 0.25],
        color: wallColor,
      })

      meshes.push(
        <WallWithOpenings
          key={`wall-${facade.orientation}-f${f}`}
          position={[facade.x, y, facade.z]}
          rotation={[0, facade.ry, 0]}
          width={facade.sx}
          height={floorHeight}
          wallColor={wallColor}
          windowCount={winCount}
          hasDoor={hasDoor}
          floorIndex={f}
        />
      )
    })

    // Floor slab (interior ceiling/floor)
    if (f < floors - 1) {
      meshes.push(
        <mesh
          key={`floor-slab-f${f}`}
          position={[0, y + floorHeight / 2, 0]}
        >
          <boxGeometry args={[width, 0.15, depth]} />
          <meshStandardMaterial color="#cbd5e1" flatShading={true} />
        </mesh>
      )
    }
  }

  // Roof
  const roofY = -height / 2 + 0.3 + floors * floorHeight + 0.3
  surfaces.push({
    id: 'roof-surface',
    name: 'Roof Surface',
    orientation: 'roof',
    position: [0, roofY, 0],
    rotation: [0, 0, 0],
    size: [width + 1, depth + 1, 0.4],
    color: roofColor,
  })

  meshes.push(
    <RoofWithOverhang
      key="roof"
      position={[0, roofY, 0]}
      rotation={[0, 0, 0]}
      width={width}
      depth={depth}
      roofColor={roofColor}
      roofType={roofType}
    />
  )

  // Ground slab
  surfaces.push({
    id: 'ground-slab',
    name: 'Ground Slab',
    orientation: 'horizontal',
    position: [0, -height / 2 - 0.35, 0],
    rotation: [-Math.PI / 2, 0, 0],
    size: [width + 2, depth + 2, 0.4],
    color: '#94a3b8',
  })

  meshes.push(
    <mesh key="ground" position={[0, -height / 2 - 0.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <boxGeometry args={[width + 2, 0.4, depth + 2]} />
      <meshStandardMaterial color="#94a3b8" flatShading={true} />
    </mesh>
  )

  return { meshes, surfaces }
}

function BuildingViewer({
  mode,
  building,
  materials,
  openings,
  surfaceData,
  onSurfaceSelect,
  sunPosition = { azimuth: 180, altitude: 65 },
  timeOfDay = 'afternoon',
  highlightedSurfaceId = null,
}: {
  mode: ViewMode
  building?: BuildingInfo
  materials?: Materials
  openings?: Openings
  surfaceData?: Record<string, { temperature: number; exposure: string }>
  onSurfaceSelect?: (id: string, name: string) => void
  sunPosition?: { azimuth: number; altitude: number }
  timeOfDay?: 'morning' | 'afternoon' | 'evening'
  highlightedSurfaceId?: string | null
}) {
  const [meshes, setMeshes] = useState<React.ReactNode[]>([])
  const [surfaces, setSurfaces] = useState<BuildingSurface[]>([])

  useEffect(() => {
    if (!building || !materials) return
    const { meshes: m, surfaces: s } = generateDetailedBuilding(building, materials, openings)
    setMeshes(m)
    setSurfaces(s)
  }, [building, materials, openings])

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
      <Canvas
        shadows
        camera={{ position: [16, 12, 20], fov: 45 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <ambientLight intensity={0.4} color="#ffffff" />
        <directionalLight
          position={[10, 20, 10]}
          intensity={1.5}
          castShadow
          shadow-mapSize={1024}
        />
        <OrbitControls makeDefault enableDamping={true} dampingFactor={0.05} />

        {/* Environment grid */}
        <gridHelper
          args={[60, 60, 0x94a3b8, 0xf1f5f9]}
          position={[0, -0.01, 0]}
        />

        {/* Building meshes */}
        {meshes}

        {/* Building surfaces for interaction and heat coloring */}
        {surfaces.map((s) => (
          <BuildingSurfaceMesh
            key={s.id}
            surface={s}
            mode={mode}
            surfaceData={data}
            onSelect={(id) => {
              onSurfaceSelect?.(id, s.name)
            }}
            isHighlighted={s.id === highlightedSurfaceId}
          />
        ))}

        {/* Windows (openings) */}
        {(openings?.numberOfOpenings || 0) > 0 && (
          <>
            <BuildingWindow
              position={[-widthOrDefault(building) / 2 + 1, 3.2, -0.11]}
              rotation={[0, -Math.PI / 2, 0]}
              size={[1.4, 1.4, 0.1]}
            />
            <BuildingWindow
              position={[-widthOrDefault(building) / 2 + 1, 1.6, -0.11]}
              rotation={[0, -Math.PI / 2, 0]}
              size={[1.4, 1.4, 0.1]}
            />
            <BuildingWindow
              position={[widthOrDefault(building) / 2 - 1, 3.2, 0.11]}
              rotation={[0, Math.PI / 2, 0]}
              size={[1.4, 1.4, 0.1]}
            />
            <BuildingWindow
              position={[widthOrDefault(building) / 2 - 1, 1.6, 0.11]}
              rotation={[0, Math.PI / 2, 0]}
              size={[1.4, 1.4, 0.1]}
            />
          </>
        )}

        {/* Ventilation airflow particles */}
        {mode === 'ventilation' && (
          <>
            <AirflowParticle start={[-8, 2, 0]} end={[8, 3, 0]} speed={1} />
            <AirflowParticle start={[-7, 5, -2]} end={[7, 5, 2]} speed={0.8} />
            <AirflowParticle start={[-8, 3.5, 0]} end={[8, 3.5, 0]} speed={1.2} />
            <AirflowParticle start={[-7, 1, -2]} end={[7, 1, 2]} speed={0.9} />
          </>
        )}

        {/* Sun for solar mode */}
        {mode === 'solar' && <SunIndicator azimuth={sunPosition.azimuth} altitude={sunPosition.altitude} />}

        {/* Shadow plane for solar mode */}
        {mode === 'solar' && <ShadowPlane sunPosition={sunPosition} timeOfDay={timeOfDay} />}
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

function widthOrDefault(building?: BuildingInfo): number {
  return building?.width || 10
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

    if (isSelected) {
      material.emissive.setHex(0xffff00)
      material.emissiveIntensity = 0.6
    }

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

function AirflowParticle({
  start,
  end,
  speed = 1,
}: {
  start: number[]
  end: number[]
  speed?: number
}) {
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

function SunIndicator({ azimuth, altitude }: { azimuth: number; altitude: number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    const r = 30
    const az = ((azimuth || 180) * Math.PI) / 180
    const al = Math.max(5, ((altitude || 60) * Math.PI) / 180)
    const x = r * Math.cos(al) * Math.sin(az)
    const z = r * Math.cos(al) * Math.cos(az)
    const y = r * Math.sin(al)
    if (ref.current) {
      ref.current.position.set(x, y, z)
    }
  })
  return (
    <group ref={ref}>
      <pointLight color="#fbbf24" intensity={4} distance={80} />
      <mesh>
        <sphereGeometry args={[1.5, 16, 16]} />
        <meshBasicMaterial color="#fbbf24" />
      </mesh>
    </group>
  )
}

function ShadowPlane({
  sunPosition,
  timeOfDay,
}: {
  sunPosition: { azimuth: number; altitude: number }
  timeOfDay: string
}) {
  const ref = useRef<THREE.Mesh>(null)

  useFrame(() => {
    const az = ((sunPosition.azimuth || 180) * Math.PI) / 180
    const al = Math.max(5, (sunPosition.altitude || 60) * Math.PI) / 180
    const shadowLen = 8 / Math.tan(al)
    const dx = -shadowLen * Math.cos(al) * Math.sin(az)
    const dz = -shadowLen * Math.cos(al) * Math.cos(az)

    if (ref.current) {
      ref.current.scale.set(shadowLen / 6, shadowLen / 6, 1)
      ref.current.rotation.z = Math.atan2(dx, dz)
      ref.current.position.set(dx / 2, -0.01, dz / 2)
    }
  })

  const shadowColor = timeOfDay === 'evening' ? '#1e1b4b' : '#475569'
  return (
    <mesh ref={ref} position={[0, -0.01, 0]}>
      <planeGeometry args={[12, 12]} />
      <meshStandardMaterial color={shadowColor} transparent opacity={0.4} />
    </mesh>
  )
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

export default BuildingViewer
