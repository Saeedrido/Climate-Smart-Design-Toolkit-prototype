// IndexedDB storage for uploaded 3D model binary data.
// localStorage has a ~5MB quota, which is too small for FBX/GLB models.
// IndexedDB offers much larger storage (typically 50%+ of disk space).
// Model data is stored as ArrayBuffers and keyed by model ID.
// Project metadata (names, locations, etc.) remains in localStorage.

const DB_NAME = 'climate-toolkit'
const DB_VERSION = 1
const STORE_NAME = 'models'

let dbPromise: Promise<IDBDatabase> | null = null

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
  })
  return dbPromise
}

export const modelDb = {
  // Store a model's binary data in IndexedDB
  async put(model: {
    id: string
    projectId: string
    data: ArrayBuffer
    name: string
    format: string
  }): Promise<void> {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      const store = tx.objectStore(STORE_NAME)
      const req = store.put(model)
      req.onsuccess = () => resolve()
      req.onerror = () => reject(req.error)
    })
  },

  // Retrieve a model's data and metadata by ID
  async get(id: string): Promise<{
    id: string
    projectId: string
    data: ArrayBuffer
    name: string
    format: string
  } | null> {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const store = tx.objectStore(STORE_NAME)
      const req = store.get(id)
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => reject(req.error)
    })
  },

  // Delete a model's data from IndexedDB
  async delete(id: string): Promise<void> {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      const store = tx.objectStore(STORE_NAME)
      const req = store.delete(id)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  },

  // List all model IDs in IndexedDB
  async getAllIds(): Promise<string[]> {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const store = tx.objectStore(STORE_NAME)
      const req = store.getAllKeys()
      req.onsuccess = () => resolve(req.result as string[])
      req.onerror = () => reject(req.error)
    })
  },
}
