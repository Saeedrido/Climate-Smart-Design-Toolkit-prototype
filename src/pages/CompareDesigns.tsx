import { useState } from 'react'
import { useProject } from '@/contexts/ProjectContext'
import { Card, Badge } from '@/components/common'
import { CardHeader, CardTitle, CardDescription, CardContent } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import {
  ChevronLeft,
  BarChart3,
  RefreshCw,
  Sun,
  Thermometer,
  Wind,
  Snowflake,
  Building2,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import type { Project } from '@/types'
import { MockAnalysisService } from '@/services/mock-analysis.service'

const SIM_LABEL = 'Simulated — Demonstration Data'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const METRIC_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  solar: Sun,
  heat: Thermometer,
  ventilation: Wind,
  cooling: Snowflake,
}

export default function CompareDesigns() {
  const { projects } = useProject()
  const [designA, setDesignA] = useState<Project | null>(null)
  const [designB, setDesignB] = useState<Project | null>(null)
  const [resultA, setResultA] = useState<any>(null)
  const [resultB, setResultB] = useState<any>(null)
  const [computing, setComputing] = useState(false)

  const analysableProjects = projects.filter(
    (p) => p.analysisStatus === 'ready' || p.analysisStatus === 'analysed' || p.analysisStatus === 'draft',
  )

  const handleSelectDesign = (side: 'A' | 'B', project: Project) => {
    if (side === 'A') {
      setDesignA(project)
      setResultA(null)
    } else {
      setDesignB(project)
      setResultB(null)
    }
  }

  const handleCompute = () => {
    if (!designA || !designB) return
    setComputing(true)
    setResultA(null)
    setResultB(null)

    const serviceA = new MockAnalysisService(designA.id)
    const serviceB = new MockAnalysisService(designB.id)

    const ra = serviceA.runAnalysis(designA)
    const rb = serviceB.runAnalysis(designB)

    setResultA(ra)
    setResultB(rb)
    setComputing(false)
  }

  const handleReset = () => {
    setDesignA(null)
    setDesignB(null)
    setResultA(null)
    setResultB(null)
  }

  const canCompute = Boolean(designA && designB && designA.id !== designB.id)

  const improvements = resultA && resultB
    ? {
        solar: Math.round(
          ((resultB.solar.dailyExposure - resultA.solar.dailyExposure) / resultA.solar.dailyExposure) * 100,
        ),
        heat: Math.round(
          ((resultB.heat.averageTemperature - resultA.heat.averageTemperature) / resultA.heat.averageTemperature) * 100,
        ),
        ventilation: Math.round(
          ((resultB.ventilation.averageAirflowSpeed - resultA.ventilation.averageAirflowSpeed) /
            resultA.ventilation.averageAirflowSpeed) *
            100,
        ),
        cooling: Math.round(
          ((resultB.cooling.annualDemand - resultA.cooling.annualDemand) / resultA.cooling.annualDemand) * 100,
        ),
        cost: Math.round(
          ((resultB.cooling.estimatedCost - resultA.cooling.estimatedCost) / resultA.cooling.estimatedCost) * 100,
        ),
      }
    : null

  const designBIsBetter = improvements
    ? improvements.cooling < 0 && improvements.cost < 0
    : false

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

      <h1 className="text-2xl font-bold text-navy-900">Compare Designs</h1>
      <p className="text-neutral-500">
        Compare alternative building design configurations side by side. All values are simulated
        demonstration data derived from the same mock analysis engine.
      </p>

      <Card padding="md">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-navy-900">Select Designs to Compare</h2>
            <p className="text-xs text-neutral-500">
              Choose two different projects to compare their simulated climate performance.
            </p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={handleReset} disabled={!designA && !designB} iconLeft={<RefreshCw className="w-3 h-3" />}>
              Reset
            </Button>
            <Button
              variant="primary"
              onClick={handleCompute}
              disabled={!canCompute || computing}
              iconLeft={<BarChart3 className="w-3 h-3" />}
            >
              {computing ? 'Computing...' : 'Compare Designs'}
            </Button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <DesignSelector
            label="Design A — Baseline"
            selected={designA}
            projects={analysableProjects}
            onSelect={(p) => handleSelectDesign('A', p)}
            active={resultA ? 'computed' : 'idle'}
          />
          <DesignSelector
            label="Design B — Alternative"
            selected={designB}
            projects={analysableProjects}
            onSelect={(p) => handleSelectDesign('B', p)}
            active={resultB ? 'computed' : 'idle'}
          />
        </div>
      </Card>

      {resultA && resultB && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <ComparisonMetricCard
              iconKey="solar"
              label="Daily Solar Exposure"
              unit="kWh/m²"
              valueA={resultA.solar.dailyExposure.toFixed(1)}
              valueB={resultB.solar.dailyExposure.toFixed(1)}
              improvement={improvements!.solar}
            />
            <ComparisonMetricCard
              iconKey="heat"
              label="Avg Surface Temp"
              unit="°C"
              valueA={resultA.heat.averageTemperature.toFixed(1)}
              valueB={resultB.heat.averageTemperature.toFixed(1)}
              improvement={improvements!.heat}
            />
            <ComparisonMetricCard
              iconKey="ventilation"
              label="Avg Airflow Speed"
              unit="m/s"
              valueA={resultA.ventilation.averageAirflowSpeed.toFixed(1)}
              valueB={resultB.ventilation.averageAirflowSpeed.toFixed(1)}
              improvement={improvements!.ventilation}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Monthly Cooling Energy Comparison</CardTitle>
              <CardDescription>
                Simulated monthly cooling demand (kWh) for both designs.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={buildChartData(resultA, resultB)}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="designA" fill="#f03b20" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="designB" fill="#7fcdbb" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-2 text-xs text-neutral-500 text-center">
                Red = Design A • Blue-green = Design B {SIM_LABEL}
              </p>
            </CardContent>
          </Card>

          <Card>
            <div className="p-4">
              <h3 className="text-sm font-semibold text-navy-900 mb-4">Detailed Comparison</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-neutral-200">
                      <th className="pb-3 font-medium text-neutral-500 uppercase tracking-wider">Metric</th>
                      <th className="pb-3 font-medium text-neutral-500 uppercase tracking-wider">Design A</th>
                      <th className="pb-3 font-medium text-neutral-500 uppercase tracking-wider">Design B</th>
                      <th className="pb-3 font-medium text-neutral-500 uppercase tracking-wider text-right">Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-neutral-100">
                      <td className="py-3 text-neutral-600">Annual Cooling Energy</td>
                      <td className="py-3 text-navy-900">{resultA.cooling.annualDemand.toFixed(0)} kWh</td>
                      <td className="py-3 text-navy-900">{resultB.cooling.annualDemand.toFixed(0)} kWh</td>
                      <td className="py-3 text-right">
                        <span className={`font-medium ${improvements!.cooling < 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {improvements!.cooling < 0 ? '-' : ''}{Math.abs(improvements!.cooling)}%
                        </span>
                      </td>
                    </tr>
                    <tr className="border-b border-neutral-100">
                      <td className="py-3 text-neutral-600">Estimated Cooling Cost</td>
                      <td className="py-3 text-navy-900">₦{resultA.cooling.estimatedCost.toLocaleString()}</td>
                      <td className="py-3 text-navy-900">₦{resultB.cooling.estimatedCost.toLocaleString()}</td>
                      <td className="py-3 text-right">
                        <span className={`font-medium ${improvements!.cost < 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {improvements!.cost < 0 ? '-' : ''}{Math.abs(improvements!.cost)}%
                        </span>
                      </td>
                    </tr>
                    <tr className="border-b border-neutral-100">
                      <td className="py-3 text-neutral-600">Max Surface Temperature</td>
                      <td className="py-3 text-navy-900">{resultA.heat.maxTemperature.toFixed(1)}°C</td>
                      <td className="py-3 text-navy-900">{resultB.heat.maxTemperature.toFixed(1)}°C</td>
                      <td className="py-3 text-right">
                        <span className={`font-medium ${improvements!.heat < 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {improvements!.heat < 0 ? '-' : ''}{Math.abs(improvements!.heat)}%
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 text-neutral-600">Avg Airflow Speed</td>
                      <td className="py-3 text-navy-900">{resultA.ventilation.averageAirflowSpeed.toFixed(1)} m/s</td>
                      <td className="py-3 text-navy-900">{resultB.ventilation.averageAirflowSpeed.toFixed(1)} m/s</td>
                      <td className="py-3 text-right">
                        <span className={`font-medium ${improvements!.ventilation > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {improvements!.ventilation > 0 ? '+' : ''}{Math.abs(improvements!.ventilation)}%
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </Card>

          <div
            className={`rounded-xl p-6 ${
              designBIsBetter ? 'bg-green-50 border border-green-200' : 'bg-navy-900 text-white'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                designBIsBetter ? 'bg-green-600 text-white' : 'bg-white text-navy-900'
              }`}>
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold mb-1">
                  {designBIsBetter ? 'Design B performs better' : 'Designs compared'}
                </h3>
                <p className={`text-sm ${designBIsBetter ? 'text-green-800' : 'text-neutral-200'} mb-3`}>
                  {designBIsBetter && designB
                    ? `Design B (${designB.name}) achieves ${Math.abs(improvements!.cooling)}% lower estimated annual cooling energy and saves ₦${(
                        resultA.cooling.estimatedCost - resultB.cooling.estimatedCost
                      ).toLocaleString()} per year under the simulated assumptions.`
                    : 'Review the detailed comparison above to assess which design performs better for your climate goals.'}
                </p>
                <p className="text-xs text-neutral-400">
                  {SIM_LABEL}. Results are illustrative estimates only, not validated simulations.
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      {!resultA && (!designA || !designB) && (
        <div className="text-center py-12 text-neutral-500">
          <p>Select two different projects and click "Compare Designs" to run the simulated comparison.</p>
        </div>
      )}
    </div>
  )
}

function DesignSelector({
  label,
  selected,
  projects,
  onSelect,
  active,
}: {
  label: string
  selected: Project | null
  projects: Project[]
  onSelect: (p: Project) => void
  active: 'idle' | 'computed'
}) {
  return (
    <Card
      className={`cursor-pointer hover:border-navy-900/30 transition-colors p-4 ${
        selected ? 'border-navy-900 bg-navy-50' : 'border-neutral-200'
      }`}
      onClick={() => {
        const first = projects[0]
        if (first) onSelect(first)
      }}
    >
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xs font-semibold text-neutral-500 uppercase">{label}</span>
        {active === 'computed' && (
          <Badge variant="success" className="text-[10px]">
            Computed
          </Badge>
        )}
      </div>
      <div className="space-y-2">
        {selected ? (
          <>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Project</span>
              <span className="text-navy-900 font-medium">{selected.name}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Location</span>
              <span className="text-navy-900 font-medium">
                {selected.location.city}, {selected.location.state}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Building Type</span>
              <span className="text-navy-900 font-medium">{selected.buildingType}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Analysis</span>
              <span className="text-navy-900 font-medium">{selected.analysisStatus}</span>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation()
                onSelect(null as any)
              }}
              className="mt-2 text-xs text-red-600 hover:text-red-800 underline"
            >
              Change selection
            </button>
          </>
        ) : (
          <div className="text-center py-4">
            <p className="text-xs text-neutral-500">No project selected</p>
            <button
              onClick={(e) => {
                e.stopPropagation()
                const first = projects[0]
                if (first) onSelect(first)
              }}
              className="text-xs text-navy-900 hover:text-navy-700 underline"
            >
              Select project
            </button>
          </div>
        )}
      </div>
    </Card>
  )
}

function ComparisonMetricCard({
  iconKey,
  label,
  unit,
  valueA,
  valueB,
  improvement,
}: {
  iconKey: string
  label: string
  unit: string
  valueA: string
  valueB: string
  improvement: number
}) {
  const better = improvement < 0
  const Icon = METRIC_ICONS[iconKey] || Building2
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded bg-neutral-100 flex items-center justify-center text-navy-600">
          <Icon className="w-5 h-5" />
        </div>
        <h3 className="text-sm font-semibold text-navy-900">{label}</h3>
      </div>
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-neutral-500">Design A</span>
          <span className="text-navy-900 font-medium">{valueA} {unit}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-neutral-500">Design B</span>
          <span className="text-navy-900 font-medium">{valueB} {unit}</span>
        </div>
        <div className="flex justify-between text-xs pt-2 border-t border-neutral-100">
          <span className="text-neutral-500">Change</span>
          <span className={`font-medium ${better ? 'text-green-600' : 'text-red-600'}`}>
            {better ? '-' : '+'}{Math.abs(improvement)}%
          </span>
        </div>
      </div>
    </Card>
  )
}

function buildChartData(resultA: any, resultB: any) {
  return MONTHS.map((m, i) => ({
    month: m,
    designA: Math.round(resultA.cooling.monthlyDemand[i]),
    designB: Math.round(resultB.cooling.monthlyDemand[i]),
  }))
}
