// Analysis context — manages analysis state and results
import { createContext, useContext, useState, useCallback } from 'react'
import type { Project, AnalysisResult, AnalysisProgress } from '@/types'
import { MockAnalysisService } from '@/services/mock-analysis.service'

interface AnalysisContextType {
  analysisResult: AnalysisResult | null
  isAnalysing: boolean
  progress: AnalysisProgress | null
  runAnalysis: (project: Project, onProgress?: (p: AnalysisProgress) => void) => void
  clearAnalysis: () => void
}

const AnalysisContext = createContext<AnalysisContextType | undefined>(undefined)

export function AnalysisProvider({ children }: { children: React.ReactNode }) {
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [isAnalysing, setIsAnalysing] = useState(false)
  const [progress, setProgress] = useState<AnalysisProgress | null>(null)

  const runAnalysis = useCallback((project: Project, onProgress?: (p: AnalysisProgress) => void) => {
    setIsAnalysing(true)
    setProgress(null)
    const service = new MockAnalysisService(project.id)
    const result = service.runAnalysis(project, (p: AnalysisProgress) => {
      setProgress(p)
      onProgress?.(p)
    })
    setAnalysisResult(result)
    setIsAnalysing(false)
  }, [])

  const clearAnalysis = useCallback(() => {
    setAnalysisResult(null)
    setProgress(null)
    setIsAnalysing(false)
  }, [])

  return (
    <AnalysisContext.Provider value={{
      analysisResult,
      isAnalysing,
      progress,
      runAnalysis,
      clearAnalysis,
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
