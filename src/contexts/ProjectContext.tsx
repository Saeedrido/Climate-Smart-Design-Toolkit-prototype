// Project context — manages projects/models via real backend API (project + model management only).
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import type { Project, UploadedModel } from '@/types'
import { api, mapApiModel, mapApiProject } from '@/services/api'
import { persistence } from '@/services/persistence.service'

interface ProjectContextType {
  projects: Project[]
  models: UploadedModel[]
  activeProject: Project | null
  setActiveProject: (project: Project | null) => void
  addProject: (project: Project) => Promise<Project>
  updateProject: (id: string, updates: Partial<Project>) => Promise<void>
  deleteProject: (id: string) => Promise<void>
  addModel: (model: UploadedModel) => void
  uploadModelFile: (projectId: string, file: File) => Promise<UploadedModel>
  updateModel: (id: string, updates: Partial<UploadedModel>) => void
  deleteModel: (id: string) => Promise<void>
  refreshProjects: () => Promise<void>
  isLoaded: boolean
  error: string | null
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined)

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([])
  const [models, setModels] = useState<UploadedModel[]>([])
  const [activeProject, setActiveProject] = useState<Project | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refreshProjects = useCallback(async () => {
    try {
      setError(null)
      const apiProjects = await api.getProjects()
      const mapped = apiProjects.map(mapApiProject)
      setProjects(mapped)
      // collect current models from projects
      const ms: UploadedModel[] = []
      for (const p of apiProjects) {
        if (p.currentModel) ms.push(mapApiModel(p.currentModel))
      }
      setModels(ms)
      setActiveProject((prev) => prev ? (mapped.find(p => p.id === prev.id) ?? prev) : prev)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load projects from backend')
    } finally {
      setIsLoaded(true)
    }
  }, [])

  useEffect(() => { void refreshProjects() }, [refreshProjects])

  const addProject = useCallback(async (project: Project) => {
    const created = await api.createProject({
      name: project.name,
      description: project.description,
      buildingType: project.buildingType,
      location: project.location,
      buildingInfo: project.buildingInfo,
      materials: project.materials,
      openings: project.openings,
      analysisStatus: project.analysisStatus || 'draft',
    })
    const mapped = mapApiProject(created)
    persistence.addActivity({
      id: `act-${Date.now()}`,
      projectId: mapped.id,
      type: 'project_created',
      description: `Project "${mapped.name}" created`,
      timestamp: new Date().toISOString(),
    })
    await refreshProjects()
    return mapped
  }, [refreshProjects])

  const updateProject = useCallback(async (id: string, updates: Partial<Project>) => {
    const existing = projects.find(p => p.id === id)
    if (!existing) return
    const merged: Project = { ...existing, ...updates } as Project
    await api.updateProject(id, {
      name: merged.name,
      description: merged.description,
      buildingType: merged.buildingType,
      location: merged.location,
      buildingInfo: merged.buildingInfo,
      materials: merged.materials,
      openings: merged.openings,
      analysisStatus: merged.analysisStatus,
    })
    persistence.addActivity({
      id: `act-${Date.now()}`,
      projectId: id,
      type: 'project_modified',
      description: 'Project updated',
      timestamp: new Date().toISOString(),
    })
    await refreshProjects()
  }, [projects, refreshProjects])

  const deleteProject = useCallback(async (id: string) => {
    await api.deleteProject(id)
    setProjects(prev => prev.filter(p => p.id !== id))
    if (activeProject?.id === id) setActiveProject(null)
    await refreshProjects()
  }, [activeProject?.id, refreshProjects])

  const uploadModelFile = useCallback(async (projectId: string, file: File) => {
    const res = await api.uploadModel(projectId, file)
    const mapped = mapApiModel(res.model)
    persistence.addActivity({
      id: `act-${Date.now()}`,
      projectId,
      type: 'model_uploaded',
      description: `Building model "${mapped.name}" uploaded to project`,
      timestamp: new Date().toISOString(),
    })
    await refreshProjects()
    // poll status briefly for async processing formats
    if (mapped.processingStatus && !['Completed', 'Failed'].includes(mapped.processingStatus)) {
      const poll = async () => {
        for (let i = 0; i < 15; i++) {
          await new Promise(r => setTimeout(r, 1500))
          try {
            const status = await api.getModelStatus(mapped.id)
            const processedUrl = status.processedModelUrl
              ? (status.processedModelUrl.startsWith('http') ? status.processedModelUrl : `${(import.meta as any).env?.VITE_API_BASE ?? 'http://localhost:5179'}${status.processedModelUrl}`)
              : undefined
            setModels(prev => prev.map(m => m.id === mapped.id ? {
              ...m,
              processingStatus: status.processingStatus,
              processingError: status.processingError,
              processedModelUrl: processedUrl || m.processedModelUrl,
              url: processedUrl || m.url,
              format: status.processingStatus === 'Completed' && processedUrl ? 'GLB' : m.format,
              originalUrl: mapped.originalUrl || m.originalFileUrl,
              originalFormat: mapped.originalFormat || m.format,
              status: status.processingStatus === 'Completed' ? 'processed' : status.processingStatus === 'Failed' ? 'error' : 'processing',
            } : m))
            if (status.processingStatus === 'Completed' || status.processingStatus === 'Failed') {
              await refreshProjects()
              break
            }
          } catch { break }
        }
      }
      void poll()
    }
    return mapped
  }, [refreshProjects])

  // legacy local-only helper kept for compatibility (no-op for backend mode)
  const addModel = useCallback((model: UploadedModel) => {
    setModels(prev => {
      const rest = prev.filter(m => m.projectId !== model.projectId)
      return [...rest, model]
    })
  }, [])

  const updateModel = useCallback((id: string, updates: Partial<UploadedModel>) => {
    setModels(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m))
  }, [])

  const deleteModel = useCallback(async (id: string) => {
    await api.deleteModel(id)
    setModels(prev => prev.filter(m => m.id !== id))
    await refreshProjects()
  }, [refreshProjects])

  return (
    <ProjectContext.Provider value={{
      projects,
      models,
      activeProject,
      setActiveProject,
      addProject,
      updateProject,
      deleteProject,
      addModel,
      uploadModelFile,
      updateModel,
      deleteModel,
      refreshProjects,
      isLoaded,
      error,
    }}>
      {children}
    </ProjectContext.Provider>
  )
}

export const useProject = () => {
  const ctx = useContext(ProjectContext)
  if (!ctx) throw new Error('useProject must be used within ProjectProvider')
  return ctx
}
