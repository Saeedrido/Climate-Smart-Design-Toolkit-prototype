import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import * as THREE from 'three'
import { useProject } from '@/contexts/ProjectContext'
import { useAnalysis } from '@/contexts/AnalysisContext'
import { useSettings } from '@/contexts/SettingsContext'
import { Card, Badge } from '@/components/common'
import { CardHeader, CardTitle, CardDescription, CardContent } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import {
  ChevronLeft,
  Sun,
  Thermometer,
  Wind,
  Snowflake,
  Play,
  Eye,
  RefreshCw,
  CheckCircle2,
  Circle,
  AlertTriangle,
  Loader2,
  Info,
  X,
  Clock,
  Camera,
} from 'lucide-react'
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts'
import BuildingViewer from '@/components/models/BuildingViewer'
import { ANALYSIS_STAGES, SIMULATION_LABEL } from '@/utils/constants'
import {
  THERMAL_STOPS,
  SUN_POSITIONS,
  buildSurfaceCatalog,
  deriveModelKind,
  temperatureToHex,
  type TimeOfDay,
  type ViewerMode,
} from '@/utils/building-model'
import { DAY_OF_YEAR_PRESETS, formatHour } from '@/utils/solar-geometry'

const MODES: { key: ViewerMode | 'cooling'; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'normal', label: 'Normal Architectural View', icon: Eye },
  { key: 'heat', label: 'Heat Analysis', icon: Thermometer },
  { key: 'solar', label: 'Solar Radiation', icon: Sun },
  { key: 'ventilation', label: 'Natural Ventilation', icon: Wind },
  { key: 'cooling', label: 'Cooling Energy', icon: Snowflake },
]

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const TIMES: TimeOfDay[] = ['morning', 'midday', 'afternoon', 'evening']

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1)
}

export default function ClimateAnalysis() {
  const { projects, activeProject, setActiveProject } = useProject()
  const {
    analysisResult,
    analysisStatus,
    isAnalysing,
    progress,
    error,
    loadProjectAnalysis,
    runAnalysis,
    retryAnalysis,
    clearAnalysis,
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
  } = useAnalysis()
  const { settings } = useSettings()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const analysisProject = activeProject ?? projects[0] ?? null
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [selectedSurfaceId, setSelectedSurfaceId] = useState<string | null>(null)
  const [selectedSurfaceName, setSelectedSurfaceName] = useState<string>('')
  const [selectedSurfaceAdvice, setSelectedSurfaceAdvice] = useState<string>('')
  const [selectedSurfacePosition, setSelectedSurfacePosition] = useState<{ x: number; y: number; z: number } | null>(null)

  // Load persisted analysis whenever the selected project changes
  useEffect(() => {
    loadProjectAnalysis(analysisProject)
    setSelectedSurfaceId(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysisProject?.id])

  const [coolingView, setCoolingView] = useState(false)
  // Sun time / season / what-if controls for the geometry-derived climate overlay.
  const [sunHour, setSunHour] = useState(12)
  const [dayOfYear, setDayOfYear] = useState(105)
  const [albedo, setAlbedo] = useState(0.35)
  const [overhang, setOverhang] = useState(0)

  // Apply highlight requests from Recommendations (query params + CustomEvent)
  useEffect(() => {
    const surface = searchParams.get('surface')
    const requestedMode = searchParams.get('mode') as ViewerMode | 'cooling' | null
    if (surface && analysisStatus === 'completed') {
      setHighlightedSurfaceId(surface)
      setSelectedSurfaceId(surface)
      if (requestedMode === 'cooling') {
        setCoolingView(true)
        setViewMode('normal')
      } else if (requestedMode) {
        setCoolingView(false)
        setViewMode(requestedMode)
      } else {
        setViewMode('heat')
        setCoolingView(false)
      }
    }
  }, [searchParams, analysisStatus, setHighlightedSurfaceId, setViewMode, setCoolingView])

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ surfaceId?: string; mode?: ViewerMode }>).detail
      if (!detail || analysisStatus !== 'completed') return
      if (detail.mode) setViewMode(detail.mode)
      const id = detail.surfaceId ?? null
      setHighlightedSurfaceId(id)
      setSelectedSurfaceId(id)
    }
    window.addEventListener('highlight-surface', handler)
    return () => window.removeEventListener('highlight-surface', handler)
  }, [analysisStatus, setHighlightedSurfaceId, setViewMode])

  const completed = analysisStatus === 'completed' && !!analysisResult
  const activeMode: ViewerMode = completed ? viewMode : 'normal'
  const viewerMode: ViewerMode = activeMode
  const climateMode = useMemo(
    () =>
      viewerMode === 'heat'
        ? 'heat'
        : viewerMode === 'solar'
          ? 'solar-live'
          : 'architectural',
    [viewerMode],
  )
  const heatResult = completed ? analysisResult?.heat : undefined
  const solarResult = completed ? analysisResult?.solar : undefined
  const ventilationResult = completed ? analysisResult?.ventilation : undefined
  const coolingResult = completed ? analysisResult?.cooling : undefined

  const floors = Math.max(1, Math.min(5, analysisProject?.buildingInfo?.floors ?? 2))
  const floorLabels = useMemo(
    () => buildSurfaceCatalog(floors).filter((s) => s.id.startsWith('balcony-f')).map((s) => s.name),
    [floors],
  )
  const attachedModel = (analysisProject as any)?.model ?? (analysisProject as any)?.currentModel ?? null
  const modelKind = useMemo(() => deriveModelKind(analysisProject), [analysisProject])

  const selectedSurface = selectedSurfaceId
    ? heatResult?.surfaces.find((s) => s.id === selectedSurfaceId) ?? null
    : null

  const tariff = settings.electricityTariff || 209.5
  const monthlyData = coolingResult?.monthlyDemand
    ? MONTHS.map((m, i) => ({
        month: m,
        current: coolingResult.monthlyDemand[i],
        improved: coolingResult.monthlyDemand[i] * 0.72,
      }))
    : MONTHS.map((m) => ({ month: m, current: 0, improved: 0 }))

  const handleConfirmRun = () => {
    setConfirmOpen(false)
    if (!analysisProject) return
    setActiveProject(analysisProject)
    setSelectedSurfaceId(null)
    setHighlightedSurfaceId(null)
    void runAnalysis(analysisProject)
  }

  const handleRunClick = () => {
    if (!analysisProject) {
      navigate('/new-project')
      return
    }
    if (!analysisProject.location?.city || !analysisProject.buildingInfo || !analysisProject.materials) {
      setSelectedSurfaceId(null)
      navigate(`/projects/${analysisProject.id}?tab=details`)
      return
    }
    if (!analysisProject.modelId) {
      navigate(`/building-upload?projectId=${analysisProject.id}`)
      return
    }
    setConfirmOpen(true)
  }

  const handleSelectProject = (id: string) => {
    const next = projects.find((p) => p.id === id) ?? null
    setActiveProject(next)
    setSelectedSurfaceId(null)
    setSearchParams({})
  }

  const statusConfig = {
    not_started: { label: 'Not Started', className: 'bg-neutral-100 text-neutral-700 border-neutral-200' },
    processing: { label: 'Analysis in Progress', className: 'bg-blue-50 text-blue-700 border-blue-200' },
    completed: { label: 'Analysis Completed', className: 'bg-green-50 text-green-700 border-green-200' },
    failed: { label: 'Analysis Failed', className: 'bg-red-50 text-red-700 border-red-200' },
  }[analysisStatus]

  const sunConfig = SUN_POSITIONS[timeOfDay]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => navigate('/projects')}
          className="flex items-center gap-2 text-sm font-medium text-navy-700 hover:text-navy-900"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Projects
        </button>
        <Badge className={`border ${statusConfig.className}`}>{statusConfig.label}</Badge>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-navy-900">Climate Analysis</h1>
        <p className="text-neutral-500">
          Interactive 3D building and simulated environmental performance — {analysisProject?.name ?? 'no project selected'}
        </p>
      </div>

      {/* Run analysis bar */}
      <Card padding="md">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex-1">
            <h2 className="text-sm font-semibold text-navy-900">Run Climate Analysis</h2>
            <p className="text-xs text-neutral-500 mb-3">
              {completed
                ? 'Simulated analysis complete. Switch modes below to explore heat, solar, ventilation and cooling results.'
                : analysisStatus === 'processing'
                  ? 'Simulating solar radiation, surface heat gain, ventilation and cooling demand...'
                  : 'Your building is ready for climate analysis. Run the simulation to unlock thermal, solar and airflow visualisations.'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs font-medium text-neutral-500">Project:</label>
              <select
                value={analysisProject?.id ?? ''}
                onChange={(e) => handleSelectProject(e.target.value)}
                disabled={isAnalysing}
                className="px-3 py-1.5 bg-neutral-50 border border-neutral-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-navy-900/50"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              {analysisProject && !analysisProject.modelId && (
                <span className="text-xs text-amber-700 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Attach a 3D model first
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              onClick={handleRunClick}
              disabled={isAnalysing}
              isLoading={isAnalysing}
              iconLeft={isAnalysing ? undefined : <Play className="w-4 h-4" />}
            >
              {isAnalysing ? 'Running Analysis...' : completed ? 'Re-run Climate Analysis' : 'Run Climate Analysis'}
            </Button>
            {completed && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  clearAnalysis(analysisProject)
                  setSelectedSurfaceId(null)
                  setSearchParams({})
                }}
                iconLeft={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Clear Results
              </Button>
            )}
            {analysisProject?.model && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('/story')}
                iconLeft={<Camera className="w-3.5 h-3.5" />}
              >
                Present Story Mode
              </Button>
            )}
          </div>
        </div>

        {/* Attractive staged progress UI */}
        {isAnalysing && (
          <div className="mt-5 rounded-lg border border-blue-100 bg-gradient-to-r from-blue-50 to-sky-50 p-4" data-testid="analysis-progress">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                {progress?.stage ?? 'Preparing building geometry'}
              </div>
              <span className="text-sm font-bold text-blue-700">{progress?.percent ?? 0}%</span>
            </div>
            <div className="w-full bg-white border border-blue-100 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-blue-600 to-cyan-500 h-2.5 rounded-full transition-all duration-300"
                style={{ width: `${progress?.percent ?? 0}%` }}
              />
            </div>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5">
              {ANALYSIS_STAGES.map((stage, i) => {
                const done = i < (progress?.stageIndex ?? 0)
                const current = i === (progress?.stageIndex ?? 0)
                return (
                  <div
                    key={stage}
                    className={`flex items-center gap-2 text-xs ${done ? 'text-green-700' : current ? 'text-blue-800 font-medium' : 'text-neutral-400'}`}
                  >
                    {done ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : current ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> : <Circle className="w-3.5 h-3.5 shrink-0" />}
                    <span>{stage}</span>
                  </div>
                )
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-blue-700">
              <span>{progress?.message ?? 'Starting simulated climate analysis...'}</span>
              <span className="flex items-center gap-1 font-medium">
                <Clock className="w-3.5 h-3.5" />
                {progress && progress.estimatedSecondsRemaining > 0
                  ? `Estimated ${progress.estimatedSecondsRemaining}s remaining`
                  : 'Finishing shortly'}
              </span>
            </div>
          </div>
        )}

        {/* Error / retry state */}
        {analysisStatus === 'failed' && error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2 text-sm text-red-800">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Analysis could not run</p>
                <p className="text-xs">{error}</p>
              </div>
            </div>
            <Button variant="danger" size="sm" onClick={() => void retryAnalysis()} iconLeft={<RefreshCw className="w-3.5 h-3.5" />}>
              Retry Analysis
            </Button>
          </div>
        )}

        {/* Completion banner */}
        {completed && analysisResult && (
          <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm text-green-800">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                <strong>Analysis complete.</strong> Thermal, solar and airflow visualisations are now active.
              </span>
            </div>
            <span className="text-[11px] text-green-700">
              {SIMULATION_LABEL} · {new Date(analysisResult.generatedAt).toLocaleString()}
            </span>
          </div>
        )}
      </Card>

      {/* Mode selector — locked until analysis completes */}
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          {MODES.map((m) => {
            const locked = m.key !== 'normal' && !completed
            const active = activeMode === m.key
            const Icon = m.icon
            return (
              <button
                key={m.key}
                type="button"
                disabled={locked}
                onClick={() => {
                  if (m.key === 'cooling') {
                    setCoolingView(true)
                    setViewMode('normal')
                  } else {
                    setCoolingView(false)
                    setViewMode(m.key)
                  }
                  if (m.key !== 'heat') setSelectedSurfaceId(null)
                }}
                title={locked ? 'Run Climate Analysis first to unlock this visualisation mode' : m.label}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                  locked
                    ? 'bg-neutral-100 border border-neutral-200 text-neutral-400 cursor-not-allowed'
                    : active
                      ? 'bg-navy-900 text-white shadow-sm'
                      : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                {m.label}
                {locked && <span className="text-[10px]">Locked</span>}
              </button>
            )
          })}
        </div>
        {!completed && (
          <p className="text-xs text-neutral-500 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5" />
            Analysis modes are locked until you run a climate analysis. The 3D building is shown in its normal architectural materials.
          </p>
        )}
      </div>

      {/* Sun time, season and what-if shading controls (geometry-derived overlay) */}
      {completed && (
        <Card padding="md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sun className="w-4 h-4" /> Sun &amp; climate controls
            </CardTitle>
            <CardDescription>
              Shade is computed from the real sun position on your uploaded building. Colours are
              simulated demonstration data, not a validated simulation.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div className="space-y-1">
                <label className="flex items-center justify-between text-[11px] font-medium text-neutral-600">
                  <span>Time of day</span>
                  <span className="text-[10px] text-neutral-400">{formatHour(sunHour)}</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="24"
                  step="0.5"
                  value={sunHour}
                  onChange={(e) => setSunHour(parseFloat(e.target.value))}
                  className="w-full h-2 bg-neutral-200 rounded-lg appearance-none cursor-pointer accent-navy-900"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-neutral-600">Season</label>
                <div className="flex gap-1">
                  {DAY_OF_YEAR_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setDayOfYear(p.dayOfYear)}
                      className={`px-2 py-1 rounded text-[10px] font-medium transition-colors ${
                        dayOfYear === p.dayOfYear
                          ? 'bg-navy-900 text-white'
                          : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="flex items-center justify-between text-[11px] font-medium text-neutral-600">
                  <span>Surface reflectivity (albedo)</span>
                  <span className="text-[10px] text-neutral-400">{Math.round(albedo * 100)}%</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={albedo}
                  onChange={(e) => setAlbedo(parseFloat(e.target.value))}
                  className="w-full h-2 bg-neutral-200 rounded-lg appearance-none cursor-pointer accent-navy-900"
                />
                <p className="text-[10px] text-neutral-500">
                  Higher reflectivity = cooler surfaces (cool roof / light walls).
                </p>
              </div>
              <div className="space-y-1">
                <label className="flex items-center justify-between text-[11px] font-medium text-neutral-600">
                  <span>Overhang / louver shade</span>
                  <span className="text-[10px] text-neutral-400">{Math.round(overhang * 100)}%</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={overhang}
                  onChange={(e) => setOverhang(parseFloat(e.target.value))}
                  className="w-full h-2 bg-neutral-200 rounded-lg appearance-none cursor-pointer accent-navy-900"
                />
                <p className="text-[10px] text-neutral-500">
                  Deeper shade on sun-facing walls.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main viewer + results */}
      <div className="flex flex-col xl:flex-row gap-6">
        <div className="flex-1 xl:w-3/4 min-w-0">
          <Card padding="none">
            <div className="px-5 py-3 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-navy-900">
                  {analysisProject?.name ?? '3D Building'} — {coolingView ? 'Cooling Overview' : activeMode === 'normal' ? 'Architectural View' : `${activeMode.charAt(0).toUpperCase()}${activeMode.slice(1)} Visualisation`}
                </h3>
                <p className="text-[11px] text-neutral-500">
                  {modelKind === 'residential'
                    ? 'Two-storey contemporary residence'
                    : modelKind === 'office'
                      ? 'Contemporary commercial office'
                      : 'Multi-storey modern apartment'}
                  {' · '}Rotate, zoom and pan to inspect
                </p>
              </div>
              <Badge variant="neutral">{SIMULATION_LABEL}</Badge>
            </div>

            <div className="h-[520px] w-full bg-[#eaf0f5]">
              <BuildingViewer
                mode={viewerMode}
                building={analysisProject?.buildingInfo}
                materials={analysisProject?.materials}
                openings={analysisProject?.openings}
                modelKind={modelKind}
                modelUrl={attachedModel?.url ?? null}
                modelFormat={attachedModel?.format ?? null}
                modelPending={!!attachedModel && !!attachedModel.processingStatus && !['Completed', 'Failed'].includes(attachedModel.processingStatus)}
                processingStage={attachedModel?.processingStage}
                processingProgress={attachedModel?.processingProgress}
                processingFileName={attachedModel?.name}
                fallbackModelUrl={attachedModel?.status === 'processed' ? attachedModel.originalUrl : null}
                fallbackModelFormat={attachedModel?.status === 'processed' ? attachedModel.originalFormat : null}
                analysisResult={completed ? analysisResult : null}
                timeOfDay={timeOfDay}
                selectedSurfaceId={selectedSurfaceId}
                highlightedSurfaceId={highlightedSurfaceId}
                selectedSurfacePosition={selectedSurfacePosition ? new THREE.Vector3(selectedSurfacePosition.x, selectedSurfacePosition.y, selectedSurfacePosition.z) : null}
                selectedSurfaceName={selectedSurfaceName}
                selectedSurfaceAdvice={selectedSurfaceAdvice}
                onSelectSurface={(id, name, position, advice) => {
                  setSelectedSurfaceId(id)
                  setSelectedSurfaceName(name ?? '')
                  setSelectedSurfaceAdvice(advice ?? '')
                  setSelectedSurfacePosition(position ? { x: position.x, y: position.y, z: position.z } : null)
                  setHighlightedSurfaceId(null)
                  if (completed && viewerMode === 'normal') setViewMode('heat')
                }}
                showAirflow={showAirflow}
                ventilationFloor={ventilationFloor}
                sunHour={sunHour}
                dayOfYear={dayOfYear}
                climateMode={climateMode}
                albedo={albedo}
                overhang={overhang}
              />
            </div>

            {/* Contextual overlays & legends below the canvas */}
            {completed && activeMode === 'heat' && (
              <div className="px-5 py-3 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-medium text-neutral-600">Surface Temperature</span>
                    <div
                      className="h-3 w-56 rounded-full border border-neutral-200"
                      style={{ background: `linear-gradient(to right, ${THERMAL_STOPS.map((s) => s.hex).join(', ')})` }}
                    />
                    <span className="text-[11px] text-neutral-500">24°C → 46°C</span>
                  </div>
                  <div className="grid grid-cols-7 gap-1 text-[9px]">
                    {THERMAL_STOPS.map((stop, i) => {
                      const temp = 24 + (stop.value * 22)
                      const good =
                        stop.value <= 0.35 ? 'Good' : stop.value === 0.5 ? 'Okay' : 'Bad'
                      const goodColor =
                        stop.value <= 0.35 ? 'text-emerald-600' : stop.value === 0.5 ? 'text-amber-600' : 'text-red-600'
                      return (
                        <div key={i} className="flex flex-col items-center gap-0.5">
                          <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: stop.hex }} />
                          <span className={`${goodColor} font-medium leading-none`}>{good}</span>
                          <span className="text-neutral-400 leading-none">{temp.toFixed(0)}°C</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
                <span className="text-[11px] text-neutral-500">Click any facade, roof or balcony to inspect its simulated temperature</span>
              </div>
            )}

            {completed && activeMode === 'solar' && (
              <div className="px-5 py-3 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-medium text-neutral-600">Solar Exposure</span>
                    <div
                      className="h-3 w-48 rounded-full border border-neutral-200"
                      style={{ background: 'linear-gradient(to right, #2c7bb6, #abd9e9, #ffffbf, #fdae61, #d7191c)' }}
                    />
                    <span className="text-[11px] text-neutral-500">Low → Intense</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1 text-[9px]">
                    {[
                      { label: 'Low', good: 'Good', color: 'text-emerald-600', hex: '#2c7bb6' },
                      { label: 'Low–Mod', good: 'Good', color: 'text-emerald-600', hex: '#abd9e9' },
                      { label: 'Moderate', good: 'Okay', color: 'text-amber-600', hex: '#ffffbf' },
                      { label: 'Strong', good: 'Bad', color: 'text-red-600', hex: '#fdae61' },
                      { label: 'Intense', good: 'Bad', color: 'text-red-600', hex: '#d7191c' },
                    ].map((s, i) => (
                      <div key={i} className="flex flex-col items-center gap-0.5">
                        <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.hex }} />
                        <span className={`${s.color} font-medium leading-none`}>{s.good}</span>
                        <span className="text-neutral-400 leading-none">{s.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {TIMES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTimeOfDay(t)}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium capitalize transition-colors ${
                        timeOfDay === t ? 'bg-navy-900 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Per-side recommendations — what to use on each side and why */}
            {completed && (activeMode === 'heat' || activeMode === 'solar') && heatResult && (
              <div className="px-5 py-3 border-t border-neutral-200">
                <h3 className="text-[10px] font-semibold text-navy-900 mb-2.5 uppercase tracking-tight">
                  Per-Side Advice — {activeMode === 'heat' ? 'Heat' : 'Solar'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  {['north', 'east', 'south', 'west', 'roof'].map((orientation) => {
                    const surface = heatResult.surfaces.find(
                      (s) => s.orientation === orientation && (orientation === 'roof' ? s.id === 'roof-main' : s.id.startsWith(`facade-${orientation}-f0`)),
                    )
                    const temp = surface?.temperature?.toFixed(0) ?? '—'
                    const exposure = surface?.exposureLevel ?? 'low'
                    const factor = surface?.contributingFactor ?? 'No simulated data for this side.'
                    const improvement = surface?.suggestedImprovement ?? 'Maintain current design.'

                    const exposureColor =
                      exposure === 'extreme' ? 'text-red-600' :
                      exposure === 'high' ? 'text-orange-600' :
                      exposure === 'moderate' ? 'text-amber-600' : 'text-emerald-600'

                    return (
                      <div
                        key={orientation}
                        className="rounded-lg border border-neutral-200 bg-white/60 p-2"
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[9px] font-semibold text-neutral-600 capitalize">{orientation}</span>
                          <span className={`text-[9px] font-medium ${exposureColor}`}>{exposure}</span>
                        </div>
                        <div className="w-2 h-2 rounded-full shrink-0 mb-1.5" style={{ backgroundColor: surface ? temperatureToHex(surface.temperature) : '#e5e7eb' }} />
                        <div className="text-[9px] text-neutral-500 mb-1.5">
                          {activeMode === 'heat' ? `${temp}°C` : `Surface: ${capitalize(orientation)}`}
                        </div>
                        <div className="text-[8px] text-neutral-700 leading-tight mb-1.5">
                          <strong className="text-navy-900">Use:</strong> {improvement}
                        </div>
                        <div className="text-[8px] text-neutral-500 italic leading-tight">
                          <strong className="text-navy-900">Why:</strong> {factor}
                        </div>
                      </div>
                    )
                  })}
                </div>
                <p className="mt-2 text-[9px] text-neutral-500">
                  Colours and values are simulated demonstration data — use them as a design guide, not a validated measurement.
                </p>
              </div>
            )}

            {completed && activeMode === 'ventilation' && (
              <div className="px-5 py-3 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-[11px] font-medium text-neutral-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showAirflow}
                      onChange={(e) => setShowAirflow(e.target.checked)}
                      className="rounded border-neutral-300"
                    />
                    Show airflow
                  </label>
                  <label className="flex items-center gap-1.5 text-[11px] font-medium text-neutral-600">
                    Floor:
                    <select
                      value={String(ventilationFloor)}
                      onChange={(e) => setVentilationFloor(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                      className="px-2 py-1 bg-neutral-50 border border-neutral-200 rounded text-[11px]"
                    >
                      <option value="all">All floors</option>
                      {floorLabels.map((label, i) => (
                        <option key={i} value={i}>{label}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-neutral-600">
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" /> Air inlet</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-cyan-500 inline-block" /> Air outlet</span>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Results / inspection panel */}
        <div className="xl:w-1/4 flex flex-col gap-4 min-w-0">
          {!completed && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Info className="w-4 h-4" /> Ready for Analysis
                </CardTitle>
                <CardDescription>Normal architectural materials shown</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-neutral-700 mb-3">
                  Your building is ready for climate analysis. No thermal heat map, solar overlay or airflow is displayed yet.
                </p>
                <Button variant="primary" size="sm" className="w-full" onClick={handleRunClick} disabled={isAnalysing}>
                  <Play className="w-4 h-4 mr-2" /> Run Climate Analysis
                </Button>
                <p className="mt-3 text-[10px] text-neutral-500">{SIMULATION_LABEL}</p>
              </CardContent>
            </Card>
          )}

          {/* Surface inspection */}
          {completed && !coolingView && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Info className="w-4 h-4" /> Surface Inspection
                </CardTitle>
                <CardDescription>Click a surface on the 3D model.</CardDescription>
              </CardHeader>
              <CardContent>
                {selectedSurface ? (
                  <div className="space-y-3" data-testid="surface-inspection">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-semibold text-neutral-500 uppercase">Surface</p>
                        <p className="text-sm font-semibold text-navy-900">{selectedSurface.name}</p>
                      </div>
                      <div
                        className="w-7 h-7 rounded-md border border-black/10 shrink-0"
                        style={{ backgroundColor: temperatureToHex(selectedSurface.temperature) }}
                        title="Surface thermal colour"
                      />
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold text-neutral-500 uppercase">Simulated Temperature</p>
                      <p className={`text-xl font-bold ${
                        selectedSurface.exposureLevel === 'extreme' ? 'text-red-600'
                          : selectedSurface.exposureLevel === 'high' ? 'text-orange-600'
                            : selectedSurface.exposureLevel === 'moderate' ? 'text-amber-600' : 'text-emerald-600'
                      }`}>
                        {selectedSurface.temperature.toFixed(1)}°C
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold text-neutral-500 uppercase mb-1">Exposure Level</p>
                      <Badge
                        variant={
                          selectedSurface.exposureLevel === 'extreme' || selectedSurface.exposureLevel === 'high'
                            ? 'danger'
                            : selectedSurface.exposureLevel === 'moderate'
                              ? 'warning'
                              : 'info'
                        }
                      >
                        {selectedSurface.exposureLevel}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold text-neutral-500 uppercase">Cause / Observation</p>
                      <p className="text-xs text-neutral-700">{selectedSurface.contributingFactor}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold text-neutral-500 uppercase">Recommended Improvement</p>
                      <p className="text-xs text-neutral-700">{selectedSurface.suggestedImprovement}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full"
                      onClick={() => {
                        setSelectedSurfaceId(null)
                        setHighlightedSurfaceId(null)
                      }}
                    >
                      Reset selection
                    </Button>
                    <p className="text-[10px] text-neutral-500">{SIMULATION_LABEL}</p>
                  </div>
                ) : (
                  <p className="text-xs text-neutral-500 py-2">
                    Click any wall, roof, entrance or balcony on the 3D building to view its simulated temperature, exposure level and recommended improvement.
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Heat analysis summary */}
          {completed && activeMode === 'heat' && heatResult && (
            <Card>
              <div className="p-4">
                <h3 className="text-sm font-semibold text-navy-900 mb-3">Heat Summary</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between"><span className="text-neutral-500">Min Temperature</span><span className="font-medium">{heatResult.minTemperature.toFixed(1)}°C</span></div>
                  <div className="flex justify-between"><span className="text-neutral-500">Max Temperature</span><span className="font-medium text-red-600">{heatResult.maxTemperature.toFixed(1)}°C</span></div>
                  <div className="flex justify-between"><span className="text-neutral-500">Average Surface Temp</span><span className="font-medium">{heatResult.averageTemperature.toFixed(1)}°C</span></div>
                </div>
                <p className="mt-3 text-[10px] text-neutral-500">{SIMULATION_LABEL}. Distinct values per orientation and floor.</p>
              </div>
            </Card>
          )}

          {/* Solar radiation panel */}
          {completed && activeMode === 'solar' && solarResult && (
            <Card>
              <div className="p-4 space-y-3">
                <h3 className="text-sm font-semibold text-navy-900">Solar Radiation</h3>
                <div>
                  <p className="text-[10px] font-semibold text-neutral-500 uppercase mb-1.5">Time of Day</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {TIMES.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTimeOfDay(t)}
                        className={`py-1.5 rounded text-xs font-medium capitalize transition-colors ${
                          timeOfDay === t ? 'bg-navy-900 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between"><span className="text-neutral-500">Sun Direction</span><span className="font-medium text-navy-900">{sunConfig.label}</span></div>
                  <div className="flex justify-between"><span className="text-neutral-500">Daily Exposure</span><span className="font-medium">{solarResult.dailyExposure.toFixed(1)} kWh/m²</span></div>
                  <div className="flex justify-between"><span className="text-neutral-500">Shadow Length</span><span className="font-medium">{solarResult.shadowLength.toFixed(1)} m</span></div>
                </div>
                <div className="border-t border-neutral-200 pt-2.5">
                  <p className="text-[10px] font-semibold text-neutral-500 uppercase mb-2">Simulated Exposure Index by Facade ({timeOfDay})</p>
                  <div className="space-y-1.5">
                    {(['east', 'south', 'west', 'north', 'roof'] as const).map((o) => {
                      const entry = analysisResult?.surfaceSolar?.[`facade-${o}-f0`]
                      const val = o === 'roof'
                        ? analysisResult?.surfaceSolar?.['roof-main']?.[timeOfDay] ?? 0
                        : entry?.[timeOfDay] ?? 0
                      return (
                        <div key={o} className="flex items-center gap-2 text-[11px]">
                          <span className="w-12 capitalize text-neutral-600">{o}</span>
                          <div className="flex-1 h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                            <div className="h-full rounded-full bg-gradient-to-r from-sky-500 to-red-500" style={{ width: `${Math.min(100, val * 100)}%` }} />
                          </div>
                          <span className="w-8 text-right font-medium text-navy-900">{(val * 10).toFixed(1)}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
                <p className="text-[10px] text-neutral-500">Shadows and sun direction change with time. {SIMULATION_LABEL}</p>
              </div>
            </Card>
          )}

          {/* Ventilation findings */}
          {completed && activeMode === 'ventilation' && ventilationResult && (
            <Card>
              <CardHeader>
                <CardTitle>Natural Ventilation</CardTitle>
                <CardDescription>Animated airflow and room findings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-xs">
                  <span className="text-neutral-500">Avg Airflow Speed</span>
                  <span className="font-medium text-navy-900">{ventilationResult.averageAirflowSpeed.toFixed(1)} m/s</span>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-neutral-500 uppercase mb-2">Room Findings</p>
                  <div className="space-y-2">
                    {(analysisResult?.roomFindings ?? []).map((finding, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setVentilationFloor(finding.floor)
                          setHighlightedSurfaceId(finding.affectedSurfaceId)
                          setSelectedSurfaceId(finding.affectedSurfaceId)
                          setShowAirflow(true)
                        }}
                        className={`w-full text-left p-2.5 rounded-lg border text-xs transition-colors ${
                          finding.status === 'good'
                            ? 'border-green-200 bg-green-50/60 hover:bg-green-50'
                            : 'border-amber-200 bg-amber-50/60 hover:bg-amber-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-semibold text-navy-900">{finding.room}</span>
                          <Badge variant={finding.status === 'good' ? 'success' : 'warning'}>
                            {finding.status === 'good' ? 'Good' : 'Limited'}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-neutral-700">{finding.observation}</p>
                        <p className="text-[10px] text-neutral-500 mt-1">{finding.recommendation}</p>
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-[10px] text-neutral-500">{SIMULATION_LABEL}</p>
              </CardContent>
            </Card>
          )}

          {/* Cooling energy panel */}
          {completed && coolingView && coolingResult && (
            <Card>
              <div className="p-4 space-y-3">
                <h3 className="text-sm font-semibold text-navy-900">Cooling Energy</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between"><span className="text-neutral-500">Annual Demand</span><span className="font-medium">{coolingResult.annualDemand.toFixed(0)} kWh</span></div>
                  <div className="flex justify-between"><span className="text-neutral-500">Estimated Cost</span><span className="font-medium">₦{coolingResult.estimatedCost.toLocaleString()}</span></div>
                  <div className="flex justify-between"><span className="text-neutral-500">Comfort Score</span><span className="font-medium">{coolingResult.comfortScore.toFixed(0)} / 100</span></div>
                  <div className="flex justify-between"><span className="text-neutral-500">Electricity Tariff</span><span className="font-medium">₦{tariff}/kWh</span></div>
                </div>
                <div className="h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="current" fill="#f03b20" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="improved" fill="#22c1d6" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-[10px] text-neutral-500">Red = current • Cyan = improved design. {SIMULATION_LABEL}</p>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Analysis confirmation dialog */}
      {confirmOpen && analysisProject && (
        <div className="fixed inset-0 z-50 bg-navy-950/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-navy-900">
                <Play className="w-5 h-5 text-blue-600" />
                <h2 className="text-lg font-bold">Run Climate Analysis?</h2>
              </div>
              <button type="button" onClick={() => setConfirmOpen(false)} className="text-neutral-400 hover:text-neutral-600" aria-label="Close dialog">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="mt-3 text-sm text-neutral-600">
              This will run a simulated climate analysis for <strong>{analysisProject.name}</strong> in {analysisProject.location.city},
              using the attached 3D building model and project details. The building will transform into a thermal heat map when complete.
            </p>
            <div className="mt-3 rounded-lg bg-neutral-50 border border-neutral-200 p-3 text-xs text-neutral-600 space-y-1">
              <p><strong>Floors:</strong> {analysisProject.buildingInfo?.floors} · <strong>Area:</strong> {analysisProject.buildingInfo?.floorArea} m²</p>
              <p><strong>Roof:</strong> {analysisProject.materials?.roofFinish} · <strong>Glazing:</strong> {analysisProject.materials?.windowGlass}</p>
              <p className="text-[10px] text-neutral-500 pt-1">{SIMULATION_LABEL} — not a validated physics simulation.</p>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleConfirmRun}>Start Analysis</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
