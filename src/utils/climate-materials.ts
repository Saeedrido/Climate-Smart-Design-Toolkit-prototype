// Geometry-derived climate overlays for real uploaded building geometry.
//
// Every vertex uses its own real world-space normal to compute sun incidence,
// cumulative daily solar dose, and an indicative surface temperature. Colours
// are written to a cloned geometry's standard `color` vertex attribute and
// rendered with pure MeshStandardMaterial `vertexColors: true` — no custom
// GLSL patches, so the building cannot disappear on shader compilation, and
// the cached model geometry shared between pages is never mutated.

import * as THREE from 'three'
import { sampleDaylightSunDirections, type GeoCoords } from './solar-geometry'

export type ClimateOverlayMode = 'architectural' | 'solar-live' | 'solar-dose' | 'heat'

export interface ClimateViewerState {
  mode: ClimateOverlayMode
  hour: number
  dayOfYear: number
  coords: GeoCoords
  /** 0 = dark/absorptive, 1 = highly reflective cool roof/wall (what-if knob) */
  albedo: number
  /** 0 = no shading, 1 = deep overhang / louver shade (what-if knob) */
  overhang: number
  /** 0 = hidden, 0..1 = horizontal section cut height as fraction of model height */
  sectionCut: number | null
  realShadows: boolean
  showSunPath: boolean
  windDirection: number
}

export const DOSE_SAMPLE_COUNT = 12

export interface ClimateUniforms {
  uSunDir: { value: THREE.Vector3 }
  uSunIntensity: { value: number }
  uSunSamples: { value: THREE.Vector3[] }
  uClimateMode: { value: number }
  uAmbientTemp: { value: number }
  uAlbedo: { value: number }
  uOverhangShade: { value: number }
  uSectionColor: { value: THREE.Color }
}

export function createClimateUniforms(): ClimateUniforms {
  return {
    uSunDir: { value: new THREE.Vector3(0.5, 0.8, 0.3).normalize() },
    uSunIntensity: { value: 1 },
    uSunSamples: { value: sampleDaylightSunDirections({ latitude: 6.5244, longitude: 3.3792, timezone: 1, label: 'Lagos' }, 105) },
    uClimateMode: { value: 0 },
    uAmbientTemp: { value: 27 },
    uAlbedo: { value: 0.35 },
    uOverhangShade: { value: 0 },
    uSectionColor: { value: new THREE.Color('#ef6c00') },
  }
}

const RAMP_STOPS = [
  [0.00, 0.032, 0.188, 0.420],
  [0.20, 0.043, 0.435, 0.710],
  [0.35, 0.133, 0.757, 0.839],
  [0.50, 0.298, 0.686, 0.314],
  [0.65, 0.992, 0.847, 0.216],
  [0.80, 0.984, 0.549, 0.000],
  [1.00, 0.827, 0.184, 0.184],
]

function writeThermalRamp(t: number, out: Float32Array, o: number) {
  const x = t < 0 ? 0 : t > 1 ? 1 : t
  for (let i = 1; i < RAMP_STOPS.length; i++) {
    const s0 = RAMP_STOPS[i - 1]
    const s1 = RAMP_STOPS[i]
    if (x <= s1[0]) {
      const f = (x - s0[0]) / (s1[0] - s0[0])
      out[o] = s0[1] + (s1[1] - s0[1]) * f
      out[o + 1] = s0[2] + (s1[2] - s0[2]) * f
      out[o + 2] = s0[3] + (s1[3] - s0[3]) * f
      return
    }
  }
  const last = RAMP_STOPS[RAMP_STOPS.length - 1]
  out[o] = last[1]; out[o + 1] = last[2]; out[o + 2] = last[3]
}

interface ClimateMeshEntry {
  mesh: THREE.Mesh
  /** Cloned geometry (never mutates cached model geometry). */
  climateGeometry: THREE.BufferGeometry
  /** Transformed world-space vertex normals, one vec3 per vertex. */
  normals: Float32Array
  /** Per-vertex cumulative dot against daylight sun samples (recomputed per season). */
  dose: Float32Array
  /** Per-vertex wall factor (1 on vertical walls, 0 on roofs/soffits). */
  wall: Float32Array
  /** Per-vertex roof factor for heat mode. */
  roof: Float32Array
  colorAttr: THREE.BufferAttribute
  samplersKey: string
  vertexCount: number
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

/**
 * Manages climate overlays on a real uploaded model without mutating its cached
 * geometry or original materials. Uses standard vertex colours, so no custom
 * shader compilation is involved and the house can never vanish in heat/solar
 * modes.
 */
export class ClimateMaterialController {
  readonly uniforms = createClimateUniforms()
  readonly sectionPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6)
  private climateMaterials = new Map<THREE.Material, THREE.Material>()
  private entries: ClimateMeshEntry[] = []
  private mode: ClimateOverlayMode = 'architectural'
  private wireframe = false

  constructor(group: THREE.Group) {
    group.updateWorldMatrix(true, true)
    const normalMatrix = new THREE.Matrix3()

    group.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return
      const srcGeom = obj.geometry as THREE.BufferGeometry | undefined
      if (!srcGeom?.attributes?.position) return
      const srcNormal = srcGeom.attributes.normal
      let geom = srcGeom
      if (!srcNormal || srcNormal.count !== srcGeom.attributes.position.count) {
        geom = srcGeom.clone()
        geom.computeVertexNormals()
        geom.userData.__climateOwned = true
      }

      const vertexCount = geom.attributes.position.count
      const normals = new Float32Array(vertexCount * 3)
      const wall = new Float32Array(vertexCount)
      const roof = new Float32Array(vertexCount)
      const dose = new Float32Array(vertexCount)

      normalMatrix.getNormalMatrix(obj.matrixWorld)
      const srcArr = geom.attributes.normal.array as ArrayLike<number>
      const n = new THREE.Vector3()
      for (let i = 0; i < vertexCount; i++) {
        const o = i * 3
        n.set(srcArr[o] ?? 0, srcArr[o + 1] ?? 1, srcArr[o + 2] ?? 0)
          .applyMatrix3(normalMatrix).normalize()
        normals[o] = n.x; normals[o + 1] = n.y; normals[o + 2] = n.z
        wall[i] = 1 - smoothstep(0.55, 0.9, Math.abs(n.y))
        roof[i] = smoothstep(0.55, 0.9, n.y)
      }

      const climateGeom = geom === srcGeom ? srcGeom.clone() : geom
      climateGeom.userData.__climateOwned = true
      const colorArray = new Float32Array(vertexCount * 3)
      colorArray.fill(0.7)
      const colorAttr = new THREE.BufferAttribute(colorArray, 3)
      climateGeom.setAttribute('color', colorAttr)

      this.entries.push({
        mesh: obj,
        climateGeometry: climateGeom,
        normals,
        dose,
        wall,
        roof,
        colorAttr,
        samplersKey: '',
        vertexCount,
      })
    })

    for (const entry of this.entries) {
      const { mesh, climateGeometry } = entry
      const baseList = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      const climateList = baseList.map((base) => {
        if (!base) return base
        let mat = this.climateMaterials.get(base)
        if (!mat) {
          const std = base instanceof THREE.MeshStandardMaterial || base instanceof THREE.MeshPhysicalMaterial
            ? base.clone()
            : new THREE.MeshStandardMaterial({
                color: (base as any)?.color?.clone?.() ?? new THREE.Color('#9aa5b1'),
                roughness: 0.85,
                metalness: 0.02,
              })
          const c = std as THREE.MeshStandardMaterial
          // Preserve glazing transparency/depth settings derived from the source
          // model so climate colours tint real windows without hiding the interior.
          const wasGlass = c.transparent && c.opacity < 0.9
          c.vertexColors = true
          c.map = null
          c.color.set(0xffffff)
          c.emissive.set(0x000000)
          c.emissiveIntensity = 0
          c.roughness = wasGlass ? Math.min(c.roughness, 0.18) : 0.82
          c.metalness = wasGlass ? 0 : Math.min(c.metalness, 0.12)
          c.opacity = wasGlass ? Math.max(c.opacity, 0.36) : 1
          c.needsUpdate = true
          mat = c
          this.climateMaterials.set(base, mat)
        }
        return mat
      })
      mesh.userData.__baseMaterial = mesh.material
      mesh.userData.__baseGeometry = mesh.geometry
      // Keep the same shape as the original material: Three.js only renders a
      // material array when the geometry has groups, so a single-material mesh
      // MUST receive a single material (never [material]).
      mesh.userData.__climateMaterial = Array.isArray(mesh.material) ? climateList : climateList[0]
      mesh.userData.__climateGeometry = climateGeometry
    }
  }

  /** Recompute vertex colours from current uniforms; call after slider changes. */
  refresh() {
    const modeValue = this.modeValue()
    if (modeValue === 0) return

    const sun = this.uniforms.uSunDir.value
    const sx = sun.x, sy = sun.y, sz = sun.z
    const sLen = Math.hypot(sx, sy, sz) || 1
    const sunX = sx / sLen, sunY = sy / sLen, sunZ = sz / sLen
    const intensity = THREE.MathUtils.clamp(this.uniforms.uSunIntensity.value, 0, 1.5)
    const albedo = THREE.MathUtils.clamp(this.uniforms.uAlbedo.value, 0, 1)
    const overhang = THREE.MathUtils.clamp(this.uniforms.uOverhangShade.value, 0, 1)
    const ambient = this.uniforms.uAmbientTemp.value
    const samples = this.uniforms.uSunSamples.value
    const key = `${samples.length}:${samples.map((s) => `${s.x.toFixed(3)},${s.y.toFixed(3)},${s.z.toFixed(3)}`).join(';')}`

    for (const entry of this.entries) {
      if (entry.samplersKey !== key) this.recomputeDose(entry, samples, key)
      const colors = entry.colorAttr.array as Float32Array
      const { normals, dose, wall, roof, vertexCount } = entry
      const gainScale = 13 - albedo * 7

      for (let i = 0; i < vertexCount; i++) {
        const o = i * 3
        const nx = normals[o], ny = normals[o + 1], nz = normals[o + 2]
        const shade = 1 - wall[i] * overhang * 0.65
        const inc = Math.max(nx * sunX + ny * sunY + nz * sunZ, 0) * shade * intensity

        let t: number
        if (modeValue === 1) {
          t = inc * 0.62
        } else if (modeValue === 2) {
          t = dose[i] * shade
        } else {
          const temp = ambient + inc * gainScale + roof[i] * 2.2
          t = (temp - 24) / 22
        }
        writeThermalRamp(t, colors, o)
      }
      entry.colorAttr.needsUpdate = true
    }
  }

  private recomputeDose(entry: ClimateMeshEntry, samples: THREE.Vector3[], key: string) {
    const { normals, dose, vertexCount } = entry
    const nSamples = samples.length || 1
    const dirs = samples.map((s) => {
      const l = Math.hypot(s.x, s.y, s.z)
      return l > 0.0001 ? [s.x / l, s.y / l, s.z / l] : [0, 1, 0]
    })
    for (let i = 0; i < vertexCount; i++) {
      const o = i * 3
      const nx = normals[o], ny = normals[o + 1], nz = normals[o + 2]
      let sum = 0
      for (let j = 0; j < dirs.length; j++) {
        const d = dirs[j]
        const v = nx * d[0] + ny * d[1] + nz * d[2]
        if (v > 0) sum += v
      }
      dose[i] = sum / nSamples
    }
    entry.samplersKey = key
  }

  private modeValue(): number {
    return this.mode === 'solar-live' ? 1 : this.mode === 'solar-dose' ? 2 : this.mode === 'heat' ? 3 : 0
  }

  setMode(mode: ClimateOverlayMode) {
    this.mode = mode
    const useClimate = this.modeValue() !== 0
    for (const entry of this.entries) {
      const { mesh } = entry
      mesh.material = (useClimate ? mesh.userData.__climateMaterial : mesh.userData.__baseMaterial) ?? mesh.material
      mesh.geometry = (useClimate ? mesh.userData.__climateGeometry : mesh.userData.__baseGeometry) ?? mesh.geometry
    }
    if (useClimate) this.refresh()
  }

  setWireframe(enabled: boolean) {
    this.wireframe = enabled
    for (const entry of this.entries) {
      const setOn = (m: any) => {
        if (!m) return
        if (Array.isArray(m)) m.forEach(setOn)
        else { m.wireframe = enabled; m.needsUpdate = true }
      }
      setOn(entry.mesh.userData.__baseMaterial)
      setOn(entry.mesh.userData.__climateMaterial)
    }
  }

  setSectionCut(sectionCut: number | null, boxMinY: number, boxMaxY: number) {
    if (sectionCut === null || sectionCut >= 0.999) {
      this.sectionPlane.constant = 1e6
    } else {
      this.sectionPlane.constant = boxMinY + (boxMaxY - boxMinY) * sectionCut
    }
    const planes = sectionCut === null || sectionCut >= 0.999 ? [] : [this.sectionPlane]
    const apply = (m: any) => {
      if (!m) return
      if (Array.isArray(m)) m.forEach(apply)
      else { m.clippingPlanes = planes; m.needsUpdate = true }
    }
    for (const entry of this.entries) {
      apply(entry.mesh.userData.__baseMaterial)
      apply(entry.mesh.userData.__climateMaterial)
    }
  }

  dispose() {
    for (const entry of this.entries) {
      const { mesh } = entry
      mesh.material = mesh.userData.__baseMaterial
      mesh.geometry = mesh.userData.__baseGeometry
      delete mesh.userData.__baseMaterial
      delete mesh.userData.__baseGeometry
      delete mesh.userData.__climateMaterial
      delete mesh.userData.__climateGeometry
      entry.climateGeometry.dispose()
    }
    for (const mat of this.climateMaterials.values()) mat.dispose()
    this.climateMaterials.clear()
    this.entries = []
  }

  get currentMode() {
    return this.mode
  }

  get isWireframe() {
    return this.wireframe
  }

  get hasShaderFailure() {
    return false
  }
}
