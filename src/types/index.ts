// Domain models for Climate-Smart Design Toolkit
// All simulated results are clearly labelled as demonstration data

export type ProjectStatus =
  | 'draft'
  | 'uploading'
  | 'processing'
  | 'ready'
  | 'analysing'
  | 'analysed'
  | 'archived'

export type AnalysisMode = 'normal' | 'heat' | 'solar' | 'ventilation' | 'cooling'

// Explicit state of the simulated climate analysis for a project
export type AnalysisStatus = 'not_started' | 'processing' | 'completed' | 'failed'

export type Severity = 'low' | 'medium' | 'high' | 'critical'

export type RecommendationStatus = 'pending' | 'reviewed' | 'resolved' | 'dismissed'

export type Category = 'solar' | 'heat' | 'ventilation' | 'materials' | 'orientation' | 'shading'

export type Orientation = 'north' | 'south' | 'east' | 'west' | 'roof' | 'horizontal'

export type ExposureLevel = 'low' | 'moderate' | 'high' | 'extreme'

export interface Location {
  country: string
  state: string
  city: string
  address: string
}

export interface BuildingInfo {
  buildingType: string
  floors: number
  floorArea: number
  height: number
  length: number
  width: number
  orientation: number
  northDirection: number
  rooms: number
  occupancyType: string
}

export interface Materials {
  externalWall: string
  wallThickness: number
  roof: string
  roofFinish: string
  ceiling: string
  windowGlass: string
  windowFrame: string
  floor: string
  insulation: string
}

export interface Openings {
  windowToWallRatio: number
  windowSizes: string
  windowPositions: string
  windowOrientation: number
  numberOfOpenings: number
  externalShading: boolean
  roofOverhang: number
  louvers: boolean
  shadingType: string
}

export interface Project {
  id: string
  name: string
  description: string
  buildingType: string
  location: Location
  buildingInfo: BuildingInfo
  materials: Materials
  openings: Openings
  modelId?: string
  modelUrl?: string
  model?: UploadedModel
  modelKind?: import('@/utils/building-model').ModelKind
  analysisStatus: ProjectStatus
  createdAt: string
  updatedAt: string
}

export interface SurfaceHeat {
  id: string
  name: string
  orientation: Orientation
  temperature: number
  exposureLevel: ExposureLevel
  contributingFactor: string
  suggestedImprovement: string
}

export interface HeatResult {
  surfaces: SurfaceHeat[]
  minTemperature: number
  maxTemperature: number
  averageTemperature: number
}

export interface SolarResult {
  dailyExposure: number
  morningExposure: number
  afternoonExposure: number
  eveningExposure: number
  sunPosition: { azimuth: number; altitude: number }
  shadowLength: number
  facadeExposure: Record<string, number>
}

export interface AirflowPath {
  id: string
  start: { x: number; y: number; z: number }
  end: { x: number; y: number; z: number }
  speed: number
}

export interface VentilationMarker {
  id: string
  position: { x: number; y: number; z: number }
  type: 'inlet' | 'outlet'
  room: string
}

export interface VentilationResult {
  airflowPaths: AirflowPath[]
  inletMarkers: VentilationMarker[]
  outletMarkers: VentilationMarker[]
  crossVentilationOpportunities: string[]
  poorlyVentilatedSpaces: string[]
  averageAirflowSpeed: number
  windowRecommendations: string[]
}

export interface CoolingResult {
  monthlyDemand: number[]
  annualDemand: number
  estimatedCost: number
  electricityTariff: number
  comfortScore: number
  improvedDesign: {
    annualDemand: number
    estimatedCost: number
    savings: number
  }
}

export interface AnalysisProgress {
  stage: AnalysisStage
  stageIndex: number
  totalStages: number
  percent: number
  message: string
  completedStages: AnalysisStage[]
  estimatedSecondsRemaining: number
}

export type AnalysisStage =
  | 'Preparing building geometry'
  | 'Loading location climate information'
  | 'Analysing solar radiation'
  | 'Estimating surface heat gain'
  | 'Assessing natural ventilation'
  | 'Estimating cooling energy'
  | 'Generating design recommendations'

export interface AnalysisResult {
  projectId: string
  mode: AnalysisMode
  heat?: HeatResult
  solar?: SolarResult
  ventilation?: VentilationResult
  cooling?: CoolingResult
  // Deterministic per-surface solar exposure and room ventilation findings
  surfaceSolar?: Record<string, { morning: number; midday: number; afternoon: number; evening: number }>
  roomFindings?: Array<{
    room: string
    floor: number
    status: 'good' | 'limited'
    observation: string
    recommendation: string
    affectedSurfaceId: string
  }>
  generatedAt: string
  simulated: boolean // always true in prototype
}

export interface Recommendation {
  id: string
  projectId: string
  title: string
  problem: string
  severity: Severity
  category: Category
  affectedComponent: string
  affectedSurfaceId?: string
  analysisMode?: AnalysisMode
  analysisEvidence: string
  suggestedSolution: string
  expectedBenefit: string
  priority: number
  status: RecommendationStatus
  createdAt: string
}

export interface UploadedModel {
  id: string
  projectId: string
  modelKind?: import('@/utils/building-model').ModelKind
  name: string
  format: string                  // render format used by viewer (GLB when processed exists)
  processedFormat?: string        // render format after conversion (e.g. "GLB")
  size: number
  url: string                     // processed/renderable URL (preferred) or original
  originalUrl?: string            // original uploaded file URL (fallback)
  originalFormat?: string         // original source format (FBX/OBJ/etc)
  status: 'uploading' | 'processing' | 'processed' | 'error'
  dimensions?: { width: number; depth: number; height: number }
  floorCount?: number
  detectedSurfaces?: number
  detectedOpenings?: number
  processedAt?: string
  // Backend metadata (when using real API)
  processingStatus?: string
  processingStage?: string        // Uploading | Validating | Converting to GLB | Optimising model | Preparing 3D preview | Ready | Failed
  processingProgress?: number     // 0-100
  processingError?: string
  originalFileUrl?: string
  processedModelUrl?: string
  canRenderInBrowser?: boolean
  renderMessage?: string
  meshCount?: number
  triangleCount?: number
  materialCount?: number
  textureCount?: number
}

export interface Report {
  id: string
  projectId: string
  title: string
  generatedAt: string
  downloadUrl?: string
}

export interface Settings {
  userProfile: {
    name: string
    email: string
    role: string
    organisation: string
  }
  defaultLocation: Location
  units: 'metric' | 'imperial'
  electricityTariff: number // NGN/kWh
  notifications: {
    email: boolean
    push: boolean
  }
}

export interface Activity {
  id: string
  projectId?: string
  type: 'project_created' | 'model_uploaded' | 'analysis_completed' | 'report_generated' | 'project_modified'
  description: string
  timestamp: string
}
