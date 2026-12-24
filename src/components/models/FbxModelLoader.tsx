// FbxModelLoader — proper FBX loader for uploaded architectural models.
// Reads the uploaded file as an ArrayBuffer and parses it with Three.js FBXLoader,
// then centers, scales, and frames the model for viewing.
// Handles binary and ASCII FBX, materials, embedded textures, and missing textures gracefully.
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

      // --- Model preparation pipeline ---

      // Calculate bounding box
      const box = new THREE.Box3().setFromObject(group)
      const center = box.getCenter(new THREE.Vector3())
      const size = box.getSize(new THREE.Vector3())
      const maxDim = Math.max(size.x, size.y, size.z)

      if (maxDim === 0 || !isFinite(maxDim) || !isFinite(center.x) || !isFinite(center.y) || !isFinite(center.z)) {
        throw new Error('FBX model has invalid dimensions or position')
      }

      console.log('[FBXLoader] Model bounds:', { center: center.toArray(), size: size.toArray(), maxDim })

      // Center the model at origin
      group.position.sub(center)

      // Scale to fit within a reasonable viewing volume (target ~10 units max dimension)
      const targetMaxDim = 10
      const scale = targetMaxDim / maxDim
      group.scale.set(scale, scale, scale)

      // Recalculate bounds after scaling
      const box2 = new THREE.Box3().setFromObject(group)
      const size2 = box2.getSize(new THREE.Vector3())

      // Ensure materials/textures are handled
      let meshCount = 0
      group.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          meshCount++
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

      console.log('[FBXLoader] Model loaded successfully:', { meshCount, size: size2.toArray() })

      groupRef.current = group
      onLoad(group)

      // Return info for camera framing
      return { center: box2.getCenter(new THREE.Vector3()), size: size2 }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load FBX model — unknown error'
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
