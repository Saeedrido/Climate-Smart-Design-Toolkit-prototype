// Projecting balcony / terrace with cantilevered slab, glass-and-metal balustrade,
// timber deck accent and soffit downlights.
import { ThermalMaterial, type ArchitecturalPalette } from './ThermalMaterial'

export function Balcony({
  position,
  width = 4.6,
  depth = 1.7,
  palette,
  includeSlab = true,
}: {
  position: [number, number, number]
  width?: number
  depth?: number
  palette: ArchitecturalPalette
  includeSlab?: boolean
}) {
  const railH = 1.05
  return (
    <group position={position}>
      {/* Cantilevered concrete slab (omitted when an analysable surface mesh supplies it) */}
      {includeSlab && (
        <mesh position={[0, -0.12, depth / 2]} castShadow receiveShadow>
          <boxGeometry args={[width, 0.24, depth]} />
          <ThermalMaterial color={palette.slab} roughness={0.82} />
        </mesh>
      )}
      {/* Warm timber decking strips */}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[0, 0.015, 0.18 + i * (depth - 0.3) / 5]} receiveShadow>
          <boxGeometry args={[width - 0.18, 0.03, (depth - 0.3) / 6.5]} />
          <ThermalMaterial color={palette.wood} roughness={0.72} />
        </mesh>
      ))}
      {/* Front glass balustrade */}
      <mesh position={[0, railH / 2, depth - 0.06]}>
        <boxGeometry args={[width - 0.12, railH - 0.14, 0.035]} />
        <meshStandardMaterial color="#9db9c9" transparent opacity={0.35} metalness={0.25} roughness={0.08} />
      </mesh>
      {/* Top handrail */}
      <mesh position={[0, railH, depth - 0.06]} castShadow>
        <boxGeometry args={[width, 0.065, 0.09]} />
        <ThermalMaterial color={palette.frame} roughness={0.3} metalness={0.7} />
      </mesh>
      {/* Side glass balustrades */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * (width / 2 - 0.06), railH / 2, depth / 2]}>
            <boxGeometry args={[0.035, railH - 0.14, depth - 0.12]} />
            <meshStandardMaterial color="#9db9c9" transparent opacity={0.35} metalness={0.25} roughness={0.08} />
          </mesh>
          <mesh position={[s * (width / 2 - 0.06), railH, depth / 2]} castShadow>
            <boxGeometry args={[0.07, 0.065, depth]} />
            <ThermalMaterial color={palette.frame} roughness={0.3} metalness={0.7} />
          </mesh>
          <mesh position={[s * (width / 2 - 0.06), railH / 2, depth - 0.08]} castShadow>
            <boxGeometry args={[0.06, railH, 0.06]} />
            <ThermalMaterial color={palette.frame} roughness={0.3} metalness={0.7} />
          </mesh>
        </group>
      ))}
      {/* Balcony posts / support columns */}
      {[-1, 1].map((s) => (
        <mesh key={`p-${s}`} position={[s * (width / 2 - 0.22), -1.4, depth - 0.22]} castShadow>
          <cylinderGeometry args={[0.075, 0.075, 2.6, 10]} />
          <ThermalMaterial color={palette.concrete} roughness={0.78} />
        </mesh>
      ))}
    </group>
  )
}
