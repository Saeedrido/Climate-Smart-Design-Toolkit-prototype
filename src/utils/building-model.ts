// Shared building model descriptors, surface catalogue, and deterministic colour scales.
// Used by both the 3D architectural viewer and the simulated analysis service so that
// every simulated surface result maps 1:1 to an actual Three.js mesh.

import * as THREE from 'three'
import type { Project, UploadedModel } from '@/types'

export type ModelKind = 'residential' | 'office' | 'apartment'
export type ViewerMode = 'normal' | 'heat' | 'solar' | 'ventilation'
export type TimeOfDay = 'morning' | 'midday' | 'afternoon' | 'evening'
export type FacadeOrientation = 'north' | 'south' | 'east' | 'west'

export interface SurfaceDescriptor {
  id: string
  name: string
  orientation: FacadeOrientation | 'roof' | 'horizontal'
  floor: number
}

export interface ThermalSample {
  temperature: number
  exposure: 'low' | 'moderate' | 'high' | 'extreme'
}

// Fixed simulated temperature domain (°C) so colours stay consistent across projects
export const THERMAL_MIN = 24
export const THERMAL_MAX = 46

export const THERMAL_STOPS: Array<{ value: number; hex: string; label: string }> = [
  { value: 0.0, hex: '#08306b', label: 'Dark blue — cool' },
  { value: 0.2, hex: '#0b6fb5', label: 'Blue — relatively cool' },
  { value: 0.35, hex: '#22c1d6', label: 'Cyan — cool' },
  { value: 0.5, hex: '#4caf50', label: 'Green — moderate' },
  { value: 0.65, hex: '#fdd835', label: 'Yellow — warm' },
  { value: 0.8, hex: '#fb8c00', label: 'Orange — hot' },
  { value: 1.0, hex: '#d32f2f', label: 'Red — very hot' },
]

export const SUN_POSITIONS: Record<TimeOfDay, { azimuth: number; altitude: number; intensity: number; label: string }> = {
  morning: { azimuth: 90, altitude: 38, intensity: 0.85, label: 'Morning sun (East)' },
  midday: { azimuth: 180, altitude: 78, intensity: 1.5, label: 'Midday sun (High)' },
  afternoon: { azimuth: 265, altitude: 32, intensity: 1.35, label: 'Afternoon sun (West)' },
  evening: { azimuth: 300, altitude: 12, intensity: 0.55, label: 'Evening sun (Low West)' },
}

export const ORIENTATION_LABELS: Record<FacadeOrientation, string> = {
  north: 'North',
  south: 'South',
  east: 'East',
  west: 'West',
}

// Deterministic catalogue of every analysable surface for a given floor count.
export function buildSurfaceCatalog(floors: number): SurfaceDescriptor[] {
  const count = Math.max(1, Math.min(6, floors || 2))
  const list: SurfaceDescriptor[] = []
  const orientations: FacadeOrientation[] = ['north', 'south', 'east', 'west']

  for (let f = 0; f < count; f++) {
    for (const o of orientations) {
      list.push({
        id: `facade-${o}-f${f}`,
        name: `${ORIENTATION_LABELS[o]}-Facing Facade (${f === 0 ? 'Ground Floor' : `Floor ${f + 1}`})`,
        orientation: o,
        floor: f,
      })
    }
    list.push({
      id: `balcony-f${f}`,
      name: `Balcony / Terrace (${f === 0 ? 'Ground Floor' : `Floor ${f + 1}`})`,
      orientation: 'south',
      floor: f,
    })
  }

  list.push(
    { id: 'roof-main', name: 'Exposed Roof Surface', orientation: 'roof', floor: count },
    { id: 'entrance', name: 'Shaded Main Entrance', orientation: 'north', floor: 0 },
    { id: 'ground-slab', name: 'Ground Slab', orientation: 'horizontal', floor: 0 },
  )
  return list
}

// Continuous blue → cyan → green → yellow → orange → red interpolation
export function temperatureToColor(temperature: number): THREE.Color {
  const ratio = Math.max(0, Math.min(1, (temperature - THERMAL_MIN) / (THERMAL_MAX - THERMAL_MIN)))
  for (let i = 0; i < THERMAL_STOPS.length - 1; i++) {
    const a = THERMAL_STOPS[i]
    const b = THERMAL_STOPS[i + 1]
    if (ratio >= a.value && ratio <= b.value) {
      const local = (ratio - a.value) / (b.value - a.value || 1)
      return new THREE.Color(a.hex).lerp(new THREE.Color(b.hex), local)
    }
  }
  return new THREE.Color(THERMAL_STOPS[THERMAL_STOPS.length - 1].hex)
}

export function temperatureToHex(temperature: number): string {
  return '#' + temperatureToColor(temperature).getHexString()
}

// Solar exposure intensity (0-1) by orientation and time of day for illustrative visuals
export function solarExposureFor(orientation: SurfaceDescriptor['orientation'], time: TimeOfDay): number {
  const table: Record<SurfaceDescriptor['orientation'], Record<TimeOfDay, number>> = {
    north: { morning: 0.12, midday: 0.2, afternoon: 0.18, evening: 0.1 },
    south: { morning: 0.45, midday: 0.85, afternoon: 0.55, evening: 0.2 },
    east: { morning: 0.95, midday: 0.45, afternoon: 0.15, evening: 0.05 },
    west: { morning: 0.1, midday: 0.42, afternoon: 0.98, evening: 0.75 },
    roof: { morning: 0.5, midday: 1.0, afternoon: 0.8, evening: 0.25 },
    horizontal: { morning: 0.2, midday: 0.35, afternoon: 0.25, evening: 0.1 },
  }
  return table[orientation][time]
}

export function solarIntensityToColor(intensity: number): THREE.Color {
  const stops = ['#2c7bb6', '#abd9e9', '#ffffbf', '#fdae61', '#d7191c']
  const idx = Math.max(0, Math.min(stops.length - 2, Math.floor(intensity * (stops.length - 1))))
  const local = Math.max(0, Math.min(1, intensity * (stops.length - 1) - idx))
  return new THREE.Color(stops[idx]).lerp(new THREE.Color(stops[idx + 1]), local)
}

// Derive which of the three distinct architectural models to display.
export function deriveModelKind(project?: Pick<Project, 'modelKind' | 'buildingType' | 'buildingInfo' | 'name'> | null, model?: UploadedModel | null): ModelKind {
  if (project?.modelKind) return project.modelKind
  const label = `${model?.name ?? ''} ${project?.name ?? ''}`.toLowerCase()
  if (label.includes('apartment') || label.includes('flat')) return 'apartment'
  const type = (project?.buildingType || project?.buildingInfo?.buildingType || '').toLowerCase()
  if (type.includes('office') || type.includes('commercial')) return 'office'
  if ((project?.buildingInfo?.floors ?? 2) >= 3) return 'apartment'
  return 'residential'
}
