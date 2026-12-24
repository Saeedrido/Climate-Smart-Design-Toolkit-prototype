import { useState, useEffect } from 'react'
import { useProject } from '@/contexts/ProjectContext'
import { Card } from '@/components/common'
import { ChevronLeft, Search, Clock, Upload, FileText, RefreshCw, Building2, Thermometer, AlertTriangle, Activity } from 'lucide-react'
import { persistence } from '@/services/persistence.service'
import type { Activity as ActivityType } from '@/types'

const TYPE_LABELS: Record<string, string> = {
  project_created: 'Project Created',
  model_uploaded: 'Model Uploaded',
  analysis_completed: 'Analysis Completed',
  report_generated: 'Report Generated',
  project_modified: 'Project Modified',
}

const TYPE_ICONS: Record<string, React.ElementType> = {
  project_created: Building2,
  model_uploaded: Upload,
  analysis_completed: Thermometer,
  report_generated: FileText,
  project_modified: RefreshCw,
}

export default function ProjectHistory() {
  const { projects } = useProject()
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [activities, setActivities] = useState<ActivityType[]>([])

  useEffect(() => {
    setActivities(persistence.getActivities())
  }, [])

  const filtered = activities.filter((a) => {
    return (
      (typeFilter === 'All' || a.type === typeFilter) &&
      (a.description.toLowerCase().includes(search.toLowerCase()) ||
        (a.projectId &&
          projects.find((p) => p.id === a.projectId)?.name.toLowerCase().includes(search.toLowerCase())))
    )
  })

  const getProjectName = (projectId?: string) => {
    if (!projectId) return '—'
    const p = projects.find((proj) => proj.id === projectId)
    return p ? p.name : 'Unknown Project'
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

      <div className="flex justify-between items-center mb-2">
        <span className="text-xs font-semibold text-neutral-500 uppercase">
          {filtered.length} activity{filtered.length !== 1 ? 's' : ''} recorded
        </span>
      </div>

      <Card>
        <div className="p-4">
          <div className="space-y-4">
            {filtered.length > 0 ? (
              filtered.map((a) => {
                const Icon = TYPE_ICONS[a.type] as React.ComponentType<{ className?: string }>
                const projectName = getProjectName(a.projectId)
                return (
                  <div key={a.id} className="flex items-center gap-3 p-3 border-b border-neutral-100 last:border-0">
                    <div className="w-8 h-8 rounded bg-neutral-100 flex items-center justify-center text-neutral-500">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-navy-900">{TYPE_LABELS[a.type]}</p>
                      <p className="text-xs text-neutral-600">{a.description}</p>
                      <p className="text-[10px] text-neutral-400 mt-1">
                        {projectName} • {new Date(a.timestamp).toLocaleString()}
                      </p>
                    </div>
                    <Clock className="w-3 h-3 text-neutral-400" />
                  </div>
                )
              })
            ) : (
              <div className="text-center py-8 text-neutral-400 text-sm">
                <Activity className="w-8 h-8 mx-auto mb-3" />
                <h3 className="text-sm font-medium text-navy-900">No activities found</h3>
                <p className="text-xs text-neutral-500">
                  Try adjusting your search or filter selections.
                </p>
              </div>
            )}
          </div>
        </div>
      </Card>

      <div className="bg-neutral-50 border border-neutral-200 rounded-lg p-6">
        <h3 className="text-sm font-semibold text-navy-900 mb-3">Activity Types</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { type: 'project_created', label: 'Project Created', icon: Building2 },
            { type: 'model_uploaded', label: 'Model Uploaded', icon: Upload },
            { type: 'analysis_completed', label: 'Analysis Completed', icon: Thermometer },
            { type: 'report_generated', label: 'Report Generated', icon: FileText },
            { type: 'project_modified', label: 'Project Modified', icon: AlertTriangle },
          ].map((t) => {
            const count = activities.filter((a) => a.type === t.type).length
            const Icon = t.icon as React.ComponentType<{ className?: string }>
            return (
              <div key={t.type} className="p-3 rounded border border-neutral-200 bg-white flex items-center gap-3">
                <div className="w-8 h-8 rounded bg-neutral-100 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-neutral-500" />
                </div>
                <div>
                  <p className="text-sm text-navy-900">{t.label}</p>
                  <p className="text-[10px] text-neutral-500">{count} recorded</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
