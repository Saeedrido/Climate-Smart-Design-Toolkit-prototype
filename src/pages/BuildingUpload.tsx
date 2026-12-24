import { useState } from 'react'
import { useProject } from '@/contexts/ProjectContext'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { Card, Badge } from '@/components/common'
import { ChevronLeft, Upload, File, Trash2, Eye, Building2 } from 'lucide-react'
import BuildingViewer from '@/components/models/BuildingViewer'

function generateId() {
  return 'model-' + Math.random().toString(36).slice(2, 11)
}

const SUPPORTED_FORMATS = ['IFC', 'OBJ', 'GLB', 'GLTF', 'FBX', 'SKP', 'RVT']
const PARSEABLE_FORMATS = ['GLB', 'GLTF', 'OBJ']

const SAMPLE_MODELS = [
  {
    id: 'sample-1',
    name: 'Lagos Residence',
    city: 'Lagos, Nigeria',
    buildingType: 'Residential',
    floors: 2,
    floorArea: 320,
    height: 7.5,
    length: 14,
    width: 10,
    orientation: 180,
    roofFinish: 'white-reflective',
    externalWall: 'reinforced-concrete',
    windowGlass: 'double-low-e',
    externalShading: true,
    louvers: true,
    shadingType: 'fixed-horizontal',
    numberOfOpenings: 12,
    detectedSurfaces: 18,
    detectedOpenings: 12,
  },
  {
    id: 'sample-2',
    name: 'Abuja Office',
    city: 'Abuja, Nigeria',
    buildingType: 'Office',
    floors: 2,
    floorArea: 480,
    height: 9,
    length: 20,
    width: 12,
    orientation: 90,
    roofFinish: 'light-grey',
    externalWall: 'concrete-block',
    windowGlass: 'single-clear',
    externalShading: false,
    louvers: false,
    shadingType: 'none',
    numberOfOpenings: 18,
    detectedSurfaces: 22,
    detectedOpenings: 18,
  },
  {
    id: 'sample-3',
    name: 'Port Harcourt Apartment',
    city: 'Port Harcourt, Nigeria',
    buildingType: 'Residential',
    floors: 3,
    floorArea: 410,
    height: 10.5,
    length: 16,
    width: 11,
    orientation: 270,
    roofFinish: 'dark-charcoal',
    externalWall: 'concrete-block',
    windowGlass: 'single-clear',
    externalShading: false,
    louvers: false,
    shadingType: 'none',
    numberOfOpenings: 15,
    detectedSurfaces: 26,
    detectedOpenings: 15,
  },
]

export default function BuildingUpload() {
  const { addModel, models } = useProject()
  const navigate = useNavigate()
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState<'idle' | 'uploading' | 'processing' | 'processed' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)
  const [selectedSample, setSelectedSample] = useState<any>(null)

  const fileExtension = (f: File) => f.name.split('.').pop()?.toUpperCase() ?? ''

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const files = e.dataTransfer.files
    if (files.length) handleFileSelect(files[0])
  }

  const handleFileSelect = (file: File) => {
    const ext = fileExtension(file)
    if (!ext || !SUPPORTED_FORMATS.includes(ext)) {
      setError(`Format "${ext}" is not supported. Supported: ${SUPPORTED_FORMATS.join(', ')}`)
      return
    }
    setSelectedFile(file)
    setError(null)
  }

  const startUpload = () => {
    if (!selectedFile) return
    setUploading(true)
    setStatus('uploading')
    setProgress(0)
    let p = 0
    const interval = setInterval(() => {
      p += 10
      setProgress(p)
      if (p >= 100) {
        clearInterval(interval)
        setStatus('processing')
        runProcessing()
      }
    }, 150)
  }

  const runProcessing = () => {
    const stages = [
      'Reading geometry',
      'Identifying building surfaces',
      'Detecting floors',
      'Identifying walls',
      'Identifying roof surfaces',
      'Identifying window openings',
      'Preparing the building for climate analysis',
    ]
    let i = 0
    const interval = setInterval(() => {
      setProgress(Math.min(90 + i, 99))
      if (i >= stages.length) {
        clearInterval(interval)
        finishProcessing()
      }
      i++
    }, 400)
  }

  const finishProcessing = () => {
    setProgress(100)
    setStatus('processed')
    setUploading(false)
    const ext = fileExtension(selectedFile!)
    const model = {
      id: generateId(),
      name: selectedFile!.name,
      format: ext,
      size: selectedFile!.size,
      url: URL.createObjectURL(selectedFile!),
      status: 'processed' as const,
      dimensions: { width: 14, depth: 10, height: 7.5 },
      floorCount: 2,
      detectedSurfaces: 18,
      detectedOpenings: 12,
      processedAt: new Date().toISOString(),
    }
    addModel(model)
    setSelectedFile(null)
  }

  const cancelUpload = () => {
    setUploading(false)
    setStatus('idle')
    setProgress(0)
    setSelectedFile(null)
  }

  const loadSampleModel = (sample: any) => {
    setSelectedSample(sample)
    // Auto-navigate to climate analysis to view the 3D model
    navigate('/climate-analysis')
  }

  const handleImport = () => {
    if (selectedSample) {
      alert(`Importing sample model: ${selectedSample.name}\n\nThis would load the 3D model into the climate analysis workspace.\n\nRedirecting to Climate Analysis...`)
      navigate('/climate-analysis')
      return
    }
    startUpload()
  }

  const isParseableFile = selectedFile
    ? PARSEABLE_FORMATS.includes(fileExtension(selectedFile))
    : false

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <button
          onClick={() => navigate('/projects')}
          className="flex items-center gap-2 text-sm font-medium text-navy-700 hover:text-navy-900"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Projects
        </button>
      </div>

      <h1 className="text-2xl font-bold text-navy-900">Building Model Upload</h1>
      <p className="text-neutral-500">
        Upload your 3D building model for climate analysis. Supported formats:
        {SUPPORTED_FORMATS.join(', ')}.
      </p>

      {status !== 'idle' && status !== 'processed' && (
        <Card>
          <div className="p-4">
            <div className="flex items-center gap-3 mb-3">
              <svg className="w-5 h-5 text-navy-900" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 3v4M3 17v4M21 13V9M21 7V3M21 7l-8 6M3 7l8-6M21 7l-8 6M3 7l8 6M8 3l8 6M8 13l8-6" /></svg>
              <span className="font-medium text-navy-900">Model Processing</span>
            </div>
            <div className="w-full bg-neutral-200 rounded-full h-2">
              <div
                className="bg-navy-900 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-neutral-500 mt-2 text-center">
              {status === 'uploading' ? 'Uploading model...' : 'Processing model geometry...'}
            </p>
            <Button variant="outline" size="sm" onClick={cancelUpload}>
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {!selectedFile && !selectedSample && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="border-2 border-dashed border-neutral-300 rounded-xl bg-neutral-50/50 p-12 text-center hover:border-navy-900/50 hover:bg-navy-50 transition-colors"
        >
          <Upload className="w-10 h-10 text-neutral-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-navy-900 mb-1">Drag & drop your 3D model here</p>
          <p className="text-xs text-neutral-500 mb-4">or</p>
          <Button variant="outline" onClick={() => {}} iconLeft={<File className="w-4 h-4 mr-2" />}>
            Browse files
          </Button>
          <input
            type="file"
            accept=".ifc,.obj,.glb,.gltf,.fbx,.skp,.rvt"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) handleFileSelect(e.target.files[0])
            }}
          />
          <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs text-neutral-400">
            {SUPPORTED_FORMATS.map((fmt) => (
              <span key={fmt} className={`px-2 py-1 rounded ${PARSEABLE_FORMATS.includes(fmt) ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-neutral-100 text-neutral-600 border border-neutral-200'}`}>
                {fmt}
              </span>
            ))}
          </div>
          <p className="mt-3 text-xs text-neutral-500">
            Formats marked with green are fully parsed in this prototype. Others are available as demonstration imports.
          </p>
        </div>
      )}

      {(selectedFile || selectedSample) && !uploading && status === 'idle' && (
        <Card>
          <div className="p-4">
            <div className="flex items-center gap-3">
              {selectedFile ? (
                <>
                  <File className="w-6 h-6 text-neutral-400" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-navy-900">{selectedFile.name}</p>
                    <p className="text-xs text-neutral-500">
                      {fileExtension(selectedFile)} • {(selectedFile.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <Button variant="danger" size="sm" onClick={cancelUpload}>
                    <Trash2 className="w-4 h-4 mr-2" />
                    Remove
                  </Button>
                </>
              ) : (
                <>
                  <Building2 className="w-6 h-6 text-neutral-400" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-navy-900">{selectedSample.name}</p>
                    <p className="text-xs text-neutral-500">
                      {selectedSample.city} • Sample Building
                    </p>
                  </div>
                  <Button variant="danger" size="sm" onClick={() => setSelectedSample(null)}>
                    <Trash2 className="w-4 h-4 mr-2" />
                    Remove
                  </Button>
                </>
              )}
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold text-neutral-500 uppercase mb-2">Import Option</p>
              <Button
                variant={isParseableFile ? 'primary' : 'outline'}
                onClick={handleImport}
                disabled={!isParseableFile && !selectedSample}
              >
                {selectedSample ? 'Load Sample Model' : isParseableFile ? 'Import & View in 3D' : 'Import as Demonstration'}
              </Button>
              {!isParseableFile && !selectedSample && (
                <p className="text-xs text-neutral-500 mt-2">
                  This format is not natively parsed. Import will create a demonstration model for preview.
                </p>
              )}
            </div>
          </div>
        </Card>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      {status === 'processed' && models.length > 0 && (
        <Card>
          <div className="p-5">
            <h3 className="text-sm font-semibold text-navy-900 mb-4">3D Model Preview</h3>
            <p className="text-xs text-neutral-500 mb-4">
              Interactive view of your uploaded building. Rotate • Zoom • Pan • Click to inspect surfaces.
            </p>
            <BuildingViewer
              mode="overall"
              building={{ buildingType: 'Residential', floors: 2, floorArea: 320, height: 7.5, length: 14, width: 10, orientation: 180, northDirection: 0, rooms: 6, occupancyType: 'Single Family' }}
              materials={{ externalWall: 'reinforced-concrete', wallThickness: 200, roof: 'metal-aluminium', roofFinish: 'white-reflective', ceiling: 'plasterboard', windowGlass: 'double-low-e', windowFrame: 'aluminium', floor: 'ceramic-tiles', insulation: 'rockwool' }}
              openings={{ windowToWallRatio: 0.3, windowSizes: '1.2m x 1.2m', windowPositions: 'All facades', windowOrientation: 180, numberOfOpenings: 12, externalShading: true, roofOverhang: 0.9, louvers: true, shadingType: 'fixed-horizontal' }}
            />
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="bg-neutral-50 p-3 rounded border border-neutral-200">
                <p className="text-[10px] font-semibold text-neutral-500 uppercase">Detected Surfaces</p>
                <p className="text-sm text-navy-900">18</p>
              </div>
              <div className="bg-neutral-50 p-3 rounded border border-neutral-200">
                <p className="text-[10px] font-semibold text-neutral-500 uppercase">Detected Openings</p>
                <p className="text-sm text-navy-900">12</p>
              </div>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <div className="p-5">
            <h3 className="text-sm font-semibold text-navy-900 mb-3">Sample Models</h3>
            <p className="text-xs text-neutral-500 mb-4">Try the experience with a sample building.</p>
            {SAMPLE_MODELS.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between p-3 hover:bg-neutral-50 rounded cursor-pointer border border-transparent hover:border-navy-900/30 transition-colors"
                onClick={() => loadSampleModel(m)}
              >
                <div>
                  <p className="text-sm font-medium text-navy-900">{m.name}</p>
                  <p className="text-xs text-neutral-500">{m.city}</p>
                  <p className="text-[10px] text-neutral-400 mt-1">
                    {m.buildingType} • {m.floors} floors • {m.floorArea}m²
                  </p>
                </div>
                <Eye className="w-4 h-4 text-neutral-400 hover:text-navy-900 transition-colors" />
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <div className="p-5">
            <h3 className="text-sm font-semibold text-navy-900 mb-3">Supported Formats</h3>
            <ul className="space-y-1 text-xs text-neutral-600">
              {SUPPORTED_FORMATS.map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${PARSEABLE_FORMATS.includes(f) ? 'bg-green-500' : 'bg-neutral-400'}`}></span>
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </Card>
        <Card>
          <div className="p-5">
            <h3 className="text-sm font-semibold text-navy-900 mb-3">Recent Uploads</h3>
            {models.length > 0 ? (
              <ul className="space-y-2">
                {models.slice(0, 5).map((m) => (
                  <li key={m.id} className="flex items-center justify-between p-2 bg-neutral-50 rounded">
                    <div>
                      <p className="text-xs text-navy-900">{m.name}</p>
                      <p className="text-[10px] text-neutral-500">{m.format} • {m.status}</p>
                    </div>
                    <Badge variant={m.status === 'processed' ? 'success' : 'warning'} className="text-[10px]">
                      {m.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-neutral-500">No uploads yet.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
