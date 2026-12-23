import { useState } from 'react'
import { useProject } from '@/contexts/ProjectContext'
import { Button } from '@/components/common/Button'
import { Card } from '@/components/common/Card'
import { ChevronLeft } from 'lucide-react'

const STEPS = [
  { key: 'basic', label: 'Basic Information' },
  { key: 'building', label: 'Building Information' },
  { key: 'materials', label: 'Building Materials' },
  { key: 'openings', label: 'Openings & Shading' },
  { key: 'review', label: 'Review & Create' },
] as const

function generateId() {
  return 'proj-' + Math.random().toString(36).slice(2, 11)
}

const cities = ['Lagos', 'Abuja', 'Port Harcourt', 'Kano', 'Ibadan', 'Enugu']
const states = ['Lagos', 'FCT Abuja', 'Rivers', 'Kano', 'Oyo', 'Enugu']
const buildingTypes = [
  'Residential', 'Office', 'Retail', 'Educational', 'Healthcare', 'Hospitality', 'Industrial', 'Mixed-Use',
]

export default function NewProject() {
  const { addProject } = useProject()
  const [step, setStep] = useState<'basic' | 'building' | 'materials' | 'openings' | 'review'>('basic')
  const [form, setForm] = useState<any>({
    name: '',
    description: '',
    buildingType: 'Residential',
    location: { country: 'Nigeria', state: 'Lagos', city: 'Lagos', address: '' },
    buildingInfo: {
      buildingType: 'Residential',
      floors: 1,
      floorArea: 0,
      height: 0,
      length: 0,
      width: 0,
      orientation: 0,
      northDirection: 0,
      rooms: 0,
      occupancyType: 'Single Family',
    },
    materials: {
      externalWall: 'concrete-block',
      wallThickness: 150,
      roof: 'metal-aluminium',
      roofFinish: 'natural',
      ceiling: 'plasterboard',
      windowGlass: 'single-clear',
      windowFrame: 'aluminium',
      floor: 'ceramic-tiles',
      insulation: 'none',
    },
    openings: {
      windowToWallRatio: 0.3,
      windowSizes: '',
      windowPositions: '',
      windowOrientation: 0,
      numberOfOpenings: 0,
      externalShading: false,
      roofOverhang: 0,
      louvers: false,
      shadingType: 'none',
    },
  })

  const currentStepIndex = STEPS.findIndex((s) => s.key === step)
  const progress = ((currentStepIndex + 1) / STEPS.length) * 100

  const next = () => {
    const keys: any[] = STEPS.map((s) => s.key)
    const nextIdx = currentStepIndex + 1
    if (nextIdx < keys.length) setStep(keys[nextIdx])
  }
  const prev = () => {
    const keys: any[] = STEPS.map((s) => s.key)
    const prevIdx = currentStepIndex - 1
    if (prevIdx >= 0) setStep(keys[prevIdx])
  }

  const create = () => {
    const project: any = {
      id: generateId(),
      ...form,
      analysisStatus: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    addProject(project)
    window.alert(`Project "${project.name}" created successfully.`)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-2">
        <button
          onClick={() => {}}
          className="flex items-center gap-2 text-sm font-medium text-navy-700 hover:text-navy-900"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Projects
        </button>
      </div>

      <h1 className="text-2xl font-bold text-navy-900">Create New Project</h1>
      <p className="text-neutral-500">
        Define your building project across {STEPS.length} simple steps.
      </p>

      <div className="w-full bg-neutral-200 rounded-full h-2">
        <div
          className="bg-navy-900 h-2 rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex justify-between text-xs text-neutral-500 mt-1">
        {STEPS.map((s, i) => (
          <span key={s.key} className={`font-medium ${i <= currentStepIndex ? 'text-navy-900' : 'text-neutral-400'}`}>
            {s.label}
          </span>
        ))}
      </div>

      <Card>
        <div className="p-5">
          {step === 'basic' && <BasicStep form={form} setForm={setForm} />}
          {step === 'building' && <BuildingStep form={form} setForm={setForm} />}
          {step === 'materials' && <MaterialsStep form={form} setForm={setForm} />}
          {step === 'openings' && <OpeningsStep form={form} setForm={setForm} />}
          {step === 'review' && <ReviewStep form={form} />}
        </div>
      </Card>

      <div className="flex justify-between">
        {step !== 'basic' && (
          <Button variant="outline" onClick={prev}>
            Previous
          </Button>
        )}
        <div className="flex gap-2">
          {step !== 'review' && (
            <Button variant="primary" onClick={next} disabled={!form.name}>
              Next
            </Button>
          )}
          {step === 'review' && (
            <Button variant="primary" onClick={create} disabled={!form.name}>
              Create Project
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

function BasicStep({ form, setForm }: { form: any; setForm: any }) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-navy-900 mb-1">Project Name</label>
          <input
            className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Lekki Residence"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-navy-900 mb-1">Description</label>
          <input
            className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-navy-900 mb-1">Building Type</label>
        <select
          className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
          value={form.buildingType}
          onChange={(e) => setForm({ ...form, buildingType: e.target.value })}
        >
          {buildingTypes.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-navy-900 mb-1">Country</label>
          <input
            className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm"
            value="Nigeria"
            readOnly
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-navy-900 mb-1">State</label>
          <select
            className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
            value={form.location.state}
            onChange={(e) => setForm({ ...form, location: { ...form.location, state: e.target.value } })}
          >
            {states.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-navy-900 mb-1">City</label>
        <select
          className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
          value={form.location.city}
          onChange={(e) => setForm({ ...form, location: { ...form.location, city: e.target.value } })}
        >
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-navy-900 mb-1">Project Address</label>
        <input
          className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
          value={form.location.address}
          onChange={(e) => setForm({ ...form, location: { ...form.location, address: e.target.value } })}
          placeholder="Street address, estate, etc."
        />
      </div>
    </div>
  )
}

function BuildingStep({ form, setForm }: { form: any; setForm: any }) {
  const occupancyTypes = ['Single Family', 'Multi-Family', 'Open Plan Office', 'Cellular Office', 'Retail Store', 'Classroom', 'Clinic', 'Hotel']
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-navy-900 mb-1">Number of Floors</label>
          <input
            type="number"
            className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
            value={form.buildingInfo.floors}
            onChange={(e) => setForm({ ...form, buildingInfo: { ...form.buildingInfo, floors: Number(e.target.value) || 0 } })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-navy-900 mb-1">Total Floor Area (m²)</label>
          <input
            type="number"
            className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
            value={form.buildingInfo.floorArea}
            onChange={(e) => setForm({ ...form, buildingInfo: { ...form.buildingInfo, floorArea: Number(e.target.value) || 0 } })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-navy-900 mb-1">Building Height (m)</label>
          <input
            type="number"
            className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
            value={form.buildingInfo.height}
            onChange={(e) => setForm({ ...form, buildingInfo: { ...form.buildingInfo, height: Number(e.target.value) || 0 } })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-navy-900 mb-1">Building Length (m)</label>
          <input
            type="number"
            className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
            value={form.buildingInfo.length}
            onChange={(e) => setForm({ ...form, buildingInfo: { ...form.buildingInfo, length: Number(e.target.value) || 0 } })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-navy-900 mb-1">Building Width (m)</label>
          <input
            type="number"
            className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
            value={form.buildingInfo.width}
            onChange={(e) => setForm({ ...form, buildingInfo: { ...form.buildingInfo, width: Number(e.target.value) || 0 } })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-navy-900 mb-1">Building Orientation (degrees from North)</label>
          <input
            type="number"
            min="0"
            max="360"
            className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
            value={form.buildingInfo.orientation}
            onChange={(e) => setForm({ ...form, buildingInfo: { ...form.buildingInfo, orientation: Number(e.target.value) || 0 } })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-navy-900 mb-1">Number of Rooms</label>
          <input
            type="number"
            className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
            value={form.buildingInfo.rooms}
            onChange={(e) => setForm({ ...form, buildingInfo: { ...form.buildingInfo, rooms: Number(e.target.value) || 0 } })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-navy-900 mb-1">Occupancy Type</label>
          <select
            className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
            value={form.buildingInfo.occupancyType}
            onChange={(e) => setForm({ ...form, buildingInfo: { ...form.buildingInfo, occupancyType: e.target.value } })}
          >
            {occupancyTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  )
}

function MaterialsStep({ form, setForm }: { form: any; setForm: any }) {
  const fields = [
    { key: 'externalWall', label: 'External Wall Material', options: ['Concrete Block', 'Reinforced Concrete', 'Brick', 'Stone', 'Compressed Earth Block', 'Hollow Clay Block'] },
    { key: 'wallThickness', label: 'Wall Thickness (mm)', type: 'number' },
    { key: 'roof', label: 'Roof Material', options: ['Metal Sheet (Aluminium)', 'Metal Sheet (Zinc)', 'Clay Tiles', 'Concrete Tiles', 'Thatched', 'Flat Concrete'] },
    { key: 'roofFinish', label: 'Roof Finish / Colour', options: ['Natural (unpainted)', 'White Reflective', 'Light Grey', 'Terracotta', 'Dark Charcoal'] },
    { key: 'ceiling', label: 'Ceiling Type', options: ['Plasterboard', 'Suspended Acoustic', 'Exposed Slab', 'Timber'] },
    { key: 'windowGlass', label: 'Window Glass Type', options: ['Single Clear Glass', 'Double Glazed (Low-E)', 'Tinted Glass', 'Reflective Glass', 'Laminated Glass'] },
    { key: 'windowFrame', label: 'Window Frame Material', options: ['Aluminium', 'uPVC', 'Timber', 'Steel'] },
    { key: 'floor', label: 'Floor Material', options: ['Ceramic Tiles', 'Terrazzo', 'Polished Concrete', 'Wood', 'Marble'] },
    { key: 'insulation', label: 'Insulation Type', options: ['None', 'Fiberglass Batts', 'Rockwool', 'Expanded Polystyrene (EPS)', 'Extruded Polystyrene (XPS)', 'Reflective Foil'] },
  ]

  return (
    <div className="space-y-4">
      {fields.map((f) => {
        const val = form.materials[f.key]
        if (f.options) {
          return (
            <div key={f.key}>
              <label className="block text-sm font-medium text-navy-900 mb-1">{f.label}</label>
              <select
                className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
                value={val}
                onChange={(e) => setForm({ ...form, materials: { ...form.materials, [f.key]: e.target.value } })}
              >
                {f.options.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>
          )
        }
        return (
          <div key={f.key}>
            <label className="block text-sm font-medium text-navy-900 mb-1">{f.label}</label>
            <input
              type="number"
              className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
              value={val}
              onChange={(e) => setForm({ ...form, materials: { ...form.materials, [f.key]: Number(e.target.value) || 0 } })}
            />
          </div>
        )
      })}
    </div>
  )
}

function OpeningsStep({ form, setForm }: { form: any; setForm: any }) {
  return (
    <div className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-navy-900 mb-1">Window-to-Wall Ratio</label>
        <input
          type="number"
          min="0"
          max="1"
          step="0.05"
          className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
          value={form.openings.windowToWallRatio}
          onChange={(e) => setForm({ ...form, openings: { ...form.openings, windowToWallRatio: Number(e.target.value) || 0 } })}
        />
        <p className="text-xs text-neutral-500 mt-1">Ratio of window area to wall area (0 to 1)</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-navy-900 mb-1">Window Sizes</label>
          <input
            className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
            value={form.openings.windowSizes}
            onChange={(e) => setForm({ ...form, openings: { ...form.openings, windowSizes: e.target.value } })}
            placeholder="e.g. 1.2m x 1.2m"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-navy-900 mb-1">Window Positions</label>
          <input
            className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
            value={form.openings.windowPositions}
            onChange={(e) => setForm({ ...form, openings: { ...form.openings, windowPositions: e.target.value } })}
            placeholder="e.g. All facades"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-navy-900 mb-1">Number of Openings</label>
          <input
            type="number"
            className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
            value={form.openings.numberOfOpenings}
            onChange={(e) => setForm({ ...form, openings: { ...form.openings, numberOfOpenings: Number(e.target.value) || 0 } })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-navy-900 mb-1">Window Orientation (degrees)</label>
          <input
            type="number"
            min="0"
            max="360"
            className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
            value={form.openings.windowOrientation}
            onChange={(e) => setForm({ ...form, openings: { ...form.openings, windowOrientation: Number(e.target.value) || 0 } })}
          />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.openings.externalShading}
            onChange={(e) => setForm({ ...form, openings: { ...form.openings, externalShading: e.target.checked } })}
            className="rounded text-navy-900 focus:ring-navy-900"
          />
          <label className="text-sm text-neutral-600">External Shading Devices</label>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.openings.louvers}
            onChange={(e) => setForm({ ...form, openings: { ...form.openings, louvers: e.target.checked } })}
            className="rounded text-navy-900 focus:ring-navy-900"
          />
          <label className="text-sm text-neutral-600">Louvers</label>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-navy-900 mb-1">Roof Overhang (m)</label>
        <input
          type="number"
          step="0.1"
          className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
          value={form.openings.roofOverhang}
          onChange={(e) => setForm({ ...form, openings: { ...form.openings, roofOverhang: Number(e.target.value) || 0 } })}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-navy-900 mb-1">External Shading Type</label>
        <select
          className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
          value={form.openings.shadingType}
          onChange={(e) => setForm({ ...form, openings: { ...form.openings, shadingType: e.target.value } })}
        >
          {['None', 'Fixed Horizontal Louvers', 'Fixed Vertical Fins', 'Adjustable Louvers', 'Deep Roof Overhang', 'External Blinds'].map((t) => (
            <option key={t} value={t.toLowerCase().replace(/\s+/g, '-')}>{t}</option>
          ))}
        </select>
      </div>
    </div>
  )
}

function ReviewStep({ form }: { form: any }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-neutral-50 p-3 rounded-lg">
          <p className="text-xs font-semibold text-neutral-500 uppercase">Project Name</p>
          <p className="text-sm text-navy-900">{form.name || '—'}</p>
        </div>
        <div className="bg-neutral-50 p-3 rounded-lg">
          <p className="text-xs font-semibold text-neutral-500 uppercase">Location</p>
          <p className="text-sm text-navy-900">{form.location.city}, {form.location.state}</p>
        </div>
        <div className="bg-neutral-50 p-3 rounded-lg">
          <p className="text-xs font-semibold text-neutral-500 uppercase">Building Type</p>
          <p className="text-sm text-navy-900">{form.buildingType}</p>
        </div>
        <div className="bg-neutral-50 p-3 rounded-lg">
          <p className="text-xs font-semibold text-neutral-500 uppercase">Floors</p>
          <p className="text-sm text-navy-900">{form.buildingInfo.floors}</p>
        </div>
        <div className="bg-neutral-50 p-3 rounded-lg">
          <p className="text-xs font-semibold text-neutral-500 uppercase">Floor Area</p>
          <p className="text-sm text-navy-900">{form.buildingInfo.floorArea} m²</p>
        </div>
        <div className="bg-neutral-50 p-3 rounded-lg">
          <p className="text-xs font-semibold text-neutral-500 uppercase">Roof Material</p>
          <p className="text-sm text-navy-900">{form.materials.roof}</p>
        </div>
        <div className="bg-neutral-50 p-3 rounded-lg">
          <p className="text-xs font-semibold text-neutral-500 uppercase">Wall Material</p>
          <p className="text-sm text-navy-900">{form.materials.externalWall}</p>
        </div>
        <div className="bg-neutral-50 p-3 rounded-lg">
          <p className="text-xs font-semibold text-neutral-500 uppercase">Window Glass</p>
          <p className="text-sm text-navy-900">{form.materials.windowGlass}</p>
        </div>
        <div className="bg-neutral-50 p-3 rounded-lg">
          <p className="text-xs font-semibold text-neutral-500 uppercase">Window-to-Wall Ratio</p>
          <p className="text-sm text-navy-900">{form.openings.windowToWallRatio}</p>
        </div>
        <div className="bg-neutral-50 p-3 rounded-lg">
          <p className="text-xs font-semibold text-neutral-500 uppercase">External Shading</p>
          <p className="text-sm text-navy-900">{form.openings.externalShading ? 'Yes' : 'No'}</p>
        </div>
      </div>
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
        <p className="text-sm text-amber-800">
          All values will be used as inputs for the simulated climate analysis.
          Results are demonstration data only.
        </p>
      </div>
    </div>
  )
}
