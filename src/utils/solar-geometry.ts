// Geometry-derived solar position and facade orientation helpers.
// Deterministic astronomical approximation (NOAA solar equations) — used for
// interactive visualisation of the user's actual 3D building. All downstream
// thermal/irradiance numbers remain labelled as simulated demonstration data.

import * as THREE from 'three'

export interface GeoCoords {
  latitude: number
  longitude: number
  timezone: number // hours from UTC
  label: string
}

export const CITY_COORDS: Record<string, GeoCoords> = {
  lagos: { latitude: 6.5244, longitude: 3.3792, timezone: 1, label: 'Lagos, Nigeria' },
  abuja: { latitude: 9.0765, longitude: 7.3986, timezone: 1, label: 'Abuja, Nigeria' },
  'port harcourt': { latitude: 4.8156, longitude: 7.0498, timezone: 1, label: 'Port Harcourt, Nigeria' },
  kano: { latitude: 12.0022, longitude: 8.592, timezone: 1, label: 'Kano, Nigeria' },
  ibadan: { latitude: 7.3775, longitude: 3.947, timezone: 1, label: 'Ibadan, Nigeria' },
  enugu: { latitude: 6.4584, longitude: 7.5464, timezone: 1, label: 'Enugu, Nigeria' },
  accra: { latitude: 5.6037, longitude: -0.187, timezone: 0, label: 'Accra, Ghana' },
  nairobi: { latitude: -1.2921, longitude: 36.8219, timezone: 3, label: 'Nairobi, Kenya' },
}

export const DEFAULT_COORDS = CITY_COORDS.lagos

export function getLocationCoords(city?: string, state?: string): GeoCoords {
  const key = (city || '').trim().toLowerCase()
  if (CITY_COORDS[key]) return CITY_COORDS[key]
  const stateKey = (state || '').trim().toLowerCase().replace('fct abuja', 'abuja')
  if (CITY_COORDS[stateKey]) return CITY_COORDS[stateKey]
  return DEFAULT_COORDS
}

export interface SolarPosition {
  hour: number
  dayOfYear: number
  altitude: number // degrees above horizon (negative = night)
  azimuth: number // degrees clockwise from North (0 N, 90 E, 180 S, 270 W)
  declination: number // degrees
  direction: THREE.Vector3 // unit vector pointing toward the sun in scene space
  sunrise: number // local decimal hour
  sunset: number // local decimal hour
  isDaylight: boolean
}

/**
 * Scene convention: +X = East, -X = West, +Z = North, -Z = South, +Y = Up.
 * Azimuth 0 = North (+Z), 90 = East (+X), 180 = South (-Z), 270 = West (-X).
 */
export function sunDirection(azimuthDeg: number, altitudeDeg: number): THREE.Vector3 {
  const az = THREE.MathUtils.degToRad(azimuthDeg)
  const alt = THREE.MathUtils.degToRad(altitudeDeg)
  return new THREE.Vector3(
    Math.cos(alt) * Math.sin(az),
    Math.sin(alt),
    Math.cos(alt) * Math.cos(az),
  ).normalize()
}

function solarDeclinationRad(gamma: number): number {
  return (
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma)
  )
}

function equationOfTimeMinutes(gamma: number): number {
  return 229.18 * (
    0.000075 +
    0.001868 * Math.cos(gamma) -
    0.032077 * Math.sin(gamma) -
    0.014615 * Math.cos(2 * gamma) -
    0.040849 * Math.sin(2 * gamma)
  )
}

export function solarPosition(
  coords: GeoCoords,
  dayOfYear: number,
  hour: number,
): SolarPosition {
  const doy = THREE.MathUtils.clamp(dayOfYear, 1, 365)
  const gamma = ((2 * Math.PI) / 365) * (doy - 1 + (hour - 12) / 24)
  const decl = solarDeclinationRad(gamma)
  const eqTime = equationOfTimeMinutes(gamma)
  const lat = THREE.MathUtils.degToRad(coords.latitude)

  const timeOffset = eqTime + 4 * coords.longitude - 60 * coords.timezone
  const trueSolarTime = hour * 60 + timeOffset
  const haRad = THREE.MathUtils.degToRad(trueSolarTime / 4 - 180)

  const cosZenith = THREE.MathUtils.clamp(
    Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(haRad),
    -1,
    1,
  )
  const zenith = Math.acos(cosZenith)
  const altitude = THREE.MathUtils.radToDeg(Math.PI / 2 - zenith)

  let azimuth = THREE.MathUtils.radToDeg(
    Math.atan2(Math.sin(haRad), Math.cos(haRad) * Math.sin(lat) - Math.tan(decl) * Math.cos(lat)),
  ) + 180
  azimuth = ((azimuth % 360) + 360) % 360

  // Sunrise / sunset hour angle (ignoring atmospheric refraction)
  const cosHourAngle = THREE.MathUtils.clamp(
    -Math.tan(lat) * Math.tan(decl),
    -1,
    1,
  )
  const halfDayMinutes = (Math.acos(cosHourAngle) * 180 / Math.PI) * 4
  const solarNoon = 12 - timeOffset / 60
  const sunrise = solarNoon - halfDayMinutes / 60
  const sunset = solarNoon + halfDayMinutes / 60

  return {
    hour,
    dayOfYear: doy,
    altitude,
    azimuth,
    declination: THREE.MathUtils.radToDeg(decl),
    direction: sunDirection(azimuth, altitude),
    sunrise,
    sunset,
    isDaylight: altitude > 0,
  }
}

/** Sample 12 sun directions across daylight hours for cumulative daily solar dose. */
export function sampleDaylightSunDirections(
  coords: GeoCoords,
  dayOfYear: number,
  count = 12,
): THREE.Vector3[] {
  const pos = solarPosition(coords, dayOfYear, 12)
  const start = Math.max(0, pos.sunrise - 0.5)
  const end = Math.min(24, pos.sunset + 0.5)
  const out: THREE.Vector3[] = []
  for (let i = 0; i < count; i++) {
    const h = start + ((end - start) * (i + 0.5)) / count
    const p = solarPosition(coords, dayOfYear, h)
    out.push(p.isDaylight ? p.direction : new THREE.Vector3(0, 1, 0))
  }
  return out
}

export type FacadeOrientation = 'north' | 'south' | 'east' | 'west' | 'roof' | 'soffit'

export function orientationFromNormal(normal: THREE.Vector3): FacadeOrientation {
  const n = normal.clone().normalize()
  if (n.y > 0.6) return 'roof'
  if (n.y < -0.6) return 'soffit'
  const az = ((THREE.MathUtils.radToDeg(Math.atan2(n.x, n.z)) + 360) % 360)
  if (az >= 315 || az < 45) return 'north'
  if (az < 135) return 'east'
  if (az < 225) return 'south'
  return 'west'
}

export const ORIENTATION_DISPLAY: Record<FacadeOrientation, string> = {
  north: 'North-facing',
  south: 'South-facing',
  east: 'East-facing',
  west: 'West-facing',
  roof: 'Roof / upward',
  soffit: 'Soffit / downward',
}

export function normalAzimuthDeg(normal: THREE.Vector3): number {
  return (THREE.MathUtils.radToDeg(Math.atan2(normal.x, normal.z)) + 360) % 360
}

export function formatHour(hour: number): string {
  const h = Math.floor(((hour % 24) + 24) % 24)
  const m = Math.round((hour - Math.floor(hour)) * 60)
  return `${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

export const DAY_OF_YEAR_PRESETS = [
  { label: 'Harmattan · Jan', dayOfYear: 15 },
  { label: 'Hot dry · Apr', dayOfYear: 105 },
  { label: 'Rains · Jul', dayOfYear: 196 },
  { label: 'Equinox · Sep', dayOfYear: 266 },
] as const
