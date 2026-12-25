// FbxModelLoader — proper FBX loader for uploaded architectural models.
// Reads the uploaded file as an ArrayBuffer and parses it with Three.js FBXLoader,
// then centers, scales, and frames the model for viewing.
// Handles binary and ASCII FBX, materials, embedded textures, and missing textures gracefully.
// Diagnoses and fixes visibility/material issues that can hide parts of the model.
import { useEffect, useRef, useCallback } from 'react'
import * as THREE from 'three'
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

  const loadModel = useCallback(async () => {
    if (!modelUrl) {
      onError('No model URL provided')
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

      console.log('[FBXLoader] Parsing FBX file, size:', arrayBuffer.byteLength, 'bytes')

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

      // Diagnose the FBX hierarchy
      let meshCount = 0
      let visibleMeshCount = 0
      let totalVertices = 0

      group.updateWorldMatrix(true, true)
      group.traverse((child: THREE.Object3D) => {
        if (child instanceof THREE.Mesh) {
          meshCount++
          if (child.visible) visibleMeshCount++
          const geometry = child.geometry as THREE.BufferGeometry
          const pos = geometry.attributes.position
          const vertexCount = pos ? pos.count : 0
          totalVertices += vertexCount

          // world-space bbox for diagnostics
          const worldBox = new THREE.Box3().setFromObject(child)
          const mats = Array.isArray(child.material) ? child.material : [child.material]
          const matNames = mats.map((m: THREE.Material) => m?.name || m?.type || 'unknown').join(',')

          console.log(
            `[FBXLoader] Mesh ${meshCount}: ${child.name || 'unnamed'} | visible=${child.visible} | geo=${geometry.type} | verts=${vertexCount} | worldBbox=[${worldBox.min.x.toFixed(2)},${worldBox.min.y.toFixed(2)},${worldBox.min.z.toFixed(2)}]→[${worldBox.max.x.toFixed(2)},${worldBox.max.y.toFixed(2)},${worldBox.max.z.toFixed(2)}] | mat=${matNames}`
          )
        }
      })

      console.log('[FBXLoader] Model loaded:', { meshCount, visibleMeshCount, totalMeshes: meshCount, totalVertices, childCount: group.children.length })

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

      console.log('[FBXLoader] Original bounds (world):', {
        min: min.toArray().map((v) => Number(v.toFixed(3))),
        max: max.toArray().map((v) => Number(v.toFixed(3))),
        center: center.toArray().map((v) => Number(v.toFixed(3))),
        size: size.toArray().map((v) => Number(v.toFixed(3))),
        maxDim: Number(maxDim.toFixed(3)),
      })

      // Center whole model at origin (preserves internal hierarchy/transforms).
      pivot.position.sub(center)
      pivot.updateWorldMatrix(true, true)

      // Scale to fit within a reasonable viewing volume (target ~10 units max dimension)
      const targetMaxDim = 10
      const scale = targetMaxDim / maxDim
      pivot.scale.setScalar(scale)
      pivot.updateWorldMatrix(true, true)

      // Re-center exactly after scale
      const box2 = new THREE.Box3().setFromObject(pivot)
      const center2 = box2.getCenter(new THREE.Vector3())
      pivot.position.sub(center2)
      pivot.updateWorldMatrix(true, true)

      const box3 = new THREE.Box3().setFromObject(pivot)
      const center3 = box3.getCenter(new THREE.Vector3())
      const size3 = box3.getSize(new THREE.Vector3())
      const min3 = box3.min.clone()
      const max3 = box3.max.clone()

      console.log('[FBXLoader] After center+scale (world):', {
        min: min3.toArray().map((v) => Number(v.toFixed(3))),
        max: max3.toArray().map((v) => Number(v.toFixed(3))),
        center: center3.toArray().map((v) => Number(v.toFixed(3))),
        size: size3.toArray().map((v) => Number(v.toFixed(3))),
        maxDim: Number(Math.max(size3.x,size3.y,size3.z).toFixed(3)),
        scale: Number(scale.toFixed(6)),
      })

      // Optional diagnostic material mode: ?debugModel=1 renders a neutral clone overlay in viewer;
      // here we only ensure materials are visible (no permanent replacement).
      const debugModel = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debugModel') === '1'

      // Ensure materials/textures are handled
      pivot.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.visible = true
          child.frustumCulled = false // temporary safety for bad bounds; keeps actual meshes visible
          child.castShadow = true
          child.receiveShadow = true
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

      groupRef.current = finalGroup
      onLoad(finalGroup)

      // Return info for camera framing
      return { center: center3.clone(), size: size3.clone() }
    } catch (err) {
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
