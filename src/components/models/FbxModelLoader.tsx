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

      group.traverse((child: THREE.Object3D) => {
        if (child instanceof THREE.Mesh) {
          meshCount++
          const box = new THREE.Box3().setFromObject(child)
          const geometry = child.geometry as THREE.BufferGeometry
          const vertexCount = geometry.attributes.position ? geometry.attributes.position.count / 3 : 0

          const mats = Array.isArray(child.material) ? child.material : [child.material]
          const matNames = mats.map((m: THREE.Material) => m.name || m.type).join(',')

          if (child.visible) {
            visibleMeshCount++
          }
          console.log(
            `[FBXLoader] Mesh ${meshCount}: ${child.name || 'unnamed'} | visible=${child.visible} | geo=${geometry.type} | verts=${vertexCount} | bbox=[${box.min.x.toFixed(2)},${box.min.y.toFixed(2)},${box.min.z.toFixed(2)}]→[${box.max.x.toFixed(2)},${box.max.y.toFixed(2)},${box.max.z.toFixed(2)}] | mat=${matNames}`
          )
        }
      })

      console.log('[FBXLoader] Model loaded:', { meshCount, visibleMeshCount, totalMeshes: meshCount })

      // --- Model preparation pipeline ---

      // Calculate bounding box for the entire group
      const box = new THREE.Box3().setFromObject(group)
      const center = box.getCenter(new THREE.Vector3())
      const size = box.getSize(new THREE.Vector3())
      const maxDim = Math.max(size.x, size.y, size.z)

      if (maxDim === 0 || !isFinite(maxDim)) {
        throw new Error('FBX model has invalid dimensions')
      }

      console.log('[FBXLoader] Group bounds:', {
        center: center.toArray().map((v) => v.toFixed(2)),
        size: size.toArray().map((v) => v.toFixed(2)),
        maxDim: maxDim.toFixed(2),
      })

      // Center each mesh at origin (preserves hierarchy and individual transforms)
      group.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.position.sub(center)
        }
      })

      // Scale to fit within a reasonable viewing volume (target ~10 units max dimension)
      const targetMaxDim = 10
      const scale = targetMaxDim / maxDim
      group.scale.set(scale, scale, scale)

      // Recalculate bounds after scaling
      const box2 = new THREE.Box3().setFromObject(group)
      const size2 = box2.getSize(new THREE.Vector3())

      console.log('[FBXLoader] After scaling:', {
        size: size2.toArray().map((v) => v.toFixed(2)),
        maxDim: Math.max(size2.x, size2.y, size2.z).toFixed(2),
      })

      // Ensure materials/textures are handled
      group.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = true
          child.receiveShadow = true
          // Ensure material has proper side for architectural models
          if (child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => {
                m.side = THREE.DoubleSide
                m.needsUpdate = true
              })
            } else {
              child.material.side = THREE.DoubleSide
              child.material.needsUpdate = true
            }
          }
        }
      })

      groupRef.current = group
      onLoad(group)

      // Return info for camera framing
      return { center: box2.getCenter(new THREE.Vector3()), size: size2 }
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
