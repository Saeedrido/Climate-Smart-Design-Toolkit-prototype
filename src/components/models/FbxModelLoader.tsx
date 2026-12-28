// FbxModelLoader — proper FBX loader for uploaded architectural models.
// Reads the uploaded file as an ArrayBuffer and parses it with Three.js FBXLoader,
// then centers, scales, and frames the model for viewing.
// Handles binary and ASCII FBX, materials, embedded textures, and missing textures gracefully.
// Diagnoses and fixes visibility/material issues that can hide parts of the model.
import { useEffect, useRef, useCallback } from 'react'
import * as THREE from 'three'
import { optimizeModelGroup } from '@/utils/merge-model'
import { cloneCachedModel, getCachedModel, setCachedModel } from '@/utils/model-cache'
import { FBXLoader } from 'three-stdlib'

interface FbxModelLoaderProps {
  modelUrl: string
  onLoad: (group: THREE.Group) => void
  onError: (message: string) => void
  onProgress?: (percent: number) => void
}

export function FbxModelLoader({
  modelUrl,
  onLoad,
  onError,
  onProgress,
}: FbxModelLoaderProps) {
  const loaderRef = useRef<FBXLoader | null>(null)
  const groupRef = useRef<THREE.Group | null>(null)
  const loadedUrlRef = useRef<string | null>(null)

  const loadModel = useCallback(async () => {
    if (!modelUrl) {
      onError('No model URL provided')
      return
    }
    if (loadedUrlRef.current === modelUrl) return
    loadedUrlRef.current = modelUrl
    const cached = getCachedModel(modelUrl)
    if (cached) {
      console.log('[FBXLoader] reusing cached optimized model:', modelUrl)
      groupRef.current = cached
      onLoad(cloneCachedModel(cached))
      return
    }
    try {
      if (!loaderRef.current) {
        loaderRef.current = new FBXLoader()
      }

      const loader = loaderRef.current

      let arrayBuffer: ArrayBuffer

      // Determine if the URL is a base64 data URL
      if (modelUrl.startsWith('data:')) {
        // Parse base64 data URL: data:[<mediatype>][;base64],<data>
        const commaIndex = modelUrl.indexOf(',')
        if (commaIndex === -1) {
          throw new Error('Invalid data URL format — missing comma separator')
        }
        const base64 = modelUrl.substring(commaIndex + 1)
        let binaryString: string
        try {
          binaryString = atob(base64)
        } catch {
          throw new Error('Invalid base64 encoding in model file')
        }
        const bytes = new Uint8Array(binaryString.length)
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i)
        }
        arrayBuffer = bytes.buffer
      } else {
        // Fetch as ArrayBuffer for regular URLs
        const response = await fetch(modelUrl)
        if (!response.ok) {
          throw new Error(`Failed to fetch model: HTTP ${response.status} ${response.statusText}`)
        }
        arrayBuffer = await response.arrayBuffer()
      }

      if (!arrayBuffer || arrayBuffer.byteLength === 0) {
        throw new Error('Model file is empty')
      }

      const debugModel = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debugModel') === '1'
      if (debugModel) console.log('[FBXLoader] parse start:', { bytes: arrayBuffer.byteLength })

      // Parse with FBXLoader
      const group = loader.parse(arrayBuffer, '')

      if (!group) {
        throw new Error('FBXLoader returned null — file may be corrupted or unsupported format')
      }

      if (!(group instanceof THREE.Group)) {
        throw new Error('FBX file did not contain a valid THREE.Group scene')
      }

      if (group.children.length === 0) {
        throw new Error('FBX model loaded but contains no meshes — file may be empty')
      }

      // Diagnose the FBX hierarchy — always-on detailed logging
      let meshCount = 0
      let visibleMeshCount = 0
      let totalVertices = 0
      let totalTriangles = 0
      const meshInfos: Array<{
        index: number
        name: string
        visible: boolean
        vertices: number
        triangles: number
        localPos: [number, number, number]
        localScale: [number, number, number]
        localRot: [number, number, number, number]
        worldPos: [number, number, number]
        boxMin: [number, number, number]
        boxMax: [number, number, number]
        boxSize: [number, number, number]
        material: string
      }> = []

      group.updateWorldMatrix(true, true)
      group.traverse((child: THREE.Object3D) => {
        if (child instanceof THREE.Mesh) {
          meshCount++
          if (child.visible) visibleMeshCount++
          const geometry = child.geometry as THREE.BufferGeometry
          const pos = geometry.attributes.position
          const vertexCount = pos ? pos.count : 0
          const index = geometry.index
          const triangleCount = index ? index.count / 3 : vertexCount / 3
          totalVertices += vertexCount
          totalTriangles += triangleCount

          const worldBox = new THREE.Box3().setFromObject(child)
          const boxSize = worldBox.getSize(new THREE.Vector3())
          const mats = Array.isArray(child.material) ? child.material : [child.material]
          const matNames = mats.map((m: THREE.Material) => m?.name || m?.type || 'unknown').join(',')

          const pos3 = child.position
          const scl3 = child.scale
          const q = child.quaternion
          const wPos = new THREE.Vector3()
          child.getWorldPosition(wPos)

          meshInfos.push({
            index: meshCount,
            name: child.name || 'unnamed',
            visible: child.visible,
            vertices: vertexCount,
            triangles: Math.round(triangleCount),
            localPos: [+pos3.x.toFixed(3), +pos3.y.toFixed(3), +pos3.z.toFixed(3)],
            localScale: [+scl3.x.toFixed(4), +scl3.y.toFixed(4), +scl3.z.toFixed(4)],
            localRot: [+q.x.toFixed(4), +q.y.toFixed(4), +q.z.toFixed(4), +q.w.toFixed(4)],
            worldPos: [+wPos.x.toFixed(3), +wPos.y.toFixed(3), +wPos.z.toFixed(3)],
            boxMin: [+worldBox.min.x.toFixed(3), +worldBox.min.y.toFixed(3), +worldBox.min.z.toFixed(3)],
            boxMax: [+worldBox.max.x.toFixed(3), +worldBox.max.y.toFixed(3), +worldBox.max.z.toFixed(3)],
            boxSize: [+boxSize.x.toFixed(3), +boxSize.y.toFixed(3), +boxSize.z.toFixed(3)],
            material: matNames,
          })

          console.log(
            `[FBXLoader] mesh#${meshCount} "${child.name || 'unnamed'}"` +
            ` vis=${child.visible} verts=${vertexCount} tris=${Math.round(triangleCount)}` +
            ` localPos=[${pos3.x.toFixed(2)},${pos3.y.toFixed(2)},${pos3.z.toFixed(2)}]` +
            ` scale=[${scl3.x.toFixed(3)},${scl3.y.toFixed(3)},${scl3.z.toFixed(3)}]` +
            ` box=[${worldBox.min.x.toFixed(2)},${worldBox.min.y.toFixed(2)},${worldBox.min.z.toFixed(2)}]` +
            `..[${worldBox.max.x.toFixed(2)},${worldBox.max.y.toFixed(2)},${worldBox.max.z.toFixed(2)}]` +
            ` size=[${boxSize.x.toFixed(2)},${boxSize.y.toFixed(2)},${boxSize.z.toFixed(2)}]` +
            ` mat=${matNames}`,
          )
        }
      })

      let textured = 0, colored = 0
      group.traverse((child: THREE.Object3D) => {
        if (child instanceof THREE.Mesh) {
          const mats = Array.isArray(child.material) ? child.material : [child.material]
          mats.forEach((m: any) => { if (m?.map) textured++; if (m?.color && (m.color.r!==1||m.color.g!==1||m.color.b!==1)) colored++ })
          const geo = child.geometry as any
          if (geo?.attributes?.color && !mats.some((m:any)=>m?.vertexColors)) {
            mats.forEach((m:any)=>{ if(m){ m.vertexColors = true; m.needsUpdate = true } })
          }
        }
      })
      console.log('[FBXLoader] summary:', { bytes: arrayBuffer.byteLength, meshes: meshCount, visible: visibleMeshCount, vertices: totalVertices, children: group.children.length, texturedMats: textured, coloredMats: colored })

      // --- Model preparation pipeline ---
      // IMPORTANT: do NOT mutate individual mesh local positions to "center" the model.
      // FBX meshes often rely on parent/group transforms; shifting local positions breaks them.
      // Wrap in a pivot so we can safely center/scale without fighting FBX root transforms.
      const pivot = new THREE.Group()
      pivot.name = 'fbx-pivot'
      pivot.add(group)
      pivot.updateWorldMatrix(true, true)

      const box = new THREE.Box3().setFromObject(pivot)
      if (box.isEmpty()) {
        throw new Error('FBX model bounding box is empty — no renderable geometry found')
      }
      const center = box.getCenter(new THREE.Vector3())
      const size = box.getSize(new THREE.Vector3())
      const min = box.min.clone()
      const max = box.max.clone()
      const maxDim = Math.max(size.x, size.y, size.z)

      const invalid = [min.x,min.y,min.z,max.x,max.y,max.z,center.x,center.y,center.z,size.x,size.y,size.z,maxDim].some((v) => !Number.isFinite(v))
      if (maxDim <= 0 || invalid) {
        throw new Error(`FBX model has invalid dimensions (min=${min.toArray()}, max=${max.toArray()}, size=${size.toArray()})`)
      }

      console.log('[FBXLoader] original bounds:', {
        min: min.toArray().map((v) => +v.toFixed(3)),
        max: max.toArray().map((v) => +v.toFixed(3)),
        size: size.toArray().map((v) => +v.toFixed(3)),
        center: center.toArray().map((v) => +v.toFixed(3)),
        maxDim: +maxDim.toFixed(3),
        dimRatios: {
          xToY: +(size.x / Math.max(size.y, 0.001)).toFixed(3),
          xToZ: +(size.x / Math.max(size.z, 0.001)).toFixed(3),
          yToZ: +(size.y / Math.max(size.z, 0.001)).toFixed(3),
        },
      })

      // Plane-concentration analysis: check if most mesh volume is on a single plane
      const dims = [size.x, size.y, size.z]
      const sortedDims = [...dims].sort((a, b) => a - b)
      const smallestDim = sortedDims[0]
      const largestDim = sortedDims[2]
      const isLikelyPlanar = smallestDim / Math.max(largestDim, 0.001) < 0.02
      console.log(
        `[FBXLoader] planarity: smallestDim=${+smallestDim.toFixed(3)} largestDim=${+largestDim.toFixed(3)} ratio=${+(smallestDim / Math.max(largestDim, 0.001)).toFixed(4)} isLikelyPlanar=${isLikelyPlanar}`,
      )

      if (isLikelyPlanar) {
        const thinAxis = dims.indexOf(smallestDim) === 0 ? 'X' : dims.indexOf(smallestDim) === 1 ? 'Y' : 'Z'
        console.warn(
          `[FBXLoader] WARNING: Model appears effectively planar — the ${thinAxis} dimension (${+smallestDim.toFixed(3)}) is less than 2% of the largest dimension (${+largestDim.toFixed(3)}). The model may look flat when viewed along the ${thinAxis} axis.`,
        )
      }

      // Center X/Z and place model base on ground (Y=0). Preserves internal hierarchy/transforms.
      pivot.position.x -= center.x
      pivot.position.y -= box.min.y
      pivot.position.z -= center.z
      pivot.updateWorldMatrix(true, true)

      // Scale to fit within a reasonable viewing volume (target ~10 units max dimension)
      const targetMaxDim = 10
      const scale = targetMaxDim / maxDim
      pivot.scale.setScalar(scale)
      pivot.updateWorldMatrix(true, true)

      // Re-align after scale: center X/Z, sit on ground
      const box2 = new THREE.Box3().setFromObject(pivot)
      const center2 = box2.getCenter(new THREE.Vector3())
      pivot.position.x -= center2.x
      pivot.position.y -= box2.min.y
      pivot.position.z -= center2.z
      pivot.updateWorldMatrix(true, true)

      const box3 = new THREE.Box3().setFromObject(pivot)
      const center3 = box3.getCenter(new THREE.Vector3())
      const size3 = box3.getSize(new THREE.Vector3())

      const s3d = [size3.x, size3.y, size3.z]
      const s3sorted = [...s3d].sort((a, b) => a - b)
      const s3smallest = s3sorted[0]
      const s3largest = s3sorted[2]
      const s3planar = s3smallest / Math.max(s3largest, 0.001) < 0.02

      console.log('[FBXLoader] ready:', {
        meshes: meshCount,
        visible: visibleMeshCount,
        vertices: totalVertices,
        triangles: Math.round(totalTriangles),
        size: size3.toArray().map((v) => +v.toFixed(3)),
        center: center3.toArray().map((v) => +v.toFixed(3)),
        scale: +scale.toFixed(4),
        dimRatios: {
          xToY: +(size3.x / Math.max(size3.y, 0.001)).toFixed(3),
          xToZ: +(size3.x / Math.max(size3.z, 0.001)).toFixed(3),
          yToZ: +(size3.y / Math.max(size3.z, 0.001)).toFixed(3),
        },
        planarity: { smallestDim: +s3smallest.toFixed(3), largestDim: +s3largest.toFixed(3), ratio: +(s3smallest / Math.max(s3largest, 0.001)).toFixed(4), isLikelyPlanar: s3planar },
      })
      if (s3planar) {
        const thinAxis = s3d.indexOf(s3smallest) === 0 ? 'X' : s3d.indexOf(s3smallest) === 1 ? 'Y' : 'Z'
        console.warn(
          `[FBXLoader] WARNING: After scaling, model is effectively planar — ${thinAxis} dimension (${+s3smallest.toFixed(3)}) is <2% of largest (${+s3largest.toFixed(3)}).`,
        )
      }

      // Log all mesh infos as a grouped summary for investigation
      console.groupCollapsed('[FBXLoader] per-mesh details')
      meshInfos.forEach((m) => {
        console.log(
          `  #${m.index} "${m.name}" verts=${m.vertices} tris=${m.triangles} localPos=[${m.localPos.join(',')}] scale=[${m.localScale.join(',')}] worldPos=[${m.worldPos.join(',')}] boxSize=[${m.boxSize.join(',')}] mat=${m.material}`,
        )
      })
      console.groupEnd()

      // Optional diagnostic material mode: ?debugModel=1 renders a neutral clone overlay in viewer;
      // here we only ensure materials are visible (no permanent replacement).

      // Ensure materials/textures are handled
      pivot.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.visible = true
          child.frustumCulled = false // temporary safety for bad bounds; keeps actual meshes visible
          child.castShadow = false
          child.receiveShadow = false
          const mats = Array.isArray(child.material) ? child.material : [child.material]
          mats.forEach((m: any) => {
            if (!m) return
            m.side = THREE.DoubleSide
            m.transparent = m.transparent === true ? m.transparent : false
            m.opacity = typeof m.opacity === 'number' ? m.opacity : 1
            m.needsUpdate = true
          })
        }
      })

      let finalGroup: THREE.Group = pivot
      if (debugModel) {
        // Temporary diagnostic mode: render a neutral cloned copy to isolate geometry vs materials.
        const diag = pivot.clone(true)
        diag.name = 'fbx-diagnostic-clone'
        diag.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.visible = true
            child.frustumCulled = false
            child.material = new THREE.MeshStandardMaterial({
              color: '#9aa3ad',
              roughness: 0.85,
              metalness: 0.05,
              side: THREE.DoubleSide,
              transparent: false,
              opacity: 1,
            })
          }
        })
        finalGroup = diag
        console.log('[FBXLoader] debugModel=1 active: showing neutral grey diagnostic clone (original materials not modified).')
      }

      const optimized = optimizeModelGroup(finalGroup)
      groupRef.current = optimized
      setCachedModel(modelUrl, optimized)
      onLoad(cloneCachedModel(optimized))

      // Return info for camera framing
      return { center: center3.clone(), size: size3.clone() }
    } catch (err) {
      loadedUrlRef.current = null
      const message = err instanceof Error ? err.message : 'Failed to load FBX model'
      console.error('[FBXLoader] Error:', message)
      onError(message)
    }
  }, [modelUrl, onLoad, onError, onProgress])

  useEffect(() => {
    loadModel()
  }, [loadModel])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (groupRef.current) {
        groupRef.current.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            if (child.geometry) child.geometry.dispose()
            if (child.material) {
              if (Array.isArray(child.material)) {
                child.material.forEach((m) => m.dispose())
              } else {
                child.material.dispose()
              }
            }
          }
        })
        groupRef.current = null
      }
    }
  }, [])

  return null
}
