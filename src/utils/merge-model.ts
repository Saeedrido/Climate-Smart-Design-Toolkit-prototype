import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * Collapse a loaded model's many separate meshes into one mesh per material.
 *
 * Architectural FBX/GLB exports often contain hundreds of small mesh nodes
 * (our test file: 644 meshes / 463k triangles). Sending 644 individual draw
 * calls with shadow flags to WebGL can exhaust the browser's GPU resources and
 * trigger `webglcontextlost`. Merging preserves all geometry and materials
 * while reducing draw calls to a handful.
 */
export function optimizeModelGroup(source: THREE.Group): THREE.Group {
  source.updateWorldMatrix(true, true)

  const meshes: THREE.Mesh[] = []
  source.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.visible) meshes.push(obj)
  })

  if (meshes.length <= 1) return source

  const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>()
  const singleMaterials: THREE.Material[] = []

  for (const mesh of meshes) {
    const geom = mesh.geometry as THREE.BufferGeometry
    if (!geom?.attributes?.position) continue

    const cloned = geom.clone()
    cloned.applyMatrix4(mesh.matrixWorld)

    // Ensure consistent attributes across all geometries so mergeGeometries succeeds.
    for (const key of Object.keys(cloned.attributes)) {
      if (key !== 'position' && key !== 'normal' && key !== 'uv') {
        cloned.deleteAttribute(key)
      }
    }
    if (!cloned.attributes.normal) cloned.computeVertexNormals()
    if (!cloned.attributes.uv) {
      cloned.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cloned.attributes.position.count * 2), 2))
    }
    if (!cloned.index) {
      const idx = new Uint32Array(cloned.attributes.position.count)
      for (let i = 0; i < idx.length; i++) idx[i] = i
      cloned.setIndex(new THREE.BufferAttribute(idx, 1))
    }

    const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
    if (!mat) continue
    const list = byMaterial.get(mat) ?? []
    list.push(cloned)
    byMaterial.set(mat, list)
    if (list.length === 1) singleMaterials.push(mat)
  }

  const result = new THREE.Group()
  result.name = source.name || 'OptimizedModel'

  let mergedCount = 0
  for (const [material, geometries] of byMaterial) {
    try {
      const merged = geometries.length === 1
        ? geometries[0]
        : mergeGeometries(geometries, false)
      if (!merged) {
        geometries.forEach((g) => g.dispose())
        continue
      }
      if (geometries.length > 1) geometries.forEach((g) => g.dispose())
      const mesh = new THREE.Mesh(merged, material)
      mesh.name = `merged_${mergedCount}`
      mesh.castShadow = false
      mesh.receiveShadow = false
      mesh.frustumCulled = false
      result.add(mesh)
      mergedCount++
    } catch (err) {
      console.warn('[optimizeModelGroup] merge failed for a material group:', err)
      geometries.forEach((g) => g.dispose())
    }
  }

  if (mergedCount === 0) return source

  console.log(`[optimizeModelGroup] ${meshes.length} meshes -> ${mergedCount} draw calls`)
  // Release original geometries that were replaced.
  meshes.forEach((m) => m.geometry?.dispose())
  return result
}
