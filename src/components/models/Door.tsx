// Main entrance door with recessed timber leaf, metal frame, glazed transom,
// handle, and a shaded entrance canopy.
import { ThermalMaterial, type ArchitecturalPalette } from './ThermalMaterial'

export function Door({
  position,
  rotation = [0, 0, 0],
  width = 1.5,
  height = 2.5,
  palette,
  wallThickness = 0.28,
  canopy = true,
}: {
  position: [number, number, number]
  rotation?: [number, number, number]
  width?: number
  height?: number
  palette: ArchitecturalPalette
  wallThickness?: number
  canopy?: boolean
}) {
  const zFrame = wallThickness / 2 - 0.02
  return (
    <group position={position} rotation={rotation}>
      {/* Recessed dark entry shadow */}
      <mesh position={[0, 0, -wallThickness / 2 + 0.02]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial color="#121820" roughness={1} />
      </mesh>

      {/* Timber door leaf */}
      <mesh position={[0, 0, -0.02]} castShadow>
        <boxGeometry args={[width - 0.16, height - 0.14, 0.08]} />
        <ThermalMaterial color={palette.wood} roughness={0.58} />
      </mesh>

      {/* Decorative vertical timber slats */}
      {[-0.32, -0.16, 0, 0.16, 0.32].map((x, i) => (
        <mesh key={i} position={[x * width, 0, 0.03]} castShadow>
          <boxGeometry args={[0.045, height - 0.24, 0.035]} />
          <ThermalMaterial color="#7c4f2c" roughness={0.6} />
        </mesh>
      ))}

      {/* Aluminium door frame */}
      {[
        { pos: [-width / 2 + 0.04, 0, zFrame] as [number, number, number], size: [0.08, height, 0.14] as [number, number, number] },
        { pos: [width / 2 - 0.04, 0, zFrame] as [number, number, number], size: [0.08, height, 0.14] as [number, number, number] },
        { pos: [0, height / 2 - 0.04, zFrame] as [number, number, number], size: [width, 0.08, 0.14] as [number, number, number] },
      ].map((bar, i) => (
        <mesh key={i} position={bar.pos} castShadow>
          <boxGeometry args={bar.size} />
          <ThermalMaterial color={palette.frame} roughness={0.3} metalness={0.65} />
        </mesh>
      ))}

      {/* Brushed metal handle */}
      <mesh position={[width * 0.28, -0.1, 0.09]} castShadow>
        <boxGeometry args={[0.04, 0.34, 0.06]} />
        <ThermalMaterial color="#c7ccd1" roughness={0.25} metalness={0.85} />
      </mesh>

      {/* Entrance canopy */}
      {canopy && (
        <group>
          <mesh position={[0, height / 2 + 0.35, wallThickness / 2 + 0.9]} castShadow>
            <boxGeometry args={[width + 1.6, 0.16, 1.9]} />
            <ThermalMaterial color={palette.roofTrim} roughness={0.5} metalness={0.3} />
          </mesh>
          <mesh position={[0, height / 2 + 0.26, wallThickness / 2 + 0.9]}>
            <boxGeometry args={[width + 1.4, 0.04, 1.7]} />
            <ThermalMaterial color={palette.wood} roughness={0.6} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              position={[side * (width / 2 + 0.55), height / 2 - 0.85, wallThickness / 2 + 1.62]}
              castShadow
            >
              <cylinderGeometry args={[0.065, 0.065, height + 1.7, 12]} />
              <ThermalMaterial color={palette.frame} roughness={0.35} metalness={0.6} />
            </mesh>
          ))}
          {/* Entrance step */}
          <mesh position={[0, -height / 2 - 0.07, wallThickness / 2 + 0.6]} receiveShadow>
            <boxGeometry args={[width + 1.1, 0.14, 1.2]} />
            <ThermalMaterial color={palette.concrete} roughness={0.9} />
          </mesh>
        </group>
      )}
    </group>
  )
}
