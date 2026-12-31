import { useEffect, useMemo, useRef, useState } from 'react'
import { useProject } from '@/contexts/ProjectContext'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { Card, Badge } from '@/components/common'
import { ChevronLeft, Upload, File, Trash2, Eye, Building2, CheckCircle2, Play, RefreshCw } from 'lucide-react'
import BuildingViewer from '@/components/models/BuildingViewer'
import { ModelProcessingLoader } from '@/components/models/ModelProcessingLoader'
import {
  SUPPORTED_FORMATS,
  SAMPLE_MODELS,
  getFileExtension,
  sampleProjectUpdates,
  type SampleModel,
} from '@/utils/model-import'
import { api } from '@/services/api'
import { deriveModelKind } from '@/utils/building-model'
import type { BuildingInfo, Materials, Openings } from '@/types'

const PROCESSING_STAGES = [
  'Reading geometry',
  'Identifying building surfaces',
  'Detecting floors',
  'Identifying walls',
  'Identifying roof surfaces',
  'Identifying window openings',
  'Preparing the building for climate analysis',
]

export default function BuildingUpload() {
  const { projects, models, activeProject, setActiveProject, uploadModelFile, refreshProjects, updateProject } = useProject()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const intervalsRef = useRef<number[]>([])

  const urlProjectId = searchParams.get('projectId')
  const selectedProject = useMemo(
    () =>
      projects.find((p) => p.id === urlProjectId) ||
      (urlProjectId ? null : activeProject ?? projects[0] ?? null),
    [projects, urlProjectId, activeProject],
  )

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [selectedSample, setSelectedSample] = useState<SampleModel | null>(null)
  const [status, setStatus] = useState<'idle' | 'uploading' | 'processing' | 'processed'>('idle')
  const [progress, setProgress] = useState(0)
  const [stage, setStage] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [attachedName, setAttachedName] = useState<string | null>(null)
  const [pollingModelId, setPollingModelId] = useState<string | null>(null)

  const clearIntervals = () => {
    intervalsRef.current.forEach((id) => window.clearInterval(id))
    intervalsRef.current = []
  }

  useEffect(() => clearIntervals, [])

  // Reset local upload state whenever the target project changes
  const selectProject = (projectId: string) => {
    clearIntervals()
    setPollingModelId(null)
    setSearchParams({ projectId })
    setSelectedFile(null)
    setSelectedSample(null)
    setStatus('idle')
    setProgress(0)
    setStage('')
    setError(null)
    setAttachedName(null)
  }

  const projectModels = models.filter((m) => m.projectId === selectedProject?.id)
  const currentModel = projectModels.find((m) => m.id === selectedProject?.modelId) ?? null
  const pendingModel =
    currentModel && currentModel.processingStatus && !['Completed', 'Failed'].includes(currentModel.processingStatus)
      ? currentModel
      : null
  const processingActive = status === 'uploading' || status === 'processing' || !!pendingModel

  const preview = useMemo((): { building: BuildingInfo; materials: Materials; openings: Openings; label: string } | null => {
    if (!selectedProject) return null
    if (selectedSample) {
      const patch = sampleProjectUpdates(selectedSample)
      return {
        label: `${selectedSample.name} (sample preview for ${selectedProject.name})`,
        building: patch.buildingInfo,
        materials: { ...selectedProject.materials, ...patch.materials },
        openings: patch.openings,
      }
    }
    return {
      label: selectedProject.name,
      building: selectedProject.buildingInfo,
      materials: selectedProject.materials,
      openings: selectedProject.openings,
    }
  }, [selectedProject, selectedSample])

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) handleFileSelect(file)
  }

  const handleFileSelect = (file: File) => {
    if (!selectedProject) {
      setError('Choose a project before uploading a model.')
      return
    }
    const ext = getFileExtension(file)
    if (!SUPPORTED_FORMATS.includes(ext)) {
      setError(`Format "${ext}" is not supported. Supported: ${SUPPORTED_FORMATS.join(', ')}`)
      return
    }
    setSelectedSample(null)
    setSelectedFile(file)
    setAttachedName(null)
    setStatus('idle')
    setError(null)
  }

  // Single long-running status poller for both fresh uploads and models that
  // arrived at this page already processing (e.g. "Create & Upload Model").
  useEffect(() => {
    if (!pollingModelId) return
    let cancelled = false
    const poll = async () => {
      for (let i = 0; i < 180; i++) {
        await new Promise((r) => setTimeout(r, 2000))
        if (cancelled) return
        try {
          const m = await api.getModel(pollingModelId)
          if (cancelled) return
          setProgress(m.processingProgress ?? 0)
          setStage(m.processingStage || 'Processing model geometry...')
          if (m.processingStatus === 'Completed') {
            setProgress(100)
            setStatus('processed')
            setStage('Ready — browser GLB prepared')
            setAttachedName((prev) => prev || m.originalFileName)
            setSelectedFile(null)
            setPollingModelId(null)
            await refreshProjects()
            return
          }
          if (m.processingStatus === 'Failed') {
            setError(m.processingError || 'Model processing failed.')
            setStatus('idle')
            setPollingModelId(null)
            await refreshProjects()
            return
          }
        } catch {
          // Free hosts can briefly wake up / restart; keep polling.
        }
      }
      if (!cancelled) {
        setStage('Still preparing the model on the server — keeping watch. You can also refresh the page.')
        await refreshProjects()
      }
    }
    void poll()
    return () => { cancelled = true }
  }, [pollingModelId, refreshProjects])

  // Resume polling when navigating here while a model is already processing.
  useEffect(() => {
    if (pendingModel && !pollingModelId && status !== 'uploading') {
      setStatus('processing')
      setProgress(pendingModel.processingProgress ?? 10)
      setStage(pendingModel.processingStage || 'Converting to GLB...')
      setAttachedName((prev) => prev || pendingModel.name)
      setError(null)
      setPollingModelId(pendingModel.id)
    }
  }, [pendingModel?.id, pollingModelId, status])

  const startUpload = async () => {
    if (!selectedFile || !selectedProject) return
    clearIntervals()
    setError(null)
    setUploadingState('uploading')
    setProgress(8)
    const file = selectedFile
    try {
      const uploaded = await uploadModelFile(selectedProject.id, file)
      setProgress(uploaded.processingProgress ?? 10)
      setStage(uploaded.processingStage || 'Validating...')
      setStatus('processing')
      setPollingModelId(uploaded.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload model')
      setStatus('idle')
      setProgress(0)
    }
  }

  const setUploadingState = (next: 'uploading' | 'processing') => {
    setStatus(next)
    setProgress(0)
    setStage(next === 'uploading' ? `Uploading to ${selectedProject?.name}...` : PROCESSING_STAGES[0])
  }

  const handleReconvert = async (modelId: string) => {
    if (!selectedProject) return
    setError(null)
    clearIntervals()
    setUploadingState('processing')
    try {
      await api.reprocessModel(modelId)
      setPollingModelId(modelId)
      for (let i = 0; i < 180; i++) {
        const m = await api.getModel(modelId)
        setProgress(m.processingProgress ?? 10)
        setStage(m.processingStage || 'Converting to GLB...')
        if (m.processingStatus === 'Completed') {
          setProgress(100)
          setStatus('processed')
          setPollingModelId(null)
          setStage('Ready — GLB converted without Draco compression')
          await refreshProjects()
          return
        }
        if (m.processingStatus === 'Failed') {
          setError(m.processingError || 'Model conversion failed.')
          setStatus('idle')
          setPollingModelId(null)
          return
        }
        await new Promise(r => setTimeout(r, 2000))
      }
      setError('Conversion is taking longer than expected. Refresh the page to check status.')
      setStatus('idle')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reconvert model')
      setStatus('idle')
    }
  }

  const attachSample = async () => {
    if (!selectedProject || !selectedSample) return
    // Samples are UI-only demo presets. We update project design inputs but do NOT fake a real uploaded model.
    const patch = sampleProjectUpdates(selectedSample)
    await updateProject(selectedProject.id, { ...selectedProject, ...patch, name: selectedProject.name })
    setAttachedName(`${selectedSample.name} (sample settings applied)`)
    setStatus('idle')
    setProgress(0)
    setStage('Sample settings applied. Upload a real model file to attach a renderable building model.')
    setSelectedSample(null)
  }

  const cancelUpload = () => {
    clearIntervals()
    setPollingModelId(null)
    setSelectedFile(null)
    setSelectedSample(null)
    setStatus('idle')
    setProgress(0)
    setStage('')
    setError(null)
  }

  const goToProject3D = () => {
    if (!selectedProject) return
    setActiveProject(selectedProject)
    navigate(`/projects/${selectedProject.id}`)
  }

  const goToAnalysis = () => {
    if (!selectedProject) return
    setActiveProject(selectedProject)
    navigate('/climate-analysis')
  }

  const selectedExt = selectedFile ? getFileExtension(selectedFile) : ''
  const isRenderableFile = ['FBX','GLB','GLTF'].includes(selectedExt)
  const isAcceptedFile = SUPPORTED_FORMATS.includes(selectedExt)

  if (projects.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">Building Model Upload</h1>
        <Card>
          <div className="p-10 text-center">
            <Building2 className="w-10 h-10 text-neutral-400 mx-auto mb-3" />
            <h2 className="text-base font-semibold text-navy-900 mb-1">Create a project first</h2>
            <p className="text-sm text-neutral-500 mb-4">
              Every 3D building model belongs to a project. Create one, then upload or choose a sample model for it.
            </p>
            <Button onClick={() => navigate('/new-project')}>Create New Project</Button>
          </div>
        </Card>
      </div>
    )
  }

  if (!selectedProject) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">Building Model Upload</h1>
        <Card>
          <div className="p-10 text-center">
            <Building2 className="w-10 h-10 text-neutral-400 mx-auto mb-3" />
            <h2 className="text-base font-semibold text-navy-900 mb-1">Project not found</h2>
            <p className="text-sm text-neutral-500 mb-4">Select a valid project to attach your model to.</p>
            <Button onClick={() => navigate('/building-upload')}>Choose a Project</Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <button
          onClick={() => navigate(`/projects/${selectedProject.id}`)}
          className="flex items-center gap-2 text-sm font-medium text-navy-700 hover:text-navy-900"
        >
          <ChevronLeft className="w-4 h-4" /> Back to {selectedProject.name}
        </button>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-navy-900">Upload Building Model</h1>
        <p className="text-neutral-500">
          Models belong to a project. Choose the project below, then upload a file or use a sample building to see its 3D preview.
        </p>
      </div>

      {/* Project selection */}
      <Card>
        <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-neutral-500 uppercase mb-1">
              Project this model is for
            </label>
            <select
              value={selectedProject.id}
              onChange={(e) => selectProject(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/50"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.location.city} ({p.buildingType})
                </option>
              ))}
            </select>
            <p className="text-xs text-neutral-500 mt-2">
              {selectedProject.buildingInfo.floors} floors • {selectedProject.buildingInfo.floorArea} m² •{' '}
              {selectedProject.buildingInfo.length}m × {selectedProject.buildingInfo.width}m •{' '}
              {selectedProject.buildingInfo.orientation}° from North
            </p>
          </div>
          <div className="flex flex-col items-start md:items-end gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs text-neutral-500">Current model:</span>
              <Badge variant={currentModel ? 'success' : 'warning'}>
                {currentModel ? currentModel.name : 'None attached'}
              </Badge>
            </div>
            <Button variant="outline" size="sm" onClick={goToProject3D}>
              <Eye className="w-4 h-4 mr-2" /> View Project in 3D
            </Button>
          </div>
        </div>
      </Card>

      {/* Live 3D preview of the selected project / sample */}
      {preview && (
        <Card padding="none">
          <div className="px-5 pt-4 pb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-navy-900">
                {processingActive ? 'Preparing 3D Model' : `3D Preview — ${selectedSample ? selectedSample.name : selectedProject.name}`}
              </h3>
              <p className="text-xs text-neutral-500">
                {processingActive
                  ? 'Uploading and converting your real model — no placeholder is shown.'
                  : `${selectedSample ? 'Sample building preview before attaching to this project.' : 'Current building for this project.'} Rotate • Zoom • Pan`}
              </p>
            </div>
            <Badge variant="neutral">Simulated — Demonstration Data</Badge>
          </div>
          <div className="h-[420px] bg-neutral-100 border-y border-neutral-200 relative">
            {processingActive ? (
              <ModelProcessingLoader
                stage={stage || (status === 'uploading' ? `Uploading ${selectedFile?.name ?? 'model'}…` : 'Preparing model…')}
                progress={progress}
                fileName={selectedFile?.name || pendingModel?.name || undefined}
                projectName={selectedProject.name}
              />
            ) : (
              <BuildingViewer
                mode="normal"
                modelKind={deriveModelKind(selectedProject, currentModel)}
                modelFormat={currentModel?.format ?? null}
                modelUrl={currentModel?.url ?? null}
                fallbackModelUrl={currentModel?.status === 'processed' ? currentModel.originalUrl : null}
                fallbackModelFormat={currentModel?.status === 'processed' ? currentModel.originalFormat : null}
                building={preview.building}
                materials={preview.materials}
                openings={preview.openings}
              />
            )}
          </div>
        </Card>
      )}

      {/* Upload progress */}
      {(status === 'uploading' || status === 'processing') && (
        <Card>
          <div className="p-5">
            <div className="flex items-center gap-3 mb-3">
              <Upload className="w-5 h-5 text-navy-900" />
              <div>
                <p className="font-medium text-navy-900">
                  {status === 'uploading' ? 'Uploading model...' : 'Processing model geometry...'}
                </p>
                <p className="text-xs text-neutral-500">{stage}</p>
              </div>
            </div>
            <div className="w-full bg-neutral-200 rounded-full h-2">
              <div
                className="bg-navy-900 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex items-center justify-between mt-3">
              <span className="text-xs text-neutral-500">{progress}% complete</span>
              <Button variant="outline" size="sm" onClick={cancelUpload}>
                Cancel
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Success state */}
      {status === 'processed' && attachedName && (
        <Card>
          <div className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-green-600 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-navy-900">
                  Model attached to {selectedProject.name}
                </p>
                <p className="text-xs text-neutral-500">
                  {attachedName} • {stage}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={goToProject3D}>
                <Eye className="w-4 h-4 mr-2" /> View 3D Model
              </Button>
              <Button variant="outline" size="sm" onClick={goToAnalysis}>
                <Play className="w-4 h-4 mr-2" /> Run Climate Analysis
              </Button>
              {currentModel && currentModel.originalFormat && !['GLB', 'GLTF'].includes(currentModel.originalFormat) && (
                <Button variant="outline" size="sm" onClick={() => handleReconvert(currentModel.id)}>
                  <RefreshCw className="w-4 h-4 mr-2" /> Reconvert GLB
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={cancelUpload}>
                Upload Another
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Dropzone */}
      {status === 'idle' && !selectedFile && !selectedSample && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="border-2 border-dashed border-neutral-300 rounded-xl bg-neutral-50/50 p-10 text-center hover:border-navy-900/50 hover:bg-navy-50 transition-colors"
        >
          <Upload className="w-10 h-10 text-neutral-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-navy-900 mb-1">
            Drag & drop a 3D model for {selectedProject.name}
          </p>
          <p className="text-xs text-neutral-500 mb-4">or</p>
          <Button
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            iconLeft={<File className="w-4 h-4 mr-2" />}
          >
            Browse files
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".ifc,.obj,.glb,.gltf,.fbx,.skp,.rvt"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) handleFileSelect(e.target.files[0])
              e.target.value = ''
            }}
          />
          <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs text-neutral-400">
            {SUPPORTED_FORMATS.map((fmt) => (
              <span
                key={fmt}
                className={`px-2 py-1 rounded ${['FBX','GLB','GLTF'].includes(fmt) ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-neutral-100 text-neutral-600 border border-neutral-200'}`}
              >
                {fmt}
              </span>
            ))}
          </div>
          <p className="mt-3 text-xs text-neutral-500">
            Green formats are parsed in this prototype. Others are imported as demonstration models using the project&apos;s 3D preview.
          </p>
        </div>
      )}

      {/* Selected file or sample confirmation */}
      {status === 'idle' && (selectedFile || selectedSample) && (
        <Card>
          <div className="p-5">
            <div className="flex items-center gap-3">
              {selectedFile ? (
                <File className="w-6 h-6 text-neutral-400" />
              ) : (
                <Building2 className="w-6 h-6 text-neutral-400" />
              )}
              <div className="flex-1">
                <p className="text-sm font-medium text-navy-900">
                  {selectedFile ? selectedFile.name : selectedSample?.name}
                </p>
                <p className="text-xs text-neutral-500">
                  {selectedFile
                    ? `${getFileExtension(selectedFile)} • ${(selectedFile.size / 1024).toFixed(1)} KB`
                    : `${selectedSample?.city} • Sample Building`}
                  {' → '}
                  {selectedProject.name}
                </p>
              </div>
              <Button variant="danger" size="sm" onClick={cancelUpload}>
                <Trash2 className="w-4 h-4 mr-2" /> Remove
              </Button>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button onClick={selectedSample ? () => void attachSample() : () => void startUpload()}>
                {selectedSample
                  ? `Apply Sample Settings to ${selectedProject.name}`
                  : isRenderableFile
                    ? 'Upload & View in 3D'
                    : isAcceptedFile
                      ? 'Upload for Processing/Storage'
                      : 'Upload Model'}
              </Button>
              {!selectedSample && selectedFile && !isRenderableFile && isAcceptedFile && (
                <p className="text-xs text-amber-700">
                  This format will be stored, but browser rendering may require server-side conversion (IFC/SKP/RVT) or an OBJ loader.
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <div className="p-5">
            <h3 className="text-sm font-semibold text-navy-900 mb-1">Sample Models</h3>
            <p className="text-xs text-neutral-500 mb-3">
              Preview and attach a sample building to {selectedProject.name}.
            </p>
            <div className="space-y-1">
              {SAMPLE_MODELS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    clearIntervals()
                    setSelectedFile(null)
                    setSelectedSample(m)
                    setStatus('idle')
                    setError(null)
                  }}
                  className={`w-full flex items-center justify-between p-3 text-left hover:bg-neutral-50 rounded border transition-colors ${
                    selectedSample?.id === m.id ? 'border-navy-900 bg-navy-50/50' : 'border-transparent hover:border-navy-900/30'
                  }`}
                >
                  <div>
                    <p className="text-sm font-medium text-navy-900">{m.name}</p>
                    <p className="text-xs text-neutral-500">{m.city}</p>
                    <p className="text-[10px] text-neutral-400 mt-1">
                      {m.buildingType} • {m.floors} floors • {m.floorArea}m²
                    </p>
                  </div>
                  <Eye className="w-4 h-4 text-neutral-400" />
                </button>
              ))}
            </div>
          </div>
        </Card>
        <Card>
          <div className="p-5">
            <h3 className="text-sm font-semibold text-navy-900 mb-3">Supported Formats</h3>
            <ul className="space-y-1 text-xs text-neutral-600">
              {SUPPORTED_FORMATS.map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${['FBX','GLB','GLTF'].includes(f) ? 'bg-green-500' : 'bg-neutral-400'}`}></span>
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </Card>
        <Card>
          <div className="p-5">
            <h3 className="text-sm font-semibold text-navy-900 mb-3">
              Models in This Project
            </h3>
            {projectModels.length > 0 ? (
              <ul className="space-y-2">
                {projectModels.slice(0, 5).map((m) => (
                  <li key={m.id} className="flex items-center justify-between p-2 bg-neutral-50 rounded">
                    <div className="min-w-0">
                      <p className="text-xs text-navy-900 truncate">{m.name}</p>
                      <p className="text-[10px] text-neutral-500">{m.format} • {m.status}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={m.status === 'processed' ? 'success' : 'warning'} className="text-[10px]">
                        {m.id === selectedProject.modelId ? 'Active' : m.status}
                      </Badge>
                      <button
                        onClick={goToProject3D}
                        className="text-navy-700 hover:text-navy-900"
                        aria-label={`View ${m.name}`}
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-neutral-500">No models attached to this project yet.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
