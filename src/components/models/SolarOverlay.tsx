// Illustrative sun direction indicator for solar radiation mode.
// The actual directional light and shadows are driven by SUN_POSITIONS in the
// viewer; this component adds a visible sun disc and direction ray.
import { SUN_POSITIONS, type TimeOfDay } from '@/utils/building-model'

export function SolarOverlay({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const config = SUN_POSITIONS[timeOfDay]
  const az = (config.azimuth * Math.PI) / 180
  const alt = (config.altitude * Math.PI) / 180
  const radius = 17
  const position: [number, number, number] = [
    Math.cos(alt) * Math.sin(az) * radius,
    Math.max(2.2, Math.sin(alt) * radius),
    Math.cos(alt) * Math.cos(az) * radius,
  ]
  const color = timeOfDay === 'evening' ? '#ff8a4c' : timeOfDay === 'morning' ? '#ffd27d' : '#ffd54f'

  return (
    <group>
      {/* Sun disc */}
      <mesh position={position}>
        <sphereGeometry args={[0.78, 24, 24]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {/* Halo */}
      <mesh position={position}>
        <sphereGeometry args={[1.18, 24, 24]} />
        <meshBasicMaterial color={color} transparent opacity={0.24} depthWrite={false} />
      </mesh>
      {/* Direction ray from sun towards the building */}
      <mesh
        position={[position[0] * 0.5, position[1] * 0.5, position[2] * 0.5]}
        quaternion={new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(-position[0], -position[1], -position[2]).normalize(),
        )}
      >
        <cylinderGeometry args={[0.035, 0.035, Math.hypot(...position) * 0.88, 8]} />
        <meshBasicMaterial color={color} transparent opacity={0.55} />
      </mesh>
    </group>
  )
}

import * as THREE from 'three'
