import { useState } from 'react'
import { useProject } from '@/contexts/ProjectContext'
import { Card, Badge } from '@/components/common'
import { Button } from '@/components/common/Button'
import {
  Building2,
  Search,
  Filter,
  SortAsc,
  Plus,
  MoreHorizontal,
  Edit,
  Copy,
} from 'lucide-react'

const STATUSES = [
  'All',
  'draft',
  'ready',
  'processing',
  'analysed',
  'archived',
] as const

const LOCATIONS = ['All', 'Lagos', 'Abuja', 'Port Harcourt', 'Kano', 'Ibadan', 'Enugu'] as const

export default function Projects() {
  const { projects } = useProject()
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [statusFilter, setStatusFilter] = useState('All')
  const [locationFilter, setLocationFilter] = useState('All')
  const [search, setSearch] = useState('')

  const filtered = projects.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.location.city.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = statusFilter === 'All' || p.analysisStatus === statusFilter
    const matchesLocation =
      locationFilter === 'All' || p.location.city === locationFilter
    return matchesSearch && matchesStatus && matchesLocation
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Projects</h1>
          <p className="text-neutral-500">
            Manage your architectural projects and analyses.
          </p>
        </div>
        <Button variant="primary" onClick={() => {}}>
          <Plus className="w-4 h-4 mr-2" />
          New Project
        </Button>
      </div>

      {/* Controls */}
      <Card padding="sm" className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search projects..."
              className="w-full pl-10 pr-4 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="bg-neutral-50 border border-neutral-200 rounded-lg text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-navy-900/50"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value as any)}
            className="bg-neutral-50 border border-neutral-200 rounded-lg text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-navy-900/50"
          >
            {LOCATIONS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setView('grid')}
            className={`p-2 rounded ${view === 'grid' ? 'bg-navy-900 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'}`}
            aria-label="Grid view"
          >
            <Building2 className="w-5 h-5" />
          </button>
          <button
            onClick={() => setView('list')}
            className={`p-2 rounded ${view === 'list' ? 'bg-navy-900 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'}`}
            aria-label="List view"
          >
            <List />
          </button>
          <button
            className="p-2 rounded bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
            aria-label="Sort"
          >
            <SortAsc className="w-5 h-5" />
          </button>
          <button
            className="p-2 rounded bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
            aria-label="Filter"
          >
            <Filter className="w-5 h-5" />
          </button>
        </div>
      </Card>

      {view === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.length > 0 ? (
            filtered.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))
          ) : (
            <div className="col-span-full text-center py-16">
              <div className="w-12 h-12 rounded-full bg-neutral-100 flex items-center justify-center mx-auto text-neutral-400 mb-3">
                <Building2 className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-medium text-navy-900">No projects found</h3>
              <p className="text-xs text-neutral-500 mt-1">
                Try adjusting your search or filters.
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200">
                <th className="pb-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                  Project
                </th>
                <th className="pb-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                  Location
                </th>
                <th className="pb-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="pb-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="pb-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                  Modified
                </th>
                <th className="pb-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.length > 0 ? (
                filtered.map((p) => (
                  <tr key={p.id} className="border-b border-neutral-100 hover:bg-neutral-50">
                    <td className="py-4">
                      <p className="text-sm font-medium text-navy-900">{p.name}</p>
                      <p className="text-xs text-neutral-500">{p.description}</p>
                    </td>
                    <td className="py-4 text-sm text-neutral-600">
                      {p.location.city}, {p.location.state}
                    </td>
                    <td className="py-4 text-sm text-neutral-600">
                      {p.buildingType}
                    </td>
                    <td className="py-4">
                      <Badge
                        variant={
                          p.analysisStatus === 'analysed'
                            ? 'success'
                            : p.analysisStatus === 'archived'
                              ? 'neutral'
                              : 'warning'
                        }
                      >
                        {p.analysisStatus}
                      </Badge>
                    </td>
                    <td className="py-4 text-sm text-neutral-600">
                      {new Date(p.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => {}}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => {}}>
                          <Copy className="w-4 h-4" />
                        </Button>
                        <MoreHorizontal className="w-4 h-4 text-neutral-400" />
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-neutral-400 text-sm">
                    No projects found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function List() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
  )
}

function ProjectCard({ project }: { project: import('@/types').Project }) {
  const { setActiveProject } = useProject()
  return (
    <Card onClick={() => setActiveProject(project)} className="cursor-pointer hover:shadow-md transition-shadow group">
      <div className="h-32 bg-neutral-100 rounded-t-lg flex items-center justify-center border-b border-neutral-200 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-tr from-navy-900/10 to-transparent" />
        <Building2 className="w-10 h-10 text-neutral-400" />
        <div className="absolute top-2 right-2">
          <Badge
            variant={
              project.analysisStatus === 'analysed'
                ? 'success'
                : project.analysisStatus === 'archived'
                  ? 'neutral'
                  : 'warning'
            }
            className="text-xs"
          >
            {project.analysisStatus}
          </Badge>
        </div>
      </div>
      <div className="p-4">
        <h3 className="text-sm font-semibold text-navy-900 group-hover:text-navy-700">{project.name}</h3>
        <p className="text-xs text-neutral-500 mt-1">
          {project.location.city}, {project.location.state}
        </p>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-neutral-400">
            {new Date(project.updatedAt).toLocaleDateString()}
          </span>
          <Button variant="outline" size="sm" onClick={(e) => {
            e.stopPropagation()
            setActiveProject(project)
          }}>
            View
          </Button>
        </div>
      </div>
    </Card>
  )
}
