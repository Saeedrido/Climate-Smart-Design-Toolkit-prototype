import { useEffect, useState } from 'react'
import { Ruler, Layers, Compass } from 'lucide-react'

interface ModelProcessingLoaderProps {
  stage?: string
  progress?: number
  fileName?: string
  projectName?: string
  compact?: boolean
}

/** Stage-specific drafting note shown under the architectural wireframe. */
function draftingNote(stage = '') {
  const s = stage.toLowerCase()
  if (s.includes('upload')) return 'Transferring the source model to the server…'
  if (s.includes('import')) return 'Reading real building geometry from the source file…'
  if (s.includes('material') || s.includes('surface')) return 'Preserving surfaces, materials, and object names…'
  if (s.includes('writing') || s.includes('convert') || s.includes('blender')) return 'Rebuilding real geometry as a browser-ready GLB…'
  if (s.includes('verif')) return 'Verifying converted geometry and bounds…'
  if (s.includes('optimis') || s.includes('optimiz')) return 'Optimising the model for interactive viewing…'
  if (s.includes('validat')) return 'Checking file integrity and measuring bounds…'
  if (s.includes('preview') || s.includes('ready')) return 'Preparing the 3D viewport…'
  return 'Preparing your architectural model for the 3D viewer…'
}

/**
 * Light-theme architectural loading state used while a real uploaded model is
 * uploading, converting, or being parsed by the browser. Matches the app's
 * neutral-50 surface; never shows a fake procedural building as a stand-in.
 */
export function ModelProcessingLoader({
  stage = 'Preparing model…',
  progress = 0,
  fileName,
  projectName,
  compact = false,
}: ModelProcessingLoaderProps) {
  const [draw, setDraw] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setDraw(true))
    return () => cancelAnimationFrame(id)
  }, [])

  const pct = Math.max(0, Math.min(100, Math.round(progress || 0)))

  return (
    <div
      className={`absolute inset-0 z-40 flex items-center justify-center overflow-hidden bg-neutral-50 ${
        compact ? 'p-4' : 'p-6'
      }`}
      role="status"
      aria-live="polite"
    >
      {/* Subtle blueprint drafting grid on the same light canvas as the app */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(rgba(15, 23, 42, 0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(15, 23, 42, 0.055) 1px, transparent 1px), linear-gradient(rgba(15, 23, 42, 0.022) 1px, transparent 1px), linear-gradient(90deg, rgba(15, 23, 42, 0.022) 1px, transparent 1px)',
          backgroundSize: '80px 80px, 80px 80px, 16px 16px, 16px 16px',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 55% 45% at 50% 42%, rgba(191, 219, 254, 0.24) 0%, transparent 72%)',
        }}
      />

      <div className={`relative z-10 w-full ${compact ? 'max-w-sm' : 'max-w-md'} text-center`}>
        {/* Animated axonometric architectural wireframe */}
        <div className={`relative mx-auto ${compact ? 'w-40 h-32' : 'w-52 h-40'} mb-4`}>
          <svg
            viewBox="0 0 240 180"
            className="w-full h-full overflow-visible"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="bpStroke" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0f172a" />
                <stop offset="60%" stopColor="#1e3a5f" />
                <stop offset="100%" stopColor="#0284c7" />
              </linearGradient>
            </defs>

            {/* Dimension guide lines */}
            <g stroke="rgba(15,23,42,0.22)" strokeWidth="0.8" strokeDasharray="3 4">
              <line x1="40" y1="152" x2="205" y2="152" />
              <line x1="40" y1="146" x2="40" y2="158" />
              <line x1="205" y1="146" x2="205" y2="158" />
              <line x1="214" y1="60" x2="214" y2="132" />
              <line x1="208" y1="60" x2="220" y2="60" />
              <line x1="208" y1="132" x2="220" y2="132" />
            </g>

            {/* Building massing — isometric outline draws itself continuously */}
            <g
              stroke="url(#bpStroke)"
              strokeWidth="1.7"
              strokeLinejoin="round"
              strokeLinecap="round"
              style={{
                strokeDasharray: draw ? '620' : '0 620',
                transition: 'stroke-dasharray 2.4s ease-in-out',
              }}
            >
              {/* Roof plane */}
              <path d="M40 72 L120 28 L200 72 L120 116 Z" />
              {/* Left wall */}
              <path d="M40 72 L40 132 L120 176 L120 116" />
              {/* Right wall */}
              <path d="M200 72 L200 132 L120 176" />
              {/* Roof ridge / parapet detail */}
              <path d="M72 54 L152 98" strokeWidth="1" opacity="0.75" />
              <path d="M88 90 L168 46" strokeWidth="1" opacity="0.75" />
            </g>

            {/* Floor slab / window grid lines */}
            <g stroke="rgba(15,23,42,0.35)" strokeWidth="1">
              <path d="M40 102 L120 146 L200 102" />
              <path d="M60 110 L60 128 M84 123 L84 141 M156 123 L156 141 M180 110 L180 128" />
              <path d="M68 87 L148 131 M96 72 L176 116" opacity="0.5" />
            </g>

            {/* Animated elevation sweep */}
            <line
              x1="20"
              y1="20"
              x2="220"
              y2="160"
              stroke="rgba(2,132,199,0.55)"
              strokeWidth="1.2"
              className="bp-scan"
            />
          </svg>
        </div>

        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-sky-200 bg-sky-50 text-sky-800 text-[10px] font-semibold tracking-wider uppercase mb-3">
          <Ruler className="w-3 h-3" /> Architectural Model Preparation
        </div>

        <h3 className="text-base font-semibold text-navy-900">
          {projectName ? `Preparing ${projectName}` : 'Preparing your building model'}
        </h3>
        <p className="text-xs text-neutral-600 mt-1.5 leading-relaxed">
          {draftingNote(stage)}
        </p>

        {fileName && (
          <p className="text-[11px] text-neutral-500 mt-2 truncate max-w-sm mx-auto" title={fileName}>
            {fileName}
          </p>
        )}

        <div className="mt-5 text-left">
          <div className="flex items-center justify-between text-[11px] mb-1.5">
            <span className="text-neutral-700 font-medium truncate pr-3">{stage || 'Working…'}</span>
            <span className="text-navy-900 font-semibold tabular-nums">{pct}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-neutral-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-navy-900 via-sky-700 to-sky-500 transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="mt-3 flex items-center justify-center gap-4 text-[10px] text-neutral-500">
          <span className="flex items-center gap-1"><Layers className="w-3 h-3" /> Real geometry</span>
          <span className="flex items-center gap-1"><Compass className="w-3 h-3" /> GLB viewport</span>
        </div>
      </div>
    </div>
  )
}

export default ModelProcessingLoader
