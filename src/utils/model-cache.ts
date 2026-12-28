import * as THREE from 'three'

/**
 * Cache optimized (merged) model geometry by URL so navigating between the
 * upload, project details and climate analysis pages reuses one GPU buffer
 * instead of downloading, parsing and merging the same 7+ MB GLB every time.
 *
 * Geometries are shared between viewers (never disposed by a single viewer);
 * materials are cloned per viewer so per-view toggles (wireframe, heat colors)
 * cannot leak across pages.
 */
const cache = new Map<string, THREE.Group>()

export function getCachedModel(url: string): THREE.Group | null {
  return cache.get(url) ?? null
}

export function setCachedModel(url: string, group: THREE.Group): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry) {
      obj.geometry.userData.__cachedModel = true
    }
  })
  cache.set(url, group)
}

export function cloneCachedModel(cached: THREE.Group): THREE.Group {
  const clone = new THREE.Group()
  clone.name = cached.name
  clone.matrixAutoUpdate = cached.matrixAutoUpdate
  clone.matrix.copy(cached.matrix)
  clone.matrixWorld.copy(cached.matrixWorld)

  const cloneNode = (src: THREE.Object3D, dst: THREE.Object3D) => {
    for (const child of src.children) {
      if (child instanceof THREE.Mesh) {
        const material = Array.isArray(child.material)
          ? child.material.map((m) => m.clone())
          : child.material.clone()
        const mesh = new THREE.Mesh(child.geometry, material)
        mesh.name = child.name
        mesh.position.copy(child.position)
        mesh.quaternion.copy(child.quaternion)
        mesh.scale.copy(child.scale)
        mesh.visible = child.visible
        mesh.castShadow = child.castShadow
        mesh.receiveShadow = child.receiveShadow
        mesh.frustumCulled = child.frustumCulled
        dst.add(mesh)
      } else {
        const node = new THREE.Group()
        node.name = child.name
        node.position.copy(child.position)
        node.quaternion.copy(child.quaternion)
        node.scale.copy(child.scale)
        node.visible = child.visible
        dst.add(node)
        cloneNode(child, node)
      }
    }
  }

  cloneNode(cached, clone)
  clone.updateWorldMatrix(true, true)
  return clone
}

export function clearModelCache(url?: string): void {
  if (url) {
    const group = cache.get(url)
    group?.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.geometry) obj.geometry.dispose()
    })
    cache.delete(url)
  } else {
    for (const group of cache.values()) {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.geometry) obj.geometry.dispose()
      })
    }
    cache.clear()
  }
}
