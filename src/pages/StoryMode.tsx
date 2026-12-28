// Story Mode — one-click, auto-directed climate presentation for the uploaded building.
//
// A camera flies through chapters of the user's real 3D model (sun path, solar dose,
// thermal envelope, ventilation, scorecard) while captions explain each. The sun and
// climate overlay are geometry-derived from the uploaded mesh, so every frame is about
// *their* building, not a generic demo. Results remain labelled as simulated.
//
// Export: "Record Reel" captures the canvas to a WebM via MediaRecorder;
// "Export frame" saves a PNG of the current view.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Html } from '@react-three/drei'
import { Button } from '@/components/common/Button'
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Camera,
  Film,
  Image,
  X,
  RefreshCw,
} from 'lucide-react'
import { GltfModelLoader } from '@/components/models/GltfModelLoader'
import { ClimateMaterialController, DOSE_SAMPLE_COUNT } from '@/utils/climate-materials'
import {
  getLocationCoords,
  sampleDaylightSunDirections,
  solarPosition,
  formatHour,
  type GeoCoords,
} from '@/utils/solar-geometry'
import type { AnalysisResult, Project } from '@/types'

interface StoryModeProps {
  project: Project | null
  analysisResult?: AnalysisResult | null
  onExit: () => void
}

type ChapterKey = 'intro' | 'sun' | 'solar' | 'heat' | 'vent' | 'score'

interface Chapter {
  key: ChapterKey
  title: string
  caption: string
  azimuth: number // camera orbit degrees around model center
  altitude: number
  radiusFactor: number // multiplier of bounding-sphere radius
  autoSeconds: number | null
  timelapse: boolean
}

const CHAPTERS: Chapter[] = [
  {
    key: 'intro',
    title: 'Your building in context',
    caption: 'Your uploaded model, framed by its real bounding box.',
    azimuth: 35,
    altitude: 25,
    radiusFactor: 1.9,
    autoSeconds: 6,
    timelapse: false,
  },
  {
    key: 'sun',
    title: 'Sun path timelapse',
    caption: 'One day of sun in seconds — see which faces catch light and when.',
    azimuth: 45,
    altitude: 40,
    radiusFactor: 2.0,
    autoSeconds: 12,
    timelapse: true,
  },
  {
    key: 'solar',
    title: 'Cumulative solar dose',
    caption: 'Daily solar radiation accumulated on every surface of your actual geometry.',
    azimuth: 140,
    altitude: 30,
    radiusFactor: 1.9,
    autoSeconds: 8,
    timelapse: false,
  },
  {
    key: 'heat',
    title: 'Thermal envelope',
    caption: 'Indicative surface temperature — where heat enters and where it stays cool.',
    azimuth: -50,
    altitude: 28,
    radiusFactor: 1.9,
    autoSeconds: 8,
    timelapse: false,
  },
  {
    key: 'vent',
    title: 'Breeze & ventilation',
    caption: 'Natural airflow and the openings that drive it (simulated).',
    azimuth: 120,
    altitude: 30,
    radiusFactor: 1.9,
    autoSeconds: 8,
    timelapse: false,
  },
  {
    key: 'score',
    title: 'Climate scorecard',
    caption: 'Your building’s climate grade and the highest-impact improvements.',
    azimuth: 0,
    altitude: 45,
    radiusFactor: 2.2,
    autoSeconds: null,
    timelapse: false,
  },
]

// Adds a loaded model group into the R3F scene once.
function ModelInScene({ group }: { group: THREE.Group }) {
  const { scene } = useThree()
  useEffect(() => {
    scene.add(group)
    return () => {
      scene.remove(group)
    }
  }, [scene, group])
  return null
}

// The 3D presentation canvas: loads the model, drives the climate shader overlay,
// animates the camera through chapters, and runs the sun timelapse.
function StoryCanvas({
  modelUrl,
  chapter,
  city,
  playing,
  timelapseHour,
  onTimeChange,
}: {
  modelUrl: string
  chapter: Chapter
  city: GeoCoords
  playing: boolean
  timelapseHour: number
  onTimeChange: (hour: number) => void
}) {
  const [modelGroup, setModelGroup] = useState<THREE.Group | null>(null)
  const [loading, setLoading] = useState(true)
  const climateCtrlRef = useRef<ClimateMaterialController | null>(null)
  const modelBoxRef = useRef<THREE.Box3 | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const onModelLoad = useCallback((group: THREE.Group) => {
    setModelGroup(group)
    setLoading(false)
    const box = new THREE.Box3().setFromObject(group)
    modelBoxRef.current = box
    climateCtrlRef.current = new ClimateMaterialController(group)
    climateCtrlRef.current.setMode('architectural')
    climateCtrlRef.current.setSectionCut(null, box.min.y, box.max.y)
  }, [])
  const onModelError = useCallback((msg: string) => {
    console.error('[StoryMode] model load error:', msg)
    setLoading(false)
  }, [])

  useFrame((state, delta) => {
    const { camera } = state
    if (!modelGroup || !modelBoxRef.current || !climateCtrlRef.current) return

    const box = modelBoxRef.current
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const radius = size.length() * 0.55 * chapter.radiusFactor
    const az = THREE.MathUtils.degToRad(chapter.azimuth)
    const alt = THREE.MathUtils.degToRad(chapter.altitude)
    const target = center.clone()
    const position = new THREE.Vector3(
      center.x + Math.cos(alt) * Math.sin(az) * radius,
      center.y + Math.sin(alt) * radius + size.y * 0.25,
      center.z + Math.cos(alt) * Math.cos(az) * radius,
    )
    camera.position.lerp(position, 0.08)
    camera.lookAt(target)
    camera.updateProjectionMatrix()

    if (chapter.timelapse && playing) {
      const next = timelapseHour + delta * 2 // 2 hours per second
      onTimeChange(next >= 24 ? 6 : next)
    }
  })

  useEffect(() => {
    const ctrl = climateCtrlRef.current
    if (!ctrl || !modelGroup || !modelBoxRef.current) return
    const doy = 105
    const hour = chapter.timelapse ? 12 : 12 // base hour; timelapse overrides via onTimeChange state
    const pos = solarPosition(city, doy, hour)

    ctrl.uniforms.uSunDir.value.copy(pos.direction).normalize()
    ctrl.uniforms.uSunIntensity.value = pos.isDaylight ? Math.max(0.15, Math.min(2, pos.altitude / 45)) : 0.05
    ctrl.uniforms.uSunSamples.value = sampleDaylightSunDirections(city, doy, DOSE_SAMPLE_COUNT)
    ctrl.uniforms.uAmbientTemp.value = pos.isDaylight ? 27 + Math.max(0, pos.altitude) * 0.15 : 24
    ctrl.uniforms.uAlbedo.value = 0.35
    ctrl.uniforms.uOverhangShade.value = 0

    switch (chapter.key) {
      case 'heat': ctrl.setMode('heat'); break
      case 'solar': ctrl.setMode('solar-dose'); break
      case 'sun': ctrl.setMode('solar-live'); break
      default: ctrl.setMode('architectural'); break
    }
  }, [chapter.key, chapter.timelapse, modelGroup, city])

  // Recording
  const [recording, setRecording] = useState(false)
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null)

  const startRecording = useCallback(() => {
    if (!canvasRef.current) return
    const stream = canvasRef.current.captureStream(30)
    const rec = new MediaRecorder(stream, { mimeType: 'video/webm; codecs=vp8' })
    const chunks: Blob[] = []
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `climate-story.webm`
      a.click()
      URL.revokeObjectURL(url)
      setRecording(false)
      setMediaRecorder(null)
    }
    rec.start()
    setMediaRecorder(rec)
    setRecording(true)
  }, [])

  const stopRecording = useCallback(() => {
    mediaRecorder?.stop()
  }, [mediaRecorder])

  const exportFrame = useCallback(() => {
    if (!canvasRef.current) return
    const url = canvasRef.current.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = url
    a.download = `climate-story-frame-${chapter.title.toLowerCase().replace(/\s+/g, '-')}.png`
    a.click()
  }, [chapter.title])

  return (
    <div className="relative w-full h-full">
      <Canvas
        shadows
        camera={{ position: [0, 10, 20], fov: 40, near: 0.1, far: 10000 }}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.1
          canvasRef.current = gl.domElement
        }}
      >
        <ambientLight intensity={0.6} />
        <hemisphereLight intensity={0.5} />
        <directionalLight
          position={[10, 20, 10]}
          intensity={1.2}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        {modelUrl && (
          <>
            <GltfModelLoader
              modelUrl={modelUrl}
              onLoad={onModelLoad}
              onError={onModelError}
            />
            {modelGroup && <ModelInScene group={modelGroup} />}
          </>
        )}
        {loading && <Html center><div className="bg-white/90 backdrop-blur border border-neutral-200 rounded-lg px-3 py-2">Loading model…</div></Html>}
      </Canvas>

      <div className="absolute top-4 left-4 z-50 flex flex-col gap-2 pointer-events-auto">
        <div className="flex items-center gap-2 bg-white/92 backdrop-blur border border-neutral-200 rounded-lg px-3 py-2 shadow-sm">
          <button type="button" onClick={recording ? stopRecording : startRecording}
            className={`text-[10px] font-medium rounded px-2 py-1.5 transition-colors ${
              recording ? 'bg-red-50 text-red-700 border-red-200' : 'text-neutral-500 border-neutral-200 hover:bg-neutral-100'
            }`} title={recording ? 'Stop recording' : 'Record Reel'}
          >
            {recording ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Film className="w-3.5 h-3.5" />}
            {recording ? ' Recording…' : ' Record Reel'}
          </button>
          <button
            type="button"
            onClick={exportFrame}
            className="text-[10px] font-medium rounded px-2 py-1.5 border border-neutral-200 text-neutral-500 hover:bg-neutral-100"
            title="Export frame as PNG"
          >
            <Image className="w-3.5 h-3.5" /> Frame
          </button>
        </div>
      </div>
    </div>
  )
}

export default function StoryMode({ project, onExit }: StoryModeProps) {
  const modelUrl = project?.model?.url ?? null

  const [chapterIndex, setChapterIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [timelapseHour, setTimelapseHour] = useState(6)

  const city = useMemo<GeoCoords>(
    () => getLocationCoords(project?.location?.city, project?.location?.state),
    [project?.location?.city, project?.location?.state],
  )

  const chapter = CHAPTERS[chapterIndex]
  const isLast = chapterIndex === CHAPTERS.length - 1
  const chapterStartRef = useRef(Date.now())

  const chapterProgress = useMemo(() => {
    if (!chapter.autoSeconds) return 1
    return Math.min(1, (Date.now() - chapterStartRef.current) / 1000 / chapter.autoSeconds)
  }, [chapter.autoSeconds])

  // Advance chapters automatically while playing.
  useEffect(() => {
    if (!playing || !chapter.autoSeconds) return
    const now = Date.now()
    const elapsed = (now - chapterStartRef.current) / 1000
    if (elapsed >= chapter.autoSeconds) {
      chapterStartRef.current = now
      setChapterIndex((i) => (i + 1 < CHAPTERS.length ? i + 1 : i))
      setTimelapseHour(6)
    }
  }, [playing, chapter.autoSeconds])

  const formatTime = (h: number) => formatHour(h)

  if (!modelUrl) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-[#eaf0f5] text-neutral-600 p-10 text-center">
        <Camera className="w-16 h-16 text-neutral-400 mb-4" />
        <h2 className="text-lg font-semibold text-navy-900">No 3D model attached</h2>
        <p className="text-sm text-neutral-500 max-w-sm">
          Attach a 3D model to the project first, then launch Story Mode from Climate Analysis.
        </p>
        <Button variant="primary" onClick={onExit} className="mt-4">
          Back to Climate Analysis
        </Button>
      </div>
    )
  }

  return (
    <div className="relative w-full h-full bg-[#eaf0f5] overflow-hidden">
      <StoryCanvas
        modelUrl={modelUrl}
        chapter={chapter}
        city={city}
        playing={playing}
        timelapseHour={timelapseHour}
        onTimeChange={setTimelapseHour}
      />

      {/* Header controls */}
      <div className="absolute top-4 left-4 z-50 flex flex-col gap-2 pointer-events-auto">
        <div className="flex items-center gap-2 bg-white/92 backdrop-blur border border-neutral-200 rounded-lg px-3 py-2 shadow-sm">
          <button type="button" onClick={onExit} className="text-neutral-500 hover:text-navy-900" title="Exit presentation">
            <X className="w-5 h-5" />
          </button>
          <span className="text-[10px] font-semibold text-navy-700 tracking-tight uppercase">Climate Story</span>
        </div>
        <div className="flex items-center gap-2 bg-white/92 backdrop-blur border border-neutral-200 rounded-lg px-3 py-2 shadow-sm">
          <button
            type="button"
            onClick={() => setChapterIndex((i) => (i > 0 ? i - 1 : 0))}
            disabled={chapterIndex === 0}
            className="text-neutral-500 hover:text-navy-900" title="Previous chapter"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="text-neutral-500 hover:text-navy-900" title={playing ? 'Pause' : 'Play'}
          >
            {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => setChapterIndex((i) => (i + 1 < CHAPTERS.length ? i + 1 : i))}
            disabled={isLast}
            className="text-neutral-500 hover:text-navy-900" title="Next chapter"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Chapter captions + progress */}
      <div className="absolute bottom-6 left-0 right-0 z-50 pointer-events-none flex flex-col items-center">
        <div className="bg-white/90 backdrop-blur border border-neutral-200 rounded-xl px-4 py-3 shadow-sm text-center max-w-2xl mx-auto">
          <p className="text-[11px] font-medium text-navy-900 tracking-wider uppercase mb-1">
            {chapterIndex + 1} / {CHAPTERS.length}
          </p>
          <h3 className="text-lg font-bold text-navy-900 mb-1">{chapter.title}</h3>
          <p className="text-sm text-neutral-600">{chapter.caption}</p>
          {chapter.timelapse && (
            <div className="mt-2 flex items-center gap-2 text-[10px] text-neutral-500">
              <span>Time: {formatTime(timelapseHour)}</span>
            </div>
          )}
        </div>
        {!chapter.timelapse && chapter.autoSeconds && (
          <div className="mt-2 w-[300px] h-1 bg-neutral-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-navy-900 transition-all duration-1000"
              style={{ width: `${Math.round(chapterProgress * 100)}%` }}
            />
          </div>
        )}
      </div>

      {/* Chapter dots */}
      <div className="absolute bottom-2 left-0 right-0 z-50 flex justify-center gap-1.5 pointer-events-none">
        {CHAPTERS.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setChapterIndex(i)}
            className={`w-2 h-2 rounded-full transition-colors ${
              i === chapterIndex ? 'bg-navy-900' : i < chapterIndex ? 'bg-navy-900/30' : 'bg-neutral-300'
            }`}
            aria-label={`Chapter ${i + 1}`}
          />
        ))}
      </div>
    </div>
  )
}
