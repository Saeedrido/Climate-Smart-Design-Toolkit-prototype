// Analysis context — manages analysis state and results
import { createContext, useContext, useState, useCallback } from 'react'
import type { Project, AnalysisResult, AnalysisProgress, Recommendation } from '@/types'
import { MockAnalysisService } from '@/services/mock-analysis.service'
import { persistence } from '@/services/persistence.service'

interface AnalysisContextType {
  analysisResult: AnalysisResult | null
  isAnalysing: boolean
  progress: AnalysisProgress | null
  recommendations: Recommendation[]
  setRecommendations: (recs: Recommendation[]) => void
  highlightedSurfaceId: string | null
  runAnalysis: (project: Project, onProgress?: (p: AnalysisProgress) => void) => void
  clearAnalysis: () => void
  updateRecommendationStatus: (id: string, status: Recommendation['status']) => void
  setHighlightedSurfaceId: (id: string | null) => void
}

const AnalysisContext = createContext<AnalysisContextType | undefined>(undefined)

export function AnalysisProvider({ children }: { children: React.ReactNode }) {
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [isAnalysing, setIsAnalysing] = useState(false)
  const [progress, setProgress] = useState<AnalysisProgress | null>(null)
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [highlightedSurfaceId, setHighlightedSurfaceId] = useState<string | null>(null)
  const runAnalysis = useCallback((project: Project, onProgress?: (p: AnalysisProgress) => void) => {
    setIsAnalysing(true)
    setProgress(null)
    const service = new MockAnalysisService(project.id)
    const result = service.runAnalysis(project, (p: AnalysisProgress) => {
      setProgress(p)
      onProgress?.(p)
    })

    // Generate contextual recommendations from the simulated result
    const recs = service.generateRecommendations(project, result)

    // Persist recommendations
    recs.forEach((r) => persistence.addRecommendation(r))

    setAnalysisResult(result)
    setRecommendations(recs)
    setIsAnalysing(false)
  }, [])

  const clearAnalysis = useCallback(() => {
    setAnalysisResult(null)
    setProgress(null)
    setRecommendations([])
    setHighlightedSurfaceId(null)
    setIsAnalysing(false)
  }, [])

  const updateRecommendationStatus = useCallback((id: string, status: Recommendation['status']) => {
    persistence.updateRecommendation(id, { status })
    setRecommendations((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)))
  }, [])

  return (
    <AnalysisContext.Provider value={{
      analysisResult,
      isAnalysing,
      progress,
      recommendations,
      setRecommendations,
      runAnalysis,
      clearAnalysis,
      updateRecommendationStatus,
      highlightedSurfaceId,
      setHighlightedSurfaceId,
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
