import { useState, useEffect } from 'react'
import { useProject } from '@/contexts/ProjectContext'
import { useAnalysis } from '@/contexts/AnalysisContext'
import { Card } from '@/components/common'
import { CardHeader, CardTitle, CardDescription, CardContent } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import {
  ChevronLeft,
  Download,
  Eye,
  FileText,
  Building2,
} from 'lucide-react'
import { persistence } from '@/services/persistence.service'
import type { Project, AnalysisResult, Recommendation } from '@/types'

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
  const { activeProject } = useProject()
  const {
    analysisResult,
    recommendations,
    setRecommendations,
  } = useAnalysis()
  const [reportSectionsState, setReportSectionsState] = useState<{ [key: string]: boolean }>({})
  const [generating, setGenerating] = useState(false)
  const [reports, setReports] = useState<any[]>([])
  const [previewMode, setPreviewMode] = useState(false)

  useEffect(() => {
    const obj: { [key: string]: boolean } = {}
    reportSections.forEach((s) => { obj[s.id] = s.included })
    setReportSectionsState(obj)
    setReports(persistence.getReports())
  }, [])

  const toggleSection = (id: string) => {
    setReportSectionsState((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const loadPersistedRecommendations = () => {
    if (activeProject && recommendations.length === 0) {
      const persisted = persistence.getRecommendations(activeProject.id)
      if (persisted.length > 0) {
        setRecommendations(persisted)
      }
    }
  }

  useEffect(() => {
    loadPersistedRecommendations()
  }, [activeProject, recommendations, setRecommendations])

  const generatePDF = async () => {
    if (!activeProject || !analysisResult) return
    setGenerating(true)

    try {
      const { jsPDF } = await import('jspdf')

      const reportData = buildReportData(activeProject, analysisResult, recommendations)

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      })

      let y = 20
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const margin = 15
      const contentWidth = pageWidth - 2 * margin

      // Header
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(20)
      pdf.setTextColor(15, 23, 42) // navy-900
      pdf.text('Climate-Smart Design Toolkit', margin, y)
      y += 8

      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(11)
      pdf.setTextColor(71, 85, 105) // slate-500
      pdf.text('Professional Climate Analysis Report', margin, y)
      y += 6

      pdf.setFontSize(9)
      pdf.setTextColor(100, 116, 139)
      pdf.text(`Generated: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, margin, y)
      pdf.text(SIM_LABEL, margin, y + 4)
      y += 12

      // Helper to add section header
      const addSection = (title: string, icon: string) => {
        if (y > pageHeight - 40) {
          pdf.addPage()
          y = 20
        }
        pdf.setFont('helvetica', 'bold')
        pdf.setFontSize(13)
        pdf.setTextColor(15, 23, 42)
        pdf.text(`${icon}  ${title}`, margin, y)
        y += 7
        pdf.setDrawColor(15, 23, 42)
        pdf.setLineWidth(0.5)
        pdf.line(margin, y, pageWidth - margin, y)
        y += 6
      }

      const addParagraph = (text: string, size = 10, color: [number, number, number] = [71, 85, 105], bold = false) => {
        if (y > pageHeight - 30) {
          pdf.addPage()
          y = 20
        }
        pdf.setFont('helvetica', bold ? 'bold' : 'normal')
        pdf.setFontSize(size)
        pdf.setTextColor(color[0], color[1], color[2])
        const lines = pdf.splitTextToSize(text, contentWidth)
        pdf.text(lines, margin, y)
        y += lines.length * 5 + 4
      }

      const addKeyValue = (label: string, value: string) => {
        if (y > pageHeight - 25) {
          pdf.addPage()
          y = 20
        }
        pdf.setFont('helvetica', 'bold')
        pdf.setFontSize(9.5)
        pdf.setTextColor(71, 85, 105)
        pdf.text(label, margin, y)
        pdf.setFont('helvetica', 'normal')
        pdf.setTextColor(15, 23, 42)
        pdf.text(value, margin + 35, y)
        y += 6
      }

      // Section: Project Overview
      if (reportSectionsState['overview'] !== false) {
        addSection('Project Overview', '📋')
        addKeyValue('Project Name:', reportData.project.name)
        addKeyValue('Description:', reportData.project.description || 'No description provided.')
        addKeyValue('Building Type:', reportData.project.buildingType)
        addKeyValue('Analysis Status:', reportData.project.analysisStatus)
        addKeyValue('Last Modified:', new Date(reportData.project.updatedAt).toLocaleDateString())
        y += 4
      }

      // Section: Project Location
      if (reportSectionsState['location'] !== false) {
        addSection('Project Location', '📍')
        addKeyValue('Country:', reportData.project.location.country)
        addKeyValue('State:', reportData.project.location.state)
        addKeyValue('City:', reportData.project.location.city)
        addKeyValue('Address:', reportData.project.location.address || 'Not specified')
        y += 4
      }

      // Section: Building Information
      if (reportSectionsState['building'] !== false) {
        addSection('Building Information', '🏗️')
        addKeyValue('Floors:', `${reportData.project.buildingInfo.floors}`)
        addKeyValue('Floor Area:', `${reportData.project.buildingInfo.floorArea} m²`)
        addKeyValue('Height:', `${reportData.project.buildingInfo.height} m`)
        addKeyValue('Length:', `${reportData.project.buildingInfo.length} m`)
        addKeyValue('Width:', `${reportData.project.buildingInfo.width} m`)
        addKeyValue('Orientation:', `${reportData.project.buildingInfo.orientation}° from North`)
        addKeyValue('Rooms:', `${reportData.project.buildingInfo.rooms}`)
        addKeyValue('Occupancy Type:', reportData.project.buildingInfo.occupancyType)
        y += 4
      }

      // Section: Building Materials
      if (reportSectionsState['materials'] !== false) {
        addSection('Building Materials', '🧱')
        addKeyValue('External Wall:', reportData.project.materials.externalWall)
        addKeyValue('Wall Thickness:', `${reportData.project.materials.wallThickness} mm`)
        addKeyValue('Roof Material:', reportData.project.materials.roof)
        addKeyValue('Roof Finish:', reportData.project.materials.roofFinish)
        addKeyValue('Ceiling Type:', reportData.project.materials.ceiling)
        addKeyValue('Window Glass:', reportData.project.materials.windowGlass)
        addKeyValue('Window Frame:', reportData.project.materials.windowFrame)
        addKeyValue('Floor Material:', reportData.project.materials.floor)
        addKeyValue('Insulation:', reportData.project.materials.insulation)
        y += 4
      }

      // Section: Building Orientation
      if (reportSectionsState['orientation'] !== false) {
        addSection('Building Orientation', '🧭')
        addKeyValue('Building Orientation:', `${reportData.project.buildingInfo.orientation}° from North`)
        addKeyValue('North Direction:', `${reportData.project.buildingInfo.northDirection}°`)
        addKeyValue('Window Orientation:', `${reportData.project.openings.windowOrientation}°`)
        addKeyValue('Window-to-Wall Ratio:', `${(reportData.project.openings.windowToWallRatio * 100).toFixed(0)}%`)
        y += 4
      }

      // Section: Heat Analysis
      if (reportSectionsState['heat'] !== false && reportData.heat) {
        addSection('Heat Analysis Findings', '🌡️')
        addKeyValue('Min Temperature:', `${reportData.heat.minTemperature.toFixed(1)}°C`)
        addKeyValue('Max Temperature:', `${reportData.heat.maxTemperature.toFixed(1)}°C`)
        addKeyValue('Average Surface Temp:', `${reportData.heat.averageTemperature.toFixed(1)}°C`)
        addParagraph(
          `The heat analysis simulated surface temperatures across ${reportData.heat.surfaces.length} building surfaces. ` +
          `The west-facing facade recorded the highest temperature at ${reportData.heat.maxTemperature.toFixed(1)}°C, ` +
          `indicating extreme afternoon solar exposure. The north-facing shaded wall remained coolest at ` +
          `${reportData.heat.minTemperature.toFixed(1)}°C.`,
        )
        reportData.heat.surfaces.forEach((s: any) => {
          addKeyValue(`${s.name}:`, `${s.temperature.toFixed(1)}°C (${s.exposureLevel})`)
        })
        y += 4
      }

      // Section: Solar Radiation
      if (reportSectionsState['solar'] !== false && reportData.solar) {
        addSection('Solar Radiation Analysis', '☀️')
        addKeyValue('Daily Exposure:', `${reportData.solar.dailyExposure.toFixed(1)} kWh/m²`)
        addKeyValue('Morning Exposure:', `${reportData.solar.morningExposure.toFixed(1)} kWh/m²`)
        addKeyValue('Afternoon Exposure:', `${reportData.solar.afternoonExposure.toFixed(1)} kWh/m²`)
        addKeyValue('Evening Exposure:', `${reportData.solar.eveningExposure.toFixed(1)} kWh/m²`)
        addKeyValue('Shadow Length:', `${reportData.solar.shadowLength.toFixed(1)} m`)
        addParagraph(
          `Solar radiation was simulated across all facades. The west facade received the highest exposure ` +
          `(${reportData.solar.facadeExposure.west.toFixed(1)}), followed by the roof ` +
          `(${reportData.solar.facadeExposure.roof.toFixed(1)}). Afternoon exposure peaked at ` +
          `${reportData.solar.afternoonExposure.toFixed(1)} kWh/m².`,
        )
        y += 4
      }

      // Section: Natural Ventilation
      if (reportSectionsState['ventilation'] !== false && reportData.ventilation) {
        addSection('Natural Ventilation Findings', '💨')
        addKeyValue('Avg Airflow Speed:', `${reportData.ventilation.averageAirflowSpeed.toFixed(1)} m/s`)
        addKeyValue('Cross-Ventilation:', reportData.ventilation.crossVentilationOpportunities.length > 0 ? 'Good' : 'Limited')
        addKeyValue('Inlet Markers:', `${reportData.ventilation.inletMarkers.length}`)
        addKeyValue('Outlet Markers:', `${reportData.ventilation.outletMarkers.length}`)
        addParagraph(
          `Natural ventilation was assessed for cross-ventilation opportunities. ` +
          `${reportData.ventilation.crossVentilationOpportunities.length} opportunity(ies) identified. ` +
          `${reportData.ventilation.poorlyVentilatedSpaces.length} space(s) identified with limited airflow. ` +
          `Average simulated airflow speed: ${reportData.ventilation.averageAirflowSpeed.toFixed(1)} m/s.`,
        )
        y += 4
      }

      // Section: Cooling Energy
      if (reportSectionsState['cooling'] !== false && reportData.cooling) {
        addSection('Cooling Energy Estimates', '❄️')
        addKeyValue('Annual Cooling Demand:', `${reportData.cooling.annualDemand.toFixed(0)} kWh`)
        addKeyValue('Estimated Annual Cost:', `₦${reportData.cooling.estimatedCost.toLocaleString()}`)
        addKeyValue('Electricity Tariff:', `₦${reportData.cooling.electricityTariff}/kWh`)
        addKeyValue('Comfort Score:', `${reportData.cooling.comfortScore.toFixed(0)} / 100`)
        addParagraph(
          `Simulated annual cooling demand: ${reportData.cooling.annualDemand.toFixed(0)} kWh. ` +
          `Estimated annual cooling cost: ₦${reportData.cooling.estimatedCost.toLocaleString()}. ` +
          `An improved design could reduce demand to ${reportData.cooling.improvedDesign.annualDemand.toFixed(0)} kWh, ` +
          `saving approximately ₦${(reportData.cooling.estimatedCost - reportData.cooling.improvedDesign.estimatedCost).toLocaleString()} per year.`,
        )
        y += 4
      }

      // Section: Design Recommendations
      if (reportSectionsState['recommendations'] !== false && reportData.recommendations.length > 0) {
        addSection('Design Recommendations', '💡')
        reportData.recommendations.forEach((rec: any, i: number) => {
          if (y > pageHeight - 50) {
            pdf.addPage()
            y = 20
          }
          pdf.setFont('helvetica', 'bold')
          pdf.setFontSize(10.5)
          pdf.setTextColor(15, 23, 42)
          pdf.text(`${i + 1}. ${rec.title}`, margin, y)
          y += 5
          pdf.setFont('helvetica', 'normal')
          pdf.setFontSize(9)
          pdf.setTextColor(71, 85, 105)
          pdf.text(`Severity: ${rec.severity}  |  Priority: #${rec.priority}  |  Status: ${rec.status}`, margin, y)
          y += 4
          pdf.text(`Problem: ${rec.problem}`, margin, y)
          y += 4
          pdf.text(`Solution: ${rec.suggestedSolution}`, margin, y)
          y += 4
          pdf.text(`Expected Benefit: ${rec.expectedBenefit}`, margin, y)
          y += 6
        })
        y += 2
      }

      // Section: Overall Performance Summary
      if (reportSectionsState['summary'] !== false) {
        addSection('Overall Performance Summary', '📊')
        const criticalCount = recommendations.filter(
          (r: any) => (r.severity === 'high' || r.severity === 'critical') && r.status !== 'resolved' && r.status !== 'dismissed',
        ).length
        addKeyValue('Overall Rating:', reportData.cooling ? 'B+' : 'N/A')
        addKeyValue('Critical Issues:', `${criticalCount} require attention`)
        addKeyValue(
          'Estimated Savings:',
          reportData.cooling ? `${((reportData.cooling.improvedDesign.savings / reportData.cooling.annualDemand) * 100).toFixed(0)}%` : 'N/A',
        )
        addParagraph(
          `Based on the simulated climate analysis, the building shows ` +
          `${criticalCount} critical issue(s) requiring attention. ` +
          `Implementing the recommended improvements could reduce cooling energy demand by approximately ` +
          `${reportData.cooling ? ((reportData.cooling.improvedDesign.savings / reportData.cooling.annualDemand) * 100).toFixed(0) : 0}%.`,
        )
        y += 4
      }

      // Section: Simulation Limitations
      if (reportSectionsState['limitations'] !== false) {
        addSection('Important Simulation Limitations', '⚠️')
        addParagraph(
          'All climate calculations, environmental results, heat maps, solar exposure, ventilation airflow, ' +
          'and cooling energy estimates in this report are SIMULATED DEMONSTRATION DATA. ' +
          'This prototype does NOT perform scientifically validated CFD, thermal, or energy simulations. ' +
          'Results are illustrative estimates only and should not be used for actual building design decisions ' +
          'without validation by qualified professionals using certified simulation tools such as Ladybug Tools, ' +
          'Radiance, EnergyPlus, or CFD software.',
        )
        addParagraph(
          'The architecture is designed so real analysis engines can replace the mock services in future production versions. ' +
          'Actual building performance will vary based on local microclimate, construction quality, occupancy patterns, ' +
          'and many other factors not captured in this demonstration.',
        )
        y += 4
      }

      // Save report to persistence
      const reportId = `rep-${Date.now()}`
      const reportRecord = {
        id: reportId,
        projectId: activeProject.id,
        title: `${activeProject.name} — Climate Analysis Report`,
        generatedAt: new Date().toISOString(),
        sections: Object.keys(reportSectionsState).filter((k) => reportSectionsState[k] !== false),
      }
      persistence.addReport(reportRecord)
      persistence.addActivity({
        id: `act-${Date.now()}`,
        projectId: activeProject.id,
        type: 'report_generated',
        description: `PDF report generated for ${activeProject.name}`,
        timestamp: new Date().toISOString(),
      })
      setReports(persistence.getReports())

      const fileName = `climate-smart-report-${activeProject.name.replace(/\s+/g, '-').toLowerCase()}.pdf`
      pdf.save(fileName)
      setGenerating(false)
    } catch (err) {
      console.error('PDF generation failed:', err)
      setGenerating(false)
      alert('Failed to generate PDF report. Please try again.')
    }
  }

  const buildReportData = (project: Project, result: AnalysisResult, recs: Recommendation[]) => {
    return {
      project,
      heat: result.heat,
      solar: result.solar,
      ventilation: result.ventilation,
      cooling: result.cooling,
      recommendations: recs,
    }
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

      <h1 className="text-2xl font-bold text-navy-900">Report Generation</h1>
      <p className="text-neutral-500">
        Generate a professional PDF report of your climate analysis results.
      </p>

      {!activeProject && (
        <div className="text-center py-12">
          <Building2 className="w-10 h-10 text-neutral-400 mx-auto mb-3" />
          <h3 className="text-sm font-medium text-navy-900">Select a project first</h3>
          <p className="text-xs text-neutral-500">Open a project from the Projects page to generate its report.</p>
        </div>
      )}

      {activeProject && (
        <>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-navy-900">Generate Report — {activeProject.name}</h2>
              <p className="text-xs text-neutral-500">
                All climate values are simulated demonstration data. Not validated thermal simulations.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPreviewMode(!previewMode)}
                iconLeft={<Eye className="w-3 h-3" />}
              >
                {previewMode ? 'Hide Preview' : 'View Report Preview'}
              </Button>
              <Button
                variant="primary"
                onClick={generatePDF}
                disabled={generating || !analysisResult}
                iconLeft={<Download className="w-4 h-4" />}
              >
                {generating ? 'Generating PDF...' : 'Download PDF Report'}
              </Button>
            </div>
          </div>

          {!analysisResult && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <p className="text-sm text-amber-800">
                Run the climate analysis first to generate a report with analysis results.
              </p>
            </div>
          )}

          {/* Report Contents */}
          <Card>
            <div className="p-4">
              <h3 className="text-sm font-semibold text-navy-900 mb-4">Report Contents</h3>
              <p className="text-xs text-neutral-500 mb-4">
                Select which sections to include in your report.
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

          {/* Report Preview */}
          {previewMode && analysisResult && (
            <Card>
              <CardHeader>
                <CardTitle>Report Preview</CardTitle>
                <CardDescription>
                  Simulated report content for {activeProject.name} — {activeProject.location.city},{' '}
                  {activeProject.location.state}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80 bg-neutral-50 border border-neutral-200 rounded-lg p-4 overflow-y-auto text-xs space-y-4">
                  {reportSectionsState['overview'] !== false && (
                    <div>
                      <p className="text-xs font-semibold text-neutral-500 uppercase">Project Overview</p>
                      <p className="text-neutral-600">
                        {activeProject.name} — {activeProject.buildingType} at{' '}
                        {activeProject.location.city}, {activeProject.location.state}
                      </p>
                    </div>
                  )}
                  {reportSectionsState['heat'] !== false && analysisResult.heat && (
                    <div>
                      <p className="text-xs font-semibold text-neutral-500 uppercase">Heat Analysis</p>
                      <p className="text-neutral-600">
                        Max simulated surface temp: {analysisResult.heat.maxTemperature.toFixed(1)}°C • Min: {' '}
                        {analysisResult.heat.minTemperature.toFixed(1)}°C • Avg: {' '}
                        {analysisResult.heat.averageTemperature.toFixed(1)}°C
                      </p>
                    </div>
                  )}
                  {reportSectionsState['solar'] !== false && analysisResult.solar && (
                    <div>
                      <p className="text-xs font-semibold text-neutral-500 uppercase">Solar Radiation</p>
                      <p className="text-neutral-600">
                        Daily exposure: {analysisResult.solar.dailyExposure.toFixed(1)} kWh/m²
                      </p>
                    </div>
                  )}
                  {reportSectionsState['ventilation'] !== false && analysisResult.ventilation && (
                    <div>
                      <p className="text-xs font-semibold text-neutral-500 uppercase">Natural Ventilation</p>
                      <p className="text-neutral-600">
                        Avg airflow speed: {analysisResult.ventilation.averageAirflowSpeed.toFixed(1)} m/s
                      </p>
                    </div>
                  )}
                  {reportSectionsState['cooling'] !== false && analysisResult.cooling && (
                    <div>
                      <p className="text-xs font-semibold text-neutral-500 uppercase">Cooling Energy</p>
                      <p className="text-neutral-600">
                        Annual demand: {analysisResult.cooling.annualDemand.toFixed(0)} kWh • Est. cost: ₦{analysisResult.cooling.estimatedCost.toLocaleString()}
                      </p>
                    </div>
                  )}
                  {reportSectionsState['recommendations'] !== false && recommendations.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-neutral-500 uppercase">Design Recommendations</p>
                      <p className="text-neutral-600">
                        {recommendations.length} recommendation(s) generated from simulated analysis.
                      </p>
                    </div>
                  )}
                  {reportSectionsState['limitations'] !== false && (
                    <div>
                      <p className="text-xs font-semibold text-neutral-500 uppercase">Simulation Limitations</p>
                      <p className="text-neutral-600">
                        {SIM_LABEL} — Illustrative estimates only, not validated simulations.
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Report History */}
          <Card>
            <CardHeader>
              <CardTitle>Report History</CardTitle>
              <CardDescription>Previously generated reports for this project.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {reports.filter((r: any) => r.projectId === activeProject.id).length > 0 ? (
                  reports
                    .filter((r: any) => r.projectId === activeProject.id)
                    .map((r: any) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between p-2 bg-neutral-50 rounded"
                      >
                        <div>
                          <p className="text-xs text-navy-900">{r.title}</p>
                          <p className="text-[10px] text-neutral-500">
                            {new Date(r.generatedAt).toLocaleDateString()} • {r.sections.length} sections
                          </p>
                        </div>
                        <Button variant="outline" size="sm" iconLeft={<FileText className="w-3 h-3" />}>
                          View
                        </Button>
                      </div>
                    ))
                ) : (
                  <p className="text-xs text-neutral-500 text-center py-4">
                    No previous reports found for this project.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <p className="text-sm text-amber-800">
              <strong>Important:</strong> All climate values in this report are simulated demonstration data,
              not validated thermal or energy simulations. This prototype is for stakeholder demonstration only.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
