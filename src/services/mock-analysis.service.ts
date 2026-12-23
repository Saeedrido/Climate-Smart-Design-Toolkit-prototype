// Mock analysis service — deterministic simulated climate analysis
// ISOLATED from UI components. Replaceable with real simulation engines later.
// All results are labelled as simulated demonstration data.
import type {
  Project,
  AnalysisResult,
  HeatResult,
  SurfaceHeat,
  SolarResult,
  VentilationResult,
  CoolingResult,
  Recommendation,
} from '@/types'

// Deterministic seeded PRNG based on project ID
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

type AnalysisStage =
  | 'Reading building geometry'
  | 'Loading location climate data'
  | 'Analysing solar exposure'
  | 'Estimating heat gain'
  | 'Assessing ventilation opportunities'
  | 'Estimating cooling demand'
  | 'Generating recommendations'

const STAGE_NAMES: AnalysisStage[] = [
  'Reading building geometry',
  'Loading location climate data',
  'Analysing solar exposure',
  'Estimating heat gain',
  'Assessing ventilation opportunities',
  'Estimating cooling demand',
  'Generating recommendations',
]

// Climate baselines per Nigerian city (illustrative, simulated)
const CITY_CLIMATE: Record<string, { avgTemp: number; solarIntensity: number }> = {
  Lagos: { avgTemp: 27.5, solarIntensity: 6.2 },
  Abuja: { avgTemp: 25.8, solarIntensity: 6.5 },
  'Port Harcourt': { avgTemp: 27.0, solarIntensity: 5.9 },
  Kano: { avgTemp: 26.5, solarIntensity: 7.1 },
  Ibadan: { avgTemp: 26.8, solarIntensity: 6.3 },
  Enugu: { avgTemp: 25.5, solarIntensity: 6.0 },
}

export interface AnalysisProgress {
  stage: AnalysisStage
  stageIndex: number
  totalStages: number
  percent: number
  message: string
}

export class MockAnalysisService {
  private rng: () => number

  constructor(projectId: string) {
    this.rng = createSeededRandom(projectId)
  }

  // Run all 7 stages, returning progress updates + final result
  runAnalysis(
    project: Project,
    onProgress?: (progress: AnalysisProgress) => void,
  ): AnalysisResult {
    // Stage 1: Reading building geometry
    this._notify(onProgress, 0, 'Reading building geometry', 'Parsing 3D model geometry and identifying building surfaces...')

    // Stage 2: Loading location climate data
    this._notify(onProgress, 1, 'Loading location climate data', `Fetching simulated climate data for ${project.location.city}, ${project.location.state}...`)

    // Stage 3: Analysing solar exposure
    this._notify(onProgress, 2, 'Analysing solar exposure', 'Calculating solar radiation on each facade by orientation...')

    // Stage 4: Estimating heat gain
    this._notify(onProgress, 3, 'Estimating heat gain', 'Computing simulated surface temperatures and heat distribution...')

    // Stage 5: Assessing ventilation opportunities
    this._notify(onProgress, 4, 'Assessing ventilation opportunities', 'Evaluating cross-ventilation potential and airflow paths...')

    // Stage 6: Estimating cooling demand
    this._notify(onProgress, 5, 'Estimating cooling demand', 'Calculating monthly cooling energy requirements...')

    // Stage 7: Generating recommendations
    this._notify(onProgress, 6, 'Generating recommendations', 'Deriving contextual design recommendations from simulated results...')

    const result = this.buildResult(project)

    this._notify(onProgress, 6, 'Generating recommendations', 'All simulated analysis stages finished.', 100)

    return result
  }

  private _notify(
    onProgress: ((p: AnalysisProgress) => void) | undefined,
    index: number,
    stage: AnalysisStage,
    message: string,
    percent?: number,
  ) {
    if (!onProgress) return
    const total = STAGE_NAMES.length
    const p = percent ?? Math.round(((index + 1) / total) * 100)
    onProgress({ stage, stageIndex: index, totalStages: total, percent: p, message })
  }

  private buildResult(project: Project): AnalysisResult {
    const rng = this.rng
    const city = CITY_CLIMATE[project.location.city] ?? CITY_CLIMATE.Lagos
    const wti = project.buildingInfo
    const mat = project.materials
    const open = project.openings

    // ---- Heat result ----
    const baseTemp = city.avgTemp
    const surfaces: SurfaceHeat[] = [
      {
        id: 'surface-north-wall',
        name: 'North-Facing Wall (Shaded)',
        orientation: 'north',
        temperature: baseTemp - 3 + rng() * 2,
        exposureLevel: 'low',
        contributingFactor: 'Shaded from direct sun; receives indirect daylight only',
        suggestedImprovement: 'Maintain existing shading; consider light-coloured finish',
      },
      {
        id: 'surface-south-wall',
        name: 'South-Facing Wall',
        orientation: 'south',
        temperature: baseTemp + 2 + rng() * 3,
        exposureLevel: 'moderate',
        contributingFactor: 'Moderate solar exposure during midday',
        suggestedImprovement: 'Consider external shading or reflective finish',
      },
      {
        id: 'surface-east-wall',
        name: 'East-Facing Wall',
        orientation: 'east',
        temperature: baseTemp + 4 + rng() * 3,
        exposureLevel: 'high',
        contributingFactor: 'Morning sun exposure; heats up early in the day',
        suggestedImprovement: 'Add vertical shading fins on east facade',
      },
      {
        id: 'surface-west-wall',
        name: 'West-Facing Wall',
        orientation: 'west',
        temperature: baseTemp + 7 + rng() * 4,
        exposureLevel: 'extreme',
        contributingFactor: 'Intense afternoon solar radiation; highest heat gain surface',
        suggestedImprovement: 'Install external vertical shading fins or adjustable louvers',
      },
      {
        id: 'surface-roof',
        name: 'Exposed Roof Surface',
        orientation: 'roof',
        temperature: baseTemp + 9 + rng() * 4,
        exposureLevel: 'extreme',
        contributingFactor: 'Direct solar exposure all day; roof finish absorbs heat',
        suggestedImprovement: 'High-reflectance roof finish + improved roof insulation + ventilated roof assembly',
      },
      {
        id: 'surface-entrance',
        name: 'Shaded Entrance Canopy',
        orientation: 'horizontal',
        temperature: baseTemp - 1 + rng() * 2,
        exposureLevel: 'low',
        contributingFactor: 'Deep overhang shades entrance throughout the day',
        suggestedImprovement: 'Maintain overhang depth; consider extending slightly',
      },
    ]

    // Adjust surface temps based on materials
    const wallFactor = mat.externalWall === 'reinforced-concrete' ? 1.5 : 1.0
    const roofFactor = mat.roofFinish === 'white-reflective' ? -2 : mat.roofFinish === 'dark-charcoal' ? 3 : 0
    const glassFactor = mat.windowGlass === 'single-clear' ? 2 : mat.windowGlass === 'reflective' ? -1 : 0

    surfaces.forEach((s) => {
      if (s.orientation === 'roof') s.temperature += roofFactor
      if (s.orientation === 'west') s.temperature += glassFactor
      if (s.exposureLevel === 'extreme') s.temperature += wallFactor
      // Re-derive exposure level from temperature
      const t = s.temperature
      s.exposureLevel = t < baseTemp + 1 ? 'low' : t < baseTemp + 4 ? 'moderate' : t < baseTemp + 8 ? 'high' : 'extreme'
    })

    const temps = surfaces.map((s) => s.temperature)
    const heatResult: HeatResult = {
      surfaces,
      minTemperature: Math.min(...temps),
      maxTemperature: Math.max(...temps),
      averageTemperature: temps.reduce((a, b) => a + b, 0) / temps.length,
    }

    // ---- Solar result ----
    const solarResult: SolarResult = {
      dailyExposure: 5.2 + rng() * 2.5,
      morningExposure: 3.1 + rng() * 1.5,
      afternoonExposure: 6.8 + rng() * 2.0,
      eveningExposure: 2.4 + rng() * 1.2,
      sunPosition: { azimuth: 180, altitude: 65 },
      shadowLength: 4.2 + rng() * 3,
      facadeExposure: {
        north: 2.1 + rng(),
        south: 4.5 + rng() * 2,
        east: 5.2 + rng() * 2,
        west: 7.8 + rng() * 2,
        roof: 8.5 + rng() * 2,
      },
    }

    // ---- Ventilation result ----
    const hasCrossVent = open.windowToWallRatio > 0.25 && open.externalShading
    const ventilationResult: VentilationResult = {
      airflowPaths: [
        { id: 'path-1', start: { x: -6, y: 0, z: 0 }, end: { x: 6, y: 2, z: 0 }, speed: 1.8 },
        { id: 'path-2', start: { x: -5, y: 3, z: -2 }, end: { x: 5, y: 3, z: 2 }, speed: 1.2 },
      ],
      inletMarkers: [
        { id: 'inlet-1', position: { x: -6, y: 1, z: 0 }, type: 'inlet', room: 'Living Room' },
        { id: 'inlet-2', position: { x: -6, y: 4, z: 0 }, type: 'inlet', room: 'Master Bedroom' },
      ],
      outletMarkers: [
        { id: 'outlet-1', position: { x: 6, y: 1, z: 0 }, type: 'outlet', room: 'Living Room' },
        { id: 'outlet-2', position: { x: 6, y: 4, z: 0 }, type: 'outlet', room: 'Master Bedroom' },
      ],
      crossVentilationOpportunities: hasCrossVent
        ? ['Living room to master bedroom cross-ventilation via north-south openings']
        : ['Limited cross-ventilation; consider adding operable windows on opposite facades'],
      poorlyVentilatedSpaces: open.louvers ? [] : ['West-facing bedroom — limited airflow'],
      averageAirflowSpeed: 1.5 + rng(),
      windowRecommendations: [
        'Increase operable window area on windward facade',
        'Add high-level outlets to encourage stack ventilation',
      ],
    }

    // ---- Cooling result ----
    const baseDemand = wti.floorArea * 85 // kWh/year illustrative
    const coolingResult: CoolingResult = {
      monthlyDemand: Array.from({ length: 12 }, () => baseDemand * (0.6 + rng() * 0.6)),
      annualDemand: baseDemand,
      estimatedCost: baseDemand * city.solarIntensity * 0.8, // illustrative NGN
      electricityTariff: 209.5,
      comfortScore: 62 + rng() * 20,
      improvedDesign: {
        annualDemand: baseDemand * 0.72,
        estimatedCost: baseDemand * 0.72 * city.solarIntensity * 0.8,
        savings: baseDemand * 0.28,
      },
    }

    return {
      projectId: project.id,
      mode: 'overall',
      heat: heatResult,
      solar: solarResult,
      ventilation: ventilationResult,
      cooling: coolingResult,
      generatedAt: new Date().toISOString(),
      simulated: true,
    }
  }

  // Generate recommendations from a completed analysis
  generateRecommendations(project: Project, result: AnalysisResult): Recommendation[] {
    const recs: Recommendation[] = []
    const now = new Date().toISOString()
    const heat = result.heat!
    const vent = result.ventilation!
    const cool = result.cooling!

    // West facade heat
    const westSurface = heat.surfaces.find((s) => s.orientation === 'west')
    if (westSurface && westSurface.exposureLevel === 'extreme') {
      recs.push({
        id: `rec-${project.id}-west-heat`,
        projectId: project.id,
        title: 'West facade receives excessive afternoon solar radiation',
        problem: 'The west-facing facade has a simulated high solar exposure level, contributing to elevated indoor heat gain.',
        severity: 'high',
        category: 'solar',
        affectedComponent: 'West-Facing Wall',
        affectedSurfaceId: westSurface.id,
        analysisEvidence: `Simulated surface temperature: ${westSurface.temperature.toFixed(1)}°C (exposure: extreme).`,
        suggestedSolution: 'Install external vertical shading fins or adjustable louvers to reduce direct afternoon solar exposure.',
        expectedBenefit: 'Potential reduction in solar heat entering through the affected facade.',
        priority: 1,
        status: 'pending',
        createdAt: now,
      })
    }

    // Roof heat
    const roofSurface = heat.surfaces.find((s) => s.orientation === 'roof')
    if (roofSurface && roofSurface.exposureLevel === 'extreme') {
      recs.push({
        id: `rec-${project.id}-roof-heat`,
        projectId: project.id,
        title: 'Roof contributes significantly to building heat gain',
        problem: 'The exposed roof surface shows high simulated temperatures due to all-day solar exposure.',
        severity: 'high',
        category: 'materials',
        affectedComponent: 'Roof',
        affectedSurfaceId: roofSurface.id,
        analysisEvidence: `Simulated roof temperature: ${roofSurface.temperature.toFixed(1)}°C (exposure: extreme).`,
        suggestedSolution: 'Consider a high-reflectance roof finish, improved roof insulation, and an appropriate ventilated roof assembly.',
        expectedBenefit: 'Lower roof surface temperature and reduced ceiling heat transfer.',
        priority: 2,
        status: 'pending',
        createdAt: now,
      })
    }

    // Ventilation
    if (vent.poorlyVentilatedSpaces.length > 0) {
      recs.push({
        id: `rec-${project.id}-ventilation`,
        projectId: project.id,
        title: 'Limited natural ventilation in some rooms',
        problem: 'Certain rooms have limited natural ventilation based on simulated airflow paths.',
        severity: 'medium',
        category: 'ventilation',
        affectedComponent: 'Windows & Openings',
        analysisEvidence: `Average simulated airflow speed: ${vent.averageAirflowSpeed.toFixed(1)} m/s. Poorly ventilated: ${vent.poorlyVentilatedSpaces.join(', ')}.`,
        suggestedSolution: 'Improve positioning of operable windows to encourage cross-ventilation. Assess whether additional openings are possible.',
        expectedBenefit: 'Improved indoor air quality and reduced reliance on mechanical cooling.',
        priority: 3,
        status: 'pending',
        createdAt: now,
      })
    }

    // Window-to-wall ratio
    if (project.openings.windowToWallRatio > 0.4) {
      recs.push({
        id: `rec-${project.id}-windows`,
        projectId: project.id,
        title: 'Large unshaded window areas',
        problem: 'The building has a high window-to-wall ratio with limited external shading.',
        severity: 'medium',
        category: 'shading',
        affectedComponent: 'Windows',
        analysisEvidence: `Window-to-wall ratio: ${(project.openings.windowToWallRatio * 100).toFixed(0)}%.`,
        suggestedSolution: 'Consider external shading devices, suitable glazing, and orientation-specific window design.',
        expectedBenefit: 'Reduced solar heat gain through glazing.',
        priority: 4,
        status: 'pending',
        createdAt: now,
      })
    }

    // Cooling cost
    if (cool.estimatedCost > 150000) {
      recs.push({
        id: `rec-${project.id}-cooling`,
        projectId: project.id,
        title: 'High estimated cooling energy demand',
        problem: 'Simulated annual cooling energy demand is high relative to building size.',
        severity: 'medium',
        category: 'heat',
        affectedComponent: 'Cooling System',
        analysisEvidence: `Estimated annual cooling demand: ${cool.annualDemand.toFixed(0)} kWh; estimated cost ₦${cool.estimatedCost.toLocaleString()}.`,
        suggestedSolution: 'Combine reflective roof, external shading, improved insulation, and natural ventilation to lower cooling load.',
        expectedBenefit: 'Potential reduction in cooling energy consumption and electricity cost.',
        priority: 5,
        status: 'pending',
        createdAt: now,
      })
    }

    return recs
  }

  getStages(): AnalysisStage[] {
    return STAGE_NAMES
  }
}


