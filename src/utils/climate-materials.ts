// GPU shader-based climate overlays for real uploaded building geometry.
//
// Rather than slicing arbitrary meshes into fake "North facade" bands, every
// vertex uses its own world-space normal to compute sun incidence, cumulative
// daily solar dose, and an indicative surface temperature. This keeps the
// uploaded model at 1 draw call, responds instantly to sun-time/season sliders,
// and never alters the cached geometry shared between pages.
//
// The fragment shader overrides the final output color (gl_FragColor) rather
// than patching diffuseColor, so it works reliably with three.js's standard
// material include resolution order.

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

const vertexHeader = /* glsl */ `
  uniform vec3 uSunSamples[${DOSE_SAMPLE_COUNT}];
  uniform float uOverhangShade;
  varying vec3 vClimateNormal;
  varying float vSolarDose;
`

const vertexBody = /* glsl */ `
  vec4 climateWorldPos = modelMatrix * vec4(transformed, 1.0);
  vec3 climateNormal = normalize(mat3(modelMatrix) * objectNormal);
  vClimateNormal = climateNormal;
  float dose = 0.0;
  for (int i = 0; i < ${DOSE_SAMPLE_COUNT}; i++) {
    float inc = max(dot(climateNormal, normalize(uSunSamples[i])), 0.0);
    // Vertical walls get partial relief from a deep overhang on sun-facing sides.
    float wall = 1.0 - smoothstep(0.55, 0.9, abs(climateNormal.y));
    inc *= (1.0 - wall * uOverhangShade * 0.65);
    dose += inc;
  }
  vSolarDose = clamp(dose / float(${DOSE_SAMPLE_COUNT}), 0.0, 1.0);
`

const fragmentHeader = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uSunIntensity;
  uniform float uClimateMode;
  uniform float uAmbientTemp;
  uniform float uAlbedo;
  uniform float uOverhangShade;
  uniform vec3 uSectionColor;
  varying vec3 vClimateNormal;
  varying float vSolarDose;

  vec3 climateThermalRamp(float t) {
    t = clamp(t, 0.0, 1.0);
    vec3 c0 = vec3(0.032, 0.188, 0.420);
    vec3 c1 = vec3(0.043, 0.435, 0.710);
    vec3 c2 = vec3(0.133, 0.757, 0.839);
    vec3 c3 = vec3(0.298, 0.686, 0.314);
    vec3 c4 = vec3(0.992, 0.847, 0.216);
    vec3 c5 = vec3(0.984, 0.549, 0.000);
    vec3 c6 = vec3(0.827, 0.184, 0.184);
    if (t < 0.20) return mix(c0, c1, t / 0.20);
    if (t < 0.35) return mix(c1, c2, (t - 0.20) / 0.15);
    if (t < 0.50) return mix(c2, c3, (t - 0.35) / 0.15);
    if (t < 0.65) return mix(c3, c4, (t - 0.50) / 0.15);
    if (t < 0.80) return mix(c4, c5, (t - 0.65) / 0.15);
    return mix(c5, c6, (t - 0.80) / 0.20);
  }
`

// Override the scene radiance so the climate overlay replaces the standard
// lighting result entirely. Injected right before opaque_fragment, which then
// writes outgoingLight to gl_FragColor (with tonemapping/fog applied after).
const fragmentBody = /* glsl */ `
  if (uClimateMode > 0.5) {
    vec3 n = normalize(vClimateNormal);
    float inc = max(dot(n, normalize(uSunDir)), 0.0);
    float isWall = 1.0 - smoothstep(0.55, 0.9, abs(n.y));
    float shade = 1.0 - isWall * uOverhangShade * 0.65;
    float effectiveInc = inc * shade * uSunIntensity;

    vec3 climateCol;
    if (uClimateMode < 1.5) {
      // Live solar incidence
      float level = clamp(effectiveInc * 0.62, 0.0, 1.0);
      climateCol = climateThermalRamp(level);
    } else if (uClimateMode < 2.5) {
      // Cumulative daily solar dose on the real geometry
      climateCol = climateThermalRamp(vSolarDose);
    } else {
      // Indicative surface temperature (°C mapped onto 24–46°C colour domain)
      float ambient = uAmbientTemp;
      float roofBonus = smoothstep(0.55, 0.9, n.y) * 2.2;
      float gain = effectiveInc * (13.0 - uAlbedo * 7.0) + roofBonus;
      float temp = ambient + gain;
      float norm = clamp((temp - 24.0) / 22.0, 0.0, 1.0);
      climateCol = climateThermalRamp(norm);
    }

    outgoingLight = climateCol;
  }
`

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

type ShaderParameters = Parameters<THREE.Material['onBeforeCompile']>[0]

function patchShader(shader: ShaderParameters, uniforms: ClimateUniforms): boolean {
  try {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${vertexHeader}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${vertexBody}`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${fragmentHeader}`)
      .replace('#include <opaque_fragment>', `${fragmentBody}\n#include <opaque_fragment>`)
    return true
  } catch {
    return false
  }
}

/**
 * Manages climate overlays on a real uploaded model without mutating its cached
 * geometry or original materials. One shared uniform block keeps every mesh in
 * sync and allows instant slider updates with zero shader recompiles.
 *
 * If a climate material's shader fails to compile, that mesh falls back to its
 * original material so the building never disappears.
 */
export class ClimateMaterialController {
  readonly uniforms = createClimateUniforms()
  readonly sectionPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6)
  private climateMaterials = new Map<THREE.Material, THREE.Material>()
  private meshes: THREE.Mesh[] = []
  private mode: ClimateOverlayMode = 'architectural'
  private wireframe = false
  private shaderFailed = false

  constructor(group: THREE.Group) {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) this.meshes.push(obj)
    })
    const uniforms = this.uniforms
    for (const mesh of this.meshes) {
      const baseList = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      const climateList = baseList.map((base) => {
        if (!base) return base
        const cached = this.climateMaterials.get(base)
        if (cached) return cached
        const std = base instanceof THREE.MeshStandardMaterial || base instanceof THREE.MeshPhysicalMaterial
          ? base.clone()
          : new THREE.MeshStandardMaterial({
              color: (base as any)?.color?.clone?.() ?? new THREE.Color('#9aa5b1'),
              roughness: 0.85,
              metalness: 0.02,
            })
        const mat = std as THREE.MeshStandardMaterial
        mat.onBeforeCompile = (shader) => {
          if (!patchShader(shader, uniforms)) this.shaderFailed = true
        }
        mat.needsUpdate = true
        this.climateMaterials.set(base, mat)
        return mat
      })
      mesh.userData.__baseMaterial = mesh.material
      mesh.userData.__climateMaterial = Array.isArray(climateList) ? climateList : climateList[0]
    }
  }

  setMode(mode: ClimateOverlayMode) {
    this.mode = mode
    const modeValue = mode === 'solar-live' ? 1 : mode === 'solar-dose' ? 2 : mode === 'heat' ? 3 : 0
    this.uniforms.uClimateMode.value = modeValue
    // If any climate shader failed to compile, keep base materials so the
    // building never disappears in climate modes.
    const useClimate = modeValue !== 0 && !this.shaderFailed
    for (const mesh of this.meshes) {
      mesh.material = useClimate ? mesh.userData.__climateMaterial : mesh.userData.__baseMaterial
    }
  }

  setWireframe(enabled: boolean) {
    this.wireframe = enabled
    for (const mesh of this.meshes) {
      const base = mesh.userData.__baseMaterial
      const climate = mesh.userData.__climateMaterial
      const setOn = (m: any) => {
        if (!m) return
        if (Array.isArray(m)) m.forEach(setOn)
        else { m.wireframe = enabled; m.needsUpdate = true }
      }
      setOn(base)
      setOn(climate)
    }
  }

  setSectionCut(sectionCut: number | null, boxMinY: number, boxMaxY: number) {
    if (sectionCut === null || sectionCut >= 0.999) {
      this.sectionPlane.constant = 1e6
    } else {
      // Plane normal (0,-1,0): keeps points where -y + constant >= 0 => y <= constant
      this.sectionPlane.constant = boxMinY + (boxMaxY - boxMinY) * sectionCut
    }
    const planes = sectionCut === null || sectionCut >= 0.999 ? [] : [this.sectionPlane]
    const apply = (m: any) => {
      if (!m) return
      if (Array.isArray(m)) m.forEach(apply)
      else { m.clippingPlanes = planes; m.needsUpdate = true }
    }
    for (const mesh of this.meshes) {
      apply(mesh.userData.__baseMaterial)
      apply(mesh.userData.__climateMaterial)
    }
  }

  dispose() {
    for (const mesh of this.meshes) {
      mesh.material = mesh.userData.__baseMaterial
      delete mesh.userData.__baseMaterial
      delete mesh.userData.__climateMaterial
    }
    for (const mat of this.climateMaterials.values()) mat.dispose()
    this.climateMaterials.clear()
    this.meshes = []
  }

  get currentMode() {
    return this.mode
  }

  get isWireframe() {
    return this.wireframe
  }

  get hasShaderFailure() {
    return this.shaderFailed
  }
}
