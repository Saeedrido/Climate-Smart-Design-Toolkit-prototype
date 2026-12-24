import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useProject } from '@/contexts/ProjectContext'
import { useAnalysis } from '@/contexts/AnalysisContext'
import type { Recommendation } from '@/types'
import { Card, Badge } from '@/components/common'
import { Button } from '@/components/common/Button'
import {
  ChevronLeft,
  EyeOff,
  CheckCircle2,
  XCircle,
  Play,
  Eye,
  Building2,
} from 'lucide-react'

const SEVERITIES = ['All', 'low', 'medium', 'high', 'critical'] as const
const CATEGORIES = ['All', 'solar', 'heat', 'ventilation', 'materials', 'orientation', 'shading'] as const
const STATUSES = ['All', 'pending', 'reviewed', 'resolved', 'dismissed'] as const

const SIM_LABEL = 'Simulated — Demonstration Data'

const MODE_LABELS: Record<string, string> = {
  heat: 'Heat Analysis',
  solar: 'Solar Radiation',
  ventilation: 'Natural Ventilation',
  normal: 'Normal Architectural View',
  cooling: 'Cooling Energy',
}

const sevVariant: Record<string, 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'> = {
  low: 'default',
  medium: 'warning',
  high: 'danger',
  critical: 'danger',
}

function FilterChip({ label, options, value, onChange }: { label: string; options: readonly string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] font-semibold text-neutral-400 uppercase">{label}</span>
      <div className="flex gap-1">
        {options.map((o) => {
          const active = value === o
          return (
            <button
              key={o}
              onClick={() => onChange(o)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                active ? 'bg-navy-900 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              {o}
            </button>
          )
        })}
      </div>
    </div>
  )
}

type RecommendationCardProps = {
  rec: Recommendation
  expanded: boolean
  onToggle: () => void
  onInspect: (rec: Recommendation) => void
  updateRecommendationStatus: (id: string, status: Recommendation['status']) => void
}

function RecommendationCard({
  rec,
  expanded,
  onToggle,
  onInspect,
  updateRecommendationStatus,
}: RecommendationCardProps) {
  const handleInspect = () => onInspect(rec)

  return (
    <Card
      className="cursor-pointer group hover:border-navy-900/30 transition-colors"
      onClick={onToggle}
      onKeyDown={(e: React.KeyboardEvent) => e.key === 'Enter' && onToggle()}
    >
      <div className="p-4">
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-sm font-semibold text-navy-900 group-hover:text-navy-700">{rec.title}</h3>
          <Badge variant={sevVariant[rec.severity]} className="text-[10px]">
            {rec.severity}
          </Badge>
        </div>
        <div className="flex items-center gap-2 mb-3">
          <Badge variant="neutral" className="text-[10px]">{rec.category}</Badge>
          <Badge variant="neutral" className="text-[10px]">Priority #{rec.priority}</Badge>
          <Badge
            variant={rec.status === 'resolved' ? 'success' : rec.status === 'dismissed' ? 'neutral' : 'info'}
            className="text-[10px]"
          >
            {rec.status}
          </Badge>
        </div>
        <p className="text-sm text-neutral-600 line-clamp-2">{rec.problem}</p>
        <div className="mt-3 flex items-center justify-between">
          <button
            onClick={(e) => { e.stopPropagation(); handleInspect() }}
            className="flex items-center gap-1 text-xs text-neutral-500 hover:text-navy-900"
            title="Open 3D viewer in the relevant analysis mode and highlight this surface"
          >
            <Eye className="w-3 h-3" />
            <span>Inspect {rec.affectedComponent} in 3D viewer</span>
            {rec.analysisMode && <Badge variant="neutral" className="text-[9px] ml-1">{MODE_LABELS[rec.analysisMode]}</Badge>}
          </button>
        </div>
      </div>
      {expanded && (
        <div className="border-t border-neutral-100 bg-neutral-50/50 p-4">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold text-neutral-500 uppercase mb-1">Analysis Evidence</p>
              <p className="text-sm text-neutral-700">{rec.analysisEvidence}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-neutral-500 uppercase mb-1">Suggested Solution</p>
              <p className="text-sm text-neutral-700">{rec.suggestedSolution}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-neutral-500 uppercase mb-1">Expected Benefit</p>
              <p className="text-sm text-neutral-700">{rec.expectedBenefit}</p>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => { e.stopPropagation(); updateRecommendationStatus(rec.id, 'reviewed') }}
              iconLeft={<CheckCircle2 className="w-3 h-3 mr-1" />}
            >
              Reviewed
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => { e.stopPropagation(); updateRecommendationStatus(rec.id, 'resolved') }}
            >
              Resolved
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={(e) => { e.stopPropagation(); updateRecommendationStatus(rec.id, 'dismissed') }}
              iconLeft={<XCircle className="w-3 h-3 mr-1" />}
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}

export default function Recommendations() {
  const { activeProject } = useProject()
  const {
    analysisResult,
    analysisStatus,
    isAnalysing,
    progress,
    recommendations,
    updateRecommendationStatus,
    setHighlightedSurfaceId,
    highlightedSurfaceId,
    loadProjectAnalysis,
    runAnalysis,
  } = useAnalysis()
  const navigate = useNavigate()
  const [sevFilter, setSevFilter] = useState('All')
  const [catFilter, setCatFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [expanded, setExpanded] = useState<string | null>(null)

  // Load persisted analysis & recommendations for the active project
  useEffect(() => {
    loadProjectAnalysis(activeProject)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProject?.id])

  const filtered = recommendations.filter((r) => {
    if (activeProject && r.projectId !== activeProject.id) return false
    return (
      (sevFilter === 'All' || r.severity === sevFilter) &&
      (catFilter === 'All' || r.category === catFilter) &&
      (statusFilter === 'All' || r.status === statusFilter)
    )
  })

  // Building performance summary from analysis result
  const coolingResult = analysisResult?.cooling

  const criticalCount = recommendations.filter(
    (r) => (r.severity === 'high' || r.severity === 'critical') && r.status !== 'resolved' && r.status !== 'dismissed'
  ).length

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <button
          onClick={() => navigate('/projects')}
          className="flex items-center gap-2 text-sm font-medium text-navy-700 hover:text-navy-900"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Projects
        </button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Design Recommendations</h1>
          <p className="text-neutral-500">
            Contextual recommendations linked to simulated surface problems and room ventilation findings.
          </p>
        </div>
        <Button
          variant="primary"
          iconLeft={<Play className="w-4 h-4" />}
          isLoading={isAnalysing}
          disabled={!activeProject || isAnalysing}
          onClick={async () => {
            if (!activeProject) return
            setExpanded(null)
            await runAnalysis(activeProject)
            navigate('/climate-analysis')
          }}
        >
          {isAnalysing ? 'Running Analysis...' : analysisStatus === 'completed' ? 'Re-run Analysis & Generate' : 'Run Analysis & Generate'}
        </Button>
      </div>

      {isAnalysing && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800" data-testid="analysis-progress">
          <p className="font-semibold">{progress?.stage ?? 'Preparing building geometry'} — {progress?.percent ?? 0}%</p>
          <div className="mt-2 h-2 bg-white rounded-full overflow-hidden">
            <div className="h-full bg-blue-600 transition-all" style={{ width: `${progress?.percent ?? 0}%` }} />
          </div>
          <p className="mt-2 text-xs">{progress?.message}</p>
        </div>
      )}

      {!isAnalysing && analysisStatus !== 'completed' && activeProject && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 flex flex-wrap items-center justify-between gap-3">
          <span>No simulated analysis has been run for this project yet. Run analysis to generate contextual recommendations.</span>
          <Button variant="outline" size="sm" onClick={async () => {
            setExpanded(null)
            await runAnalysis(activeProject)
            navigate('/climate-analysis')
          }}>
            Run Climate Analysis
          </Button>
        </div>
      )}

      {!activeProject && (
        <div className="text-center py-12">
          <Building2 className="w-10 h-10 text-neutral-400 mx-auto mb-3" />
          <h3 className="text-sm font-medium text-navy-900">Select a project first</h3>
          <p className="text-xs text-neutral-500">Open a project from the Projects page to view its recommendations.</p>
        </div>
      )}

      {activeProject && (
        <>
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <FilterChip label="Severity" options={SEVERITIES} value={sevFilter} onChange={setSevFilter} />
            <FilterChip label="Category" options={CATEGORIES} value={catFilter} onChange={setCatFilter} />
            <FilterChip label="Status" options={STATUSES} value={statusFilter} onChange={setStatusFilter} />
          </div>

          <div className="space-y-3">
            {filtered.length > 0 ? (
              filtered.map((rec) => (
                <RecommendationCard
                  key={rec.id}
                  rec={rec}
                  expanded={expanded === rec.id}
                  onToggle={() => setExpanded(expanded === rec.id ? null : rec.id)}
                  onInspect={(rec) => {
                    setHighlightedSurfaceId(rec.affectedSurfaceId ?? null)
                    const params = new URLSearchParams()
                    if (rec.affectedSurfaceId) params.set('surface', rec.affectedSurfaceId)
                    if (rec.analysisMode) params.set('mode', rec.analysisMode)
                    const query = params.toString()
                    window.dispatchEvent(
                      new CustomEvent('highlight-surface', {
                        detail: { surfaceId: rec.affectedSurfaceId, mode: rec.analysisMode },
                      })
                    )
                    navigate(`/climate-analysis${query ? `?${query}` : ''}`)
                  }}
                  updateRecommendationStatus={updateRecommendationStatus}
                />
              ))
            ) : (
              <div className="text-center py-12">
                <EyeOff className="w-10 h-10 text-neutral-400 mx-auto mb-3" />
                <h3 className="text-sm font-medium text-navy-900">No recommendations match your filters</h3>
                <p className="text-xs text-neutral-500">
                  Run the climate analysis to generate contextual recommendations.
                </p>
              </div>
            )}
          </div>

          <div className="bg-neutral-50 border border-neutral-200 rounded-lg p-6">
            <h3 className="text-sm font-semibold text-navy-900 mb-3">Building Performance Summary</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white p-4 rounded border border-neutral-200">
                <p className="text-xs font-semibold text-neutral-500 uppercase">Overall Rating</p>
                <p className="text-lg font-bold text-navy-900">{coolingResult ? 'B+' : '—'}</p>
                <p className="text-xs text-neutral-500 mt-1">Simulated performance</p>
              </div>
              <div className="bg-white p-4 rounded border border-neutral-200">
                <p className="text-xs font-semibold text-neutral-500 uppercase">Critical Issues</p>
                <p className="text-lg font-bold text-navy-900">{criticalCount}</p>
                <p className="text-xs text-neutral-500 mt-1">Require attention</p>
              </div>
              <div className="bg-white p-4 rounded border border-neutral-200">
                <p className="text-xs font-semibold text-neutral-500 uppercase">Estimated Savings</p>
                <p className="text-lg font-bold text-green-600">
                  {coolingResult ? `${((coolingResult.improvedDesign.savings / coolingResult.annualDemand) * 100).toFixed(0)}%` : '—'}
                </p>
                <p className="text-xs text-neutral-500 mt-1">With improvements</p>
              </div>
            </div>
            <p className="mt-4 text-xs text-neutral-500">
              {SIM_LABEL}. Recommendations are derived from simulated analysis results for{' '}
              {activeProject.location.city}, {activeProject.location.state}.
            </p>
          </div>
        </>
      )}

      {highlightedSurfaceId && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50">
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-2 shadow-lg">
            <p className="text-xs font-semibold text-amber-800 flex items-center gap-2">
              <Building2 className="w-3 h-3" />
              Highlighting surface: {highlightedSurfaceId}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
