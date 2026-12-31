import { useEffect, useState } from 'react'
import { useProject } from '@/contexts/ProjectContext'
import { useNavigate, useParams } from 'react-router-dom'
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { Badge } from '@/components/common/Badge'
import {
  ChevronLeft,
  Edit,
  Trash2,
  Copy,
  Building2,
  Upload,
} from 'lucide-react'
import BuildingViewer from '@/components/models/BuildingViewer'
import { deriveModelKind } from '@/utils/building-model'
import { persistence } from '@/services/persistence.service'
import { api } from '@/services/api'

export default function ProjectDetails() {
  const { projects, models, activeProject, setActiveProject, addProject, updateProject, deleteProject, refreshProjects } = useProject()
  const { id } = useParams()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState('')
  const [activeTab, setActiveTab] = useState('Overview')

  const project = projects.find((p) => p.id === id) ?? activeProject ?? null
  const attachedModel = models.find((m) => m.id === project?.modelId) ?? null

  useEffect(() => {
    if (project && activeProject?.id !== project.id) {
      setActiveProject(project)
    }
  }, [project?.id, activeProject?.id, setActiveProject])

  // Keep watching server-side conversion when opening a project whose model
  // is still processing (including after a page reload on a hosted deploy).
  const pendingModelId =
    attachedModel && attachedModel.processingStatus && !['Completed', 'Failed'].includes(attachedModel.processingStatus)
      ? attachedModel.id
      : null
  useEffect(() => {
    if (!pendingModelId) return
    let cancelled = false
    const poll = async () => {
      for (let i = 0; i < 180; i++) {
        await new Promise((r) => setTimeout(r, 2000))
        if (cancelled) return
        try {
          const status = await api.getModelStatus(pendingModelId)
          if (status.processingStatus === 'Completed' || status.processingStatus === 'Failed') {
            await refreshProjects()
            return
          }
        } catch { /* keep polling */ }
      }
    }
    void poll()
    return () => { cancelled = true }
  }, [pendingModelId, refreshProjects])

  if (!project) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <Building2 className="w-12 h-12 text-neutral-400 mb-3" />
        <h3 className="text-sm font-medium text-navy-900">Project not found</h3>
        <p className="text-xs text-neutral-500">The project you are looking for does not exist.</p>
        <Button variant="outline" onClick={() => navigate('/projects')} className="mt-4">
          Back to Projects
        </Button>
      </div>
    )
  }

  const handleViewAnalysis = () => {
    setActiveProject(project)
    navigate('/climate-analysis')
  }

  const handleUploadModel = () => {
    setActiveProject(project)
    navigate(`/building-upload?projectId=${project.id}`)
  }

  const handleEditProject = () => {
    setEditName(project.name)
    setEditing(true)
  }

  const handleSaveEdit = async () => {
    if (!editName.trim()) return
    await updateProject(project.id, { name: editName.trim() })
    setEditing(false)
  }

  const handleDuplicateProject = async () => {
    const copy = {
      ...project,
      id: '',
      name: `${project.name} (Copy)`,
      analysisStatus: 'draft' as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    const created = await addProject(copy)
    navigate(`/projects/${created.id}`)
  }

  const handleDeleteProject = async () => {
    if (window.confirm(`Are you sure you want to delete "${project.name}"?`)) {
      await deleteProject(project.id)
      navigate('/projects')
    }
  }

  const handleArchiveProject = async () => {
    if (window.confirm(`Archive "${project.name}"?`)) {
      await updateProject(project.id, { analysisStatus: 'archived' })
    }
  }

  const SIM_LABEL = 'Simulated — Demonstration Data'

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <button
          onClick={() => setActiveProject(null)}
          className="flex items-center gap-2 text-sm font-medium text-navy-700 hover:text-navy-900"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Projects
        </button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">{project.name}</h1>
          <p className="text-neutral-500">
            {project.location.city}, {project.location.state} • {project.buildingType}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="sm" onClick={handleUploadModel}>
            <Upload className="w-3 h-3 mr-1" />
            {project.modelId ? 'Replace Model' : 'Upload Model'}
          </Button>
          <Button variant="outline" size="sm" onClick={handleEditProject}>
            <Edit className="w-3 h-3 mr-1" />
            Edit
          </Button>
          <Button variant="outline" size="sm" onClick={handleDuplicateProject}>
            <Copy className="w-3 h-3 mr-1" />
            Duplicate
          </Button>
          <Button variant="outline" size="sm" onClick={handleArchiveProject}>
            Archive
          </Button>
          <Button variant="danger" size="sm" onClick={handleDeleteProject}>
            <Trash2 className="w-3 h-3 mr-1" />
            Delete
          </Button>
        </div>
      </div>

      {/* Project info cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Project Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Location</span>
              <span className="text-navy-900 font-medium">
                {project.location.city}, {project.location.state}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Address</span>
              <span className="text-navy-900 font-medium truncate">
                {project.location.address || 'Not specified'}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Building Type</span>
              <span className="text-navy-900 font-medium">{project.buildingType}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Occupancy</span>
              <span className="text-navy-900 font-medium">{project.buildingInfo.occupancyType}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Status</span>
              <Badge
                variant={
                  project.analysisStatus === 'analysed'
                    ? 'success'
                    : project.analysisStatus === 'archived'
                      ? 'neutral'
                      : 'warning'
                }
              >
                {project.analysisStatus}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Building Dimensions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Floors</span>
              <span className="text-navy-900 font-medium">{project.buildingInfo.floors}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Floor Area</span>
              <span className="text-navy-900 font-medium">{project.buildingInfo.floorArea} m²</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Height</span>
              <span className="text-navy-900 font-medium">{project.buildingInfo.height} m</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Length × Width</span>
              <span className="text-navy-900 font-medium">
                {project.buildingInfo.length}m × {project.buildingInfo.width}m
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Orientation</span>
              <span className="text-navy-900 font-medium">
                {project.buildingInfo.orientation}° from North
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Rooms</span>
              <span className="text-navy-900 font-medium">{project.buildingInfo.rooms}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Model Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Model Uploaded</span>
              <span className="text-navy-900 font-medium">
                {project.modelId ? 'Yes' : 'No'}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Analysis Status</span>
              <Badge
                variant={
                  project.analysisStatus === 'analysed'
                    ? 'success'
                    : project.analysisStatus === 'ready'
                      ? 'info'
                      : 'warning'
                }
              >
                {project.analysisStatus}
              </Badge>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Last Modified</span>
              <span className="text-navy-900 font-medium">
                {new Date(project.updatedAt).toLocaleDateString()}
              </span>
            </div>
          </CardContent>
          <CardFooter>
            {project.modelId ? (
              <Button variant="primary" onClick={handleViewAnalysis} className="w-full">
                Run Climate Analysis
              </Button>
            ) : (
              <Button variant="outline" onClick={handleUploadModel} className="w-full">
                <Upload className="w-4 h-4 mr-2" /> Upload Model First
              </Button>
            )}
          </CardFooter>
        </Card>
      </div>

      {/* 3D Building Viewer */}
      <Card padding="none">
        <div className="h-[500px] bg-neutral-100 rounded-t-lg border-b border-neutral-200 overflow-hidden">
          <BuildingViewer
            mode="normal"
            modelKind={deriveModelKind(project, attachedModel)}
            modelFormat={attachedModel?.format ?? null}
            modelUrl={attachedModel?.url ?? null}
            modelPending={!!attachedModel && !!attachedModel.processingStatus && !['Completed', 'Failed'].includes(attachedModel.processingStatus)}
            processingStage={attachedModel?.processingStage}
            processingProgress={attachedModel?.processingProgress}
            processingFileName={attachedModel?.name}
            fallbackModelUrl={attachedModel?.status === 'processed' ? attachedModel.originalUrl : null}
            fallbackModelFormat={attachedModel?.status === 'processed' ? attachedModel.originalFormat : null}
            building={project.buildingInfo}
            materials={project.materials}
            openings={project.openings}
            analysisResult={persistence.getAnalysisResult(project.id)}
          />
        </div>
        <div className="p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-navy-900">3D Building Model</h3>
            <p className="text-xs text-neutral-500">
              {SIM_LABEL}
            </p>
          </div>
          <div className="mt-3 flex gap-2 text-xs">
            <Badge variant="neutral">Click to inspect surfaces</Badge>
            <Badge variant="neutral">Rotate • Zoom • Pan</Badge>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="bg-white border border-neutral-200 rounded-lg">
        <div className="flex flex-wrap border-b border-neutral-200">
          {['Overview', 'Building Model', 'Building Information', 'Materials', 'Analysis', 'Recommendations', 'Reports'].map((tab) => (
            <button
              key={tab}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab
                  ? 'border-navy-900 text-navy-900 bg-navy-50/40'
                  : 'border-transparent text-neutral-500 hover:text-navy-900 hover:bg-neutral-50'
              }`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="p-6">
          {activeTab === 'Overview' && (
            <div className="space-y-3 text-sm text-neutral-600">
              <p>{project.description || 'No description provided for this project.'}</p>
              <p>
                <strong className="text-navy-900">Model:</strong>{' '}
                {project.modelId ? 'Attached and ready for 3D viewing and climate analysis' : 'Not attached yet'}
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button size="sm" onClick={handleUploadModel}>
                  <Upload className="w-4 h-4 mr-2" /> {project.modelId ? 'Replace Model' : 'Upload Model'}
                </Button>
                <Button variant="outline" size="sm" onClick={handleViewAnalysis}>
                  Run Climate Analysis
                </Button>
              </div>
            </div>
          )}
          {activeTab === 'Building Model' && (
            <div className="space-y-3 text-sm text-neutral-600">
              <p>
                <strong className="text-navy-900">Active model:</strong>{' '}
                {attachedModel ? attachedModel.name : project.modelId ?? 'None'}
              </p>
              {attachedModel && (
                <p>
                  Format: {attachedModel.format} • Detected surfaces: {attachedModel.detectedSurfaces ?? '—'} •
                  Detected openings: {attachedModel.detectedOpenings ?? '—'}
                </p>
              )}
              <Button size="sm" onClick={handleUploadModel}>
                <Upload className="w-4 h-4 mr-2" /> Upload / Replace Model
              </Button>
            </div>
          )}
          {activeTab === 'Building Information' && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              {Object.entries(project.buildingInfo).map(([key, value]) => (
                <div key={key} className="bg-neutral-50 p-3 rounded border border-neutral-200">
                  <p className="text-[10px] font-semibold text-neutral-500 uppercase">{key}</p>
                  <p className="text-navy-900 font-medium">{String(value)}</p>
                </div>
              ))}
            </div>
          )}
          {activeTab === 'Materials' && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              {Object.entries(project.materials).map(([key, value]) => (
                <div key={key} className="bg-neutral-50 p-3 rounded border border-neutral-200">
                  <p className="text-[10px] font-semibold text-neutral-500 uppercase">{key}</p>
                  <p className="text-navy-900 font-medium">{String(value)}</p>
                </div>
              ))}
            </div>
          )}
          {activeTab === 'Analysis' && (
            <div className="space-y-3 text-sm text-neutral-600">
              <p>Status: <strong className="text-navy-900">{project.analysisStatus}</strong> — simulated demonstration data only.</p>
              <Button size="sm" onClick={handleViewAnalysis}>Open Climate Analysis Workspace</Button>
            </div>
          )}
          {activeTab === 'Recommendations' && (
            <div className="space-y-3 text-sm text-neutral-600">
              <p>Review climate-responsive design recommendations generated from simulated analysis.</p>
              <Button variant="outline" size="sm" onClick={() => navigate('/recommendations')}>
                View Recommendations
              </Button>
            </div>
          )}
          {activeTab === 'Reports' && (
            <div className="space-y-3 text-sm text-neutral-600">
              <p>Generate a PDF summary report for this project.</p>
              <Button variant="outline" size="sm" onClick={() => navigate('/reports')}>
                Generate Report
              </Button>
            </div>
          )}
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/50" onClick={() => setEditing(false)} />
          <div className="bg-white rounded-lg shadow-xl p-6 w-96 relative space-y-4">
            <h3 className="text-lg font-semibold text-navy-900">Edit Project Name</h3>
            <input
              className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditing(false)}>Cancel</Button>
              <Button size="sm" onClick={handleSaveEdit}>Save Changes</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
