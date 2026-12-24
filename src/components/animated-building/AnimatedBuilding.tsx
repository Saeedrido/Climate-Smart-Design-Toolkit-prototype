// Animated glass-and-steel skyscraper for the login page's left panel.
// Individual glass panes extrude outward in a sequential wave (push/pull),
// while the whole structure gently bobs up and down.
// Only transform/opacity properties are animated for 60fps performance.
// Respects prefers-reduced-motion.
import { useEffect, useState } from 'react'

export function AnimatedBuilding() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const paneCount = 24
  const floorCount = 12
  const paneWidth = 22
  const paneHeight = 28
  const gap = 4

  const baseX = 140
  const baseY = 420

  return (
    <svg
      className="absolute inset-0 w-full h-full overflow-hidden"
      viewBox="0 0 480 900"
      preserveAspectRatio="none"
      style={{ overflow: 'visible' }}
    >
      <defs>
        <filter id="paneGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Sky gradient background for left panel */}
      <rect width="480" height="900" fill="#080c14" />
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="60%" stopColor="#080c14" />
          <stop offset="100%" stopColor="#05070a" />
        </linearGradient>
      </defs>
      <rect width="480" height="900" fill="url(#skyGrad)" opacity={0.85} />

      {/* Distant faint city silhouette */}
      <rect x={20} y={620} width={120} height={120} fill="#030507" opacity={0.4} />
      <rect x={160} y={680} width={100} height={60} fill="#030507" opacity={0.3} />
      <rect x={280} y={700} width={140} height={40} fill="#030507" opacity={0.25} />
      <rect x={340} y={740} width={100} height={20} fill="#030507" opacity={0.2} />

      {/* Steel frame structure */}
      <g stroke="#1e293b" strokeWidth="2" fill="none" opacity={0.6}>
        <line x1={baseX} y1={baseY} x2={baseX + 120} y2={baseY - 320} />
        <line x1={baseX} y1={baseY} x2={baseX + 140} y2={baseY - 280} />
        <line x1={baseX + 140} y1={baseY - 280} x2={baseX + 260} y2={baseY - 560} />
        <line x1={baseX + 260} y1={baseY - 560} x2={baseX + 280} y2={baseY - 520} />
      </g>

      {/* Animated glass facade */}
      <g
        transform={`translate(${baseX}, ${baseY}) scale(0.85)`}
        className="animate-building"
      >
        {Array.from({ length: floorCount }).map((_, f) => {
          const floorY = -f * (paneHeight + gap)
          return (
            <g key={f}>
              {Array.from({ length: paneCount }).map((_, p) => {
                const paneX = p * (paneWidth + gap)
                const delay = p * 0.05 + f * 0.025
                return (
                  <rect
                    key={p}
                    x={paneX}
                    y={floorY}
                    width={paneWidth}
                    height={paneHeight}
                    rx={2}
                    fill="#334155"
                    stroke="#475569"
                    strokeWidth={1}
                    className="glass-pane"
                    style={
                      mounted
                        ? {
                            animation: `panePushPull 5s ease-in-out ${delay}s infinite alternate`,
                          }
                        : { animation: 'none' }
                    }
                  />
                )
              })}
            </g>
          )
        })}
      </g>

      {/* Roof / crown */}
      <rect
        x={baseX + 20}
        y={baseY - floorCount * (paneHeight + gap) - 40}
        width={240}
        height={16}
        fill="#0f172a"
        opacity={0.9}
      />
      <rect
        x={baseX + 60}
        y={baseY - floorCount * (paneHeight + gap) - 32}
        width={160}
        height={8}
        fill="#334155"
        opacity={0.8}
      />

      {/* Fade mask: building fades into right panel background along inner edge */}
      <rect
        x={280}
        y={0}
        width={200}
        height={900}
        fill="url(#fadeMask)"
        pointerEvents="none"
      />
      <defs>
        <linearGradient id="fadeMask" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#080c14" stopOpacity="0" />
          <stop offset="40%" stopColor="#080c14" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#080c14" stopOpacity="0.95" />
        </linearGradient>
      </defs>

      {/* Subtle ambient light sweep across building */}
      <rect
        x={-100}
        y={-200}
        width={300}
        height={200}
        fill="#ffffff"
        opacity={0}
        className="animate-sweep"
      />
    </svg>
  )
}
