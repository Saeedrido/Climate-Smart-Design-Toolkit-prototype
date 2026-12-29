// Reusable analysable building surface mesh.
// Renders normal architectural materials by default; switches to deterministic
// simulated thermal or solar colours ONLY when analysis is completed.
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import type { AnalysisResult } from '@/types'
import {
  solarExposureFor,
  solarIntensityToColor,
  temperatureToColor,
  type SurfaceDescriptor,
  type TimeOfDay,
  type ViewerMode,
} from '@/utils/building-model'

export interface BuildingSurfaceProps {
  surface: SurfaceDescriptor
  geometry: 'box' | 'custom'
  args?: [number, number, number]
  customGeometry?: THREE.BufferGeometry
  position: [number, number, number]
  rotation?: [number, number, number]
  baseColor: string
  roughness?: number
  metalness?: number
  mode: ViewerMode
  analysisResult: AnalysisResult | null
  timeOfDay: TimeOfDay
  selected?: boolean
  highlighted?: boolean
  onSelect?: (surfaceId: string | null, name: string, position?: THREE.Vector3, advice?: string) => void
}

export function BuildingSurface({
  surface,
  geometry,
  args = [1, 1, 1],
  customGeometry,
  position,
  rotation = [0, 0, 0],
  baseColor,
  roughness = 0.78,
  metalness = 0.04,
  mode,
  analysisResult,
  timeOfDay,
  selected = false,
  highlighted = false,
  onSelect,
}: BuildingSurfaceProps) {
  const meshRef = useRef<THREE.Mesh>(null)
  const materialRef = useRef<THREE.MeshStandardMaterial>(null)
  const base = useMemo(() => new THREE.Color(baseColor), [baseColor])
  const boxGeom = useMemo(() => (geometry === 'box' ? new THREE.BoxGeometry(...args) : null), [geometry, args[0], args[1], args[2]])

  // Dispose procedural geometries on unmount
  useEffect(() => {
    return () => {
      boxGeom?.dispose()
      customGeometry?.dispose()
    }
  }, [boxGeom, customGeometry])

  // Apply architectural or simulated analysis material
  useEffect(() => {
    const mat = materialRef.current
    if (!mat) return
    mat.color.copy(base)
    mat.emissive.setHex(0x000000)
    mat.emissiveIntensity = 0
    mat.roughness = roughness
    mat.metalness = metalness

    if (mode === 'heat' && analysisResult?.heat) {
      const s = analysisResult.heat.surfaces.find((x) => x.id === surface.id)
      if (s) {
        const c = temperatureToColor(s.temperature)
        mat.color.copy(c)
        mat.emissive.copy(c)
        mat.emissiveIntensity = 0.18
      }
    } else if (mode === 'solar' && analysisResult?.surfaceSolar) {
      const entry = analysisResult.surfaceSolar[surface.id]
      const intensity = entry ? entry[timeOfDay] : solarExposureFor(surface.orientation, timeOfDay)
      const c = solarIntensityToColor(intensity)
      mat.color.copy(c)
      mat.emissive.copy(c)
      mat.emissiveIntensity = 0.08
    }

    if (highlighted || selected) {
      mat.emissive.setHex(highlighted ? 0xffc107 : 0xffe082)
      mat.emissiveIntensity = highlighted ? 0.75 : 0.45
    }
  }, [base, roughness, metalness, mode, analysisResult, timeOfDay, surface.id, surface.orientation, selected, highlighted])

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    // World-space position of the clicked surface for placing a 3D label on the house
    const pos = e.point ? e.point.clone() : e.object.position.clone()
    onSelect?.(surface.id, surface.name, pos, undefined)
  }

  const activeGeom = geometry === 'custom' ? customGeometry : boxGeom
  if (!activeGeom) return null

  return (
    <mesh
      ref={meshRef}
      geometry={activeGeom}
      position={position}
      rotation={rotation}
      castShadow
      receiveShadow
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation()
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto'
      }}
    >
      <meshStandardMaterial ref={materialRef} color={baseColor} roughness={roughness} metalness={metalness} />
    </mesh>
  )
}
