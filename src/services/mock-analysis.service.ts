// Mock analysis service — deterministic simulated climate analysis
// ISOLATED from UI components. Replaceable with real simulation engines later.
// All results are labelled as simulated demonstration data, never validated physics.

import type {
  Project,
  AnalysisResult,
  HeatResult,
  SurfaceHeat,
  SolarResult,
  VentilationResult,
  CoolingResult,
  Recommendation,
  AnalysisStage,
  AnalysisProgress,
  ExposureLevel,
} from '@/types'
import { ANALYSIS_STAGES } from '@/utils/constants'
import { buildSurfaceCatalog, solarExposureFor, type TimeOfDay } from '@/utils/building-model'

// Deterministic seeded PRNG based on project ID + key
function createSeededRandom(seed: string) {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash = hash & hash
  }
  let seedVal = Math.abs(hash) || 1
  return () => {
    seedVal = (seedVal * 1664525 + 1013904223) % 4294967296
    return seedVal / 4294967296
  }
}

const STAGE_MESSAGES: Record<AnalysisStage, string> = {
  'Preparing building geometry': 'Reading 3D model surfaces, floors, openings and orientation...',
  'Loading location climate information': 'Loading illustrative climate baseline for the project location...',
  'Analysing solar radiation': 'Estimating morning, midday, afternoon and evening solar exposure...',
  'Estimating surface heat gain': 'Mapping simulated temperatures to facades, roof and entrance...',
  'Assessing natural ventilation': 'Evaluating cross-ventilation paths and room airflow...',
  'Estimating cooling energy': 'Estimating illustrative annual cooling demand and cost...',
  'Generating design recommendations': 'Linking simulated findings to design recommendations...',
}

const CITY_CLIMATE: Record<string, { avgTemp: number; solarIntensity: number }> = {
  Lagos: { avgTemp: 27.5, solarIntensity: 6.2 },
  Abuja: { avgTemp: 25.8, solarIntensity: 6.5 },
  'Port Harcourt': { avgTemp: 27.0, solarIntensity: 5.9 },
  Kano: { avgTemp: 26.5, solarIntensity: 7.1 },
  Ibadan: { avgTemp: 26.8, solarIntensity: 6.3 },
  Enugu: { avgTemp: 25.5, solarIntensity: 6.0 },
}

const ORIENTATION_BASELINE: Record<string, { temp: number; exposure: ExposureLevel; factor: string; improvement: string }> = {
  north: {
    temp: 27,
    exposure: 'low',
    factor: 'North-facing surface is largely shaded from direct sun and receives indirect daylight only.',
    improvement: 'Maintain existing shading and use a light-coloured exterior finish.',
  },
  east: {
    temp: 31,
    exposure: 'moderate',
    factor: 'East-facing surface receives direct morning solar radiation.',
    improvement: 'Consider vertical shading fins or deep reveals on east-facing openings.',
  },
  south: {
    temp: 34,
    exposure: 'high',
    factor: 'South-facing surface receives strong midday solar radiation in the demonstration scenario.',
    improvement: 'Use horizontal overhangs, light finishes, and shaded glazing.',
  },
  west: {
    temp: 41,
    exposure: 'extreme',
    factor: 'This facade experiences substantial afternoon solar exposure in the demonstration scenario.',
    improvement: 'Consider installing external vertical shading fins or adjustable louvers.',
  },
  roof: {
    temp: 45,
    exposure: 'extreme',
    factor: 'Exposed roof receives direct solar radiation throughout the day.',
    improvement: 'Consider a high-reflectance roof finish and appropriate roof insulation.',
  },
  horizontal: {
    temp: 28,
    exposure: 'low',
    factor: 'Shaded canopy or ground-coupled surface remains relatively cool.',
    improvement: 'No intervention needed; maintain the shading depth.',
  },
}

export class MockAnalysisService {
  private rng: () => number

  constructor(projectId: string) {
    this.rng = createSeededRandom(projectId)
  }

  getStages(): AnalysisStage[] {
    return [...ANALYSIS_STAGES]
  }

  stageProgress(index: number): AnalysisProgress {
    const total = ANALYSIS_STAGES.length
    const percent = Math.round(((index + 1) / total) * 100)
    const stage = ANALYSIS_STAGES[index]
    return {
      stage,
      stageIndex: index,
      totalStages: total,
      percent,
      message: STAGE_MESSAGES[stage],
      completedStages: [...ANALYSIS_STAGES.slice(0, index + 1)],
      estimatedSecondsRemaining: Math.max(0, Math.round((total - index - 1) * 0.45)),
    }
  }

  runAnalysis(
    project: Project,
    onProgress?: (progress: AnalysisProgress) => void,
  ): AnalysisResult {
    ANALYSIS_STAGES.forEach((_, index) => {
      onProgress?.(this.stageProgress(index))
    })
    return this.buildResult(project)
  }

  private _surfaceTemp(
    base: number,
    surfaceId: string,
    orientation: string,
    floor: number,
    project: Project,
  ): number {
    // Deterministic jitter per surface id so re-running the same configuration is identical
    const surfaceRng = createSeededRandom(`${project.id}:${surfaceId}`)
    const jitter = (surfaceRng() - 0.5) * 1.6
    const floorBonus = orientation === 'south' || orientation === 'west' ? floor * 0.6 : floor * 0.15
    const cityOffset = (CITY_CLIMATE[project.location.city]?.avgTemp ?? 27) - 27
    const mat = project.materials
    const roofAdjust = orientation === 'roof'
      ? (mat.roofFinish === 'white-reflective' ? -2.5 : mat.roofFinish === 'dark-charcoal' ? 2 : 0)
      : 0
    const westAdjust = orientation === 'west' && mat.windowGlass === 'single-clear' ? 1.2 : 0
    const shadeAdjust = orientation === 'south' && project.openings.externalShading ? -1.5 : 0
    return Number((base + jitter + floorBonus + cityOffset + roofAdjust + westAdjust + shadeAdjust).toFixed(1))
  }

  private buildResult(project: Project): AnalysisResult {
    const rng = this.rng
    const city = CITY_CLIMATE[project.location.city] ?? CITY_CLIMATE.Lagos
    const wti = project.buildingInfo
    const open = project.openings
    const catalog = buildSurfaceCatalog(wti.floors)

    const surfaces: SurfaceHeat[] = catalog.map((desc) => {
      const baseline = ORIENTATION_BASELINE[desc.orientation]
      const temperature = this._surfaceTemp(baseline.temp, desc.id, desc.orientation, desc.floor, project)
      const exposure: ExposureLevel =
        temperature >= 39 ? 'extreme' : temperature >= 34 ? 'high' : temperature >= 29 ? 'moderate' : 'low'
      return {
        id: desc.id,
        name: desc.name,
        orientation: desc.orientation,
        temperature,
        exposureLevel: exposure,
        contributingFactor: baseline.factor,
        suggestedImprovement: baseline.improvement,
      }
    })

    const temps = surfaces.map((s) => s.temperature)
    const heatResult: HeatResult = {
      surfaces,
      minTemperature: Math.min(...temps),
      maxTemperature: Math.max(...temps),
      averageTemperature: temps.reduce((a, b) => a + b, 0) / temps.length,
    }

    // Deterministic per-surface solar exposure by time of day
    const surfaceSolar: Record<string, Record<TimeOfDay, number>> = {}
    catalog.forEach((desc) => {
      surfaceSolar[desc.id] = {
        morning: Number((solarExposureFor(desc.orientation, 'morning') * (0.92 + rng() * 0.12)).toFixed(2)),
        midday: Number((solarExposureFor(desc.orientation, 'midday') * (0.92 + rng() * 0.12)).toFixed(2)),
        afternoon: Number((solarExposureFor(desc.orientation, 'afternoon') * (0.92 + rng() * 0.12)).toFixed(2)),
        evening: Number((solarExposureFor(desc.orientation, 'evening') * (0.92 + rng() * 0.12)).toFixed(2)),
      }
    })

    const solarResult: SolarResult = {
      dailyExposure: Number((5.2 + rng() * 2.2).toFixed(1)),
      morningExposure: Number((3.1 + rng() * 1.2).toFixed(1)),
      afternoonExposure: Number((6.8 + rng() * 1.8).toFixed(1)),
      eveningExposure: Number((2.1 + rng() * 0.9).toFixed(1)),
      sunPosition: { azimuth: 265, altitude: 32 },
      shadowLength: Number((6.5 + rng() * 2).toFixed(1)),
      facadeExposure: {
        north: surfaceSolar['facade-north-f0'].afternoon,
        south: surfaceSolar['facade-south-f0'].midday,
        east: surfaceSolar['facade-east-f0'].morning,
        west: surfaceSolar['facade-west-f0'].afternoon,
        roof: surfaceSolar['roof-main'].midday,
      },
    }

    const floors = Math.max(1, wti.floors || 2)
    const hasCrossVent = open.windowToWallRatio > 0.28 && open.numberOfOpenings >= 10
    const roomNames = ['Living Room', 'Bedroom 2', 'Master Bedroom', 'Office Area']
    const roomFindings = Array.from({ length: floors }, (_, f) => {
      const good = hasCrossVent || f === 0
      const room = roomNames[f % roomNames.length]
      return {
        room: f === 0 ? 'Living Room' : `${room} (Floor ${f + 1})`,
        floor: f,
        status: (good ? 'good' : 'limited') as 'good' | 'limited',
        observation: good
          ? `${f === 0 ? 'Living room' : room}: Good cross-ventilation potential through opposing openings.`
          : `Bedroom 2 (Floor ${f + 1}): Limited airflow due to insufficient opening placement.`,
        recommendation: good
          ? 'Keep opposing operable windows unobstructed to maintain cross-ventilation.'
          : 'Review window placement and consider additional operable openings where structurally and architecturally appropriate.',
        affectedSurfaceId: `facade-${f % 2 === 0 ? 'west' : 'east'}-f${f}`,
      }
    })

    const halfW = (wti.width || 10) / 2
    const floorH = (wti.height || 7.5) / floors
    const ventilationResult: VentilationResult = {
      airflowPaths: Array.from({ length: floors }, (_, f) => ({
        id: `path-f${f}`,
        start: { x: -halfW - 4, y: f * floorH + 1.4, z: -2.5 },
        end: { x: halfW + 4, y: f * floorH + 1.8, z: 2.5 },
        speed: Number((1.1 + rng() * 0.9).toFixed(1)),
      })),
      inletMarkers: Array.from({ length: floors }, (_, f) => ({
        id: `inlet-f${f}`,
        position: { x: -halfW, y: f * floorH + 1.4, z: -1.5 },
        type: 'inlet' as const,
        room: roomFindings[f].room,
      })),
      outletMarkers: Array.from({ length: floors }, (_, f) => ({
        id: `outlet-f${f}`,
        position: { x: halfW, y: f * floorH + 1.8, z: 1.5 },
        type: 'outlet' as const,
        room: roomFindings[f].room,
      })),
      crossVentilationOpportunities: roomFindings.filter((r) => r.status === 'good').map((r) => r.observation),
      poorlyVentilatedSpaces: roomFindings.filter((r) => r.status === 'limited').map((r) => r.room),
      averageAirflowSpeed: Number((1.4 + rng() * 0.7).toFixed(1)),
      windowRecommendations: roomFindings.filter((r) => r.status === 'limited').map((r) => r.recommendation),
    }

    const baseDemand = wti.floorArea * 82
    const coolingResult: CoolingResult = {
      monthlyDemand: Array.from({ length: 12 }, () => Number((baseDemand * (0.6 + rng() * 0.6)).toFixed(0))),
      annualDemand: baseDemand,
      estimatedCost: Number((baseDemand * city.solarIntensity * 0.8).toFixed(0)),
      electricityTariff: 209.5,
      comfortScore: Number((62 + rng() * 20).toFixed(0)),
      improvedDesign: {
        annualDemand: Number((baseDemand * 0.72).toFixed(0)),
        estimatedCost: Number((baseDemand * 0.72 * city.solarIntensity * 0.8).toFixed(0)),
        savings: Number((baseDemand * 0.28).toFixed(0)),
      },
    }

    return {
      projectId: project.id,
      mode: 'normal',
      heat: heatResult,
      solar: solarResult,
      ventilation: ventilationResult,
      cooling: coolingResult,
      surfaceSolar,
      roomFindings,
      generatedAt: new Date().toISOString(),
      simulated: true,
    }
  }

  generateRecommendations(project: Project, result: AnalysisResult): Recommendation[] {
    const recs: Recommendation[] = []
    const now = new Date().toISOString()
    const heat = result.heat!
    const surfaceById = new Map(heat.surfaces.map((s) => [s.id, s]))

    const west = surfaceById.get('facade-west-f0')
    if (west && west.exposureLevel === 'extreme') {
      recs.push({
        id: `rec-${project.id}-west-heat`,
        projectId: project.id,
        title: 'West facade has high solar exposure',
        problem: 'The west-facing facade has high solar exposure in the simulated afternoon scenario.',
        severity: 'high',
        category: 'solar',
        affectedComponent: 'West-Facing Facade',
        affectedSurfaceId: west.id,
        analysisMode: 'heat',
        analysisEvidence: `Simulated surface temperature: ${west.temperature.toFixed(1)}°C (exposure: ${west.exposureLevel}).`,
        suggestedSolution: 'Install vertical external shading fins or adjustable louvers.',
        expectedBenefit: 'Reduced afternoon solar heat gain through the west facade.',
        priority: 1,
        status: 'pending',
        createdAt: now,
      })
    }

    const roof = surfaceById.get('roof-main')
    if (roof && roof.exposureLevel === 'extreme') {
      recs.push({
        id: `rec-${project.id}-roof-heat`,
        projectId: project.id,
        title: 'Roof has high heat exposure',
        problem: 'The exposed roof surface shows high simulated temperatures due to all-day solar exposure.',
        severity: 'high',
        category: 'materials',
        affectedComponent: 'Exposed Roof Surface',
        affectedSurfaceId: roof.id,
        analysisMode: 'heat',
        analysisEvidence: `Simulated roof temperature: ${roof.temperature.toFixed(1)}°C (exposure: ${roof.exposureLevel}).`,
        suggestedSolution: 'Consider a high-reflectance roof finish and appropriate roof insulation.',
        expectedBenefit: 'Lower roof temperature and reduced heat transfer to top-floor rooms.',
        priority: 2,
        status: 'pending',
        createdAt: now,
      })
    }

    const limited = result.roomFindings?.find((r) => r.status === 'limited')
    if (limited) {
      recs.push({
        id: `rec-${project.id}-ventilation`,
        projectId: project.id,
        title: `Limited natural ventilation: ${limited.room}`,
        problem: limited.observation,
        severity: 'medium',
        category: 'ventilation',
        affectedComponent: limited.room,
        affectedSurfaceId: limited.affectedSurfaceId,
        analysisMode: 'ventilation',
        analysisEvidence: `Simulated average airflow speed: ${result.ventilation!.averageAirflowSpeed.toFixed(1)} m/s.`,
        suggestedSolution: limited.recommendation,
        expectedBenefit: 'Improved indoor air quality and reduced reliance on mechanical cooling.',
        priority: 3,
        status: 'pending',
        createdAt: now,
      })
    }

    const afternoonWest = result.surfaceSolar?.['facade-west-f0']?.afternoon ?? 0
    if (afternoonWest > 0.75) {
      recs.push({
        id: `rec-${project.id}-solar-afternoon`,
        projectId: project.id,
        title: 'Strong afternoon solar radiation on western facade',
        problem: 'The western facade receives the strongest afternoon solar exposure in the demonstration scenario.',
        severity: 'high',
        category: 'shading',
        affectedComponent: 'West-Facing Facade',
        affectedSurfaceId: 'facade-west-f0',
        analysisMode: 'solar',
        analysisEvidence: `Illustrative afternoon solar exposure index: ${(afternoonWest * 10).toFixed(1)} / 10.`,
        suggestedSolution: 'Combine vertical fins, deep overhangs and reflective glazing on west-facing openings.',
        expectedBenefit: 'Lower peak afternoon cooling load.',
        priority: 4,
        status: 'pending',
        createdAt: now,
      })
    }

    return recs
  }
}
