// Roof structures for the three architectural models:
// - pitched hipped roof with overhanging eaves and ridge cap (residential)
// - flat parapet roof with pergola frame (office)
// - flat terrace roof with parapet, pergola and stair penthouse (apartment)
import { BuildingSurface } from './BuildingSurface'
import { ThermalMaterial, type ArchitecturalPalette } from './ThermalMaterial'
import * as THREE from 'three'
import type { AnalysisResult } from '@/types'
import type { SurfaceDescriptor, TimeOfDay, ViewerMode } from '@/utils/building-model'

interface RoofCommon {
  width: number
  depth: number
  baseY: number
  palette: ArchitecturalPalette
  mode: ViewerMode
  analysisResult: AnalysisResult | null
  timeOfDay: TimeOfDay
  roofSurface: SurfaceDescriptor
  onSelect?: (id: string | null, name: string, position?: THREE.Vector3, advice?: string) => void
}

function hippedRoofGeometry(width: number, depth: number, height: number) {
  // Build a solid hipped roof (truncated pyramid) as a BufferGeometry with
  // a small flat ridge so it reads as a proper pitched architectural roof.
  const hw = width / 2
  const hd = depth / 2
  const rw = Math.max(0.2, hw * 0.16)
  const rd = Math.max(0.2, hd * 0.16)
  const b = [
    [-hw, 0, -hd], [hw, 0, -hd], [hw, 0, hd], [-hw, 0, hd],
  ]
  const t = [
    [-rw, height, -rd], [rw, height, -rd], [rw, height, rd], [-rw, height, rd],
  ]
  const vertices: number[] = []
  const quad = (a: number[], c: number[], d: number[], e: number[]) => {
    vertices.push(...a, ...c, ...d, ...a, ...d, ...e)
  }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    quad(b[i], b[j], t[j], t[i])
  }
  quad(t[0], t[1], t[2], t[3]) // top ridge
  quad(b[3], b[2], b[1], b[0]) // soffit underside
  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geom.computeVertexNormals()
  return geom
}

export function PitchedRoof({
  width,
  depth,
  baseY,
  palette,
  mode,
  analysisResult,
  timeOfDay,
  roofSurface,
  onSelect,
}: RoofCommon) {
  const overhang = 0.75
  const roofGeom = hippedRoofGeometry(width + overhang * 2, depth + overhang * 2, 1.55)
  return (
    <group position={[0, baseY, 0]}>
      {/* Fascia / eave band */}
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[width + overhang * 2, 0.24, depth + overhang * 2]} />
        <ThermalMaterial color={palette.roofTrim} roughness={0.5} metalness={0.25} />
      </mesh>
      <BuildingSurface
        surface={roofSurface}
        geometry="custom"
        customGeometry={roofGeom}
        position={[0, 0.18, 0]}
        baseColor={palette.roof}
        roughness={0.55}
        metalness={0.18}
        mode={mode}
        analysisResult={analysisResult}
        timeOfDay={timeOfDay}
        onSelect={onSelect}
      />
      {/* Ridge cap */}
      <mesh position={[0, 1.73, 0]} castShadow>
        <boxGeometry args={[Math.max(0.5, width * 0.16), 0.08, Math.max(0.5, depth * 0.16)]} />
        <ThermalMaterial color={palette.roofTrim} roughness={0.4} metalness={0.35} />
      </mesh>
      {/* Soffit timber beams under overhang */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, -0.08, s * (depth / 2 + overhang * 0.5)]}>
          <boxGeometry args={[width + overhang * 1.8, 0.06, 0.12]} />
          <ThermalMaterial color={palette.wood} roughness={0.65} />
        </mesh>
      ))}
    </group>
  )
}

export function FlatRoof({
  width,
  depth,
  baseY,
  palette,
  mode,
  analysisResult,
  timeOfDay,
  roofSurface,
  onSelect,
  penthouse = false,
  pergola = true,
}: RoofCommon & { penthouse?: boolean; pergola?: boolean }) {
  const parapetH = 0.9
  return (
    <group position={[0, baseY, 0]}>
      {/* Main exposed roof slab — analysable surface */}
      <BuildingSurface
        surface={roofSurface}
        geometry="box"
        args={[width + 0.5, 0.28, depth + 0.5]}
        position={[0, 0.14, 0]}
        baseColor={palette.roof}
        roughness={0.65}
        metalness={0.1}
        mode={mode}
        analysisResult={analysisResult}
        timeOfDay={timeOfDay}
        onSelect={onSelect}
      />
      {/* Parapet walls around the roof */}
      {[
        { pos: [0, parapetH / 2 + 0.28, -depth / 2 - 0.22] as [number, number, number], size: [width + 0.5, parapetH, 0.22] as [number, number, number] },
        { pos: [0, parapetH / 2 + 0.28, depth / 2 + 0.22] as [number, number, number], size: [width + 0.5, parapetH, 0.22] as [number, number, number] },
        { pos: [-width / 2 - 0.22, parapetH / 2 + 0.28, 0] as [number, number, number], size: [0.22, parapetH, depth + 0.5] as [number, number, number] },
        { pos: [width / 2 + 0.22, parapetH / 2 + 0.28, 0] as [number, number, number], size: [0.22, parapetH, depth + 0.5] as [number, number, number] },
      ].map((p, i) => (
        <mesh key={i} position={p.pos} castShadow receiveShadow>
          <boxGeometry args={p.size} />
          <ThermalMaterial color={palette.concrete} roughness={0.82} />
        </mesh>
      ))}
      {/* Parapet coping */}
      <mesh position={[0, parapetH + 0.32, depth / 2 + 0.22]} castShadow>
        <boxGeometry args={[width + 0.7, 0.07, 0.32]} />
        <ThermalMaterial color={palette.roofTrim} roughness={0.45} metalness={0.3} />
      </mesh>
      {/* Rooftop pergola slats */}
      {pergola &&
        Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} position={[0, 2.35, -depth / 2 + 0.6 + i * (depth - 1.2) / 6]} castShadow>
            <boxGeometry args={[width * 0.72, 0.1, 0.12]} />
            <ThermalMaterial color={palette.wood} roughness={0.65} />
          </mesh>
        ))}
      {pergola &&
        [-1, 1].map((s) =>
          [-1, 1].map((t) => (
            <mesh key={`${s}-${t}`} position={[s * width * 0.34, 1.28, t * (depth / 2 - 0.75)]} castShadow>
              <boxGeometry args={[0.12, 2.15, 0.12]} />
              <ThermalMaterial color={palette.frame} roughness={0.4} metalness={0.55} />
            </mesh>
          )),
        )}
      {/* Stair / lift penthouse for apartment buildings */}
      {penthouse && (
        <group position={[-width * 0.25, 1.45, -depth * 0.18]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.6, 2.3, 2.4]} />
            <ThermalMaterial color={palette.plaster} roughness={0.82} />
          </mesh>
          <mesh position={[0, 1.22, 0]} castShadow>
            <boxGeometry args={[2.9, 0.16, 2.7]} />
            <ThermalMaterial color={palette.roofTrim} roughness={0.5} metalness={0.25} />
          </mesh>
        </group>
      )}
    </group>
  )
}
