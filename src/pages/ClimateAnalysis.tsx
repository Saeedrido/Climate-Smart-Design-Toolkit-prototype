import { useState } from 'react'
import { useAnalysis } from '@/contexts/AnalysisContext'
import type { AnalysisProgress } from '@/types'
import { Card, Badge } from '@/components/common'
import { Button } from '@/components/common/Button'
import {
  ChevronLeft,
  Sun,
  Thermometer,
  Wind,
  Snowflake,
  Play,
  Eye,
} from 'lucide-react'

const MODES = [
  { key: 'overall', label: 'Overall View', icon: Eye },
  { key: 'heat', label: 'Heat Analysis', icon: Thermometer },
  { key: 'solar', label: 'Solar Radiation', icon: Sun },
  { key: 'ventilation', label: 'Natural Ventilation', icon: Wind },
  { key: 'cooling', label: 'Cooling Energy', icon: Snowflake },
] as const

export default function ClimateAnalysis() {
  const { analysisResult, isAnalysing, progress, runAnalysis, clearAnalysis } = useAnalysis()
  const [mode, setMode] = useState<'overall' | 'heat' | 'solar' | 'ventilation' | 'cooling'>('overall')
  const [timeOfDay, setTimeOfDay] = useState<'morning' | 'afternoon' | 'evening'>('afternoon')

  const handleRunAnalysis = () => {
    if (window.confirm('Run simulated climate analysis on this project?')) {
      runAnalysis({ id: 'demo' } as any, (p: AnalysisProgress) => {
        console.log('Progress:', p)
      })
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <button
          onClick={() => {}}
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
          <div>
            <h2 className="text-sm font-semibold text-navy-900">Run Climate Analysis</h2>
            <p className="text-xs text-neutral-500">
              Simulates solar exposure, heat gain, ventilation, and cooling demand.
              Results are demonstration data only.
            </p>
          </div>
          <div className="flex gap-3">
            <Button variant="primary" onClick={handleRunAnalysis} disabled={isAnalysing} iconLeft={<Play className="w-4 h-4" />}>
              {isAnalysing ? 'Analysing...' : 'Run Climate Analysis'}
            </Button>
            <Button variant="outline" size="sm" onClick={clearAnalysis} disabled={!analysisResult}>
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
              {(() => {
                const Icon = m.icon as React.ComponentType<{ className?: string }>
                return <Icon className="w-4 h-4" />
              })()}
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
            <div className="h-[500px] bg-neutral-100 rounded-t-lg relative overflow-hidden border-b border-neutral-200">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="w-24 h-24 rounded-full bg-navy-900/10 flex items-center justify-center mx-auto mb-3">
                    <Cube3D className="w-10 h-10 text-navy-600 animate-spin" />
                  </div>
                  <h3 className="text-sm font-medium text-navy-900">Interactive 3D Building Viewer</h3>
                  <p className="text-xs text-neutral-500">Rotate • Zoom • Pan • Inspect</p>
                </div>
              </div>
              {/* Mode overlay hints */}
              <div className="absolute top-4 left-4">
                <Badge variant={mode === 'heat' ? 'danger' : 'neutral'} className="text-xs">
                  {mode.toUpperCase()} MODE
                </Badge>
              </div>
              <div className="absolute bottom-4 right-4 text-[10px] text-neutral-400 bg-black/40 px-2 py-1 rounded">
                {SIM_LABEL}
              </div>
            </div>
            <div className="p-4">
              <p className="text-sm text-neutral-500">
                Upload a building model to view it in 3D. Use the mode selector above to
                switch between heat, solar, ventilation, and cooling visualisations.
              </p>
            </div>
          </Card>
        </div>

        {/* Results panel */}
        <div className="lg:w-1/4 flex flex-col gap-4">
          {mode === 'heat' && (
            <Card>
              <div className="p-4">
                <h3 className="text-sm font-semibold text-navy-900 mb-3">Heat Analysis</h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Min Temperature</span>
                    <span className="font-medium text-navy-900">19.2°C</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Max Temperature</span>
                    <span className="font-medium text-red-600">42.8°C</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Average Surface Temp</span>
                    <span className="font-medium text-navy-900">28.4°C</span>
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
                <p className="mt-3 text-xs text-neutral-500">
                  Click a surface on the 3D model to inspect its simulated temperature.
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
                    <span className="font-medium text-navy-900">5.8 kWh/m²</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Sun Position</span>
                    <span className="font-medium text-navy-900">Afternoon</span>
                  </div>
                </div>
                <p className="mt-3 text-xs text-neutral-500">
                  Shadows update as you change the time of day.
                </p>
              </div>
            </Card>
          )}
          {mode === 'ventilation' && (
            <Card>
              <div className="p-4">
                <h3 className="text-sm font-semibold text-navy-900 mb-3">Natural Ventilation</h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Avg Airflow Speed</span>
                    <span className="font-medium text-navy-900">1.6 m/s</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Cross-Ventilation</span>
                    <span className="font-medium text-green-600">Good</span>
                  </div>
                  <Badge variant="info" className="text-xs">
                    Animated airflow paths active
                  </Badge>
                </div>
              </div>
            </Card>
          )}
          {mode === 'cooling' && (
            <Card>
              <div className="p-4">
                <h3 className="text-sm font-semibold text-navy-900 mb-3">Cooling Energy</h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Estimated Annual Demand</span>
                    <span className="font-medium text-navy-900">12,400 kWh</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Estimated Cost</span>
                    <span className="font-medium text-navy-900">₦2,597,800</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-500">Comfort Score</span>
                    <span className="font-medium text-navy-900">68 / 100</span>
                  </div>
                </div>
                <p className="mt-3 text-xs text-neutral-500">
                  Configure electricity tariff in Settings.
                </p>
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

function Cube3D({ className }: { className?: string }) {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={className}
    >
      <path d="M8 3 3 8v8l5 5h8l5-5V8l-5-5z" />
      <path d="M3 8v8l5-5V3" />
    </svg>
  )
}

const SIM_LABEL = 'Simulated — Demonstration Data'
