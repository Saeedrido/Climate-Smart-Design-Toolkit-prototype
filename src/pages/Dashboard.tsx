import { useProject } from '@/contexts/ProjectContext'
import { useNavigate } from 'react-router-dom'
import { Card, StatCard, Badge } from '@/components/common'
import { CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import {
  Building2,
  Thermometer,
  Clock,
  Cloud,
  Upload,
  Plus,
  ArrowRight,
  Sun,
} from 'lucide-react'

export default function Dashboard() {
  const { projects, activeProject } = useProject()
  const navigate = useNavigate()

  const totalProjects = projects.length
  const analysed = projects.filter((p) => p.analysisStatus === 'analysed').length
  const awaiting = projects.filter(
    (p) => p.analysisStatus === 'ready' || p.analysisStatus === 'processing',
  ).length

  const recent = [...projects].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  ).slice(0, 5)

  const handleViewProject = (id: string) => {
    navigate(`/projects/${id}`)
  }

  const handleCreateProject = () => {
    navigate('/new-project')
  }

  const handleUploadModel = () => {
    const target = activeProject ?? projects[0]
    navigate(target ? `/building-upload?projectId=${target.id}` : '/building-upload')
  }

  const handleRunAnalysis = () => {
    if (projects.length === 0) {
      alert('Please create a project first before running climate analysis.')
      return
    }
    navigate('/climate-analysis')
  }

  const SIMULATION_LABEL = 'Simulated — Demonstration Data'

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Dashboard</h1>
          <p className="text-neutral-500">
            Welcome back. Here's an overview of your climate-smart design projects.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" iconLeft={<Plus className="w-4 h-4 mr-2" />} onClick={handleCreateProject}>
            New Project
          </Button>
          <Button iconLeft={<Upload className="w-4 h-4 mr-2" />} onClick={handleUploadModel}>
            Upload Model
          </Button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Projects"
          value={totalProjects}
          subtitle="Across all locations"
          icon={<Building2 className="w-5 h-5" />}
        />
        <StatCard
          title="Completed Analyses"
          value={analysed}
          subtitle="Simulated results available"
          trend={{ label: '12% this month', positive: true }}
          icon={<Thermometer className="w-5 h-5" />}
        />
        <StatCard
          title="Awaiting Analysis"
          value={awaiting}
          subtitle="Ready for climate analysis"
          icon={<Clock className="w-5 h-5" />}
        />
        <StatCard
          title="Avg Simulated Temp"
          value="28.4°C"
          subtitle="Average surface temperature"
          icon={<Sun className="w-5 h-5" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent projects */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Projects</CardTitle>
            <CardDescription>
              Your most recently modified projects.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recent.length > 0 ? (
                recent.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-neutral-50 transition-colors cursor-pointer border border-transparent hover:border-navy-900/30"
                    onClick={() => handleViewProject(p.id)}
                  >
                    <div className="w-10 h-10 rounded bg-neutral-100 flex items-center justify-center text-neutral-500">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-navy-900 truncate">
                        {p.name}
                      </p>
                      <p className="text-xs text-neutral-500 truncate">
                        {p.location.city}, {p.location.state}
                      </p>
                      <div className="mt-1 flex items-center gap-1">
                        <Badge variant="neutral" className="text-xs">
                          {p.buildingType}
                        </Badge>
                        <Badge
                          variant={
                            p.analysisStatus === 'analysed'
                              ? 'success'
                              : 'warning'
                          }
                          className="text-xs"
                        >
                          {p.analysisStatus}
                        </Badge>
                      </div>
                    </div>
                    <ArrowRight className="w-3 h-3 text-neutral-300" />
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-neutral-400 text-sm">
                  <p>No projects yet.</p>
                  <Button variant="outline" size="sm" onClick={handleCreateProject} className="mt-3">
                    Create your first project
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Sample building visual */}
        <Card>
          <CardHeader>
            <CardTitle>Sample Analysed Building</CardTitle>
            <CardDescription>
              Representative building with simulated heat analysis applied.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video bg-neutral-100 rounded-lg flex items-center justify-center border border-neutral-200 relative overflow-hidden">
              {/* Simulated building footprint with heat zones */}
              <div className="w-full h-full relative">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-200 via-red-500 to-blue-200 opacity-60 rounded-lg" />
                <div className="absolute top-1/4 left-1/4 w-1/2 h-1/2 bg-blue-400/30 rounded animate-pulse" />
                <div className="absolute bottom-1/4 right-1/4 w-1/3 h-1/3 bg-orange-500/40 rounded" />
                <div className="absolute top-1/6 right-1/6 w-1/4 h-1/4 bg-red-500/30 rounded" />
                <div className="absolute bottom-1/3 left-1/3 w-1/5 h-1/5 bg-green-400/30 rounded" />
                <div className="absolute inset-0 flex items-end justify-center pb-4">
                  <div className="text-xs text-navy-900/70 font-medium">
                    Simulated heat map — {new Date().toLocaleDateString()}
                  </div>
                </div>
              </div>
              <div className="absolute top-3 right-3 flex gap-1">
                <Badge variant="danger" className="text-xs">Hot</Badge>
                <Badge variant="warning" className="text-xs">Warm</Badge>
                <Badge variant="neutral" className="text-xs">Moderate</Badge>
                <Badge variant="info" className="text-xs">Cool</Badge>
              </div>
              <div className="absolute bottom-3 left-3 text-[10px] text-neutral-500">
                {SIMULATION_LABEL}
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button variant="outline" size="sm" className="w-full" onClick={handleRunAnalysis}>
              View Analysis
            </Button>
          </CardFooter>
        </Card>

        {/* Quick actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Get started with your next design.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <Button
                variant="primary"
                className="w-full justify-start gap-2"
                onClick={handleCreateProject}
              >
                <Plus className="w-4 h-4" />
                Create New Project
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                onClick={handleUploadModel}
              >
                <Upload className="w-4 h-4" />
                Upload Building Model
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                onClick={handleRunAnalysis}
              >
                <Cloud className="w-4 h-4" />
                Run Climate Analysis
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
