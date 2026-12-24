// Architectural window with aluminium frame, recessed glazing, mullions,
// sill and optional external shading louvers.
import { ThermalMaterial, type ArchitecturalPalette } from './ThermalMaterial'

export interface WindowProps {
  position: [number, number, number]
  rotation?: [number, number, number]
  width: number
  height: number
  palette: ArchitecturalPalette
  wallThickness?: number
  mullions?: number
  shading?: 'none' | 'horizontal' | 'vertical' | 'louver'
}

export function Window({
  position,
  rotation = [0, 0, 0],
  width: w,
  height: h,
  palette,
  wallThickness = 0.28,
  mullions = 1,
  shading = 'none',
}: WindowProps) {
  const frame = 0.075
  const depth = 0.12
  const zFrame = wallThickness / 2 - 0.02

  return (
    <group position={position} rotation={rotation}>
      {/* Dark interior recess behind the glass */}
      <mesh position={[0, 0, -wallThickness / 2 + 0.04]}>
        <planeGeometry args={[w - 0.02, h - 0.02]} />
        <meshStandardMaterial color="#1b2430" roughness={1} />
      </mesh>

      {/* Reflective glass pane */}
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[w - frame * 2, h - frame * 2]} />
        <meshStandardMaterial
          color={palette.glass}
          metalness={0.35}
          roughness={0.08}
          transparent
          opacity={0.68}
        />
      </mesh>

      {/* Outer aluminium frame */}
      {[
        { pos: [0, h / 2 - frame / 2, zFrame] as [number, number, number], size: [w, frame, depth] as [number, number, number] },
        { pos: [0, -h / 2 + frame / 2, zFrame] as [number, number, number], size: [w, frame, depth] as [number, number, number] },
        { pos: [-w / 2 + frame / 2, 0, zFrame] as [number, number, number], size: [frame, h, depth] as [number, number, number] },
        { pos: [w / 2 - frame / 2, 0, zFrame] as [number, number, number], size: [frame, h, depth] as [number, number, number] },
      ].map((bar, i) => (
        <mesh key={i} position={bar.pos} castShadow>
          <boxGeometry args={bar.size} />
          <ThermalMaterial color={palette.frame} roughness={0.32} metalness={0.65} />
        </mesh>
      ))}

      {/* Vertical mullions */}
      {Array.from({ length: Math.max(0, mullions) }, (_, i) => {
        const x = -w / 2 + ((i + 1) * w) / (mullions + 1)
        return (
          <mesh key={`m-${i}`} position={[x, 0, zFrame]} castShadow>
            <boxGeometry args={[0.045, h - frame * 2, 0.07]} />
            <ThermalMaterial color={palette.frame} roughness={0.32} metalness={0.65} />
          </mesh>
        )
      })}

      {/* Concrete / timber window sill */}
      <mesh position={[0, -h / 2 - 0.045, zFrame + 0.06]} castShadow>
        <boxGeometry args={[w + 0.18, 0.09, 0.24]} />
        <ThermalMaterial color={palette.concrete} roughness={0.85} />
      </mesh>

      {/* External shading devices */}
      {shading === 'horizontal' && (
        <mesh position={[0, h / 2 + 0.14, wallThickness / 2 + 0.32]} rotation={[0.16, 0, 0]} castShadow>
          <boxGeometry args={[w + 0.35, 0.06, 0.62]} />
          <ThermalMaterial color={palette.roofTrim} roughness={0.45} metalness={0.4} />
        </mesh>
      )}
      {shading === 'louver' &&
        Array.from({ length: 4 }, (_, i) => (
          <mesh
            key={`l-${i}`}
            position={[0, -h / 2 + 0.22 + i * (h - 0.4) / 3, wallThickness / 2 + 0.22]}
            rotation={[0.45, 0, 0]}
            castShadow
          >
            <boxGeometry args={[w + 0.12, 0.035, 0.28]} />
            <ThermalMaterial color={palette.wood} roughness={0.65} />
          </mesh>
        ))}
      {shading === 'vertical' &&
        Array.from({ length: 4 }, (_, i) => (
          <mesh
            key={`v-${i}`}
            position={[-w / 2 - 0.05 + i * (w + 0.1) / 3, 0, wallThickness / 2 + 0.25]}
            castShadow
          >
            <boxGeometry args={[0.05, h + 0.2, 0.45]} />
            <ThermalMaterial color={palette.frame} roughness={0.4} metalness={0.5} />
          </mesh>
        ))}
    </group>
  )
}
