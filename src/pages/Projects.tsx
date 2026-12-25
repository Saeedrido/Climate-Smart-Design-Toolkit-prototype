import { useState } from 'react'
import { useProject } from '@/contexts/ProjectContext'
import { useNavigate } from 'react-router-dom'
import { Card, Badge } from '@/components/common'
import { Button } from '@/components/common/Button'
import {
  Building2,
  Search,
  Filter,
  SortAsc,
  Plus,
  Edit,
  Copy,
  Trash2,
  Archive,
  List,
  MoreHorizontal,
  Upload,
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
  const { projects, addProject, updateProject, deleteProject, setActiveProject } = useProject()
  const navigate = useNavigate()
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [statusFilter, setStatusFilter] = useState('All')
  const [locationFilter, setLocationFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [sortAsc, setSortAsc] = useState(true)
  const [showFilters, setShowFilters] = useState(true)
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [archiveConfirmId, setArchiveConfirmId] = useState<string | null>(null)

  const filtered = projects
    .filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.location.city.toLowerCase().includes(search.toLowerCase())
      const matchesStatus = statusFilter === 'All' || p.analysisStatus === statusFilter
      const matchesLocation =
        locationFilter === 'All' || p.location.city === locationFilter
      return matchesSearch && matchesStatus && matchesLocation
    })
    .sort((a, b) => (sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)))

  const handleViewProject = (id: string) => {
    setActiveProject(projects.find((p) => p.id === id) ?? null)
    navigate(`/projects/${id}`)
  }

  const handleCreateProject = () => {
    navigate('/new-project')
  }

  const handleUploadModel = (id: string) => {
    setActiveProject(projects.find((p) => p.id === id) ?? null)
    navigate(`/building-upload?projectId=${id}`)
  }

  const handleEditProject = (id: string) => {
    handleViewProject(id)
  }

  const handleDuplicateProject = async (id: string) => {
    const project = projects.find((p) => p.id === id)
    if (!project) return
    const duplicated = {
      ...project,
      id: '',
      name: `${project.name} (Copy)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      analysisStatus: 'draft' as const,
    }
    const created = await addProject(duplicated)
    handleViewProject(created.id)
  }

  const handleArchiveProject = (id: string) => {
    setArchiveConfirmId(id)
  }

  const handleConfirmArchive = async () => {
    if (!archiveConfirmId) return
    await updateProject(archiveConfirmId, { analysisStatus: 'archived' })
    setArchiveConfirmId(null)
  }

  const handleCancelArchive = () => {
    setArchiveConfirmId(null)
  }

  const handleDeleteProject = (id: string) => {
    setDeleteConfirmId(id)
  }

  const handleConfirmDelete = async () => {
    if (!deleteConfirmId) return
    await deleteProject(deleteConfirmId)
    setDeleteConfirmId(null)
  }

  const handleCancelDelete = () => {
    setDeleteConfirmId(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Projects</h1>
          <p className="text-neutral-500">
            Manage your architectural projects and analyses.
          </p>
        </div>
        <Button variant="primary" onClick={handleCreateProject}>
          <Plus className="w-4 h-4 mr-2" />
          New Project
        </Button>
      </div>

      {/* Delete confirmation dialog */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCancelDelete} />
          <div className="bg-white rounded-lg shadow-xl p-6 w-96 relative">
            <h3 className="text-lg font-semibold text-navy-900 mb-2">Delete Project</h3>
            <p className="text-sm text-neutral-600 mb-4">
              Are you sure you want to delete this project? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={handleCancelDelete}>
                Cancel
              </Button>
              <Button variant="danger" size="sm" onClick={handleConfirmDelete}>
                Delete Project
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Archive confirmation dialog */}
      {archiveConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCancelArchive} />
          <div className="bg-white rounded-lg shadow-xl p-6 w-96 relative">
            <h3 className="text-lg font-semibold text-navy-900 mb-2">Archive Project</h3>
            <p className="text-sm text-neutral-600 mb-4">
              Archive this project? It will be moved to the archived section.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={handleCancelArchive}>
                Cancel
              </Button>
              <Button variant="outline" size="sm" onClick={handleConfirmArchive}>
                Archive Project
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Controls */}
      <Card padding="sm" className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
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
          {showFilters && (
            <>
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
            </>
          )}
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
            <List className="w-5 h-5" />
          </button>
          <button
            onClick={() => setSortAsc((s) => !s)}
            className="p-2 rounded bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
            aria-label="Sort projects by name"
            title={`Sort by name (${sortAsc ? 'A–Z' : 'Z–A'})`}
          >
            <SortAsc className="w-5 h-5" />
          </button>
          <button
            onClick={() => setShowFilters((f) => !f)}
            className={`p-2 rounded ${showFilters ? 'bg-navy-900 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'}`}
            aria-label="Toggle filters"
            title="Toggle status and location filters"
          >
            <Filter className="w-5 h-5" />
          </button>
        </div>
      </Card>

      {view === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.length > 0 ? (
            filtered.map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                onView={handleViewProject}
                onEdit={handleEditProject}
                onDuplicate={handleDuplicateProject}
                onArchive={handleArchiveProject}
                onDelete={handleDeleteProject}
                onUploadModel={handleUploadModel}
              />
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
                      <div className="flex items-center justify-end gap-2 relative">
                        <Button variant="outline" size="sm" onClick={() => handleUploadModel(p.id)}>
                          <Upload className="w-3 h-3 mr-1" /> Model
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleViewProject(p.id)} title="View project">
                          <Building2 className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleEditProject(p.id)} title="Edit project">
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDuplicateProject(p.id)} title="Duplicate project">
                          <Copy className="w-4 h-4" />
                        </Button>
                        <button
                          onClick={() => setMenuOpenId(menuOpenId === p.id ? null : p.id)}
                          className="p-2 rounded hover:bg-neutral-200 text-neutral-600"
                          aria-label="More actions"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                        {menuOpenId === p.id && (
                          <div className="absolute right-0 top-9 z-10 bg-white border border-neutral-200 rounded-lg shadow-lg py-1 w-40 text-left">
                            <button
                              onClick={() => { setMenuOpenId(null); handleUploadModel(p.id) }}
                              className="w-full px-3 py-2 text-xs hover:bg-neutral-50 text-left flex items-center gap-2"
                            >
                              <Upload className="w-3 h-3" /> Upload Model
                            </button>
                            <button
                              onClick={() => { setMenuOpenId(null); handleArchiveProject(p.id) }}
                              className="w-full px-3 py-2 text-xs hover:bg-neutral-50 text-left flex items-center gap-2"
                            >
                              <Archive className="w-3 h-3" /> Archive
                            </button>
                            <button
                              onClick={() => { setMenuOpenId(null); handleDeleteProject(p.id) }}
                              className="w-full px-3 py-2 text-xs hover:bg-red-50 text-red-700 text-left flex items-center gap-2"
                            >
                              <Trash2 className="w-3 h-3" /> Delete
                            </button>
                          </div>
                        )}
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

function ProjectCard({
  project,
  onView,
  onEdit,
  onDuplicate,
  onArchive,
  onDelete,
  onUploadModel,
}: {
  project: import('@/types').Project
  onView: (id: string) => void
  onEdit: (id: string) => void
  onDuplicate: (id: string) => void
  onArchive: (id: string) => void
  onDelete: (id: string) => void
  onUploadModel: (id: string) => void
}) {
  return (
    <Card
      onClick={() => onView(project.id)}
      className="cursor-pointer hover:shadow-md transition-shadow group border border-transparent hover:border-navy-900/30"
    >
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
          <div className="flex gap-1">
            <Button variant="outline" size="sm" onClick={(e) => {
              e.stopPropagation()
              onUploadModel(project.id)
            }}>
              <Upload className="w-3 h-3 mr-1" /> Model
            </Button>
            <Button variant="outline" size="sm" onClick={(e) => {
              e.stopPropagation()
              onView(project.id)
            }}>
              View
            </Button>
          </div>
        </div>
        <div className="mt-2 flex gap-1">
          <Button variant="ghost" size="sm" onClick={(e) => {
            e.stopPropagation()
            onEdit(project.id)
          }}>
            <Edit className="w-3 h-3" />
          </Button>
          <Button variant="ghost" size="sm" onClick={(e) => {
            e.stopPropagation()
            onDuplicate(project.id)
          }}>
            <Copy className="w-3 h-3" />
          </Button>
          <Button variant="ghost" size="sm" onClick={(e) => {
            e.stopPropagation()
            onArchive(project.id)
          }}>
            <Archive className="w-3 h-3" />
          </Button>
          <Button variant="ghost" size="sm" onClick={(e) => {
            e.stopPropagation()
            onDelete(project.id)
          }}>
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      </div>
    </Card>
  )
}
