import type { Project, UploadedModel } from '@/types'

const API_BASE = ((import.meta as any).env?.VITE_API_BASE as string | undefined) ?? 'http://localhost:5179'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  })
  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const data = await res.json()
      if (data?.message) message = data.message
    } catch { /* ignore */ }
    throw new Error(message)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export interface ApiModel {
  id: string
  projectId: string
  originalFileName: string
  fileExtension: string
  contentType: string
  fileSizeBytes: number
  uploadStatus: string
  processingStatus: string
  processingError?: string | null
  uploadedAt: string
  processedAt?: string | null
  widthMeters?: number | null
  depthMeters?: number | null
  heightMeters?: number | null
  meshCount?: number | null
  floorCount?: number | null
  detectedSurfaces?: number | null
  detectedOpenings?: number | null
  isCurrent: boolean
  modelKind: string
  displayFormat: string
  processedFormat?: string | null
  originalFileUrl: string
  processedModelUrl?: string | null
  processingStage?: string | null
  processingProgress?: number | null
  triangleCount?: number | null
  materialCount?: number | null
  textureCount?: number | null
  canRenderInBrowser: boolean
  renderMessage?: string | null
}

export interface ApiProject {
  id: string
  name: string
  description: string
  buildingType: string
  location: { country: string; state: string; city: string; address: string }
  buildingInfo: { buildingType: string; floors: number; floorArea: number; height: number; length: number; width: number; orientation: number; northDirection: number; rooms: number; occupancyType: string }
  materials: { externalWall: string; wallThickness: number; roof: string; roofFinish: string; ceiling: string; windowGlass: string; windowFrame: string; floor: string; insulation: string }
  openings: { windowToWallRatio: number; windowSizes: string; windowPositions: string; windowOrientation: number; numberOfOpenings: number; externalShading: boolean; roofOverhang: number; louvers: boolean; shadingType: string }
  analysisStatus: string
  createdAt: string
  updatedAt: string
  currentModel?: ApiModel | null
}

function absoluteUrl(url?: string | null) {
  if (!url) return undefined
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`
}

export function mapApiModel(m: ApiModel): UploadedModel {
  const sourceExt = (m.displayFormat || m.fileExtension || '').replace('.', '').toUpperCase()
  // When processing completed and a processed URL exists, the pipeline converted
  // the file to GLB. Use GLB format so the viewer loads the converted GLB,
  // not the source FBX/OBJ/etc. (handles stale model records where processedFormat
  // may not have been set yet).
  const hasProcessedUrl = !!m.processedModelUrl
  const isProcessedComplete = m.processingStatus === 'Completed' && hasProcessedUrl
  const renderFormat = isProcessedComplete ? 'GLB' : (m.processedFormat || sourceExt).replace('.', '').toUpperCase()
  // Never point the viewer at the raw source file while server-side conversion
  // is still running: the browser must wait for the real processed GLB.
  const renderUrl = isProcessedComplete ? absoluteUrl(m.processedModelUrl) || '' : ''
  return {
    id: m.id,
    projectId: m.projectId,
    modelKind: (m.modelKind as any) || 'residential',
    name: m.originalFileName,
    format: renderFormat,
    processedFormat: m.processedFormat ?? undefined,
    originalUrl: absoluteUrl(m.originalFileUrl),
    originalFormat: sourceExt || undefined,
    size: m.fileSizeBytes,
    url: renderUrl,
    status: m.processingStatus === 'Completed' ? 'processed'
      : m.processingStatus === 'Failed' ? 'error'
      : m.processingStatus === 'Processing' || m.processingStatus === 'Queued' || m.processingStatus === 'Validating' ? 'processing'
      : 'uploading',
    dimensions: (m.widthMeters || m.depthMeters || m.heightMeters) ? {
      width: m.widthMeters ?? 0,
      depth: m.depthMeters ?? 0,
      height: m.heightMeters ?? 0,
    } : undefined,
    floorCount: m.floorCount ?? undefined,
    detectedSurfaces: m.detectedSurfaces ?? undefined,
    detectedOpenings: m.detectedOpenings ?? undefined,
    processedAt: m.processedAt ?? undefined,
    // Backend processing metadata
    processingStatus: m.processingStatus,
    processingStage: m.processingStage ?? undefined,
    processingProgress: m.processingProgress ?? undefined,
    processingError: m.processingError ?? undefined,
    originalFileUrl: absoluteUrl(m.originalFileUrl),
    processedModelUrl: absoluteUrl(m.processedModelUrl),
    canRenderInBrowser: m.canRenderInBrowser,
    renderMessage: m.renderMessage ?? undefined,
    meshCount: m.meshCount ?? undefined,
    triangleCount: m.triangleCount ?? undefined,
    materialCount: m.materialCount ?? undefined,
    textureCount: m.textureCount ?? undefined,
  } as UploadedModel
}

export function mapApiProject(p: ApiProject): Project {
  const model = p.currentModel ? mapApiModel(p.currentModel) : undefined
  return {
    id: p.id,
    name: p.name,
    description: p.description || '',
    buildingType: p.buildingType,
    location: p.location,
    buildingInfo: p.buildingInfo,
    materials: p.materials,
    openings: p.openings,
    modelId: model?.id,
    modelUrl: model?.url,
    modelKind: model?.modelKind,
    model,
    analysisStatus: (p.analysisStatus as any) || 'draft',
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  }
}

export const api = {
  getProjects: () => request<ApiProject[]>('/api/projects'),
  getProject: (id: string) => request<ApiProject>(`/api/projects/${id}`),
  createProject: (payload: any) => request<ApiProject>('/api/projects', { method: 'POST', body: JSON.stringify(payload) }),
  updateProject: (id: string, payload: any) => request<ApiProject>(`/api/projects/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteProject: (id: string) => request<void>(`/api/projects/${id}`, { method: 'DELETE' }),
  getProjectModel: (projectId: string) => request<ApiModel>(`/api/projects/${projectId}/model`),
  uploadModel: async (projectId: string, file: File) => {
    const form = new FormData()
    form.append('file', file)
    const res = await fetch(`${API_BASE}/api/projects/${projectId}/models`, { method: 'POST', body: form })
    if (!res.ok) {
      let message = `Upload failed (${res.status})`
      try { const data = await res.json(); if (data?.message) message = data.message } catch {}
      throw new Error(message)
    }
    return res.json() as Promise<{ model: ApiModel }>
  },
  getModel: (id: string) => request<ApiModel>(`/api/models/${id}`),
  getModelStatus: (id: string) => request<any>(`/api/models/${id}/status`),
  reprocessModel: (id: string) => request<ApiModel>(`/api/models/${id}/reprocess`, { method: 'POST' }),
  deleteModel: (id: string) => request<void>(`/api/models/${id}`, { method: 'DELETE' }),
}
