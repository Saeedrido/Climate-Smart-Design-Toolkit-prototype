// Project context — manages projects, models, and persistence
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import type { Project, UploadedModel } from '@/types'
import { persistence } from '@/services/persistence.service'

interface ProjectContextType {
  projects: Project[]
  models: UploadedModel[]
  activeProject: Project | null
  setActiveProject: (project: Project | null) => void
  addProject: (project: Project) => void
  updateProject: (id: string, updates: Partial<Project>) => void
  deleteProject: (id: string) => void
  addModel: (model: UploadedModel) => void
  updateModel: (id: string, updates: Partial<UploadedModel>) => void
  deleteModel: (id: string) => void
  refreshProjects: () => void
  isLoaded: boolean
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined)

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([])
  const [models, setModels] = useState<UploadedModel[]>([])
  const [activeProject, setActiveProject] = useState<Project | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)

  useEffect(() => {
    persistence.seedIfEmpty()
    setProjects(persistence.getProjects())
    setModels(persistence.getModels())
    setIsLoaded(true)
  }, [])

  const addProject = useCallback((project: Project) => {
    persistence.addProject(project)
    persistence.addActivity({
      id: `act-${Date.now()}`,
      projectId: project.id,
      type: 'project_created',
      description: `Project "${project.name}" created via New Project wizard`,
      timestamp: new Date().toISOString(),
    })
    setProjects(persistence.getProjects())
  }, [])

  const updateProject = useCallback((id: string, updates: Partial<Project>) => {
    persistence.updateProject(id, updates)
    persistence.addActivity({
      id: `act-${Date.now()}`,
      projectId: id,
      type: 'project_modified',
      description: 'Building information updated',
      timestamp: new Date().toISOString(),
    })
    setProjects(persistence.getProjects())
  }, [])

  const deleteProject = useCallback((id: string) => {
    persistence.deleteProject(id)
    setProjects(persistence.getProjects())
    if (activeProject?.id === id) setActiveProject(null)
  }, [activeProject?.id])

  const addModel = useCallback((model: UploadedModel) => {
    persistence.addModel(model)
    // A model always belongs to a project — attach it and mark the project ready for analysis
    persistence.updateProject(model.projectId, {
      modelId: model.id,
      modelUrl: model.url,
      modelKind: model.modelKind,
      analysisStatus: 'ready',
    })
    persistence.clearAnalysisResult(model.projectId)
    persistence.addActivity({
      id: `act-${Date.now()}`,
      projectId: model.projectId,
      type: 'model_uploaded',
      description: `Building model "${model.name}" uploaded and attached to project`,
      timestamp: new Date().toISOString(),
    })
    setModels(persistence.getModels())
    const updatedProjects = persistence.getProjects()
    setProjects(updatedProjects)
    if (activeProject?.id === model.projectId) {
      setActiveProject(updatedProjects.find((p) => p.id === model.projectId) ?? null)
    }
  }, [activeProject?.id])

  const updateModel = useCallback((id: string, updates: Partial<UploadedModel>) => {
    persistence.updateModel(id, updates)
    setModels(persistence.getModels())
  }, [])

  const deleteModel = useCallback((id: string) => {
    const existing = persistence.getModels().find((m) => m.id === id)
    persistence.deleteModel(id)
    if (existing && persistence.getProjects().some((p) => p.modelId === id)) {
      persistence.updateProject(existing.projectId, { modelId: undefined, modelUrl: undefined })
    }
    setModels(persistence.getModels())
    setProjects(persistence.getProjects())
  }, [])

  const refreshProjects = useCallback(() => {
    setProjects(persistence.getProjects())
  }, [])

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
      updateModel,
      deleteModel,
      refreshProjects,
      isLoaded,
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
