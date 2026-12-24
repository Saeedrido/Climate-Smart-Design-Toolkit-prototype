// Architectural material palette and a reusable highlighted material component.
// Non-analysable details (frames, glass, wood, mullions) keep realistic materials
// even when the analysis overlays are active.
import type { Materials } from '@/types'

export interface ArchitecturalPalette {
  plaster: string
  concrete: string
  darkConcrete: string
  roof: string
  roofTrim: string
  wood: string
  glass: string
  frame: string
  slab: string
  ground: string
}

export function getPalette(materials?: Materials): ArchitecturalPalette {
  const roofColor =
    materials?.roofFinish === 'white-reflective'
      ? '#e8e6df'
      : materials?.roofFinish === 'light-grey'
        ? '#b8bec6'
        : materials?.roofFinish === 'terracotta'
          ? '#a3563c'
          : '#323942' // dark charcoal / natural metal
  const wallColor =
    materials?.externalWall === 'brick'
      ? '#c8a693'
      : materials?.externalWall === 'stone'
        ? '#c9c4b8'
        : materials?.externalWall === 'compressed-earth'
          ? '#cbb69b'
          : '#ebe7df' // light plastered walls / neutral concrete
  return {
    plaster: wallColor,
    concrete: '#cfd5dc',
    darkConcrete: '#8d96a3',
    roof: roofColor,
    roofTrim: '#252b33',
    wood: '#a87043',
    glass: materials?.windowGlass === 'tinted' ? '#5d7689' : '#84a9c0',
    frame: materials?.windowFrame === 'timber' ? '#7b5233' : '#2d343e',
    slab: '#d8dce1',
    ground: '#dde4ea',
  }
}

export function ThermalMaterial({
  color,
  roughness = 0.7,
  metalness = 0.05,
  opacity = 1,
  transparent = false,
  emissive,
  emissiveIntensity = 0,
}: {
  color: string
  roughness?: number
  metalness?: number
  opacity?: number
  transparent?: boolean
  emissive?: string
  emissiveIntensity?: number
}) {
  return (
    <meshStandardMaterial
      color={color}
      roughness={roughness}
      metalness={metalness}
      transparent={transparent}
      opacity={opacity}
      emissive={emissive ?? '#000000'}
      emissiveIntensity={emissiveIntensity}
    />
  )
}
