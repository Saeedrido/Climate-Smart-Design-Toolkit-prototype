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
  if (s.includes('convert') || s.includes('blender')) return 'Rebuilding real geometry as a browser-ready GLB…'
  if (s.includes('optimis') || s.includes('optimiz')) return 'Preserving surfaces, materials, and object names…'
  if (s.includes('validat')) return 'Checking file integrity and measuring bounds…'
  if (s.includes('preview') || s.includes('ready')) return 'Preparing the 3D viewport…'
  return 'Preparing your architectural model for the 3D viewer…'
}

/**
 * Architectural blueprint loading state used while a real uploaded model is
 * uploading, converting, or being parsed by the browser. Never shows a fake
 * procedural building as a stand-in.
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
      className={`absolute inset-0 z-40 flex items-center justify-center overflow-hidden ${
        compact ? 'p-4' : 'p-6'
      }`}
      style={{
        background:
          'linear-gradient(155deg, #0d1b2e 0%, #132a44 55%, #0b1728 100%)',
      }}
      role="status"
      aria-live="polite"
    >
      {/* Blueprint drafting grid */}
      <div
        className="absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            'linear-gradient(rgba(148, 197, 255, 0.09) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 197, 255, 0.09) 1px, transparent 1px), linear-gradient(rgba(148, 197, 255, 0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 197, 255, 0.045) 1px, transparent 1px)',
          backgroundSize: '80px 80px, 80px 80px, 16px 16px, 16px 16px',
        }}
      />
      {/* Soft drafting glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 55% 45% at 50% 42%, rgba(56, 130, 214, 0.22) 0%, transparent 70%)',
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
                <stop offset="0%" stopColor="#93c5fd" />
                <stop offset="60%" stopColor="#e2f1ff" />
                <stop offset="100%" stopColor="#38bdf8" />
              </linearGradient>
            </defs>

            {/* Dimension guide lines */}
            <g stroke="rgba(147,197,253,0.35)" strokeWidth="0.8" strokeDasharray="3 4">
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
            <g stroke="rgba(147,197,253,0.55)" strokeWidth="1">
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
              stroke="rgba(125,211,252,0.65)"
              strokeWidth="1.2"
              className="bp-scan"
            />
          </svg>
        </div>

        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-sky-300/25 bg-sky-400/10 text-sky-200 text-[10px] font-semibold tracking-wider uppercase mb-3">
          <Ruler className="w-3 h-3" /> Architectural Model Preparation
        </div>

        <h3 className="text-base font-semibold text-white">
          {projectName ? `Preparing ${projectName}` : 'Preparing your building model'}
        </h3>
        <p className="text-xs text-sky-200/85 mt-1.5 leading-relaxed">
          {draftingNote(stage)}
        </p>

        {fileName && (
          <p className="text-[11px] text-slate-400 mt-2 truncate max-w-sm mx-auto" title={fileName}>
            {fileName}
          </p>
        )}

        <div className="mt-5 text-left">
          <div className="flex items-center justify-between text-[11px] mb-1.5">
            <span className="text-sky-100/90 font-medium truncate pr-3">{stage || 'Working…'}</span>
            <span className="text-sky-300 font-semibold tabular-nums">{pct}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-300 transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="mt-3 flex items-center justify-center gap-4 text-[10px] text-slate-400">
          <span className="flex items-center gap-1"><Layers className="w-3 h-3" /> Real geometry</span>
          <span className="flex items-center gap-1"><Compass className="w-3 h-3" /> GLB viewport</span>
        </div>
      </div>
    </div>
  )
}

export default ModelProcessingLoader
