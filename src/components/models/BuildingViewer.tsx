// BuildingViewer — responsive interactive Three.js architectural scene.
// Renders the user's uploaded building model (FBX/GLB/GLTF) with proper centering,
// scaling, and camera framing. Thermal/solar/ventilation analysis colors are applied
// to the actual building meshes — the uploaded model is never replaced by a
// procedural placeholder. Falls back to the procedural architectural building only
// when no model is attached or the model fails to load.
import React, { useCallback, useMemo, useRef, useState, useEffect, Suspense } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, ContactShadows, Environment, Lightformer, Html } from '@react-three/drei'
import * as THREE from 'three'
import type { AnalysisResult, BuildingInfo, Materials, Openings } from '@/types'
import { BuildingFloor } from './BuildingFloor'
import { PitchedRoof, FlatRoof } from './Roof'
import { ThermalMaterial, getPalette } from './ThermalMaterial'
import { AirflowVisualization } from './AirflowVisualization'
import { SolarOverlay } from './SolarOverlay'
import { Button } from '@/components/common/Button'
import { RefreshCw } from 'lucide-react'
import {
  buildSurfaceCatalog,
  deriveModelKind,
  SUN_POSITIONS,
  temperatureToColor,
  type ModelKind,
  type TimeOfDay,
  type ViewerMode,
} from '@/utils/building-model'
import { FbxModelLoader } from './FbxModelLoader'
import { GltfModelLoader } from './GltfModelLoader'
import { ModelProcessingLoader } from './ModelProcessingLoader'
import { modelDb } from '@/utils/indexedDb'
import {
  ClimateMaterialController,
  DOSE_SAMPLE_COUNT,
} from '@/utils/climate-materials'
import { getLocationCoords, solarPosition, sampleDaylightSunDirections, type GeoCoords } from '@/utils/solar-geometry'

export interface BuildingViewerProps {
  mode?: ViewerMode | 'overall' | 'cooling'
  building?: BuildingInfo
  materials?: Materials
  openings?: Openings
  modelKind?: ModelKind
  modelUrl?: string | null
  modelFormat?: string | null
  /** True while the uploaded file is uploading/converting on the server. */
  modelPending?: boolean
  processingStage?: string | null
  processingProgress?: number | null
  processingFileName?: string | null
  /** Fallback when processed/render URL fails (e.g. original FBX). */
  fallbackModelUrl?: string | null
  fallbackModelFormat?: string | null
  analysisResult?: AnalysisResult | null
  timeOfDay?: TimeOfDay
  selectedSurfaceId?: string | null
  highlightedSurfaceId?: string | null
  selectedSurfaceName?: string
  selectedSurfaceAdvice?: string
  selectedSurfacePosition?: THREE.Vector3 | null
  onSelectSurface?: (id: string | null, name: string, position?: THREE.Vector3, advice?: string) => void
  showAirflow?: boolean
  ventilationFloor?: number | 'all'
  showControls?: boolean
  className?: string

  // Climate analysis presentation on the real uploaded model
  sunHour?: number | null           // decimal hour (e.g. 10.5)
  dayOfYear?: number | null         // 1-365
  climateMode?: 'architectural' | 'solar-live' | 'solar-dose' | 'heat' | null
  albedo?: number | null            // 0..1 surface reflectivity (what-if knob)
  overhang?: number | null          // 0..1 shading from overhang/louvers (what-if knob)
  sectionCut?: number | null // 0..1 section-cut height fraction, or null
  realShadows?: boolean | null
  showSunPath?: boolean | null
  coords?: GeoCoords | null         // defaults to project city coords
}

type CameraPreset = 'iso' | 'front' | 'side' | 'top'

const MODEL_DIMENSIONS: Record<ModelKind, { width: number; depth: number; floors: number; floorHeight: number }> = {
  residential: { width: 11.6, depth: 8.8, floors: 2, floorHeight: 3.2 },
  office: { width: 14.2, depth: 10.0, floors: 2, floorHeight: 3.75 },
  apartment: { width: 12.8, depth: 9.4, floors: 3, floorHeight: 3.1 },
}

function hasWebGL(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    // Release the probe context immediately so it does not consume one of the
    // browser's limited WebGL contexts while the real viewer mounts.
    ;(gl as WebGLRenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}

// Dispose of all geometries and materials in a group recursively
function disposeGroup(group: THREE.Group) {
  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      // Shared cached geometry is reused across pages by other viewers.
      if (child.geometry && !child.geometry.userData?.__cachedModel) child.geometry.dispose()
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m.dispose())
        } else {
          child.material.dispose()
        }
      }
    }
  })
}

// Reset all materials in a group to their original colors (stored in userData)
function resetGroupMaterials(group: THREE.Group) {
  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      const mats = Array.isArray(child.material) ? child.material : [child.material]
      mats.forEach((m) => {
        if ((m as any)._originalColor) {
          m.color.copy((m as any)._originalColor)
        }
        if ((m as any)._originalEmissive !== undefined) {
          ;(m as any).emissiveIntensity = (m as any)._originalEmissive
        }
        m.needsUpdate = true
      })
    }
  })
}

// Store original colors on first traversal
function captureOriginalColors(group: THREE.Group) {
  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      const mats = Array.isArray(child.material) ? child.material : [child.material]
      mats.forEach((m) => {
        if ((m as any)._originalColor === undefined) {
          ;(m as any)._originalColor = m.color.clone()
        }
        if ((m as any)._originalEmissive === undefined) {
          ;(m as any)._originalEmissive = (m as any).emissiveIntensity ?? 0
        }
      })
    }
  })
}

interface SceneProps {
  modelKind: ModelKind
  width: number
  depth: number
  floors: number
  floorHeight: number
  palette: ReturnType<typeof import('./ThermalMaterial').getPalette>
  mode: ViewerMode
  analysisResult: AnalysisResult | null
  timeOfDay: TimeOfDay
  selectedSurfaceId: string | null
  highlightedSurfaceId: string | null
  selectedSurfaceName: string
  selectedSurfaceAdvice: string
  selectedSurfacePosition: THREE.Vector3 | null
  onSelectSurface?: (id: string | null, name: string, position?: THREE.Vector3, advice?: string) => void
  showAirflow: boolean
  ventilationFloor: number | 'all'
  externalShading: boolean
  preset: CameraPreset
  zoomSignal: { dir: number; seq: number }
  resetSignal: number

  sunHour?: number | null
  dayOfYear?: number | null
  climateMode?: 'architectural' | 'solar-live' | 'solar-dose' | 'heat' | null
  albedo?: number | null
  overhang?: number | null
  sectionCut?: number | null
  realShadows?: boolean | null
  showSunPath?: boolean | null
  windDirection?: number | null
  coords?: GeoCoords | null
  // Real uploaded model
  hasUploadedModel: boolean
  uploadedModelGroup: THREE.Group | null
  uploadedModelReady: boolean
  forceDiagnosticMaterial: boolean
}

// Renders an externally-loaded Three.js group into the R3F scene
function UploadedModelGroup({ group }: { group: THREE.Group }) {
  const { scene } = useThree()
  const debug = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debugModel') === '1'

  useEffect(() => {
    scene.add(group)
    let boxHelper: THREE.Box3Helper | null = null
    let axes: THREE.AxesHelper | null = null
    if (debug) {
      const box = new THREE.Box3().setFromObject(group)
      boxHelper = new THREE.Box3Helper(box, new THREE.Color('#ff3333'))
      axes = new THREE.AxesHelper(Math.max(1, box.getSize(new THREE.Vector3()).length() / 4))
      const center = box.getCenter(new THREE.Vector3())
      axes.position.copy(center)
      scene.add(boxHelper)
      scene.add(axes)
      console.log('[BuildingViewer] Debug helpers added (box+axes). Remove ?debugModel=1 after diagnosis.')
    }
    console.log('[BuildingViewer] added to scene:', { sceneChildren: scene.children.length, groupChildren: group.children.length, visible: group.visible })
    return () => {
      if (boxHelper) { scene.remove(boxHelper); boxHelper.geometry.dispose(); (boxHelper.material as THREE.Material).dispose() }
      if (axes) { scene.remove(axes); axes.geometry.dispose(); (axes.material as THREE.Material).dispose() }
      scene.remove(group)
    }
  }, [scene, group, debug])

  return null
}

function Scene({
  modelKind,
  width,
  depth,
  floors,
  floorHeight,
  palette,
  mode,
  analysisResult,
  timeOfDay,
  selectedSurfaceId,
  highlightedSurfaceId,
  onSelectSurface,
  showAirflow,
  ventilationFloor,
  externalShading,
  preset,
  zoomSignal,
  resetSignal,
  sunHour,
  dayOfYear,
  climateMode,
  albedo,
  overhang,
  sectionCut,
  realShadows,
  showSunPath,
  coords,
  hasUploadedModel,
  uploadedModelGroup,
  uploadedModelReady,
  forceDiagnosticMaterial,
  selectedSurfaceName,
  selectedSurfaceAdvice,
  selectedSurfacePosition,
}: SceneProps) {
  const controlsRef = useRef<React.ElementRef<typeof OrbitControls>>(null)
  const { camera, gl, scene } = useThree()
  const sun = SUN_POSITIONS[timeOfDay]
  const az = (sun.azimuth * Math.PI) / 180
  const alt = (sun.altitude * Math.PI) / 180
  const totalHeight = floors * floorHeight + (modelKind === 'residential' ? 1.9 : 2.2)
  const span = Math.max(width, depth, totalHeight)
  const sunPos: [number, number, number] = [
    Math.cos(alt) * Math.sin(az) * span * 1.5,
    Math.max(3.5, Math.sin(alt) * span * 1.5),
    Math.cos(alt) * Math.cos(az) * span * 1.5,
  ]
  const catalog = useMemo(() => buildSurfaceCatalog(floors), [floors])
  const roofSurface = catalog.find((s) => s.id === 'roof-main')!

  // Climate controller lives on the uploaded model's meshes (one shared uniform block).
  const climateControllerRef = useRef<ClimateMaterialController | null>(null)
  useEffect(() => {
    if (!hasUploadedModel || !uploadedModelGroup || climateControllerRef.current) return
    climateControllerRef.current = new ClimateMaterialController(uploadedModelGroup)
    return () => {
      climateControllerRef.current?.dispose()
      climateControllerRef.current = null
    }
  }, [uploadedModelGroup, hasUploadedModel])

  // Sync climate slider state into the controller's shared uniforms (instant, no recompile).
  useEffect(() => {
    const ctrl = climateControllerRef.current
    if (!ctrl || !uploadedModelGroup || uploadedModelGroup.children.length === 0) return

    const city = coords ?? getLocationCoords()
    const doy = Math.max(1, Math.min(365, dayOfYear ?? 105))
    const hour = Math.max(0, Math.min(24, sunHour ?? 12))

    const pos = solarPosition(city, doy, hour)
    ctrl.uniforms.uSunDir.value.copy(pos.direction).normalize()
    ctrl.uniforms.uSunIntensity.value = pos.isDaylight ? Math.max(0.15, Math.min(2, pos.altitude / 45)) : 0.05
    ctrl.uniforms.uSunSamples.value = sampleDaylightSunDirections(city, doy, DOSE_SAMPLE_COUNT)
    ctrl.uniforms.uAmbientTemp.value = pos.isDaylight ? 27 + Math.max(0, pos.altitude) * 0.15 : 24
    ctrl.uniforms.uAlbedo.value = albedo ?? 0.35
    ctrl.uniforms.uOverhangShade.value = overhang ?? 0
    const box = new THREE.Box3().setFromObject(uploadedModelGroup)
    ctrl.setSectionCut(sectionCut ?? null, box.min.y, box.max.y)
    ctrl.setMode(climateMode ?? 'architectural')

    // Section clipping lives on the materials (setSectionCut); enable local
    // clipping on the renderer once so cutaway views work on the real model.
    gl.localClippingEnabled = true
  }, [uploadedModelGroup, uploadedModelReady, sunHour, dayOfYear, climateMode, albedo, overhang, sectionCut, realShadows, showSunPath, coords])

  const presetPosition = (p: CameraPreset): [number, number, number] => {
    switch (p) {
      case 'front':
        return [0, totalHeight * 0.62, span * 1.75]
      case 'side':
        return [span * 1.75, totalHeight * 0.62, 0]
      case 'top':
        return [0.01, span * 1.9, 0.01]
      default:
        return [span * 1.25, totalHeight * 1.25 + 2.2, span * 1.35]
    }
  }

  useEffect(() => {
    if (uploadedModelGroup && uploadedModelReady) return // uploaded model uses framed camera
    camera.position.set(...presetPosition(preset))
    camera.lookAt(0, totalHeight * 0.42, 0)
    if (controlsRef.current) {
      controlsRef.current.target.set(0, totalHeight * 0.42, 0)
      controlsRef.current.minDistance = span * 0.55
      controlsRef.current.maxDistance = span * 3.2
      controlsRef.current.update()
    }
  }, [preset, resetSignal, span, totalHeight, uploadedModelGroup, uploadedModelReady])

  useEffect(() => {
    if (zoomSignal.seq === 0) return
    const controls = controlsRef.current
    if (!controls) return
    const target = controls.target
    const offset = camera.position.clone().sub(target)
    const factor = zoomSignal.dir > 0 ? 0.82 : 1.22
    const nextLen = Math.max(6, Math.min(span * 3.2, offset.length() * factor))
    offset.setLength(nextLen)
    camera.position.copy(target).add(offset)
    controls.update()
  }, [zoomSignal.seq])

  // Frame the camera on the uploaded model if present
  useEffect(() => {
    if (!uploadedModelGroup || !uploadedModelReady || !controlsRef.current) return
    uploadedModelGroup.updateWorldMatrix(true, true)
    const box = new THREE.Box3().setFromObject(uploadedModelGroup)
    if (box.isEmpty()) {
      console.warn('[BuildingViewer] Uploaded model bounding box is empty')
      return
    }
    const center = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())
    const sphere = box.getBoundingSphere(new THREE.Sphere())
    const radius = Math.max(sphere.radius, 0.001)
    const maxDim = Math.max(size.x, size.y, size.z, 0.001)

    // Camera presets for uploaded model (relative to actual model center/size)
    const dirs: Record<CameraPreset, THREE.Vector3> = {
      iso: new THREE.Vector3(1, 0.65, 1).normalize(),
      front: new THREE.Vector3(0, 0.45, 1).normalize(),
      side: new THREE.Vector3(1, 0.45, 0).normalize(),
      top: new THREE.Vector3(0.0001, 1, 0.0001).normalize(),
    }
    const dir = dirs[preset] || dirs.iso

    // Fit the 8 actual bounding-box corners (not the much larger bounding
    // sphere, which frames a wide flat house far too small) into the viewport.
    const persp = camera as THREE.PerspectiveCamera
    const vFov = persp.fov * (Math.PI / 180)
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * (persp.aspect || 1))
    const tanV = Math.tan(vFov / 2) * 0.82
    const tanH = Math.tan(hFov / 2) * 0.82
    const forward = dir.clone().negate()
    const worldUp = Math.abs(dir.y) > 0.98 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0)
    const right = new THREE.Vector3().crossVectors(worldUp, forward).normalize()
    const up = new THREE.Vector3().crossVectors(forward, right).normalize()
    let distance = maxDim * 0.6
    const corner = new THREE.Vector3()
    for (const sx of [box.min.x, box.max.x]) {
      for (const sy of [box.min.y, box.max.y]) {
        for (const sz of [box.min.z, box.max.z]) {
          corner.set(sx, sy, sz).sub(center)
          const x = Math.abs(corner.dot(right))
          const y = Math.abs(corner.dot(up))
          const z = corner.dot(dir)
          distance = Math.max(distance, x / tanH + z, y / tanV + z)
        }
      }
    }
    const nextPos = center.clone().addScaledVector(dir, distance)
    camera.position.copy(nextPos)
    camera.near = Math.max(0.01, distance / 500)
    camera.far = Math.max(200, distance * 20)
    camera.updateProjectionMatrix()

    controlsRef.current.target.copy(center)
    controlsRef.current.minDistance = Math.max(0.1, radius * 0.2)
    controlsRef.current.maxDistance = Math.max(distance * 6, radius * 20)
    controlsRef.current.update()
    camera.lookAt(center)

    console.log('[BuildingViewer] Framed uploaded model:', {
      preset,
      min: box.min.toArray().map((v) => Number(v.toFixed(3))),
      max: box.max.toArray().map((v) => Number(v.toFixed(3))),
      center: center.toArray().map((v) => Number(v.toFixed(3))),
      size: size.toArray().map((v) => Number(v.toFixed(3))),
      radius: Number(radius.toFixed(3)),
      distance: Number(distance.toFixed(3)),
      cameraPosition: camera.position.toArray().map((v) => Number(v.toFixed(3))),
      cameraTarget: controlsRef.current.target.toArray().map((v) => Number(v.toFixed(3))),
      near: camera.near,
      far: camera.far,
    })
  }, [uploadedModelGroup, uploadedModelReady, camera, preset, resetSignal])

  const effectiveMode: ViewerMode =
    mode === 'heat' || mode === 'solar' || mode === 'ventilation'
      ? analysisResult
        ? mode
        : 'normal'
      : 'normal'

  // Label data for the clicked surface (heat temp or solar index + advice)
  const selectedSurfaceEntry = useMemo(() => {
    if (!selectedSurfaceId || !analysisResult) return null
    if (mode === 'heat') {
      return analysisResult.heat?.surfaces.find((s) => s.id === selectedSurfaceId) ?? null
    }
    if (mode === 'solar') {
      const entry = analysisResult.surfaceSolar?.[selectedSurfaceId]
      return entry
        ? {
            id: selectedSurfaceId,
            name: selectedSurfaceId,
            temperature: entry[timeOfDay] ?? 0,
            contributingFactor: `Receives ${(entry[timeOfDay] ?? 0) * 100}% of possible sunlight at ${timeOfDay}.`,
            suggestedImprovement: 'Add shading (overhangs, louvers, fins) or use reflective glazing to reduce heat gain.',
          }
        : null
    }
    return null
  }, [selectedSurfaceId, analysisResult, mode, timeOfDay])

  const selectedSurfaceTemp = selectedSurfaceEntry
    ? typeof selectedSurfaceEntry.temperature === 'number'
      ? selectedSurfaceEntry.temperature
      : undefined
    : undefined

  const selectedSurfaceSolar = selectedSurfaceEntry
    ? typeof selectedSurfaceEntry.temperature === 'number'
      ? selectedSurfaceEntry.temperature
      : undefined
    : undefined

  // Prefer the advice passed from the click handler (matched by mesh name);
  // fall back to the looked-up surface advice, then a generic prompt.
  const selectedSurfaceAdviceFinal = selectedSurfaceAdvice ||
    (selectedSurfaceEntry?.suggestedImprovement ?? selectedSurfaceEntry?.contributingFactor) ||
    'Click a surface on the building to see its temperature and recommended action.'

  // Click-to-inspect using Three.js raycaster — works for uploaded FBX/GLB models
  // where meshes are loaded imperatively (not declarative R3F <mesh> components).
  // Procedural models already handle clicks via R3F mesh events in BuildingSurface.
  useEffect(() => {
    if (!onSelectSurface) return
    if (!hasUploadedModel) return
    const raycaster = new THREE.Raycaster()
    const mouse = new THREE.Vector2()
    let downX = 0
    let downY = 0

    const onPointerDown = (event: PointerEvent) => {
      downX = event.clientX
      downY = event.clientY
    }

    const onPointerUp = (event: PointerEvent) => {
      // Ignore drags (orbit/pan) — only treat as click when pointer barely moved
      const dx = event.clientX - downX
      const dy = event.clientY - downY
      if (Math.sqrt(dx * dx + dy * dy) > 6) return

      const rect = gl.domElement.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      // While the uploaded model is still loading, there is nothing to inspect
      if (hasUploadedModel && !uploadedModelGroup) return

      raycaster.setFromCamera(mouse, camera)
      // Only the uploaded building is clickable; sky / ground / grid clicks dismiss the card
      const targets = uploadedModelGroup ? [uploadedModelGroup] : scene.children
      const intersects = raycaster.intersectObjects(targets, true)
      // Prefer actual building meshes over ground/grid/shadow helpers
      const hit = intersects.find((i) => {
        const obj = i.object as any
        if (!obj.isMesh) return false
        const name = (obj.name || '').toLowerCase()
        if (name.includes('grid')) return false
        // Skip large horizontal ground planes (site/grass/contact shadow helpers)
        if (obj.geometry?.type === 'PlaneGeometry') return false
        // Skip shadow-only helpers
        const mat = obj.material
        if (mat && !Array.isArray(mat) && mat.type === 'ShadowMaterial') return false
        return true
      })
      if (!hit) {
        onSelectSurface(null, '', undefined, '')
        return
      }
      const mesh = hit.object as THREE.Mesh
      const meshName = mesh.name || 'Building surface'
      // Nudge the label slightly toward the camera so it sits on the surface, not inside it
      const pos = hit.point.clone()
      const nudge = camera.position.clone().sub(pos).normalize().multiplyScalar(0.6)
      pos.add(nudge)

      // Try to match the clicked mesh name to an analysis surface for useful data
      let matchedId: string | null = null
      let matchedName = meshName
      let matchedAdvice = ''

      const lower = meshName.toLowerCase()

      // Helper: find an analysis surface by orientation keyword
      const findByOrientation = (orientations: string[]) => {
        for (const o of orientations) {
          if (lower.includes(o)) {
            const s = analysisResult?.heat?.surfaces.find((x) => x.orientation === o)
            if (s) return s
          }
        }
        return null
      }

      // Infer orientation from the hit point relative to the model center (fallback for unnamed meshes)
      const inferOrientationFromPoint = (): 'north' | 'south' | 'east' | 'west' | 'roof' | null => {
        const target = (hasUploadedModel && uploadedModelGroup) ? uploadedModelGroup : null
        const box = new THREE.Box3()
        if (target) box.setFromObject(target)
        else box.setFromObject(scene)
        if (box.isEmpty()) return null
        const center = box.getCenter(new THREE.Vector3())
        const size = box.getSize(new THREE.Vector3())
        const dx = pos.x - center.x
        const dz = pos.z - center.z
        const dy = pos.y - box.min.y
        const height = Math.max(size.y, 0.001)
        // Near the top of the model -> roof
        if (dy > height * 0.85) return 'roof'
        // Dominant horizontal axis decides facade
        if (Math.abs(dx) >= Math.abs(dz)) return dx >= 0 ? 'east' : 'west'
        return dz >= 0 ? 'south' : 'north'
      }

      if (analysisResult?.heat?.surfaces) {
        let match: (typeof analysisResult.heat.surfaces)[number] | null = null

        // 1. Try explicit orientation keywords in mesh name
        match = findByOrientation(['west', 'east', 'south', 'north', 'roof'])

        // 2. Try surface-type keywords when orientation not found
        if (!match) {
          if (lower.includes('roof') || lower.includes('parapet')) {
            match = analysisResult.heat.surfaces.find((s) => s.id === 'roof-main') ?? null
          } else if (lower.includes('window') || lower.includes('glaz') || lower.includes('glass') || lower.includes('curtain')) {
            match = analysisResult.heat.surfaces.find((s) => s.name.toLowerCase().includes('window')) ?? null
          } else if (lower.includes('wall') || lower.includes('facade') || lower.includes('basic wall') || lower.includes('exterior')) {
            // Use hit position to infer which facade was clicked
            const orient = inferOrientationFromPoint()
            if (orient === 'roof') {
              match = analysisResult.heat.surfaces.find((s) => s.id === 'roof-main') ?? null
            } else if (orient) {
              match = analysisResult.heat.surfaces.find((s) => s.orientation === orient) ?? null
            } else {
              match = analysisResult.heat.surfaces.find((s) => s.orientation === 'west') ??
                analysisResult.heat.surfaces[0] ?? null
            }
          } else if (lower.includes('floor') || lower.includes('slab')) {
            match = analysisResult.heat.surfaces.find((s) => s.id === 'ground-slab') ?? null
          } else if (lower.includes('balcon')) {
            match = analysisResult.heat.surfaces.find((s) => s.name.toLowerCase().includes('balcony')) ?? null
          }
        }

        // 3. Last resort: infer from click position for unnamed/generic meshes
        if (!match) {
          const orient = inferOrientationFromPoint()
          if (orient === 'roof') {
            match = analysisResult.heat.surfaces.find((s) => s.id === 'roof-main') ?? null
          } else if (orient) {
            match = analysisResult.heat.surfaces.find((s) => s.orientation === orient) ?? null
          }
        }

        if (match) {
          matchedId = match.id
          matchedName = match.name
          matchedAdvice = match.suggestedImprovement ?? match.contributingFactor ?? ''
        }
      }

      // If still no match (or solar-only context), infer from position for solar too
      if (!matchedId && analysisResult?.surfaceSolar) {
        const orient = inferOrientationFromPoint()
        if (orient) {
          matchedId = orient === 'roof' ? 'roof-main' : `facade-${orient}-f0`
          matchedName = orient === 'roof' ? 'Roof' : `${orient.charAt(0).toUpperCase() + orient.slice(1)} facade`
        }
      }

      // Solar-specific advice/value when in solar mode (prefer solar data)
      if (mode === 'solar' && analysisResult?.surfaceSolar) {
        const orientMatch = ['west', 'east', 'south', 'north', 'roof'].find((o) => lower.includes(o))
        const solarId = orientMatch
          ? (orientMatch === 'roof' ? 'roof-main' : `facade-${orientMatch}-f0`)
          : (matchedId ?? null)
        const entry = solarId ? analysisResult.surfaceSolar[solarId] : undefined
        if (entry) {
          matchedId = solarId
          const idx = entry[timeOfDay] ?? 0
          matchedAdvice = `Solar index ${(idx * 10).toFixed(1)}/10 at ${timeOfDay}. ${idx > 0.6 ? 'High exposure — add shading (overhangs, louvers, fins) or reflective glazing to reduce heat gain.' : idx > 0.35 ? 'Moderate exposure — consider light shading or reflective finishes.' : 'Low exposure — no urgent action needed.'}`
        } else if (!matchedAdvice) {
          matchedAdvice = 'Add shading (overhangs, louvers, fins) or reflective glazing to reduce solar heat gain.'
        }
      }

      // Generic fallback advice when no analysis match was found
      if (!matchedAdvice) {
        if (lower.includes('roof') || lower.includes('parapet')) {
          matchedAdvice = 'Consider a high-reflectance roof finish and roof insulation to reduce heat gain.'
        } else if (lower.includes('window') || lower.includes('glaz') || lower.includes('glass') || lower.includes('curtain')) {
          matchedAdvice = 'Use reflective glazing, blinds, or external shading to reduce heat through openings.'
        } else if (lower.includes('wall') || lower.includes('facade') || lower.includes('basic wall') || lower.includes('exterior')) {
          matchedAdvice = 'Add external shading or a light-coloured finish to reduce wall surface temperature.'
        } else {
          matchedAdvice = 'Add shading or light-coloured finishes to reduce surface temperature on this part.'
        }
      }

      // Always show a label (use a synthetic id when no analysis surface matched)
      onSelectSurface(matchedId ?? 'clicked-surface', matchedName, pos, matchedAdvice)
    }

    gl.domElement.addEventListener('pointerdown', onPointerDown)
    gl.domElement.addEventListener('pointerup', onPointerUp)
    return () => {
      gl.domElement.removeEventListener('pointerdown', onPointerDown)
      gl.domElement.removeEventListener('pointerup', onPointerUp)
    }
  }, [camera, scene, gl, onSelectSurface, analysisResult, timeOfDay, mode, uploadedModelGroup, hasUploadedModel])


  // Diagnostic material toggle (isolates geometry vs material issues)
  useEffect(() => {
    if (!uploadedModelGroup) return
    uploadedModelGroup.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      child.visible = true
      child.frustumCulled = false
      if (forceDiagnosticMaterial) {
        child.userData.__origMat = child.userData.__origMat || child.material
        child.material = new THREE.MeshStandardMaterial({
          color: '#7fb3d5',
          emissive: '#1f4f6f',
          emissiveIntensity: 0.15,
          roughness: 0.75,
          metalness: 0.05,
          side: THREE.DoubleSide,
          transparent: false,
          opacity: 1,
          wireframe: false,
        })
      } else if (child.userData.__origMat) {
        child.material = child.userData.__origMat
        child.userData.__origMat = undefined
      }
    })
  }, [uploadedModelGroup, forceDiagnosticMaterial])

  // Apply thermal colors to the uploaded model based on analysis result (best-effort for arbitrary FBX)
  useEffect(() => {
    if (!uploadedModelGroup) return
    captureOriginalColors(uploadedModelGroup)
    if (forceDiagnosticMaterial) return

    // When a climate overlay mode is active on the uploaded model, the shader
    // controller owns the surface colours; skip the CPU heat pass.
    const climateActive =
      hasUploadedModel &&
      climateMode !== null &&
      climateMode !== 'architectural'
    if (analysisResult?.heat && (mode === 'heat' || mode === 'solar') && !climateActive) {
      const meshes: THREE.Mesh[] = []
      uploadedModelGroup.traverse((child) => { if (child instanceof THREE.Mesh) meshes.push(child) })
      if (meshes.length === 0) return
      const surfaces = analysisResult.heat.surfaces
      const box = new THREE.Box3().setFromObject(uploadedModelGroup)
      const minY = box.min.y
      const spanY = Math.max(0.001, box.max.y - minY)

      meshes.forEach((mesh) => {
        // clone materials once so we don't mutate shared instances unexpectedly
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m: any) => {
            if (!m) return m
            if (m._clonedForHeat) return m
            const c = m.clone()
            c._originalColor = (m._originalColor || m.color.clone()).clone()
            c._originalEmissive = m._originalEmissive ?? (m.emissiveIntensity ?? 0)
            c._clonedForHeat = true
            return c
          }) as any
        } else if (mesh.material) {
          const m: any = mesh.material
          if (!m._clonedForHeat) {
            const c = m.clone()
            c._originalColor = (m._originalColor || m.color.clone()).clone()
            c._originalEmissive = m._originalEmissive ?? (m.emissiveIntensity ?? 0)
            c._clonedForHeat = true
            mesh.material = c
          }
        }

        const mbox = new THREE.Box3().setFromObject(mesh)
        const cy = (mbox.min.y + mbox.max.y) / 2
        const t = Math.min(0.999, Math.max(0, (cy - minY) / spanY))
        const idx = Math.min(surfaces.length - 1, Math.floor(t * surfaces.length))
        const color = temperatureToColor(surfaces[idx].temperature)
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        mats.forEach((m: any) => {
          if (!m) return
          m.color?.copy(color)
          if (m.emissive) { m.emissive.copy(color); m.emissiveIntensity = 0.18 }
          m.needsUpdate = true
        })
      })
    } else {
      resetGroupMaterials(uploadedModelGroup)
    }
  }, [uploadedModelGroup, analysisResult, mode, forceDiagnosticMaterial, climateMode, hasUploadedModel])

  return (
    <>
      <color attach="background" args={[effectiveMode === 'heat' ? '#eef3f8' : '#eaf0f5']} />
      {/* Uploaded models are framed much further away than the procedural building.
          Procedural fog would completely hide them until the user zooms in. */}
      <fog attach="fog" args={['#eaf0f5', hasUploadedModel ? 1000 : span * 3.2, hasUploadedModel ? 5000 : span * 7]} />

      {/* Architectural lighting: lower ambient + sun key + cool sky fill gives
          real 3D depth on uploaded geometry instead of a flat white silhouette. */}
      <ambientLight intensity={effectiveMode === 'solar' ? 0.25 : hasUploadedModel ? 0.42 : 0.85} />
      <hemisphereLight args={['#e8f2ff', '#b8b0a2', hasUploadedModel ? 0.42 : 0.55]} />
      <directionalLight
        position={sunPos}
        intensity={sun.intensity * (effectiveMode === 'solar' ? 1.25 : hasUploadedModel ? 1.35 : 1)}
        color={timeOfDay === 'evening' ? '#ffb074' : timeOfDay === 'morning' ? '#fff0cb' : '#fffaf0'}
        castShadow={!hasUploadedModel}
        shadow-mapSize-width={hasUploadedModel ? 512 : 1024}
        shadow-mapSize-height={hasUploadedModel ? 512 : 1024}
        shadow-camera-left={-span * 2}
        shadow-camera-right={span * 2}
        shadow-camera-top={span * 2}
        shadow-camera-bottom={-span * 2}
        shadow-camera-near={0.5}
        shadow-camera-far={span * 8}
        shadow-bias={-0.0003}
      />
      {hasUploadedModel && (
        <directionalLight position={[-sunPos[0] * 0.7, sunPos[1] * 0.6 + 10, -sunPos[2] * 0.7]} intensity={0.42} color="#cfe2f7" />
      )}
      <Suspense fallback={null}>
        <Environment resolution={hasUploadedModel ? 32 : 64}>
          <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[0, 12, 0]} scale={[20, 20, 1]} />
          <Lightformer form="ring" intensity={0.6} color="#dce8f6" position={[10, 6, -10]} scale={10} />
        </Environment>
      </Suspense>

      {/* Site ground */}
      {!hasUploadedModel && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
            <planeGeometry args={[span * 6, span * 6]} />
            <meshStandardMaterial color={palette.ground} roughness={0.95} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
            <planeGeometry args={[width + 6.5, depth + 7]} />
            <meshStandardMaterial color="#d1d9df" roughness={0.92} />
          </mesh>
        </>
      )}

      {/* RENDER EITHER UPLOADED MODEL OR PROCEDURAL BUILDING */}
      {uploadedModelGroup && uploadedModelReady ? (
        // Real uploaded building — apply analysis colors, never replace with procedural
        <UploadedModelGroup group={uploadedModelGroup} />
      ) : hasUploadedModel ? (
        // Uploaded model is expected but not ready yet (loading/parsing). Don't show procedural mock.
        <group />
      ) : (
        // Procedural architectural building (default / fallback)
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -depth / 2 - 3.6]} receiveShadow>
            <planeGeometry args={[3.4, 6.4]} />
            <meshStandardMaterial color="#bfc6cc" roughness={0.9} />
          </mesh>
          {[
            [-width / 2 - 2.4, -depth / 2 - 1.6],
            [width / 2 + 2.4, -depth / 2 - 1.6],
            [-width / 2 - 2.4, depth / 2 + 1.8],
            [width / 2 + 2.4, depth / 2 + 1.8],
          ].map(([x, z], i) => (
            <group key={i} position={[x, 0, z]}>
              <mesh position={[0, 0.55, 0]} castShadow>
                <cylinderGeometry args={[0.09, 0.12, 1.1, 8]} />
                <ThermalMaterial color="#80654b" roughness={0.9} />
              </mesh>
              <mesh position={[0, 1.65, 0]} castShadow>
                <sphereGeometry args={[0.72, 12, 10]} />
                <ThermalMaterial color="#6b8e5b" roughness={0.9} />
              </mesh>
            </group>
          ))}
          {/* Floors */}
          {Array.from({ length: floors }, (_, i) => (
            <BuildingFloor
              key={i}
              floorIndex={i}
              width={width}
              depth={depth}
              floorHeight={floorHeight}
              modelKind={modelKind}
              palette={palette}
              mode={effectiveMode}
              analysisResult={analysisResult}
              timeOfDay={timeOfDay}
              selectedSurfaceId={selectedSurfaceId}
              highlightedSurfaceId={highlightedSurfaceId}
              onSelectSurface={onSelectSurface}
              hasRoofAbove={i === floors - 1}
              externalShading={externalShading}
            />
          ))}
          {/* Roof */}
          {modelKind === 'residential' ? (
            <PitchedRoof
              width={width}
              depth={depth}
              baseY={floors * floorHeight}
              palette={palette}
              mode={effectiveMode}
              analysisResult={analysisResult}
              timeOfDay={timeOfDay}
              roofSurface={roofSurface}
              onSelect={onSelectSurface}
            />
          ) : (
            <FlatRoof
              width={width}
              depth={depth}
              baseY={floors * floorHeight}
              palette={palette}
              mode={effectiveMode}
              analysisResult={analysisResult}
              timeOfDay={timeOfDay}
              roofSurface={roofSurface}
              onSelect={onSelectSurface}
              penthouse={modelKind === 'apartment'}
              pergola={modelKind === 'office'}
            />
          )}
        </>
      )}

      {/* Analysis-only overlays — never rendered before completion */}
      {effectiveMode === 'solar' && <SolarOverlay timeOfDay={timeOfDay} />}
      {effectiveMode === 'ventilation' && analysisResult?.ventilation && (
        <AirflowVisualization
          ventilation={analysisResult.ventilation}
          showAirflow={showAirflow}
          floor={ventilationFloor}
          floors={floors}
          floorHeight={floorHeight}
          width={width}
        />
      )}

      {!hasUploadedModel && (
        <ContactShadows
          position={[0, 0.02, 0]}
          opacity={0.42}
          scale={span * 2.4}
          blur={2.2}
          far={span}
          resolution={256}
          color="#3d4c5c"
        />
      )}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={span * 0.55}
        maxDistance={span * 3.2}
        maxPolarAngle={Math.PI / 2 - 0.03}
      />

      {/* 3D label on the house — shows temperature/exposure + advice at the clicked surface */}
      {(mode === 'heat' || mode === 'solar') && selectedSurfacePosition && (selectedSurfaceId || selectedSurfaceAdviceFinal) && (
        <Html
          position={selectedSurfacePosition}
          center
          occlude={false}
          style={{ pointerEvents: 'none' }}
        >
          <div
            className="pointer-events-none"
            style={{
              background: 'rgba(255, 255, 255, 0.95)',
              padding: '8px 12px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              fontSize: 11,
              color: '#1f2937',
              minWidth: '160px',
              maxWidth: '220px',
            }}
          >
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4, color: '#475569' }}>
              {mode === 'heat' ? 'Surface Temperature' : 'Solar Exposure'}
              {selectedSurfaceName && (
                <span style={{ fontSize: 9, fontWeight: 400, textTransform: 'none', marginLeft: 6, opacity: 0.7 }}>{selectedSurfaceName}</span>
              )}
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: mode === 'heat' ? '#b91c1c' : '#b45309' }}>
              {mode === 'heat'
                ? selectedSurfaceTemp !== undefined ? `${selectedSurfaceTemp.toFixed(1)} °C` : '— °C'
                : selectedSurfaceSolar !== undefined ? `Index ${(selectedSurfaceSolar * 10).toFixed(1)} / 10` : '—'}
            </div>
            <div style={{ fontSize: 10, lineHeight: 1.35, color: '#374151' }}>
              <strong style={{ color: '#111827' }}>What to do:</strong> {selectedSurfaceAdviceFinal}
            </div>
          </div>
        </Html>
      )}
    </>
  )
}

export function BuildingViewer({
  mode = 'normal',
  building,
  materials,
  openings,
  modelKind: explicitKind,
  modelUrl = null,
  modelFormat = null,
  modelPending = false,
  processingStage = null,
  processingProgress = null,
  processingFileName = null,
  fallbackModelUrl = null,
  fallbackModelFormat = null,
  analysisResult = null,
  timeOfDay = 'afternoon',
  selectedSurfaceId = null,
  highlightedSurfaceId = null,
  selectedSurfaceName = '',
  selectedSurfaceAdvice = '',
  selectedSurfacePosition = null,
  onSelectSurface,
  showAirflow = true,
  ventilationFloor = 'all',
  showControls = true,
  className = '',
  // Climate presentation defaults (wired from the parent page / URL).
  // Types come from BuildingViewerProps; defaults make them optional here.
  sunHour = null,
  dayOfYear = null,
  climateMode = null,
  albedo = null,
  overhang = null,
  sectionCut = null,
  realShadows = null,
  showSunPath = null,
  coords = null,
}: BuildingViewerProps) {
  const modelKind = explicitKind ?? deriveModelKind(null, null)
  const dims = MODEL_DIMENSIONS[modelKind]
  const floors = Math.max(1, Math.min(5, building?.floors || dims.floors))
  const floorHeight = building?.height && building.height > floors * 2
    ? Math.min(4.2, Math.max(2.8, building.height / floors))
    : dims.floorHeight
  const palette = useMemo(() => getPalette(materials), [materials])
  const [preset, setPreset] = useState<CameraPreset>('iso')
  const [zoomSignal, setZoomSignal] = useState({ dir: 0, seq: 0 })
  const [resetSignal, setResetSignal] = useState(0)
  const [webglOk] = useState(() => hasWebGL())
  const [modelLoadError, setModelLoadError] = useState(false)
  const [modelLoadErrorMessage, setModelLoadErrorMessage] = useState<string | null>(null)
  const [webglContextLost, setWebglContextLost] = useState(false)
  const [uploadedModelGroup, setUploadedModelGroup] = useState<THREE.Group | null>(null)
  const [uploadedModelReady, setUploadedModelReady] = useState(false)
  const [resolvedModelUrl, setResolvedModelUrl] = useState<string | null>(null)
  const [indexedDbFormat, setIndexedDbFormat] = useState<string | null>(null)
  const [forceDiagnosticMaterial, setForceDiagnosticMaterial] = useState(false)
  // If processed GLB fails to load, fall back to the original uploaded file.
  const [useFallbackSource, setUseFallbackSource] = useState(false)
  const [modelStats, setModelStats] = useState<{
    meshes: number
    bounds?: string
    size?: [number, number, number]
    min?: [number, number, number]
    max?: [number, number, number]
    center?: [number, number, number]
    dimRatios?: { xToY: number; xToZ: number; yToZ: number }
    planarity?: { smallestDim: number; largestDim: number; ratio: number; isLikelyPlanar: boolean }
  } | null>(null)
  const [wireframeMode, setWireframeMode] = useState(false)
  const [showBoundingBox, setShowBoundingBox] = useState(false)
  const [hasSemanticPreview, setHasSemanticPreview] = useState(false)
  const bboxHelperRef = useRef<THREE.Box3Helper | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  // Dismiss the on-house surface card when clicking anywhere outside the viewer
  useEffect(() => {
    if (!onSelectSurface || !selectedSurfaceId) return
    const onDocPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (target && containerRef.current?.contains(target)) return
      onSelectSurface(null, '', undefined, '')
    }
    document.addEventListener('pointerdown', onDocPointerDown, true)
    return () => document.removeEventListener('pointerdown', onDocPointerDown, true)
  }, [onSelectSurface, selectedSurfaceId])

  // Refs to avoid re-render loops when onLoad callbacks change
  const uploadedModelGroupRef = useRef(uploadedModelGroup)
  uploadedModelGroupRef.current = uploadedModelGroup

  // Reset viewer state whenever model source changes
  useEffect(() => {
    setModelLoadError(false)
    setModelLoadErrorMessage(null)
    setUploadedModelReady(false)
    setModelStats(null)
    setForceDiagnosticMaterial(false)
    setHasSemanticPreview(false)
    setUseFallbackSource(false)
    const prev = uploadedModelGroupRef.current
    if (prev) disposeGroup(prev)
    setUploadedModelGroup(null)
  }, [modelUrl, fallbackModelUrl])

  const activeModelUrl = useFallbackSource && fallbackModelUrl ? fallbackModelUrl : modelUrl
  const activeModelFormat = useFallbackSource && fallbackModelUrl ? (fallbackModelFormat || null) : modelFormat

  // Resolve idb: URLs from IndexedDB into blob URLs that 3D loaders can fetch
  useEffect(() => {
    if (!activeModelUrl || !activeModelUrl.startsWith('idb:')) {
      setResolvedModelUrl(null)
      return
    }
    const modelId = activeModelUrl.slice(4) // strip "idb:" prefix
    let cancelled = false
    ;(async () => {
      try {
        const result = await modelDb.get(modelId)
        if (!result || cancelled) return
        const arrayBuffer = result.data
        const blob = new Blob([arrayBuffer], { type: 'application/octet-stream' })
        const blobUrl = URL.createObjectURL(blob)
        if (!cancelled) {
          setResolvedModelUrl((prev) => {
            if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev)
            return blobUrl
          })
          if (result.format) setIndexedDbFormat(result.format)
          console.log('[BuildingViewer] model blob ready:', { id: modelId.slice(-8), mb: +(arrayBuffer.byteLength/1048576).toFixed(2), format: result.format || 'unknown' })
        }
      } catch (err) {
        console.error('[BuildingViewer] Failed to read model from IndexedDB:', err)
        if (!cancelled) {
          setModelLoadError(true)
          setModelLoadErrorMessage(`Failed to load model from storage: ${err instanceof Error ? err.message : String(err)}`)
        }
      }
    })()
    return () => { cancelled = true }
  }, [activeModelUrl])

  const effectiveUrl = resolvedModelUrl || activeModelUrl
  // URL to hand to the 3D loader: resolved IndexedDB blob, or a regular backend URL directly.
  const loaderUrl = resolvedModelUrl || (activeModelUrl && !activeModelUrl.startsWith('idb:') ? activeModelUrl : null)
  const explicitFormat = activeModelFormat ? activeModelFormat.toLowerCase() : indexedDbFormat ? indexedDbFormat.toLowerCase() : ''
  const urlExt = effectiveUrl ? effectiveUrl.split('.').pop()?.toLowerCase() : ''
  const isGltf = urlExt === 'gltf' || urlExt === 'glb' || explicitFormat === 'gltf' || explicitFormat === 'glb'
  const isFbx = !isGltf && (explicitFormat === 'fbx' || urlExt === 'fbx')
  const isObj = explicitFormat === 'obj' || urlExt === 'obj'
  const resolvedFormatUnknown = !!resolvedModelUrl && !explicitFormat && !isGltf && !isFbx
  const canLoadFbx = isFbx || resolvedFormatUnknown
  const canLoadGltf = isGltf
  const unsupportedRenderable = !!effectiveUrl && !canLoadFbx && !canLoadGltf
  const unsupportedMessage = isObj
    ? 'OBJ files are stored, but this viewer does not yet include an OBJ renderer. Convert to GLB/FBX for in-browser display.'
    : `Format ${explicitFormat || urlExt || 'unknown'} is stored but cannot be rendered in this browser viewer.`

  // Revoke blob URLs when they change or component unmounts
  const blobUrlRef = useRef<string | null>(null)
  useEffect(() => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current)
      blobUrlRef.current = null
    }
    if (resolvedModelUrl && resolvedModelUrl.startsWith('blob:')) {
      blobUrlRef.current = resolvedModelUrl
    }
  }, [resolvedModelUrl])
  useEffect(() => {
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current)
      }
    }
  }, [])

  if (!webglOk) {
    return (
      <div className={`w-full h-full flex items-center justify-center bg-neutral-100 text-center p-6 ${className}`}>
        <div className="max-w-sm">
          <div className="text-sm font-semibold text-navy-900 mb-1">3D viewer unavailable</div>
          <p className="text-xs text-neutral-600">
            WebGL is not available in this browser. Enable hardware acceleration to view the interactive building.
            Simulated analysis results remain available below.
          </p>
        </div>
      </div>
    )
  }

  // WebGL context loss handlers are attached in Canvas onCreated.
  // IMPORTANT: keep <Canvas> mounted while the context is lost so the browser
  // can fire `webglcontextrestored` and R3F can rebuild the scene.

  const normalisedMode: ViewerMode =
    mode === 'heat' || mode === 'solar' || mode === 'ventilation' ? mode : 'normal'

  // Apply wireframe mode and bounding box helper to the uploaded model
  useEffect(() => {
    if (!uploadedModelGroup) return
    uploadedModelGroup.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.material = child.material || new THREE.MeshStandardMaterial()
        ;(child.material as any).wireframe = wireframeMode
        child.material.needsUpdate = true
      }
    })
    // Update bounding box helper
    if (showBoundingBox) {
      if (!bboxHelperRef.current) {
        const helper = new THREE.Box3Helper(new THREE.Box3(), 0x00ff00)
        helper.name = 'bbox-helper'
        uploadedModelGroup.add(helper)
        bboxHelperRef.current = helper
      }
      const box = new THREE.Box3().setFromObject(uploadedModelGroup)
      bboxHelperRef.current.box.copy(box)
    } else if (bboxHelperRef.current) {
      uploadedModelGroup.remove(bboxHelperRef.current)
      bboxHelperRef.current = null
    }
  }, [uploadedModelGroup, wireframeMode, showBoundingBox])

  // Memoized load callbacks to prevent re-render loops in FbxModelLoader/GLTFModelLoader
  const onModelLoad = useCallback((group: THREE.Group) => {
    const prevGroup = uploadedModelGroupRef.current
    if (prevGroup) disposeGroup(prevGroup)
    // Capture original materials for toggles/reset
    group.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const mats = Array.isArray(child.material) ? child.material : [child.material]
        mats.forEach((m: any) => {
          if (!m) return
          if (!m._originalColor && m.color) m._originalColor = m.color.clone()
          if (m._originalEmissive === undefined) m._originalEmissive = m.emissiveIntensity ?? 0
          if (m._originalTransparent === undefined) m._originalTransparent = m.transparent ?? false
          if (m._originalOpacity === undefined) m._originalOpacity = m.opacity ?? 1
        })
      }
    })
    group.updateWorldMatrix(true, true)
    const box = new THREE.Box3().setFromObject(group)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    let meshCount = 0
    let previewPalette = false
    group.traverse((c) => {
      if (!(c instanceof THREE.Mesh)) return
      meshCount++
      const mats = Array.isArray(c.material) ? c.material : [c.material]
      if (mats.some((m: any) => (m?.name || '').startsWith('Preview ·'))) previewPalette = true
    })
    setHasSemanticPreview(previewPalette)
    const dims = [size.x, size.y, size.z]
    const sorted = [...dims].sort((a, b) => a - b)
    const smallest = sorted[0]
    const largest = sorted[2]
    setModelStats({
      meshes: meshCount,
      bounds: `${size.x.toFixed(2)} x ${size.y.toFixed(2)} x ${size.z.toFixed(2)}`,
      size: [+size.x.toFixed(3), +size.y.toFixed(3), +size.z.toFixed(3)],
      min: [+box.min.x.toFixed(3), +box.min.y.toFixed(3), +box.min.z.toFixed(3)],
      max: [+box.max.x.toFixed(3), +box.max.y.toFixed(3), +box.max.z.toFixed(3)],
      center: [+center.x.toFixed(3), +center.y.toFixed(3), +center.z.toFixed(3)],
      dimRatios: {
        xToY: +(size.x / Math.max(size.y, 0.001)).toFixed(3),
        xToZ: +(size.x / Math.max(size.z, 0.001)).toFixed(3),
        yToZ: +(size.y / Math.max(size.z, 0.001)).toFixed(3),
      },
      planarity: {
        smallestDim: +smallest.toFixed(3),
        largestDim: +largest.toFixed(3),
        ratio: +(smallest / Math.max(largest, 0.001)).toFixed(4),
        isLikelyPlanar: smallest / Math.max(largest, 0.001) < 0.02,
      },
    })
    console.log('[BuildingViewer] model ready:', {
      meshes: meshCount,
      size: size.toArray().map((n) => Number(n.toFixed(2))),
      min: box.min.toArray().map((n) => Number(n.toFixed(2))),
      max: box.max.toArray().map((n) => Number(n.toFixed(2))),
      center: center.toArray().map((n) => Number(n.toFixed(2))),
      dimRatios: {
        xToY: +(size.x / Math.max(size.y, 0.001)).toFixed(3),
        xToZ: +(size.x / Math.max(size.z, 0.001)).toFixed(3),
        yToZ: +(size.y / Math.max(size.z, 0.001)).toFixed(3),
      },
      planarity: {
        smallestDim: +smallest.toFixed(3),
        largestDim: +largest.toFixed(3),
        ratio: +(smallest / Math.max(largest, 0.001)).toFixed(4),
        isLikelyPlanar: smallest / Math.max(largest, 0.001) < 0.02,
      },
    })
    setUploadedModelGroup(group)
    setUploadedModelReady(true)
    setModelLoadError(false)
  }, [])

  const onModelLoadError = useCallback((msg: string) => {
    // If processed GLB fails but we have the original source file, fall back to it.
    if (!useFallbackSource && fallbackModelUrl && activeModelUrl !== fallbackModelUrl) {
      console.warn('[BuildingViewer] Processed model failed to load, falling back to original source:', msg)
      setUseFallbackSource(true)
      setModelLoadError(false)
      setModelLoadErrorMessage(null)
      setUploadedModelReady(false)
      setModelStats(null)
      return
    }
    setModelLoadErrorMessage(msg)
    setModelLoadError(true)
  }, [useFallbackSource, fallbackModelUrl, activeModelUrl])

  const cameraPreset = (p: CameraPreset) => {
    setPreset(p)
    setResetSignal((s) => s + 1)
  }

  const showModelLoader =
    modelPending || !!(modelUrl && !uploadedModelReady && !modelLoadError && !webglContextLost)

  return (
    <div ref={containerRef} className={`relative w-full h-full bg-[#eaf0f5] overflow-hidden ${className}`}>
      <Canvas
        onPointerMissed={() => { if (!modelUrl) onSelectSurface?.(null, '', undefined, '') }}
        shadows={!modelUrl}
        dpr={modelUrl ? [1, 1.5] : [1, 1.75]}
        camera={{ position: [18, 13, 19], fov: 40, near: 0.1, far: 200 }}
        gl={{ antialias: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.08
          const canvas = gl.domElement
          const onLost = (e: Event) => { e.preventDefault(); setWebglContextLost(true); console.warn('[BuildingViewer] WebGL context lost') }
          const onRestored = () => { setWebglContextLost(false); console.log('[BuildingViewer] WebGL context restored') }
          canvas.addEventListener('webglcontextlost', onLost, false)
          canvas.addEventListener('webglcontextrestored', onRestored, false)
          console.log('[BuildingViewer] canvas:', { w: canvas.width, h: canvas.height, dpr: +gl.getPixelRatio().toFixed(2) })
        }}
      >
        <Scene
          modelKind={modelKind}
          width={dims.width}
          depth={dims.depth}
          floors={floors}
          floorHeight={floorHeight}
          palette={palette}
          mode={normalisedMode}
          analysisResult={analysisResult}
          timeOfDay={timeOfDay}
          selectedSurfaceId={selectedSurfaceId}
          highlightedSurfaceId={highlightedSurfaceId}
          onSelectSurface={onSelectSurface}
          showAirflow={showAirflow}
          ventilationFloor={ventilationFloor}
          externalShading={openings?.externalShading ?? true}
          preset={preset}
          zoomSignal={zoomSignal}
          resetSignal={resetSignal}
          hasUploadedModel={!!modelUrl}
          uploadedModelGroup={uploadedModelGroup}
          uploadedModelReady={uploadedModelReady}
          forceDiagnosticMaterial={forceDiagnosticMaterial}
          selectedSurfaceName={selectedSurfaceName}
          selectedSurfaceAdvice={selectedSurfaceAdvice}
          selectedSurfacePosition={selectedSurfacePosition ?? null}
          sunHour={sunHour ?? null}
          dayOfYear={dayOfYear ?? null}
          climateMode={climateMode ?? null}
          albedo={albedo ?? null}
          overhang={overhang ?? null}
          sectionCut={sectionCut ?? null}
          realShadows={realShadows ?? false}
          showSunPath={showSunPath ?? false}
          coords={coords ?? null}
        />

        // Determine the URL to hand to the 3D loader.
        // - idb: URLs are resolved to blob URLs in resolvedModelUrl (never pass idb: to loaders).
        // - Regular backend URLs (e.g. /api/models/.../processed) are loaded directly.
        {/* Still resolving an IndexedDB blob URL */}
        {modelUrl && modelUrl.startsWith('idb:') && !resolvedModelUrl && !modelLoadError && (
          <Html center>
            <div style={{ background: 'rgba(255,255,255,0.92)', padding: '10px 14px', borderRadius: 10, fontSize: 12, color: '#1f2937', border: '1px solid #e5e7eb' }}>
              Loading model from local storage...
            </div>
          </Html>
        )}

        {/* Load real uploaded model — FBX via FbxModelLoader, GLTF via GltfModelLoader. */}
        {loaderUrl && !modelLoadError && !uploadedModelReady && (canLoadGltf || canLoadFbx) && (
          <Suspense fallback={null}>
            {canLoadGltf ? (
              <GltfModelLoader
                modelUrl={loaderUrl}
                onLoad={onModelLoad}
                onError={onModelLoadError}
              />
            ) : (
              <FbxModelLoader
                modelUrl={loaderUrl}
                onLoad={onModelLoad}
                onError={onModelLoadError}
              />
            )}
          </Suspense>
        )}
      </Canvas>

      {/* Architectural blueprint loading state — replaces any flat procedural
          preview while the real model uploads, converts, or parses. */}
      {showModelLoader && (
        <ModelProcessingLoader
          stage={processingStage || (modelUrl ? 'Loading GLB into 3D viewport…' : 'Uploading & converting model…')}
          progress={processingProgress ?? (modelUrl ? undefined : 8)}
          fileName={processingFileName || undefined}
        />
      )}
      {modelStats && uploadedModelReady && (
        <>
          <div className="absolute top-3 left-3 z-20 bg-white/88 backdrop-blur border border-neutral-200 rounded-lg px-3 py-2 shadow-sm text-[11px] text-neutral-600">
            <div className="font-medium text-neutral-800">Model loaded</div>
            <div>Meshes: {modelStats.meshes}</div>
            {modelStats.bounds && <div>Bounds: {modelStats.bounds}</div>}
            {modelStats.planarity && (
              <div className={`text-[10px] ${modelStats.planarity.isLikelyPlanar ? 'text-amber-700 font-medium' : 'text-neutral-500'}`}>
                Planarity: {modelStats.planarity.isLikelyPlanar ? 'LIKELY PLANAR' : '3D'} (ratio {modelStats.planarity.ratio})
              </div>
            )}
            {modelStats.dimRatios && (
              <div className="text-[10px] text-neutral-400">
                Ratios: X:Y {modelStats.dimRatios.xToY} • X:Z {modelStats.dimRatios.xToZ} • Y:Z {modelStats.dimRatios.yToZ}
              </div>
            )}
          </div>
          <div className="absolute top-3 right-3 z-20 flex flex-col gap-1">
            <Button
              size="sm"
              variant={wireframeMode ? 'secondary' : 'outline'}
              onClick={() => setWireframeMode(!wireframeMode)}
              title="Toggle wireframe"
            >
              Wireframe
            </Button>
            <Button
              size="sm"
              variant={showBoundingBox ? 'secondary' : 'outline'}
              onClick={() => setShowBoundingBox(!showBoundingBox)}
              title="Toggle bounding box"
            >
              BBox
            </Button>
          </div>
        </>
      )}

      {webglContextLost && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/90 backdrop-blur-sm text-center p-6">
          <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-600 mb-4">
            <RefreshCw className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-navy-900 mb-2">3D viewer paused (WebGL context lost)</h3>
          <p className="text-xs text-neutral-600 mb-4 max-w-sm mx-auto">
            The browser reset the graphics context. Waiting for automatic recovery — the project and
            analysis data are safe. If it does not return, reload the viewer.
          </p>
          <div className="flex gap-2 justify-center">
            <Button variant="primary" onClick={() => window.location.reload()}>
              Reload viewer
            </Button>
            <Button variant="outline" onClick={() => setWebglContextLost(false)}>
              Dismiss
            </Button>
          </div>
        </div>
      )}

      {/* Model load error overlay — shows actual error message */}
      {(modelLoadError || unsupportedRenderable) && (modelLoadErrorMessage || unsupportedMessage) && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/90 backdrop-blur-sm text-center p-6">
          <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-600 mb-4">
            <RefreshCw className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-navy-900 mb-2">Uploaded model cannot be displayed</h3>
          <p className="text-xs text-neutral-600 mb-4 max-w-md mx-auto leading-relaxed">
            {modelLoadErrorMessage || unsupportedMessage}
          </p>
          <p className="text-[11px] text-neutral-500 mb-4 max-w-md mx-auto">The original file remains stored on the server. The procedural demo building is not shown as a substitute for an uploaded model.</p>
          <div className="flex gap-2">
            <Button variant="primary" onClick={() => window.location.reload()}>
              Reload Page
            </Button>
            <Button variant="outline" onClick={() => setModelLoadError(false)}>
              Dismiss
            </Button>
          </div>
        </div>
      )}

      {/* Viewer control toolbar */}
      {showControls && !showModelLoader && !modelLoadError && (
        <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-1 bg-white/92 backdrop-blur border border-neutral-200 rounded-lg p-1 shadow-sm">
            {(['iso', 'front', 'side', 'top'] as CameraPreset[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => cameraPreset(p)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded capitalize transition-colors ${
                  preset === p ? 'bg-navy-900 text-white' : 'text-neutral-700 hover:bg-neutral-100'
                }`}
                aria-label={`${p} camera view`}
              >
                {p === 'iso' ? 'Isometric' : p}
              </button>
            ))}
            <span className="w-px h-4 bg-neutral-200 mx-1" />
            <button
              type="button"
              onClick={() => setZoomSignal((z) => ({ dir: 1, seq: z.seq + 1 }))}
              className="px-2 py-1 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 rounded"
              aria-label="Zoom in"
              title="Zoom in"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => setZoomSignal((z) => ({ dir: -1, seq: z.seq + 1 }))}
              className="px-2 py-1 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 rounded"
              aria-label="Zoom out"
              title="Zoom out"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => cameraPreset('iso')}
              className="px-2.5 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100 rounded"
              aria-label="Reset camera"
            >
              Reset
            </button>
          </div>
          <div className="pointer-events-auto flex items-center gap-2 bg-white/88 backdrop-blur border border-neutral-200 rounded-lg px-2.5 py-1.5 text-[10px] text-neutral-600 shadow-sm">
            <span className="hidden sm:inline">Drag to rotate • Scroll to zoom • Right-drag to pan</span>
            {uploadedModelGroup && (
              <button
                type="button"
                onClick={() => setForceDiagnosticMaterial((v) => !v)}
                className={`px-2 py-0.5 rounded border text-[10px] ${forceDiagnosticMaterial ? 'bg-amber-100 border-amber-300 text-amber-800' : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50'}`}
                title="Show neutral material to isolate geometry vs material issues"
              >
                {forceDiagnosticMaterial ? 'Diagnostic material: ON' : 'Diagnostic material'}
              </button>
            )}
            {hasSemanticPreview && (
              <span
                className="text-[10px] text-neutral-500"
                title="The source file had no materials or textures. Colours are a preview derived from real object names: transparent glazing, dark frames/mullions, plaster walls, concrete slabs."
              >
                Preview palette from object names
              </span>
            )}
            {modelStats && <span className="text-neutral-500">{modelStats.meshes} meshes</span>}
          </div>
        </div>
      )}
    </div>
  )
}

export default BuildingViewer