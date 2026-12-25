// Analysis context — shared, explicit analysis state machine for the whole application.
// Visualisation modes depend on analysisStatus: thermal, solar and airflow overlays
// are never active before a simulated analysis completes.
import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react'
import type {
  Project,
  AnalysisResult,
  AnalysisProgress,
  AnalysisStatus,
  Recommendation,
} from '@/types'
import { MockAnalysisService } from '@/services/mock-analysis.service'
import { persistence } from '@/services/persistence.service'
import { useProject } from '@/contexts/ProjectContext'
import type { TimeOfDay, ViewerMode } from '@/utils/building-model'

interface AnalysisContextType {
  analysisResult: AnalysisResult | null
  analysisStatus: AnalysisStatus
  isAnalysing: boolean
  progress: AnalysisProgress | null
  error: string | null
  recommendations: Recommendation[]
  setRecommendations: (recs: Recommendation[]) => void
  highlightedSurfaceId: string | null
  setHighlightedSurfaceId: (id: string | null) => void
  viewMode: ViewerMode
  setViewMode: (mode: ViewerMode) => void
  timeOfDay: TimeOfDay
  setTimeOfDay: (time: TimeOfDay) => void
  showAirflow: boolean
  setShowAirflow: (show: boolean) => void
  ventilationFloor: number | 'all'
  setVentilationFloor: (floor: number | 'all') => void
  loadProjectAnalysis: (project: Project | null) => void
  runAnalysis: (project: Project) => Promise<void>
  retryAnalysis: () => Promise<void>
  clearAnalysis: (project?: Project | null) => void
  updateRecommendationStatus: (id: string, status: Recommendation['status']) => void
}

const AnalysisContext = createContext<AnalysisContextType | undefined>(undefined)

const STAGE_INTERVAL_MS = 420

export function AnalysisProvider({ children }: { children: React.ReactNode }) {
  const { updateProject, refreshProjects } = useProject()
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [analysisStatus, setAnalysisStatus] = useState<AnalysisStatus>('not_started')
  const [isAnalysing, setIsAnalysing] = useState(false)
  const [progress, setProgress] = useState<AnalysisProgress | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [highlightedSurfaceId, setHighlightedSurfaceId] = useState<string | null>(null)
  const [viewMode, setViewModeState] = useState<ViewerMode>('normal')
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('afternoon')
  const [showAirflow, setShowAirflow] = useState(true)
  const [ventilationFloor, setVentilationFloor] = useState<number | 'all'>('all')
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null)
  const timersRef = useRef<number[]>([])
  const activeRunRef = useRef<number>(0)

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t))
    timersRef.current = []
    activeRunRef.current += 1
  }, [])

  useEffect(() => () => clearTimers(), [clearTimers])

  const setViewMode = useCallback((mode: ViewerMode) => {
    // Analysis modes are locked until a simulated analysis has completed
    if (mode !== 'normal' && analysisStatus !== 'completed') return
    setViewModeState(mode)
  }, [analysisStatus])

  const loadProjectAnalysis = useCallback((project: Project | null) => {
    clearTimers()
    setIsAnalysing(false)
    setProgress(null)
    setError(null)
    setHighlightedSurfaceId(null)
    setViewModeState('normal')
    setTimeOfDay('afternoon')
    setVentilationFloor('all')
    setShowAirflow(true)
    setCurrentProjectId(project?.id ?? null)
    if (!project) {
      setAnalysisResult(null)
      setAnalysisStatus('not_started')
      setRecommendations([])
      return
    }
    const result = persistence.getAnalysisResult(project.id)
    setAnalysisResult(result)
    setAnalysisStatus(result ? 'completed' : 'not_started')
    setRecommendations(result ? persistence.getRecommendations(project.id) : [])
  }, [clearTimers])

  const runAnalysis = useCallback(async (project: Project) => {
    clearTimers()
    const runId = activeRunRef.current

    // 1. Validate project information and model availability
    if (!project.location?.city || !project.buildingInfo || !project.materials) {
      setAnalysisStatus('failed')
      setError('Project information is incomplete. Complete the building details before running analysis.')
      setIsAnalysing(false)
      return
    }
    if (!project.modelId) {
      setAnalysisStatus('failed')
      setError('No building model is attached to this project. Upload a model first.')
      setIsAnalysing(false)
      return
    }

    setCurrentProjectId(project.id)
    setAnalysisResult(null)
    setRecommendations([])
    setHighlightedSurfaceId(null)
    setError(null)
    setViewModeState('normal')
    setIsAnalysing(true)
    setAnalysisStatus('processing')

    const service = new MockAnalysisService(project.id)
    const stages = service.getStages()

    // 2. Animate through the 7 analysis stages with realistic progress transitions
    stages.forEach((_, index) => {
      const timer = window.setTimeout(() => {
        if (activeRunRef.current !== runId) return
        setProgress(service.stageProgress(index))
      }, index * STAGE_INTERVAL_MS)
      timersRef.current.push(timer)
    })

    // 3. Generate deterministic mock results, persist them, and activate visualisations
    const finishTimer = window.setTimeout(() => {
      if (activeRunRef.current !== runId) return
      try {
        const result = service.runAnalysis(project)
        const recs = service.generateRecommendations(project, result)
        persistence.saveAnalysisResult(result)
        persistence.replaceRecommendationsForProject(project.id, recs)
        persistence.addActivity({
          id: `act-analysis-${Date.now()}`,
          projectId: project.id,
          type: 'analysis_completed',
          description: `Simulated climate analysis completed for ${project.name}`,
          timestamp: new Date().toISOString(),
        })
        void updateProject(project.id, { analysisStatus: 'analysed' })
        void refreshProjects()
        setAnalysisResult(result)
        setRecommendations(recs)
        setAnalysisStatus('completed')
        setViewModeState('heat')
        setProgress(null)
        setIsAnalysing(false)
      } catch (e) {
        setAnalysisStatus('failed')
        setError(e instanceof Error ? e.message : 'Simulated analysis failed. Please retry.')
        setProgress(null)
        setIsAnalysing(false)
      }
    }, stages.length * STAGE_INTERVAL_MS)
    timersRef.current.push(finishTimer)
  }, [clearTimers, updateProject, refreshProjects])

  const retryAnalysis = useCallback(async () => {
    if (!currentProjectId) return
    const project = persistence.getProjects().find((p) => p.id === currentProjectId)
    if (project) await runAnalysis(project)
  }, [currentProjectId, runAnalysis])

  const clearAnalysis = useCallback((project?: Project | null) => {
    clearTimers()
    const target = project ?? persistence.getProjects().find((p) => p.id === currentProjectId) ?? null
    if (target) {
      persistence.clearAnalysisResult(target.id)
      persistence.replaceRecommendationsForProject(target.id, [])
      void updateProject(target.id, { analysisStatus: target.modelId ? 'ready' : 'draft' })
      void refreshProjects()
    }
    setAnalysisResult(null)
    setAnalysisStatus('not_started')
    setProgress(null)
    setIsAnalysing(false)
    setError(null)
    setRecommendations([])
    setHighlightedSurfaceId(null)
    setViewModeState('normal')
  }, [clearTimers, currentProjectId, updateProject, refreshProjects])

  const updateRecommendationStatus = useCallback((id: string, status: Recommendation['status']) => {
    persistence.updateRecommendation(id, { status })
    setRecommendations((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)))
  }, [])

  return (
    <AnalysisContext.Provider value={{
      analysisResult,
      analysisStatus,
      isAnalysing,
      progress,
      error,
      recommendations,
      setRecommendations,
      highlightedSurfaceId,
      setHighlightedSurfaceId,
      viewMode,
      setViewMode,
      timeOfDay,
      setTimeOfDay,
      showAirflow,
      setShowAirflow,
      ventilationFloor,
      setVentilationFloor,
      loadProjectAnalysis,
      runAnalysis,
      retryAnalysis,
      clearAnalysis,
      updateRecommendationStatus,
    }}>
      {children}
    </AnalysisContext.Provider>
  )
}

export const useAnalysis = () => {
  const ctx = useContext(AnalysisContext)
  if (!ctx) throw new Error('useAnalysis must be used within AnalysisProvider')
  return ctx
}
