import { useState } from 'react'
import { Card, Badge } from '@/components/common'
import { Button } from '@/components/common/Button'
import { ChevronLeft, EyeOff, CheckCircle2, XCircle, Play, Eye } from 'lucide-react'

const SEVERITIES = ['All', 'low', 'medium', 'high', 'critical'] as const
const CATEGORIES = ['All', 'solar', 'heat', 'ventilation', 'materials', 'orientation', 'shading'] as const
const STATUSES = ['All', 'pending', 'reviewed', 'resolved', 'dismissed'] as const

const recommendations = [
  {
    id: 'rec-1',
    title: 'West facade receives excessive afternoon solar radiation',
    problem: 'The west-facing facade has a simulated high solar exposure level, contributing to elevated indoor heat gain.',
    severity: 'high',
    category: 'solar',
    affectedComponent: 'West-Facing Wall',
    evidence: 'Simulated surface temperature: 42.8°C (exposure: extreme).',
    solution: 'Install external vertical shading fins or adjustable louvers to reduce direct afternoon solar exposure.',
    benefit: 'Potential reduction in solar heat entering through the affected facade.',
    priority: 1,
    status: 'pending',
  },
  {
    id: 'rec-2',
    title: 'Roof contributes significantly to building heat gain',
    problem: 'The exposed roof surface shows high simulated temperatures due to all-day solar exposure.',
    severity: 'high',
    category: 'materials',
    affectedComponent: 'Roof',
    evidence: 'Simulated roof temperature: 41.5°C (exposure: extreme).',
    solution: 'Consider a high-reflectance roof finish, improved roof insulation, and a ventilated roof assembly.',
    benefit: 'Lower roof surface temperature and reduced ceiling heat transfer.',
    priority: 2,
    status: 'pending',
  },
  {
    id: 'rec-3',
    title: 'Limited natural ventilation in west-facing bedroom',
    problem: 'Certain rooms have limited natural ventilation based on simulated airflow paths.',
    severity: 'medium',
    category: 'ventilation',
    affectedComponent: 'Windows & Openings',
    evidence: 'Average simulated airflow speed: 1.6 m/s. Poorly ventilated: West bedroom.',
    solution: 'Improve positioning of operable windows to encourage cross-ventilation.',
    benefit: 'Improved indoor air quality and reduced reliance on mechanical cooling.',
    priority: 3,
    status: 'pending',
  },
  {
    id: 'rec-4',
    title: 'Large unshaded window areas',
    problem: 'The building has a high window-to-wall ratio with limited external shading.',
    severity: 'medium',
    category: 'shading',
    affectedComponent: 'Windows',
    evidence: 'Window-to-wall ratio: 45%.',
    solution: 'Consider external shading devices, suitable glazing, and orientation-specific window design.',
    benefit: 'Reduced solar heat gain through glazing.',
    priority: 4,
    status: 'pending',
  },
  {
    id: 'rec-5',
    title: 'High estimated cooling energy demand',
    problem: 'Simulated annual cooling energy demand is high relative to building size.',
    severity: 'medium',
    category: 'heat',
    affectedComponent: 'Cooling System',
    evidence: 'Estimated annual cooling demand: 12,400 kWh; estimated cost ₦2,597,800.',
    solution: 'Combine reflective roof, external shading, improved insulation, and natural ventilation.',
    benefit: 'Potential reduction in cooling energy consumption and electricity cost.',
    priority: 5,
    status: 'pending',
  },
]

const SIM_LABEL = 'Simulated — Demonstration Data'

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

function RecommendationCard({ rec, expanded, onToggle }: { rec: any; expanded: boolean; onToggle: () => void }) {
  const sevVariant: Record<string, 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'> = {
    low: 'default',
    medium: 'warning',
    high: 'danger',
    critical: 'danger',
  }
  return (
    <Card className="cursor-pointer group hover:border-navy-900/30 transition-colors">
      <div className="p-4" onClick={onToggle} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onToggle()}>
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-sm font-semibold text-navy-900 group-hover:text-navy-700">{rec.title}</h3>
          <Badge variant={sevVariant[rec.severity]} className="text-[10px]">
            {rec.severity}
          </Badge>
        </div>
        <div className="flex items-center gap-2 mb-3">
          <Badge variant="neutral" className="text-[10px]">{rec.category}</Badge>
          <Badge variant="neutral" className="text-[10px]">Priority #{rec.priority}</Badge>
          <Badge variant="info" className="text-[10px]">{rec.status}</Badge>
        </div>
        <p className="text-sm text-neutral-600 line-clamp-2">{rec.problem}</p>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-neutral-500">{rec.affectedComponent}</span>
          <Eye className="w-3 h-3 text-neutral-400" />
        </div>
      </div>
      {expanded && (
        <div className="border-t border-neutral-100 bg-neutral-50/50 p-4">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold text-neutral-500 uppercase mb-1">Analysis Evidence</p>
              <p className="text-sm text-neutral-700">{rec.evidence}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-neutral-500 uppercase mb-1">Suggested Solution</p>
              <p className="text-sm text-neutral-700">{rec.solution}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-neutral-500 uppercase mb-1">Expected Benefit</p>
              <p className="text-sm text-neutral-700">{rec.benefit}</p>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); alert('Marked as reviewed') }}>
              <CheckCircle2 className="w-3 h-3 mr-1" />
              Reviewed
            </Button>
            <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); alert('Marked as resolved') }}>
              Resolved
            </Button>
            <Button variant="danger" size="sm" onClick={(e) => { e.stopPropagation(); alert('Dismissed') }}>
              <XCircle className="w-3 h-3 mr-1" />
              Dismiss
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}

export default function Recommendations() {
  const [sevFilter, setSevFilter] = useState('All')
  const [catFilter, setCatFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [expanded, setExpanded] = useState<string | null>(null)

  const filtered = recommendations.filter((r) => {
    return (
      (sevFilter === 'All' || r.severity === sevFilter) &&
      (catFilter === 'All' || r.category === catFilter) &&
      (statusFilter === 'All' || r.status === statusFilter)
    )
  })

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

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Design Recommendations</h1>
          <p className="text-neutral-500">
            Contextual recommendations generated from your simulated climate analysis.
          </p>
        </div>
        <Button variant="primary" iconLeft={<Play className="w-4 h-4" />}>
          Run Analysis & Generate
        </Button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        <FilterChip label="Severity" options={SEVERITIES} value={sevFilter} onChange={setSevFilter} />
        <FilterChip label="Category" options={CATEGORIES} value={catFilter} onChange={setCatFilter} />
        <FilterChip label="Status" options={STATUSES} value={statusFilter} onChange={setStatusFilter} />
      </div>

      <div className="space-y-3">
        {filtered.length > 0 ? (
          filtered.map((rec) => (
            <RecommendationCard key={rec.id} rec={rec} expanded={expanded === rec.id} onToggle={() => setExpanded(expanded === rec.id ? null : rec.id)} />
          ))
        ) : (
          <div className="text-center py-12">
            <EyeOff className="w-10 h-10 text-neutral-400 mx-auto mb-3" />
            <h3 className="text-sm font-medium text-navy-900">No recommendations match your filters</h3>
            <p className="text-xs text-neutral-500">Try adjusting your filter selections.</p>
          </div>
        )}
      </div>

      <div className="bg-neutral-50 border border-neutral-200 rounded-lg p-6">
        <h3 className="text-sm font-semibold text-navy-900 mb-3">Building Performance Summary</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded border border-neutral-200">
            <p className="text-xs font-semibold text-neutral-500 uppercase">Overall Rating</p>
            <p className="text-lg font-bold text-navy-900">B+</p>
            <p className="text-xs text-neutral-500 mt-1">Simulated performance</p>
          </div>
          <div className="bg-white p-4 rounded border border-neutral-200">
            <p className="text-xs font-semibold text-neutral-500 uppercase">Critical Issues</p>
            <p className="text-lg font-bold text-navy-900">2</p>
            <p className="text-xs text-neutral-500 mt-1">Require attention</p>
          </div>
          <div className="bg-white p-4 rounded border border-neutral-200">
            <p className="text-xs font-semibold text-neutral-500 uppercase">Estimated Savings</p>
            <p className="text-lg font-bold text-green-600">28%</p>
            <p className="text-xs text-neutral-500 mt-1">With improvements</p>
          </div>
        </div>
        <p className="mt-4 text-xs text-neutral-500">
          {SIM_LABEL}. Recommendations are derived from simulated analysis results.
        </p>
      </div>
    </div>
  )
}
