// A single storey of an architectural building: four distinct analysable facade
// surfaces (with real window and door recessed openings), floor slab, interior
// floor plate, exterior columns, and optional balcony/overhangs.
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { BuildingSurface } from './BuildingSurface'
import { Window } from './Window'
import { Door } from './Door'
import { Balcony } from './Balcony'
import { ThermalMaterial, type ArchitecturalPalette } from './ThermalMaterial'
import type { AnalysisResult } from '@/types'
import {
  buildSurfaceCatalog,
  type FacadeOrientation,
  type ModelKind,
  type SurfaceDescriptor,
  type TimeOfDay,
  type ViewerMode,
} from '@/utils/building-model'

// A wall segment with actual openings punched out of its geometry using THREE.Shape.
// Returns a single extruded BufferGeometry so the material stays continuous and
// every facade is one analysable mesh (no painted-on rectangles or z-fighting).
function createWallWithOpenings(
  width: number,
  height: number,
  thickness: number,
  openings: Array<{ x: number; y: number; w: number; h: number }>,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  const hw = width / 2
  const hh = height / 2
  shape.moveTo(-hw, -hh)
  shape.lineTo(hw, -hh)
  shape.lineTo(hw, hh)
  shape.lineTo(-hw, hh)
  shape.closePath()

  for (const o of openings) {
    const hole = new THREE.Path()
    const x0 = o.x - o.w / 2
    const x1 = o.x + o.w / 2
    const y0 = o.y - o.h / 2
    const y1 = o.y + o.h / 2
    hole.moveTo(x0, y0)
    hole.lineTo(x0, y1)
    hole.lineTo(x1, y1)
    hole.lineTo(x1, y0)
    hole.closePath()
    shape.holes.push(hole)
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 1,
  })
  geom.translate(0, 0, -thickness / 2)
  geom.computeVertexNormals()
  return geom
}

export interface BuildingFloorProps {
  floorIndex: number
  width: number
  depth: number
  floorHeight: number
  modelKind: ModelKind
  palette: ArchitecturalPalette
  mode: ViewerMode
  analysisResult: AnalysisResult | null
  timeOfDay: TimeOfDay
  selectedSurfaceId?: string | null
  highlightedSurfaceId?: string | null
  onSelectSurface?: (id: string | null, name: string, position?: THREE.Vector3, advice?: string) => void
  hasRoofAbove: boolean
  externalShading?: boolean
}

export function BuildingFloor({
  floorIndex,
  width,
  depth,
  floorHeight,
  modelKind,
  palette,
  mode,
  analysisResult,
  timeOfDay,
  selectedSurfaceId,
  highlightedSurfaceId,
  onSelectSurface,
  hasRoofAbove,
  externalShading = true,
}: BuildingFloorProps) {
  const thickness = 0.26
  const catalog = useMemo(() => buildSurfaceCatalog(floorIndex + 2), [floorIndex])
  const findSurface = (orientation: FacadeOrientation): SurfaceDescriptor =>
    catalog.find((s) => s.id === `facade-${orientation}-f${floorIndex}`) ?? {
      id: `facade-${orientation}-f${floorIndex}`,
      name: `${orientation} facade`,
      orientation,
      floor: floorIndex,
    }
  const balconySurface = catalog.find((s) => s.id === `balcony-f${floorIndex}`) ?? {
    id: `balcony-f${floorIndex}`,
    name: 'Balcony / Terrace',
    orientation: 'south',
    floor: floorIndex,
  }

  const baseY = floorIndex * floorHeight
  const centerY = baseY + floorHeight / 2
  const winY = 0.12
  const winH = Math.min(1.75, floorHeight * 0.52)
  const entranceSurface = catalog.find((s) => s.id === 'entrance') ?? {
    id: 'entrance',
    name: 'Shaded Main Entrance',
    orientation: 'north',
    floor: 0,
  }
  const groundSurface = catalog.find((s) => s.id === 'ground-slab') ?? {
    id: 'ground-slab',
    name: 'Ground Slab',
    orientation: 'horizontal',
    floor: 0,
  }

  // Window layout differs genuinely by building typology
  const sideWinCount = modelKind === 'apartment' ? 3 : modelKind === 'office' ? 4 : 2
  const frontWinCount = modelKind === 'office' ? 4 : modelKind === 'apartment' ? 3 : 2

  const northOpenings = useMemo(() => {
    const count = frontWinCount
    return Array.from({ length: count }, (_, i) => ({
      x: -width / 2 + ((i + 1) * width) / (count + 1),
      y: centerY + winY,
      w: Math.min(1.55, (width / (count + 1)) * 0.62),
      h: winH,
    })).filter((o) => floorIndex !== 0 || Math.abs(o.x) - o.w / 2 > 1.0)
  }, [width, centerY, winY, winH, frontWinCount, floorIndex])

  const southOpenings = useMemo(() => {
    const count = frontWinCount
    return Array.from({ length: count }, (_, i) => ({
      x: -width / 2 + ((i + 1) * width) / (count + 1),
      y: centerY + winY,
      w: Math.min(1.55, (width / (count + 1)) * 0.62),
      h: winH,
    }))
  }, [width, centerY, winY, winH, frontWinCount])

  const eastOpenings = useMemo(
    () =>
      Array.from({ length: sideWinCount }, (_, i) => ({
        x: -depth / 2 + ((i + 1) * depth) / (sideWinCount + 1),
        y: centerY + winY,
        w: Math.min(1.35, (depth / (sideWinCount + 1)) * 0.58),
        h: winH,
      })),
    [depth, centerY, winY, winH, sideWinCount],
  )

  const westOpenings = useMemo(
    () =>
      Array.from({ length: sideWinCount }, (_, i) => ({
        x: -depth / 2 + ((i + 1) * depth) / (sideWinCount + 1),
        y: centerY + winY,
        w: Math.min(1.35, (depth / (sideWinCount + 1)) * 0.58),
        h: winH,
      })),
    [depth, centerY, winY, winH, sideWinCount],
  )

  const northGeom = useMemo(
    () => createWallWithOpenings(width, floorHeight, thickness, northOpenings),
    [width, floorHeight, northOpenings],
  )
  const southGeom = useMemo(
    () => createWallWithOpenings(width, floorHeight, thickness, southOpenings),
    [width, floorHeight, southOpenings],
  )
  const eastGeom = useMemo(
    () => createWallWithOpenings(depth, floorHeight, thickness, eastOpenings),
    [depth, floorHeight, eastOpenings],
  )
  const westGeom = useMemo(
    () => createWallWithOpenings(depth, floorHeight, thickness, westOpenings),
    [depth, floorHeight, westOpenings],
  )

  useEffect(() => {
    return () => {
      northGeom.dispose()
      southGeom.dispose()
      eastGeom.dispose()
      westGeom.dispose()
    }
  }, [northGeom, southGeom, eastGeom, westGeom])

  const surfaceProps = (surface: SurfaceDescriptor) => ({
    surface,
    mode,
    analysisResult,
    timeOfDay,
    selected: selectedSurfaceId === surface.id,
    highlighted: highlightedSurfaceId === surface.id,
    onSelect: onSelectSurface,
  })

  const shadingFor = (orientation: FacadeOrientation) => {
    if (!externalShading) return 'none' as const
    if (orientation === 'west') return 'vertical' as const
    if (orientation === 'east') return 'louver' as const
    if (orientation === 'south') return 'horizontal' as const
    return 'none' as const
  }

  return (
    <group>
      {/* Structural floor slab (ground slab is an analysable surface) */}
      {floorIndex === 0 ? (
        <BuildingSurface
          {...surfaceProps(groundSurface)}
          geometry="box"
          args={[width + 0.42, 0.24, depth + 0.42]}
          position={[0, baseY + 0.12, 0]}
          baseColor={palette.slab}
          roughness={0.85}
        />
      ) : (
        <mesh position={[0, baseY + 0.12, 0]} castShadow receiveShadow>
          <boxGeometry args={[width + 0.42, 0.24, depth + 0.42]} />
          <ThermalMaterial color={palette.slab} roughness={0.85} />
        </mesh>
      )}
      {/* Dark interior floor plate visible through windows */}
      <mesh position={[0, baseY + 0.25, 0]} receiveShadow>
        <boxGeometry args={[width - 0.5, 0.03, depth - 0.5]} />
        <meshStandardMaterial color={modelKind === 'office' ? '#a8b2bc' : '#c4b49d'} roughness={0.9} />
      </mesh>

      {/* NORTH facade (z = -depth/2) — shaded entrance on ground floor */}
      <BuildingSurface
        {...surfaceProps(findSurface('north'))}
        geometry="custom"
        customGeometry={northGeom}
        position={[0, centerY, -depth / 2]}
        baseColor={palette.plaster}
        roughness={0.82}
      />
      {northOpenings.map((o, i) => (
        <Window
          key={`n-${i}`}
          position={[o.x, o.y, -depth / 2]}
          rotation={[0, Math.PI, 0]}
          width={o.w}
          height={o.h}
          palette={palette}
          mullions={modelKind === 'office' ? 1 : 0}
          shading={shadingFor('north')}
        />
      ))}
      {/* Ground-floor main entrance on north facade with shaded canopy */}
      {floorIndex === 0 && (
        <group position={[0, baseY + 1.3, -depth / 2]} rotation={[0, Math.PI, 0]}>
          <Door position={[0, 0, 0]} palette={palette} width={1.55} height={2.5} canopy={false} />
          <BuildingSurface
            {...surfaceProps(entranceSurface)}
            geometry="box"
            args={[3.15, 0.16, 1.9]}
            position={[0, 1.6, 0.95]}
            baseColor={palette.roofTrim}
            roughness={0.5}
            metalness={0.3}
          />
          <mesh position={[0, 1.49, 0.95]}>
            <boxGeometry args={[2.95, 0.04, 1.7]} />
            <ThermalMaterial color={palette.wood} roughness={0.6} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 1.32, 0.4, 1.67]} castShadow>
              <cylinderGeometry args={[0.065, 0.065, 2.1, 12]} />
              <ThermalMaterial color={palette.frame} roughness={0.35} metalness={0.6} />
            </mesh>
          ))}
          <mesh position={[0, -1.34, 0.62]} receiveShadow>
            <boxGeometry args={[2.65, 0.14, 1.2]} />
            <ThermalMaterial color={palette.concrete} roughness={0.9} />
          </mesh>
        </group>
      )}

      {/* SOUTH facade (z = +depth/2) — balcony / terrace */}
      <BuildingSurface
        {...surfaceProps(findSurface('south'))}
        geometry="custom"
        customGeometry={southGeom}
        position={[0, centerY, depth / 2]}
        baseColor={palette.plaster}
        roughness={0.82}
      />
      {southOpenings.map((o, i) => (
        <Window
          key={`s-${i}`}
          position={[o.x, o.y, depth / 2]}
          width={o.w}
          height={o.h}
          palette={palette}
          mullions={1}
          shading={shadingFor('south')}
        />
      ))}

      {/* EAST facade (x = +width/2) */}
      <BuildingSurface
        {...surfaceProps(findSurface('east'))}
        geometry="custom"
        customGeometry={eastGeom}
        position={[width / 2, centerY, 0]}
        rotation={[0, Math.PI / 2, 0]}
        baseColor={palette.plaster}
        roughness={0.82}
      />
      {eastOpenings.map((o, i) => (
        <Window
          key={`e-${i}`}
          position={[width / 2, o.y, o.x]}
          rotation={[0, Math.PI / 2, 0]}
          width={o.w}
          height={o.h}
          palette={palette}
          mullions={0}
          shading={shadingFor('east')}
        />
      ))}

      {/* WEST facade (x = -width/2) */}
      <BuildingSurface
        {...surfaceProps(findSurface('west'))}
        geometry="custom"
        customGeometry={westGeom}
        position={[-width / 2, centerY, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        baseColor={palette.plaster}
        roughness={0.82}
      />
      {westOpenings.map((o, i) => (
        <Window
          key={`w-${i}`}
          position={[-width / 2, o.y, o.x]}
          rotation={[0, -Math.PI / 2, 0]}
          width={o.w}
          height={o.h}
          palette={palette}
          mullions={0}
          shading={shadingFor('west')}
        />
      ))}

      {/* Exterior corner pilasters / columns */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`c-${sx}-${sz}`}
            position={[sx * (width / 2 + 0.02), centerY, sz * (depth / 2 + 0.02)]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.34, floorHeight, 0.34]} />
            <ThermalMaterial color={palette.concrete} roughness={0.8} />
          </mesh>
        )),
      )}
      {/* Horizontal string course / floor banding */}
      <mesh position={[0, baseY + floorHeight - 0.1, 0]} castShadow>
        <boxGeometry args={[width + 0.55, 0.2, depth + 0.55]} />
        <ThermalMaterial color={palette.concrete} roughness={0.8} />
      </mesh>

      {/* Cantilevered balcony / terrace (analysable surface) */}
      <BuildingSurface
        {...surfaceProps(balconySurface)}
        geometry="box"
        args={[Math.min(width * 0.62, 5.4), 0.24, 1.65]}
        position={[0, baseY + 0.12, depth / 2 + 0.82]}
        baseColor={palette.slab}
        roughness={0.8}
      />
      <group position={[0, baseY + 0.24, depth / 2]}>
        <Balcony
          position={[0, 0, 0]}
          width={Math.min(width * 0.62, 5.4)}
          depth={1.65}
          palette={palette}
          includeSlab={false}
        />
      </group>

      {/* Intermediate overhang canopy above ground floor (residential / office) */}
      {floorIndex === 0 && hasRoofAbove && modelKind !== 'apartment' && (
        <mesh position={[0, baseY + floorHeight - 0.02, depth / 2 + 0.6]} castShadow>
          <boxGeometry args={[width + 0.8, 0.14, 1.35]} />
          <ThermalMaterial color={palette.roofTrim} roughness={0.45} metalness={0.3} />
        </mesh>
      )}
      {/* Office vertical brise-soleil fins on west facade */}
      {modelKind === 'office' && (
        <group>
          {Array.from({ length: 5 }, (_, i) => (
            <mesh
              key={`fin-${i}`}
              position={[-width / 2 - 0.24, centerY, -depth / 2 + 0.7 + i * (depth - 1.4) / 4]}
              castShadow
            >
              <boxGeometry args={[0.38, floorHeight - 0.25, 0.08]} />
              <ThermalMaterial color={palette.concrete} roughness={0.75} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  )
}
