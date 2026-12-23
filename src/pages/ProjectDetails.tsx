import { useProject } from '@/contexts/ProjectContext'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { Badge } from '@/components/common/Badge'
import { ChevronLeft, Trash2, Edit } from 'lucide-react'

export default function ProjectDetails() {
  const { setActiveProject } = useProject()

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <button
          onClick={() => setActiveProject(null)}
          className="flex items-center gap-2 text-sm font-medium text-navy-700 hover:text-navy-900"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Projects
        </button>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => {}}>
            <Edit className="w-4 h-4 mr-2" />
            Edit Project
          </Button>
          <Button variant="danger" size="sm" onClick={() => {}}>
            <Trash2 className="w-4 h-4 mr-2" />
            Delete
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Project Overview</CardTitle>
          <CardDescription>View and manage project details and analysis status.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Project Name</p>
              <p className="text-lg font-medium text-navy-900">—</p>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Location</p>
              <p className="text-lg font-medium text-navy-900">—</p>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Building Type</p>
              <p className="text-lg font-medium text-navy-900">—</p>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-4 text-sm">
            <Badge variant="neutral">Status: Draft</Badge>
            <Badge variant="info">Analysis: Not Started</Badge>
            <span className="text-neutral-500">Last modified: —</span>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Project Information</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-neutral-500">Enter project details to begin.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Building Model</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-neutral-500">No model uploaded yet.</p>
          </CardContent>
        </Card>
      </div>

      <div className="bg-neutral-50 border border-neutral-200 rounded-lg p-6">
        <h3 className="text-sm font-semibold text-navy-900 mb-4">Tabs</h3>
        <div className="flex gap-1">
          {[ 'Overview', 'Building Model', 'Building Information', 'Materials', 'Analysis', 'Recommendations', 'Reports' ].map((tab) => (
            <button key={tab} className="px-4 py-2 text-sm border-b-2 border-transparent text-neutral-500 hover:text-navy-900 transition-colors">
              {tab}
            </button>
          ))}
        </div>
        <p className="mt-4 text-sm text-neutral-500">
          Select a project from the list to view its details.
        </p>
      </div>
    </div>
  )
}
