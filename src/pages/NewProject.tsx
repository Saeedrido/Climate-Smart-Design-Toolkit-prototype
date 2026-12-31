import { useRef, useState } from 'react'
import { useProject } from '@/contexts/ProjectContext'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { Card } from '@/components/common/Card'
import { ChevronLeft, File, Upload, Building2, Check } from 'lucide-react'
import { ModelProcessingLoader } from '@/components/models/ModelProcessingLoader'
import {
  WALL_MATERIALS,
  ROOF_MATERIALS,
  ROOF_FINISHES,
  CEILING_TYPES,
  WINDOW_GLASS_TYPES,
  WINDOW_FRAME_MATERIALS,
  FLOOR_MATERIALS,
  INSULATION_TYPES,
  SHADING_TYPES,
} from '@/utils/constants'
import {
  SUPPORTED_FORMATS,
  SAMPLE_MODELS,
  getFileExtension,
  sampleProjectUpdates,
  type SampleModel,
} from '@/utils/model-import'

const STEPS = [
  { key: 'basic', label: 'Basic Information' },
  { key: 'building', label: 'Building Information' },
  { key: 'materials', label: 'Building Materials' },
  { key: 'openings', label: 'Openings & Shading' },
  { key: 'model', label: 'Building Model' },
  { key: 'review', label: 'Review & Create' },
] as const

type StepKey = (typeof STEPS)[number]['key']


const cities = ['Lagos', 'Abuja', 'Port Harcourt', 'Kano', 'Ibadan', 'Enugu']
const states = ['Lagos', 'FCT Abuja', 'Rivers', 'Kano', 'Oyo', 'Enugu']
const buildingTypes = [
  'Residential', 'Office', 'Retail', 'Educational', 'Healthcare', 'Hospitality', 'Industrial', 'Mixed-Use',
]

export default function NewProject() {
  const { addProject, updateProject, uploadModelFile } = useProject()
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState<StepKey>('basic')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [selectedSample, setSelectedSample] = useState<SampleModel | null>(null)
  const [modelError, setModelError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState<any>({
    name: '',
    description: '',
    buildingType: 'Residential',
    location: { country: 'Nigeria', state: 'Lagos', city: 'Lagos', address: '' },
    buildingInfo: {
      buildingType: 'Residential',
      floors: 2,
      floorArea: 320,
      height: 7.5,
      length: 14,
      width: 10,
      orientation: 180,
      northDirection: 0,
      rooms: 6,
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
      windowSizes: '1.2m x 1.2m',
      windowPositions: 'All facades',
      windowOrientation: 180,
      numberOfOpenings: 12,
      externalShading: false,
      roofOverhang: 0.4,
      louvers: false,
      shadingType: 'none',
    },
  })

  const currentStepIndex = STEPS.findIndex((s) => s.key === step)
  const progress = ((currentStepIndex + 1) / STEPS.length) * 100

  const next = () => {
    const keys: StepKey[] = STEPS.map((s) => s.key)
    setStep(keys[Math.min(currentStepIndex + 1, keys.length - 1)])
  }
  const prev = () => {
    const keys: StepKey[] = STEPS.map((s) => s.key)
    setStep(keys[Math.max(currentStepIndex - 1, 0)])
  }

  const create = async (goToUpload: boolean) => {
    if (!form.name.trim() || creating) return
    setCreating(true)
    setModelError(null)
    try {
      const projectPayload: any = {
        id: '',
        ...form,
        buildingType: form.buildingInfo.buildingType,
        analysisStatus: 'draft',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      const created = await addProject(projectPayload)

      // Optional: attach model during creation
      if (selectedSample) {
        const patch = sampleProjectUpdates(selectedSample)
        await updateProject(created.id, { ...created, ...patch, name: created.name })
        // Samples remain frontend demo assets (no file upload). Navigate to upload page to attach a real file.
      } else if (selectedFile) {
        await uploadModelFile(created.id, selectedFile)
      }

      navigate(goToUpload ? `/building-upload?projectId=${created.id}` : `/projects/${created.id}`)
    } catch (e) {
      setModelError(e instanceof Error ? e.message : 'Failed to create project')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {creating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-sm p-6">
          <div className="relative w-full max-w-lg h-[420px] rounded-xl overflow-hidden shadow-2xl border border-sky-200/20">
            <ModelProcessingLoader
              stage={selectedFile ? `Uploading ${selectedFile.name} to server…` : 'Creating project…'}
              progress={selectedFile ? 18 : 35}
              fileName={selectedFile?.name}
              projectName={form.name}
            />
          </div>
        </div>
      )}
      <div className="flex items-center gap-2">
        <button
          onClick={() => navigate('/projects')}
          className="flex items-center gap-2 text-sm font-medium text-navy-700 hover:text-navy-900"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Projects
        </button>
      </div>

      <h1 className="text-2xl font-bold text-navy-900">Create New Project</h1>
      <p className="text-neutral-500">
        Define your building project across {STEPS.length} simple steps, including an optional 3D model.
      </p>

      <div className="w-full bg-neutral-200 rounded-full h-2">
        <div
          className="bg-navy-900 h-2 rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex justify-between text-xs text-neutral-500 gap-1">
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
          {step === 'model' && (
            <ModelStep
              form={form}
              selectedFile={selectedFile}
              setSelectedFile={setSelectedFile}
              selectedSample={selectedSample}
              setSelectedSample={setSelectedSample}
              error={modelError}
              setError={setModelError}
              fileInputRef={fileInputRef}
            />
          )}
          {step === 'review' && (
            <ReviewStep form={form} selectedFile={selectedFile} selectedSample={selectedSample} />
          )}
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
            <>
              <Button variant="outline" onClick={() => create(true)} disabled={creating}>
                Create & Upload Model
              </Button>
              <Button variant="primary" onClick={() => create(false)} disabled={creating}>
                {creating ? 'Creating...' : 'Create Project'}
              </Button>
            </>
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
          onChange={(e) =>
            setForm({
              ...form,
              buildingType: e.target.value,
              buildingInfo: { ...form.buildingInfo, buildingType: e.target.value },
            })
          }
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
    { key: 'externalWall', label: 'External Wall Material', options: WALL_MATERIALS },
    { key: 'wallThickness', label: 'Wall Thickness (mm)', type: 'number' },
    { key: 'roof', label: 'Roof Material', options: ROOF_MATERIALS },
    { key: 'roofFinish', label: 'Roof Finish / Colour', options: ROOF_FINISHES },
    { key: 'ceiling', label: 'Ceiling Type', options: CEILING_TYPES },
    { key: 'windowGlass', label: 'Window Glass Type', options: WINDOW_GLASS_TYPES },
    { key: 'windowFrame', label: 'Window Frame Material', options: WINDOW_FRAME_MATERIALS },
    { key: 'floor', label: 'Floor Material', options: FLOOR_MATERIALS },
    { key: 'insulation', label: 'Insulation Type', options: INSULATION_TYPES },
  ]

  return (
    <div className="space-y-4">
      {fields.map((f) => {
        const val = form.materials[f.key]
        if ('options' in f && f.options) {
          return (
            <div key={f.key}>
              <label className="block text-sm font-medium text-navy-900 mb-1">{f.label}</label>
              <select
                className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
                value={val}
                onChange={(e) => setForm({ ...form, materials: { ...form.materials, [f.key]: e.target.value } })}
              >
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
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
          {SHADING_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>
    </div>
  )
}

function ModelStep({
  form,
  selectedFile,
  setSelectedFile,
  selectedSample,
  setSelectedSample,
  error,
  setError,
  fileInputRef,
}: {
  form: any
  selectedFile: File | null
  setSelectedFile: (f: File | null) => void
  selectedSample: SampleModel | null
  setSelectedSample: (s: SampleModel | null) => void
  error: string | null
  setError: (e: string | null) => void
  fileInputRef: React.RefObject<HTMLInputElement>
}) {
  const handleFile = (file: File) => {
    const ext = getFileExtension(file)
    if (!SUPPORTED_FORMATS.includes(ext)) {
      setError(`Format "${ext}" is not supported. Supported: ${SUPPORTED_FORMATS.join(', ')}`)
      return
    }
    setError(null)
    setSelectedSample(null)
    setSelectedFile(file)
  }

  return (
    <div className="space-y-5">
      <div className="bg-navy-50 border border-navy-100 rounded-lg p-4">
        <p className="text-sm font-medium text-navy-900">Attach a 3D building model to this project</p>
        <p className="text-xs text-neutral-600 mt-1">
          Your model will be linked to <strong>{form.name || 'this project'}</strong> and used for the 3D view and climate analysis.
          You can skip this step and upload later from the project page.
        </p>
      </div>

      {/* Upload file */}
      <div className="border border-neutral-200 rounded-lg p-4">
        <p className="text-sm font-medium text-navy-900 mb-1">Upload a model file</p>
        <p className="text-xs text-neutral-500 mb-3">
          Supported: {SUPPORTED_FORMATS.join(', ')}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} iconLeft={<Upload className="w-4 h-4 mr-2" />}>
            Browse files
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".ifc,.obj,.glb,.gltf,.fbx,.skp,.rvt"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) handleFile(e.target.files[0])
              e.target.value = ''
            }}
          />
          {selectedFile && (
            <div className="flex items-center gap-2 text-xs text-navy-900 bg-neutral-50 border border-neutral-200 rounded px-3 py-2">
              <File className="w-4 h-4 text-neutral-500" />
              <span>{selectedFile.name}</span>
              <Check className="w-4 h-4 text-green-600" />
              <button
                onClick={() => setSelectedFile(null)}
                className="text-neutral-400 hover:text-red-600 ml-1"
                aria-label="Remove file"
              >
                ×
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Sample building */}
      <div className="border border-neutral-200 rounded-lg p-4">
        <p className="text-sm font-medium text-navy-900 mb-1">Or start with a sample building</p>
        <p className="text-xs text-neutral-500 mb-3">
          Picking a sample loads its realistic 3D building into this project.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {SAMPLE_MODELS.map((m) => (
            <button
              key={m.id}
              onClick={() => {
                setSelectedFile(null)
                setSelectedSample(selectedSample?.id === m.id ? null : m)
              }}
              className={`text-left p-3 rounded-lg border transition-colors ${
                selectedSample?.id === m.id
                  ? 'border-navy-900 bg-navy-50/50'
                  : 'border-neutral-200 hover:border-navy-900/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <Building2 className="w-4 h-4 text-navy-700" />
                {selectedSample?.id === m.id && <Check className="w-4 h-4 text-green-600" />}
              </div>
              <p className="text-xs font-semibold text-navy-900 mt-2">{m.name}</p>
              <p className="text-[10px] text-neutral-500">{m.buildingType} • {m.floors} floors</p>
            </button>
          ))}
        </div>
      </div>

      {!selectedFile && !selectedSample && (
        <p className="text-xs text-neutral-500">
          No model selected — the project will be created with a procedural 3D building based on your inputs, and you can upload a model anytime later.
        </p>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  )
}

function ReviewStep({
  form,
  selectedFile,
  selectedSample,
}: {
  form: any
  selectedFile: File | null
  selectedSample: SampleModel | null
}) {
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
          <p className="text-sm text-navy-900">{selectedSample ? selectedSample.buildingType : form.buildingType}</p>
        </div>
        <div className="bg-neutral-50 p-3 rounded-lg">
          <p className="text-xs font-semibold text-neutral-500 uppercase">Floors</p>
          <p className="text-sm text-navy-900">{selectedSample ? selectedSample.floors : form.buildingInfo.floors}</p>
        </div>
        <div className="bg-neutral-50 p-3 rounded-lg">
          <p className="text-xs font-semibold text-neutral-500 uppercase">Floor Area</p>
          <p className="text-sm text-navy-900">{selectedSample ? selectedSample.floorArea : form.buildingInfo.floorArea} m²</p>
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
        <div className="bg-neutral-50 p-3 rounded-lg md:col-span-2">
          <p className="text-xs font-semibold text-neutral-500 uppercase">3D Building Model</p>
          <p className="text-sm text-navy-900">
            {selectedFile
              ? `${selectedFile.name} (uploaded file)`
              : selectedSample
                ? `${selectedSample.name} (sample building)`
                : 'Procedural 3D building from project inputs — upload a model later anytime'}
          </p>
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
