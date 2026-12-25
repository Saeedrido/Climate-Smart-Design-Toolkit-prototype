// GltfModelLoader — loads GLB/GLTF files via Three.js GLTFLoader.
// Configured with a DRACOLoader so Draco-compressed GLBs (produced by the
// Blender conversion pipeline) decode in the browser.
import { useEffect, useRef, useState } from 'react'
import { GLTFLoader, DRACOLoader } from 'three-stdlib'
import * as THREE from 'three'

// Configure Draco decoding once globally so any Draco-compressed GLB loads.
const dracoLoader = new DRACOLoader()
dracoLoader.setDecoderPath('/draco/')
dracoLoader.setDecoderConfig({ type: 'js' })

interface GltfModelLoaderProps {
  modelUrl: string
  onLoad: (group: THREE.Group) => void
  onError: (message: string) => void
}

export function GltfModelLoader({
  modelUrl,
  onLoad,
  onError,
}: GltfModelLoaderProps) {
  const groupRef = useRef<THREE.Group | null>(null)
  const [gltfResult, setGltfResult] = useState<any>(null)
  const loaderRef = useRef<GLTFLoader | null>(null)

  // Create the loader once with Draco support.
  useEffect(() => {
    if (!loaderRef.current) {
      const loader = new GLTFLoader()
      loader.setDRACOLoader(dracoLoader)
      loaderRef.current = loader
    }
  }, [])

  // Load the model when the URL changes.
  useEffect(() => {
    if (!modelUrl || !loaderRef.current) return
    const loader = loaderRef.current!
    let cancelled = false
    loader.load(
      modelUrl,
      (gltf) => { if (!cancelled) setGltfResult(gltf) },
      undefined,
      (err) => { if (!cancelled) onError(err.message || 'Failed to load GLTF model') }
    )
    return () => { cancelled = true }
  }, [modelUrl, onError])

  useEffect(() => {
    if (!gltfResult) {
      onError('GLTFLoader returned no result — model may be corrupted or unsupported')
      return
    }

    // useLoader can return a single GLTF or an array of GLTFs
    const results = Array.isArray(gltfResult) ? gltfResult : [gltfResult]
    const first = results[0]
    if (!first || !first.scene) {
      onError('GLTF model loaded but contains no scene — file may be corrupted')
      return
    }

    if (groupRef.current === first.scene) return

    // Capture original colors before any analysis overrides them
    first.scene.traverse((child: THREE.Object3D) => {
      if (child instanceof THREE.Mesh) {
        const mats = Array.isArray(child.material) ? child.material : [child.material]
        mats.forEach((m: THREE.Material & { color?: THREE.Color; emissiveIntensity?: number }) => {
          if ((m as any)._originalColor === undefined) {
            ;(m as any)._originalColor = m.color ? m.color.clone() : new THREE.Color(0xffffff)
          }
          if ((m as any)._originalEmissive === undefined) {
            ;(m as any)._originalEmissive = m.emissiveIntensity ?? 0
          }
        })
      }
    })

    let meshCount = 0
    first.scene.traverse((child: THREE.Object3D) => {
      if (child instanceof THREE.Mesh) {
        meshCount++
        child.castShadow = true
        child.receiveShadow = true
      }
    })

    console.log('[GLTFLoader] Model loaded successfully:', { meshCount })

    groupRef.current = first.scene
    onLoad(first.scene)
  }, [gltfResult, onLoad, onError])

  return null
}
