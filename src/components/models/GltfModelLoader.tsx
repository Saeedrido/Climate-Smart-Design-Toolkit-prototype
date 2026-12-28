// GltfModelLoader — loads GLB/GLTF files via Three.js GLTFLoader.
// Configured with a DRACOLoader so Draco-compressed GLBs (produced by the
// Blender conversion pipeline) decode in the browser.
import { useEffect, useRef, useState } from 'react'
import { GLTFLoader, DRACOLoader } from 'three-stdlib'
import * as THREE from 'three'
import { optimizeModelGroup } from '@/utils/merge-model'
import { cloneCachedModel, getCachedModel, setCachedModel } from '@/utils/model-cache'

// Configure Draco decoding once globally so any Draco-compressed GLB loads.
const dracoLoader = new DRACOLoader()
dracoLoader.setDecoderPath('/draco/')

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
    // Reuse optimized geometry already parsed on another page (upload -> climate analysis).
    const cached = getCachedModel(modelUrl)
    if (cached) {
      console.log('[GLTFLoader] reusing cached optimized model:', modelUrl)
      groupRef.current = cached
      onLoad(cloneCachedModel(cached))
      return
    }
    const loader = loaderRef.current!
    let cancelled = false
    loader.load(
      modelUrl,
      (gltf) => {
        if (cancelled) return
        if (!gltf || !gltf.scene) {
          onError('GLTFLoader returned an empty result — the GLB may be corrupted or use unsupported features')
          return
        }
        setGltfResult(gltf)
      },
      undefined,
      (err) => { if (!cancelled) onError((err as any)?.message || String(err) || 'Failed to load GLTF model') }
    )
    return () => { cancelled = true }
  }, [modelUrl, onError])

  useEffect(() => {
    if (!gltfResult) return

    // useLoader can return a single GLTF or an array of GLTFs
    const results = Array.isArray(gltfResult) ? gltfResult : [gltfResult]
    const first = results[0]
    if (!first || !first.scene) {
      onError('GLTF model loaded but contains no scene — file may be corrupted')
      return
    }

    if (groupRef.current === first.scene) return

    first.scene.updateWorldMatrix(true, true)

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
      worldPos: [number, number, number]
      boxMin: [number, number, number]
      boxMax: [number, number, number]
      boxSize: [number, number, number]
      material: string
    }> = []

    first.scene.traverse((child: THREE.Object3D) => {
      if (child instanceof THREE.Mesh) {
        meshCount++
        child.castShadow = false
        child.receiveShadow = false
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
          worldPos: [+wPos.x.toFixed(3), +wPos.y.toFixed(3), +wPos.z.toFixed(3)],
          boxMin: [+worldBox.min.x.toFixed(3), +worldBox.min.y.toFixed(3), +worldBox.min.z.toFixed(3)],
          boxMax: [+worldBox.max.x.toFixed(3), +worldBox.max.y.toFixed(3), +worldBox.max.z.toFixed(3)],
          boxSize: [+boxSize.x.toFixed(3), +boxSize.y.toFixed(3), +boxSize.z.toFixed(3)],
          material: matNames,
        })

        console.log(
          `[GLTFLoader] mesh#${meshCount} "${child.name || 'unnamed'}"` +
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

    const worldBox = new THREE.Box3().setFromObject(first.scene)
    const worldSize = worldBox.getSize(new THREE.Vector3())
    const worldCenter = worldBox.getCenter(new THREE.Vector3())
    const dims = [worldSize.x, worldSize.y, worldSize.z]
    const sorted = [...dims].sort((a, b) => a - b)
    const smallest = sorted[0]
    const largest = sorted[2]
    const isLikelyPlanar = smallest / Math.max(largest, 0.001) < 0.02

    console.log('[GLTFLoader] Model loaded successfully:', {
      meshCount,
      totalVertices,
      totalTriangles: Math.round(totalTriangles),
      bounds: {
        min: worldBox.min.toArray().map((v) => +v.toFixed(3)),
        max: worldBox.max.toArray().map((v) => +v.toFixed(3)),
        size: worldSize.toArray().map((v) => +v.toFixed(3)),
        center: worldCenter.toArray().map((v) => +v.toFixed(3)),
      },
      dimRatios: {
        xToY: +(worldSize.x / Math.max(worldSize.y, 0.001)).toFixed(3),
        xToZ: +(worldSize.x / Math.max(worldSize.z, 0.001)).toFixed(3),
        yToZ: +(worldSize.y / Math.max(worldSize.z, 0.001)).toFixed(3),
      },
      planarity: {
        smallestDim: +smallest.toFixed(3),
        largestDim: +largest.toFixed(3),
        ratio: +(smallest / Math.max(largest, 0.001)).toFixed(4),
        isLikelyPlanar,
      },
    })
    if (isLikelyPlanar) {
      const thinAxis = dims.indexOf(smallest) === 0 ? 'X' : dims.indexOf(smallest) === 1 ? 'Y' : 'Z'
      console.warn(
        `[GLTFLoader] WARNING: Model appears effectively planar — ${thinAxis} dimension (${+smallest.toFixed(3)}) is less than 2% of largest dimension (${+largest.toFixed(3)}).`,
      )
    }

    console.groupCollapsed('[GLTFLoader] per-mesh details')
    meshInfos.forEach((m) => {
      console.log(
        `  #${m.index} "${m.name}" verts=${m.vertices} tris=${m.triangles} localPos=[${m.localPos.join(',')}] scale=[${m.localScale.join(',')}] worldPos=[${m.worldPos.join(',')}] boxSize=[${m.boxSize.join(',')}] mat=${m.material}`,
      )
    })
    console.groupEnd()

    const optimized = optimizeModelGroup(first.scene)
    groupRef.current = optimized
    setCachedModel(modelUrl, optimized)
    onLoad(cloneCachedModel(optimized))
  }, [gltfResult, modelUrl, onLoad, onError])

  return null
}
