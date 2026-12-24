import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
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
  User,
  RefreshCw,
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

const MODES: { key: 'overall' | 'heat' | 'solar' | 'ventilation' | 'cooling'; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'overall', label: 'Overall View', icon: Eye },
  { key: 'heat', label: 'Heat Analysis', icon: Thermometer },
  { key: 'solar', label: 'Solar Radiation', icon: Sun },
  { key: 'ventilation', label: 'Natural Ventilation', icon: Wind },
  { key: 'cooling', label: 'Cooling Energy', icon: Snowflake },
]

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const SIM_LABEL = 'Simulated — Demonstration Data'

// Sun position for each time of day (azimuth, altitude)
const SUN_POSITIONS: Record<string, { azimuth: number; altitude: number }> = {
  morning: { azimuth: 90, altitude: 40 },
  afternoon: { azimuth: 180, altitude: 65 },
  evening: { azimuth: 270, altitude: 15 },
}

// Deterministic surface data for the demo building
const SURFACE_DATA: Record<string, { temperature: number; exposure: string; factor: string; improvement: string }> = {
  'wall-west-f0': {
    temperature: 42.8,
    exposure: 'extreme',
    factor: 'Intense afternoon solar radiation on unshaded west facade',
    improvement: 'Install external vertical shading fins or adjustable louvers',
  },
  'wall-west-f1': {
    temperature: 43.5,
    exposure: 'extreme',
    factor: 'Upper west wall receives direct afternoon sun all year',
    improvement: 'Add deep roof overhang or external shading to upper floor',
  },
  'wall-east-f0': {
    temperature: 34.2,
    exposure: 'high',
    factor: 'Morning sun exposure heats the east facade early',
    improvement: 'Vertical shading fins on east-facing windows',
  },
  'wall-east-f1': {
    temperature: 35.0,
    exposure: 'high',
    factor: 'Upper east wall morning solar gain',
    improvement: 'External shading or reflective finish',
  },
  'wall-south-f0': {
    temperature: 30.1,
    exposure: 'moderate',
    factor: 'Moderate midday solar exposure on south facade',
    improvement: 'Light-coloured wall finish to reflect solar gain',
  },
  'wall-south-f1': {
    temperature: 30.8,
    exposure: 'moderate',
    factor: 'Midday sun on upper south wall',
    improvement: 'Consider overhang shading for upper floor',
  },
  'wall-north-f0': {
    temperature: 21.5,
    exposure: 'low',
    factor: 'Shaded from direct sun; indirect daylight only',
    improvement: 'Maintain existing shading; light finish',
  },
  'wall-north-f1': {
    temperature: 22.0,
    exposure: 'low',
    factor: 'North wall receives minimal direct solar radiation',
    improvement: 'No intervention needed',
  },
  'roof-surface': {
    temperature: 41.5,
    exposure: 'extreme',
    factor: 'All-day direct solar exposure on roof surface',
    improvement: 'High-reflectance roof finish + roof insulation + ventilated assembly',
  },
  'ground-slab': {
    temperature: 26.0,
    exposure: 'low',
    factor: 'Ground-coupled slab remains relatively cool',
    improvement: 'No intervention needed',
  },
}

export default function ClimateAnalysis() {
  const { projects, activeProject, setActiveProject } = useProject()
  const { analysisResult, isAnalysing, progress, runAnalysis, clearAnalysis, highlightedSurfaceId } = useAnalysis()
  const { settings } = useSettings()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'overall' | 'heat' | 'solar' | 'ventilation' | 'cooling'>('overall')
  const [timeOfDay, setTimeOfDay] = useState<'morning' | 'afternoon' | 'evening'>('afternoon')
  const [selectedSurfaceId, setSelectedSurfaceId] = useState<string | null>(null)

  const analysisProject = activeProject ?? projects[0] ?? null
  const sun = SUN_POSITIONS[timeOfDay]

  const handleRunAnalysis = () => {
    if (!analysisProject) {
      alert('Create a project first before running climate analysis.')
      navigate('/new-project')
      return
    }
    if (window.confirm(`Run simulated climate analysis for "${analysisProject.name}"?`)) {
      setActiveProject(analysisProject)
      runAnalysis(analysisProject)
    }
  }

  const surfaceNameMap: Record<string, string> = {
    'wall-west-f0': 'West-Facing Wall (Ground Floor)',
    'wall-west-f1': 'West-Facing Wall (First Floor)',
    'wall-east-f0': 'East-Facing Wall (Ground Floor)',
    'wall-east-f1': 'East-Facing Wall (First Floor)',
    'wall-south-f0': 'South-Facing Wall (Ground Floor)',
    'wall-south-f1': 'South-Facing Wall (First Floor)',
    'wall-north-f0': 'North-Facing Wall (Ground Floor)',
    'wall-north-f1': 'North-Facing Wall (First Floor)',
    'roof-surface': 'Exposed Roof Surface',
    'ground-slab': 'Ground Slab',
  }

  const selectedName = selectedSurfaceId ? surfaceNameMap[selectedSurfaceId] : null

  // Use analysis result when available, fall back to illustrative defaults
  const heatResult = analysisResult?.heat
  const solarResult = analysisResult?.solar
  const ventilationResult = analysisResult?.ventilation
  const coolingResult = analysisResult?.cooling

  const matchedSurface = heatResult?.surfaces.find((s) => s.id === selectedSurfaceId)
  const selectedData = selectedSurfaceId
    ? matchedSurface
      ? {
          temperature: matchedSurface.temperature,
          exposure: matchedSurface.exposureLevel,
          factor: matchedSurface.contributingFactor,
          improvement: matchedSurface.suggestedImprovement,
        }
      : SURFACE_DATA[selectedSurfaceId] ?? null
    : null

  const tariff = settings.electricityTariff || 209.5

  const monthlyData = coolingResult?.monthlyDemand
    ? MONTHS.map((m, i) => ({ month: m, current: coolingResult.monthlyDemand[i], improved: coolingResult.monthlyDemand[i] * 0.72 }))
    : MONTHS.map((m) => ({ month: m, current: 0, improved: 0 }))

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

      <h1 className="text-2xl font-bold text-navy-900">Climate Analysis</h1>
      <p className="text-neutral-500">
        Explore simulated environmental performance of your building design.
      </p>

      {/* Run analysis bar */}
      <Card padding="md">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex-1">
            <h2 className="text-sm font-semibold text-navy-900">Run Climate Analysis</h2>
            <p className="text-xs text-neutral-500 mb-2">
              Simulates solar exposure, heat gain, ventilation, and cooling demand.
              Results are demonstration data only.
            </p>
            {analysisProject && (
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-neutral-500">Project:</label>
                <select
                  value={analysisProject.id}
                  onChange={(e) => {
                    setActiveProject(projects.find((p) => p.id === e.target.value) ?? null)
                    clearAnalysis()
                  }}
                  className="px-3 py-1.5 bg-neutral-50 border border-neutral-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-navy-900/50"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div className="flex gap-3">
            <Button variant="primary" onClick={handleRunAnalysis} disabled={isAnalysing} iconLeft={<Play className="w-4 h-4" />}>
              {isAnalysing ? 'Analysing...' : 'Run Climate Analysis'}
            </Button>
            <Button variant="outline" size="sm" onClick={clearAnalysis} disabled={!analysisResult} iconLeft={<RefreshCw className="w-3 h-3" />}>
              Clear
            </Button>
          </div>
        </div>
        {isAnalysing && progress && (
          <div className="mt-4">
            <div className="flex justify-between text-xs text-neutral-500 mb-1">
              <span>{progress.stage}</span>
              <span>{progress.percent}%</span>
            </div>
            <div className="w-full bg-neutral-200 rounded-full h-2">
              <div
                className="bg-navy-900 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>
        )}
      </Card>

      {/* Mode selector */}
      <div className="flex gap-2">
        {MODES.map((m) => {
          const active = mode === m.key
          return (
            <button
              key={m.key}
              onClick={() => setMode(m.key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-navy-900 text-white shadow-sm'
                  : 'bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50'
              }`}
            >
              <m.icon className="w-4 h-4" />
              {m.label}
            </button>
          )
        })}
      </div>

      {/* Main viewer + results */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* 3D Viewer */}
        <div className="flex-1 lg:w-3/4">
          <Card padding="none">
            <BuildingViewer
              mode={mode}
              building={activeProject?.buildingInfo}
              materials={activeProject?.materials}
              openings={activeProject?.openings}
              sunPosition={sun}
              timeOfDay={timeOfDay}
              surfaceData={heatResult
                ? Object.fromEntries(heatResult.surfaces.map((s) => [s.id, { temperature: s.temperature, exposure: s.exposureLevel }]))
                : SURFACE_DATA}
              onSurfaceSelect={(id: string) => {
                setSelectedSurfaceId(id)
              }}
              highlightedSurfaceId={highlightedSurfaceId}
            />
          </Card>
        </div>

        {/* Results / inspection panel */}
        <div className="lg:w-1/4 flex flex-col gap-4">
          {selectedData && selectedName ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-4 h-4" /> Surface Inspection
                </CardTitle>
                <CardDescription>Click a surface on the 3D model to inspect.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-neutral-500 uppercase">Surface</p>
                    <p className="text-sm font-medium text-navy-900">{selectedName}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-semibold text-neutral-500 uppercase">Simulated Temperature</p>
                    <span className={`text-lg font-bold ${selectedData.exposure === 'extreme' ? 'text-red-600' : selectedData.exposure === 'high' ? 'text-orange-600' : selectedData.exposure === 'moderate' ? 'text-amber-600' : 'text-green-600'}`}>
                      {selectedData.temperature.toFixed(1)}°C
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-neutral-500 uppercase">Exposure Level</p>
                    <Badge
                      variant={
                        selectedData.exposure === 'extreme' || selectedData.exposure === 'high'
                          ? 'danger'
                          : selectedData.exposure === 'moderate'
                            ? 'warning'
                            : 'info'
                      }
                    >
                      {selectedData.exposure}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-neutral-500 uppercase">Main Contributing Factor</p>
                    <p className="text-sm text-neutral-700">{selectedData.factor}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-neutral-500 uppercase">Suggested Improvement</p>
                    <p className="text-sm text-neutral-700">{selectedData.improvement}</p>
                  </div>
                </div>
                <p className="mt-3 text-[10px] text-neutral-500">
                  {SIM_LABEL}
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <div className="p-4 text-center">
                <p className="text-sm text-neutral-500">Click a surface on the 3D model to inspect its simulated temperature.</p>
              </div>
            </Card>
          )}

          {mode === 'heat' && heatResult && (
            <Card>
              <div className="p-4">
                <h3 className="text-sm font-semibold text-navy-900 mb-3">Heat Analysis</h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Min Temperature</span>
                    <span className="font-medium text-navy-900">{heatResult.minTemperature.toFixed(1)}°C</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Max Temperature</span>
                    <span className="font-medium text-red-600">{heatResult.maxTemperature.toFixed(1)}°C</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Average Surface Temp</span>
                    <span className="font-medium text-navy-900">{heatResult.averageTemperature.toFixed(1)}°C</span>
                  </div>
                </div>
                <div className="mt-3 h-6 flex items-center gap-1 overflow-hidden rounded bg-neutral-200">
                  {[ '#08306b', '#08589e', '#2b8cbe', '#7fcdbb', '#fd8d3c', '#f03b20', '#bd0026' ].map((c, i) => (
                    <div key={i} className={`flex-1 h-full bg-[${c}]`} />
                  ))}
                </div>
                <div className="mt-2 flex justify-between text-[10px] text-neutral-500">
                  <span>Cool</span>
                  <span>Hot</span>
                </div>
                <p className="mt-3 text-[10px] text-neutral-500">
                  {SIM_LABEL}. Different surfaces show different simulated temperatures.
                </p>
              </div>
            </Card>
          )}
          {mode === 'solar' && (
            <Card>
              <div className="p-4">
                <h3 className="text-sm font-semibold text-navy-900 mb-3">Solar Radiation</h3>
                <div className="space-y-3">
                  <label className="text-xs font-medium text-neutral-500 uppercase">Time of Day</label>
                  <div className="flex gap-2">
                    {['morning', 'afternoon', 'evening'].map((t) => (
                      <button
                        key={t}
                        onClick={() => setTimeOfDay(t as any)}
                        className={`flex-1 py-1.5 rounded text-xs font-medium transition-colors ${
                          timeOfDay === t
                            ? 'bg-navy-900 text-white'
                            : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                        }`}
                      >
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-between text-xs mt-3">
                    <span className="text-neutral-500">Daily Exposure</span>
                    <span className="font-medium text-navy-900">
                      {solarResult ? solarResult.dailyExposure.toFixed(1) : '5.8'} kWh/m²
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Sun Position</span>
                    <span className="font-medium text-navy-900">{timeOfDay.charAt(0).toUpperCase() + timeOfDay.slice(1)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Shadow Length</span>
                    <span className="font-medium text-navy-900">
                      {solarResult ? solarResult.shadowLength.toFixed(1) : '4.2'} m
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-[10px] text-neutral-500">
                  Sun position and shadows update with time of day. {SIM_LABEL}
                </p>
              </div>
            </Card>
          )}
          {mode === 'ventilation' && ventilationResult && (
            <Card>
              <div className="p-4">
                <h3 className="text-sm font-semibold text-navy-900 mb-3">Natural Ventilation</h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Avg Airflow Speed</span>
                    <span className="font-medium text-navy-900">{ventilationResult.averageAirflowSpeed.toFixed(1)} m/s</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Cross-Ventilation</span>
                    <span className="font-medium text-green-600">{ventilationResult.crossVentilationOpportunities.length > 0 ? 'Good' : 'Limited'}</span>
                  </div>
                  <Badge variant="info" className="text-xs">
                    Animated airflow paths active
                  </Badge>
                </div>
                <p className="mt-3 text-[10px] text-neutral-500">
                  {SIM_LABEL}
                </p>
              </div>
            </Card>
          )}
          {mode === 'cooling' && coolingResult && (
            <Card>
              <div className="p-4">
                <h3 className="text-sm font-semibold text-navy-900 mb-3">Cooling Energy</h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Estimated Annual Demand</span>
                    <span className="font-medium text-navy-900">{coolingResult.annualDemand.toFixed(0)} kWh</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Estimated Cost</span>
                    <span className="font-medium text-navy-900">₦{coolingResult.estimatedCost.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Comfort Score</span>
                    <span className="font-medium text-navy-900">{coolingResult.comfortScore.toFixed(0)} / 100</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Electricity Tariff</span>
                    <span className="font-medium text-navy-900">₦{tariff}/kWh</span>
                  </div>
                </div>

                <div className="mt-4">
                  <h4 className="text-xs font-semibold text-neutral-500 uppercase mb-2">Monthly Cooling Energy (kWh)</h4>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="current" fill="#f03b20" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="improved" fill="#7fcdbb" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="mt-2 text-[10px] text-neutral-500 text-center">
                    Red = current design • Blue-green = improved design {SIM_LABEL}
                  </p>
                </div>

                <div className="mt-3 bg-neutral-50 p-3 rounded border border-neutral-200">
                  <p className="text-xs font-semibold text-neutral-500 uppercase mb-1">Improved Design Comparison</p>
                  <div className="flex justify-between text-sm">
                    <span className="text-neutral-600">Annual Savings</span>
                    <span className="font-medium text-green-600">
                      -{((coolingResult.improvedDesign.annualDemand / coolingResult.annualDemand) * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="flex justify-between text-sm mt-1">
                    <span className="text-neutral-600">Est. Cost Savings</span>
                    <span className="font-medium text-green-600">
                      ₦{(coolingResult.estimatedCost - coolingResult.improvedDesign.estimatedCost).toLocaleString()}
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-[10px] text-neutral-500">
                  Configure electricity tariff in Settings. {SIM_LABEL}
                </p>
              </div>
            </Card>
          )}
          {mode === 'cooling' && !coolingResult && (
            <Card>
              <div className="p-4">
                <h3 className="text-sm font-semibold text-navy-900 mb-3">Cooling Energy</h3>
                <p className="text-xs text-neutral-500">Run the climate analysis to view cooling energy estimates.</p>
              </div>
            </Card>
          )}
        </div>
      </div>

      {analysisResult && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-green-800 mb-2">Analysis Complete</h3>
          <p className="text-xs text-green-700">
            Simulated results generated on {new Date(analysisResult.generatedAt).toLocaleDateString()}.
            {SIM_LABEL}
          </p>
        </div>
      )}
    </div>
  )
}
