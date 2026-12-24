// Animated natural-ventilation visualization driven by simulated analysis results:
// flowing blue/cyan particles, directional airflow lines with arrow heads, and
// inlet/outlet markers at window openings.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { VentilationResult } from '@/types'

export interface AirflowVisualizationProps {
  ventilation: VentilationResult
  showAirflow: boolean
  floor: number | 'all'
  floors: number
  floorHeight: number
  width: number
}

const PARTICLES_PER_PATH = 14

export function AirflowVisualization({
  ventilation,
  showAirflow,
  floor,
  floors,
  floorHeight,
  width,
}: AirflowVisualizationProps) {
  const groupRef = useRef<THREE.Group>(null)
  const particleRefs = useRef<Array<THREE.Mesh | null>>([])
  const clockRef = useRef(0)

  const activePaths = useMemo(
    () =>
      ventilation.airflowPaths.filter((_, i) => floor === 'all' || i === floor).slice(0, Math.max(1, floors)),
    [ventilation.airflowPaths, floor, floors],
  )

  // Align flow lines with the actual building width and floor levels
  const paths = useMemo(
    () =>
      activePaths.map((p, i) => {
        const idx = floor === 'all' ? i : floor
        const halfW = width / 2
        const y = idx * floorHeight + floorHeight * 0.45
        return {
          id: p.id,
          start: new THREE.Vector3(-halfW - 3.4, y, -1.2),
          end: new THREE.Vector3(halfW + 3.4, y + 0.25, 1.2),
          speed: p.speed,
        }
      }),
    [activePaths, floor, floorHeight, width],
  )

  useFrame((_, delta) => {
    if (!showAirflow) return
    clockRef.current += Math.min(delta, 0.05)
    let idx = 0
    paths.forEach((path) => {
      for (let i = 0; i < PARTICLES_PER_PATH; i++) {
        const mesh = particleRefs.current[idx++]
        if (!mesh) continue
        const t = (clockRef.current * (0.16 + path.speed * 0.06) + i / PARTICLES_PER_PATH) % 1
        mesh.position.lerpVectors(path.start, path.end, t)
        mesh.position.y += Math.sin(t * Math.PI * 3 + i) * 0.18
        const scale = 0.65 + Math.sin(t * Math.PI) * 0.6
        mesh.scale.setScalar(scale)
      }
    })
  })

  if (!showAirflow) return null

  return (
    <group ref={groupRef}>
      {paths.map((path, pi) => (
        <group key={path.id}>
          {/* Flow direction line */}
          <line>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                args={[new Float32Array([...path.start.toArray(), ...path.end.toArray()]), 3]}
              />
            </bufferGeometry>
            <lineBasicMaterial color="#38bdf8" transparent opacity={0.6} />
          </line>
          {/* Arrow head near the exit */}
          <mesh
            position={path.end.clone().lerp(path.start, 0.14)}
            quaternion={new THREE.Quaternion().setFromUnitVectors(
              new THREE.Vector3(0, 1, 0),
              path.end.clone().sub(path.start).normalize(),
            )}
          >
            <coneGeometry args={[0.18, 0.48, 10]} />
            <meshStandardMaterial color="#0ea5e9" emissive="#0284c7" emissiveIntensity={0.3} />
          </mesh>
          {/* Animated particles */}
          {Array.from({ length: PARTICLES_PER_PATH }, (_, i) => {
            const refIndex = pi * PARTICLES_PER_PATH + i
            return (
              <mesh
                key={i}
                ref={(m) => {
                  particleRefs.current[refIndex] = m
                }}
                position={path.start}
              >
                <sphereGeometry args={[0.115, 10, 10]} />
                <meshBasicMaterial color={i % 3 === 0 ? '#67e8f9' : '#38bdf8'} transparent opacity={0.88} />
              </mesh>
            )
          })}
        </group>
      ))}

      {/* Inlet markers (blue) and outlet markers (cyan) */}
      {ventilation.inletMarkers
        .filter((_, i) => floor === 'all' || i === floor)
        .map((marker) => {
          const y = marker.position.y > 6 ? (marker.position.y / 6) * floorHeight : floor === 'all' ? marker.position.y : floor * floorHeight + floorHeight * 0.45
          return (
            <mesh key={marker.id} position={[-width / 2 - 0.55, y, -1.2]}>
              <sphereGeometry args={[0.28, 16, 16]} />
              <meshStandardMaterial color="#2563eb" emissive="#1d4ed8" emissiveIntensity={0.65} />
            </mesh>
          )
        })}
      {ventilation.outletMarkers
        .filter((_, i) => floor === 'all' || i === floor)
        .map((marker) => {
          const y = marker.position.y > 6 ? (marker.position.y / 6) * floorHeight : floor === 'all' ? marker.position.y : floor * floorHeight + floorHeight * 0.45
          return (
            <mesh key={marker.id} position={[width / 2 + 0.55, y, 1.2]}>
              <sphereGeometry args={[0.28, 16, 16]} />
              <meshStandardMaterial color="#06b6d4" emissive="#0891b2" emissiveIntensity={0.65} />
            </mesh>
          )
        })}
    </group>
  )
}
