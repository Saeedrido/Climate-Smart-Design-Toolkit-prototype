import { useState } from 'react'
import { Card } from '@/components/common'
import { ChevronLeft, Search, Clock, Upload, FileText, RefreshCw, Building2, Thermometer } from 'lucide-react'

export default function ProjectHistory() {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')

  const activities = [
    { id: 'a1', type: 'analysis_completed' as const, project: 'Modern Residential — Lekki', description: 'Climate analysis completed with heat map and solar results.', time: '2026-11-20 14:30' },
    { id: 'a2', type: 'model_uploaded' as const, project: 'Two-Storey Office — Abuja', description: 'Building model uploaded and processed successfully.', time: '2026-11-18 11:15' },
    { id: 'a3', type: 'report_generated' as const, project: 'Residential Apartment — Port Harcourt', description: 'PDF report generated and downloaded.', time: '2026-11-15 09:45' },
    { id: 'a4', type: 'project_created' as const, project: 'Modern Residential — Lekki', description: 'Project created via New Project wizard.', time: '2026-11-15 09:00' },
    { id: 'a5', type: 'project_modified' as const, project: 'Two-Storey Office — Abuja', description: 'Building materials updated.', time: '2026-11-12 16:20' },
  ]

  const typeLabels: Record<string, string> = {
    project_created: 'Project Created',
    model_uploaded: 'Model Uploaded',
    analysis_completed: 'Analysis Completed',
    report_generated: 'Report Generated',
    project_modified: 'Project Modified',
  }

  const typeIcons: Record<string, React.ElementType> = {
    project_created: Building2,
    model_uploaded: Upload,
    analysis_completed: Thermometer,
    report_generated: FileText,
    project_modified: RefreshCw,
  }

  const filtered = activities.filter((a) => {
    return (
      (typeFilter === 'All' || a.type === typeFilter) &&
      (a.project.toLowerCase().includes(search.toLowerCase()) ||
        a.description.toLowerCase().includes(search.toLowerCase()))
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

      <h1 className="text-2xl font-bold text-navy-900">Project History</h1>
      <p className="text-neutral-500">
        View created projects, uploaded models, previous analyses, and generated reports.
      </p>

      <div className="flex gap-4">
        <div className="relative w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search activities..."
            className="w-full pl-10 pr-4 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as any)}
          className="bg-neutral-50 border border-neutral-200 rounded-lg text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-navy-900/50"
        >
          <option value="All">All Activity Types</option>
          <option value="project_created">Project Created</option>
          <option value="model_uploaded">Model Uploaded</option>
          <option value="analysis_completed">Analysis Completed</option>
          <option value="report_generated">Report Generated</option>
          <option value="project_modified">Project Modified</option>
        </select>
      </div>

      <Card>
        <div className="p-4">
          <div className="space-y-4">
            {filtered.length > 0 ? (
              filtered.map((a) => {
                const Icon = typeIcons[a.type]
                return (
                  <div key={a.id} className="flex items-center gap-3 p-3 border-b border-neutral-100 last:border-0">
                    <div className="w-8 h-8 rounded bg-neutral-100 flex items-center justify-center text-neutral-500">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-navy-900">{typeLabels[a.type]}</p>
                      <p className="text-xs text-neutral-600">{a.description}</p>
                      <p className="text-[10px] text-neutral-400 mt-1">{a.project} • {a.time}</p>
                    </div>
                    <Clock className="w-3 h-3 text-neutral-400" />
                  </div>
                )
              })
            ) : (
              <div className="text-center py-8 text-neutral-400 text-sm">
                No activities found matching your filters.
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  )
}


