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
} from 'lucide-react'
import BuildingViewer from '@/components/models/BuildingViewer'

export default function ProjectDetails() {
  const { projects, activeProject, setActiveProject } = useProject()
  const { id } = useParams()
  const navigate = useNavigate()

  const project = activeProject || projects.find((p) => p.id === id) || null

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
    navigate('/climate-analysis')
  }

  const handleEditProject = () => {
    alert(`Edit project: ${project.name}\nThis would open the project editor to modify all building details including materials, openings, and orientation.`)
  }

  const handleDuplicateProject = () => {
    alert(`Duplicate project: ${project.name}\nThis would create a copy of all building details with a new project ID.`)
  }

  const handleDeleteProject = () => {
    if (window.confirm(`Are you sure you want to delete "${project.name}"?`)) {
      navigate('/projects')
    }
  }

  const handleArchiveProject = () => {
    if (window.confirm(`Archive "${project.name}"?`)) {
      alert(`Project "${project.name}" has been archived.`)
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
        <div className="flex gap-2">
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
            <Button variant="primary" onClick={handleViewAnalysis} className="w-full" disabled={!project.modelId}>
              {project.modelId ? 'Run Climate Analysis' : 'Upload Model First'}
            </Button>
          </CardFooter>
        </Card>
      </div>

      {/* 3D Building Viewer */}
      <Card padding="none">
        <div className="h-[500px] bg-neutral-100 rounded-t-lg border-b border-neutral-200 overflow-hidden">
          <BuildingViewer
            mode="overall"
            building={project.buildingInfo}
            materials={project.materials}
            openings={project.openings}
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
        <div className="flex border-b border-neutral-200">
          {[ 'Overview', 'Building Model', 'Building Information', 'Materials', 'Analysis', 'Recommendations', 'Reports' ].map((tab) => (
            <button
              key={tab}
              className="px-4 py-3 text-sm font-medium border-b-2 border-transparent text-neutral-500 hover:text-navy-900 hover:bg-neutral-50 transition-colors"
              onClick={() => {}}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="p-6 text-center">
          <p className="text-neutral-500 text-sm">
            Select a tab to view detailed project information.
          </p>
        </div>
      </div>
    </div>
  )
}
