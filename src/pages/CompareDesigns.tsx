import { Card } from '@/components/common'
import { Button } from '@/components/common/Button'
import { ChevronLeft, BarChart3, RefreshCw } from 'lucide-react'

export default function CompareDesigns() {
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
          <h1 className="text-2xl font-bold text-navy-900">Compare Designs</h1>
          <p className="text-neutral-500">
            Compare alternative building design configurations side by side.
          </p>
        </div>
        <Button variant="outline" onClick={() => {}} iconLeft={<RefreshCw className="w-4 h-4" />}>
          Reset Comparison
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <Card>
            <div className="p-4">
              <h3 className="text-sm font-semibold text-navy-900 mb-3">Design A — Existing</h3>
              <p className="text-xs text-neutral-500 mb-3">Baseline building configuration.</p>
              <div className="space-y-3">
                <ComparisonRow label="Orientation" value="180° (South-facing)" />
                <ComparisonRow label="Roof Material" value="Metal Sheet (Zinc)" />
                <ComparisonRow label="Window Glass" value="Single Clear Glass" />
                <ComparisonRow label="Shading" value="None" />
                <ComparisonRow label="Insulation" value="None" />
              </div>
            </div>
          </Card>
          <Card>
            <div className="p-4">
              <h3 className="text-sm font-semibold text-navy-900 mb-3">Solar Exposure — Design A</h3>
              <div className="aspect-square bg-neutral-100 rounded-lg border border-neutral-200 flex items-center justify-center">
                <BarChart3 className="w-12 h-12 text-neutral-400" />
              </div>
              <p className="text-xs text-neutral-500 mt-2 text-center">Simulated solar exposure map</p>
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <div className="p-4">
              <h3 className="text-sm font-semibold text-navy-900 mb-3">Design B — Improved</h3>
              <p className="text-xs text-neutral-500 mb-3">Climate-responsive design configuration.</p>
              <div className="space-y-3">
                <ComparisonRow label="Orientation" value="90° (East-facing)" improvement="-15%" />
                <ComparisonRow label="Roof Material" value="Metal Sheet (Aluminium) + Reflective" improvement="-22%" />
                <ComparisonRow label="Window Glass" value="Double Glazed (Low-E)" improvement="-18%" />
                <ComparisonRow label="Shading" value="Fixed Vertical Fins" improvement="-31%" />
                <ComparisonRow label="Insulation" value="Rockwool" improvement="-25%" />
              </div>
            </div>
          </Card>
          <Card>
            <div className="p-4">
              <h3 className="text-sm font-semibold text-navy-900 mb-3">Solar Exposure — Design B</h3>
              <div className="aspect-square bg-green-50 rounded-lg border border-green-200 flex items-center justify-center">
                <BarChart3 className="w-12 h-12 text-green-600" />
              </div>
              <p className="text-xs text-green-700 mt-2 text-center">Simulated solar exposure map (improved)</p>
            </div>
          </Card>
        </div>
      </div>

      {/* Comparison metrics */}
      <Card>
        <div className="p-4">
          <h3 className="text-sm font-semibold text-navy-900 mb-4">Performance Comparison</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200">
                  <th className="pb-3 font-medium text-neutral-500 uppercase tracking-wider">Metric</th>
                  <th className="pb-3 font-medium text-neutral-500 uppercase tracking-wider">Design A</th>
                  <th className="pb-3 font-medium text-neutral-500 uppercase tracking-wider">Design B</th>
                  <th className="pb-3 font-medium text-neutral-500 uppercase tracking-wider text-right">Improvement</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-neutral-100">
                  <td className="py-3 text-neutral-600">Solar Exposure</td>
                  <td className="py-3 text-navy-900">High</td>
                  <td className="py-3 text-navy-900">Moderate</td>
                  <td className="py-3 text-right"><span className="text-green-600 font-medium">-31%</span></td>
                </tr>
                <tr className="border-b border-neutral-100">
                  <td className="py-3 text-neutral-600">Heat Gain</td>
                  <td className="py-3 text-navy-900">High</td>
                  <td className="py-3 text-navy-900">Moderate</td>
                  <td className="py-3 text-right"><span className="text-green-600 font-medium">-26%</span></td>
                </tr>
                <tr className="border-b border-neutral-100">
                  <td className="py-3 text-neutral-600">Natural Ventilation</td>
                  <td className="py-3 text-navy-900">Limited</td>
                  <td className="py-3 text-navy-900">Good</td>
                  <td className="py-3 text-right"><span className="text-green-600 font-medium">+42%</span></td>
                </tr>
                <tr className="border-b border-neutral-100">
                  <td className="py-3 text-neutral-600">Annual Cooling Energy</td>
                  <td className="py-3 text-navy-900">12,400 kWh</td>
                  <td className="py-3 text-navy-900">8,900 kWh</td>
                  <td className="py-3 text-right"><span className="text-green-600 font-medium">-28%</span></td>
                </tr>
                <tr>
                  <td className="py-3 text-neutral-600">Estimated Cooling Cost</td>
                  <td className="py-3 text-navy-900">₦2,597,800</td>
                  <td className="py-3 text-navy-900">₦1,866,200</td>
                  <td className="py-3 text-right"><span className="text-green-600 font-medium">-28%</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </Card>

      <div className="bg-navy-900 rounded-xl p-6 text-white">
        <h3 className="text-sm font-semibold mb-2">Summary</h3>
        <p className="text-sm text-neutral-200 mb-3">
          <strong>Design B performs better</strong> under the simulated assumptions, with
          lower solar exposure, reduced heat gain, improved ventilation, and ~28% lower
          estimated cooling energy demand.
        </p>
        <p className="text-xs text-neutral-400">
          {SIM_LABEL}. Results are illustrative estimates only.
        </p>
      </div>
    </div>
  )
}

function ComparisonRow({ label, value, improvement }: { label: string; value: string; improvement?: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-neutral-500">{label}</span>
      <div className="flex items-center gap-2">
        <span className="text-navy-900 font-medium">{value}</span>
        {improvement && (
          <span className="text-xs text-green-600 bg-green-50 px-1.5 py-0.5 rounded">{improvement}</span>
        )}
      </div>
    </div>
  )
}

const SIM_LABEL = 'Simulated — Demonstration Data'
