// GltfModelLoader — loads GLB/GLTF files via R3F's useLoader.
// Handles data URLs (from localStorage base64) correctly.
import { useEffect, useRef } from 'react'
import { useLoader } from '@react-three/fiber'
import { GLTFLoader } from 'three-stdlib'
import * as THREE from 'three'

interface GltfModelLoaderProps {
  modelUrl: string
  onLoad: (group: THREE.Group) => void
}

export function GltfModelLoader({
  modelUrl,
  onLoad,
}: GltfModelLoaderProps) {
  const groupRef = useRef<THREE.Group | null>(null)

  const gltfResult = useLoader(GLTFLoader, modelUrl)

  useEffect(() => {
    if (!gltfResult) return

    // useLoader can return a single GLTF or an array of GLTFs
    const results = Array.isArray(gltfResult) ? gltfResult : [gltfResult]
    const first = results[0]
    if (!first || !first.scene) return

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

    groupRef.current = first.scene
    onLoad(first.scene)
  }, [gltfResult, onLoad])

  return null
}
