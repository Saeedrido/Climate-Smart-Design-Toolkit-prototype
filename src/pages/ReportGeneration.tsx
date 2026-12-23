import { useState, useEffect } from 'react'
import { Card } from '@/components/common'
import { Button } from '@/components/common/Button'
import { ChevronLeft, Download, Eye } from 'lucide-react'

const SIM_LABEL = 'Simulated — Demonstration Data'

const reportSections = [
  { id: 'overview', label: 'Project Overview', included: true },
  { id: 'location', label: 'Project Location', included: true },
  { id: 'building', label: 'Building Information', included: true },
  { id: 'materials', label: 'Building Materials', included: true },
  { id: 'orientation', label: 'Building Orientation', included: true },
  { id: 'model', label: 'Model Preview', included: true },
  { id: 'heat', label: 'Heat Analysis Findings', included: true },
  { id: 'solar', label: 'Solar Radiation Analysis', included: true },
  { id: 'ventilation', label: 'Natural Ventilation Findings', included: true },
  { id: 'cooling', label: 'Cooling Energy Estimates', included: true },
  { id: 'recommendations', label: 'Design Recommendations', included: true },
  { id: 'comparison', label: 'Project Comparison', included: false },
  { id: 'summary', label: 'Overall Performance Summary', included: true },
  { id: 'limitations', label: 'Simulation Limitations', included: true },
]

export default function ReportGeneration() {
  const [generating, setGenerating] = useState(false)

  // Initialize all included
  const [reportSectionsState, setReportSectionsState] = useState<{ [key: string]: boolean }>({})

  useEffect(() => {
    const obj: { [key: string]: boolean } = {}
    reportSections.forEach((s) => { obj[s.id] = s.included })
    setReportSectionsState(obj)
  }, [])

  const toggleSection = (id: string) => {
    setReportSectionsState((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const generatePDF = () => {
    setGenerating(true)
    setTimeout(() => {
      const content = buildReportContent()
      const blob = new Blob([content], { type: 'text/html' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'climate-smart-design-report.html'
      a.click()
      URL.revokeObjectURL(url)
      setGenerating(false)
    }, 800)
  }

  const buildReportContent = () => {
    return `<html><head><meta charset="UTF-8"><title>Climate-Smart Design Report</title></head><body><h1>Climate-Smart Design Toolkit</h1><h2>Project Report</h2><p>Generated: ${new Date().toLocaleString()}</p><p><em>${SIM_LABEL}</em></p><div id="report">${reportSections.map(s => `<h3>${s.label}</h3><p>Section content for ${s.label.toLowerCase()}.</p>`).join('')}</div></body></html>`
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

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Report Generation</h1>
          <p className="text-neutral-500">
            Generate a professional PDF report of your climate analysis results.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => {}} iconLeft={<Eye className="w-4 h-4" />}>
            View Report
          </Button>
          <Button variant="primary" onClick={generatePDF} disabled={generating} iconLeft={<Download className="w-4 h-4" />}>
            {generating ? 'Generating...' : 'Download PDF Report'}
          </Button>
        </div>
      </div>

      {/* Report sections */}
      <Card>
        <div className="p-4">
          <h3 className="text-sm font-semibold text-navy-900 mb-4">Report Contents</h3>
          <p className="text-xs text-neutral-500 mb-4">
            Select which sections to include in your report. All values are simulated demonstration data.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {reportSections.map((s) => (
              <div
                key={s.id}
                className={`flex items-center gap-2 p-2 rounded border cursor-pointer hover:bg-neutral-50 transition-colors ${reportSectionsState[s.id] !== false ? 'border-navy-900/50 bg-navy-50' : 'border-neutral-200'}`}
                onClick={() => toggleSection(s.id)}
              >
                <input
                  type="checkbox"
                  checked={reportSectionsState[s.id] !== false}
                  onChange={() => toggleSection(s.id)}
                  className="rounded text-navy-900 focus:ring-navy-900"
                />
                <span className="text-xs text-navy-900">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Preview */}
      <Card>
        <div className="p-4">
          <h3 className="text-sm font-semibold text-navy-900 mb-3">Report Preview</h3>
          <div className="h-64 bg-neutral-50 border border-neutral-200 rounded-lg p-4 overflow-y-auto text-xs">
            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold text-neutral-500 uppercase">Project Overview</p>
                <p className="text-neutral-600">Modern Residential Building — Lekki, Lagos</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-neutral-500 uppercase">Heat Analysis</p>
                <p className="text-neutral-600">Max simulated surface temp: 42.8°C (west facade)</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-neutral-500 uppercase">Cooling Energy</p>
                <p className="text-neutral-600">Estimated annual demand: 12,400 kWh</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-neutral-500 uppercase">Limitations</p>
                <p className="text-neutral-600">{SIM_LABEL}</p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Report history */}
      <Card>
        <div className="p-4">
          <h3 className="text-sm font-semibold text-navy-900 mb-3">Report History</h3>
          <div className="space-y-2">
            <div className="flex items-center justify-between p-2 bg-neutral-50 rounded">
              <div>
                <p className="text-xs text-navy-900">Lekki Residence — Climate Report</p>
                <p className="text-[10px] text-neutral-500">2026-11-20 • 12 pages</p>
              </div>
              <Button variant="outline" size="sm" iconLeft={<Download className="w-3 h-3" />}>Download</Button>
            </div>
          </div>
          <p className="mt-3 text-xs text-neutral-500">
            No previous reports found for this project.
          </p>
        </div>
      </Card>

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
        <p className="text-sm text-amber-800">
          <strong>Important:</strong> All climate values in this report are simulated demonstration data,
          not validated thermal or energy simulations. This prototype is for stakeholder demonstration only.
        </p>
      </div>
    </div>
  )
}
