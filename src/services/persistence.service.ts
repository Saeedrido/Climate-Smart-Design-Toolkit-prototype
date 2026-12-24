// Persistence service — localStorage wrapper for the prototype
// Swappable for a real backend API later
import type {
  Project,
  Settings,
  Report,
  Activity,
  UploadedModel,
  Recommendation,
  AnalysisResult,
} from '@/types'
import { STORAGE_KEYS, DEFAULT_ELECTRICITY_TARIFF } from '@/utils/constants'

class PersistenceService {
  private getItem<T>(key: string): T | null {
    try {
      const raw = localStorage.getItem(key)
      if (!raw) return null
      return JSON.parse(raw) as T
    } catch {
      return null
    }
  }

  private setItem<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch (e) {
      console.warn('PersistenceService: failed to write to localStorage', e)
    }
  }

  // ---- Projects ----
  getProjects(): Project[] {
    return this.getItem<Project[]>(STORAGE_KEYS.PROJECTS) ?? []
  }

  saveProjects(projects: Project[]): void {
    this.setItem(STORAGE_KEYS.PROJECTS, projects)
  }

  addProject(project: Project): void {
    const projects = this.getProjects()
    projects.push(project)
    this.saveProjects(projects)
  }

  updateProject(id: string, updates: Partial<Project>): void {
    const projects = this.getProjects()
    const idx = projects.findIndex((p) => p.id === id)
    if (idx !== -1) {
      projects[idx] = { ...projects[idx], ...updates, updatedAt: new Date().toISOString() }
      this.saveProjects(projects)
    }
  }

  deleteProject(id: string): void {
    const projects = this.getProjects().filter((p) => p.id !== id)
    this.saveProjects(projects)
  }

  // ---- Settings ----
  getSettings(): Settings {
    const existing = this.getItem<Settings>(STORAGE_KEYS.SETTINGS)
    if (existing) return existing

    const defaults: Settings = {
      userProfile: {
        name: 'Architect User',
        email: 'architect@example.com',
        role: 'Principal Architect',
        organisation: 'Design Studio',
      },
      defaultLocation: {
        country: 'Nigeria',
        state: 'Lagos',
        city: 'Lagos',
        address: '',
      },
      units: 'metric',
      electricityTariff: DEFAULT_ELECTRICITY_TARIFF,
      notifications: {
        email: true,
        push: false,
      },
    }
    this.setItem(STORAGE_KEYS.SETTINGS, defaults)
    return defaults
  }

  saveSettings(settings: Settings): void {
    this.setItem(STORAGE_KEYS.SETTINGS, settings)
  }

  // ---- Reports ----
  getReports(): Report[] {
    return this.getItem<Report[]>(STORAGE_KEYS.REPORTS) ?? []
  }

  addReport(report: Report): void {
    const reports = this.getReports()
    reports.unshift(report)
    this.setItem(STORAGE_KEYS.REPORTS, reports)
  }

  // ---- Activities ----
  getActivities(): Activity[] {
    return this.getItem<Activity[]>(STORAGE_KEYS.ACTIVITIES) ?? []
  }

  addActivity(activity: Activity): void {
    const activities = this.getActivities()
    activities.unshift(activity)
    // Keep last 100 activities
    if (activities.length > 100) activities.length = 100
    this.setItem(STORAGE_KEYS.ACTIVITIES, activities)
  }

  // ---- Models ----
  getModels(projectId?: string): UploadedModel[] {
    const models = this.getItem<UploadedModel[]>(STORAGE_KEYS.MODELS) ?? []
    return projectId ? models.filter((m) => m.projectId === projectId) : models
  }

  addModel(model: UploadedModel): void {
    const models = this.getModels()
    models.push(model)
    this.setItem(STORAGE_KEYS.MODELS, models)
  }

  updateModel(id: string, updates: Partial<UploadedModel>): void {
    const models = this.getModels()
    const idx = models.findIndex((m) => m.id === id)
    if (idx !== -1) {
      models[idx] = { ...models[idx], ...updates }
      this.setItem(STORAGE_KEYS.MODELS, models)
    }
  }

  deleteModel(id: string): void {
    const models = this.getModels().filter((m) => m.id !== id)
    this.setItem(STORAGE_KEYS.MODELS, models)
  }

  // ---- Recommendations ----
  getRecommendations(projectId?: string): Recommendation[] {
    const all = this.getItem<Recommendation[]>(STORAGE_KEYS.RECOMMENDATIONS) ?? []
    if (projectId) return all.filter((r) => r.projectId === projectId)
    return all
  }

  addRecommendation(rec: Recommendation): void {
    const all = this.getItem<Recommendation[]>(STORAGE_KEYS.RECOMMENDATIONS) ?? []
    all.push(rec)
    this.setItem(STORAGE_KEYS.RECOMMENDATIONS, all)
  }

  updateRecommendation(id: string, updates: Partial<Recommendation>): void {
    const all = this.getItem<Recommendation[]>(STORAGE_KEYS.RECOMMENDATIONS) ?? []
    const idx = all.findIndex((r) => r.id === id)
    if (idx !== -1) {
      all[idx] = { ...all[idx], ...updates }
      this.setItem(STORAGE_KEYS.RECOMMENDATIONS, all)
    }
  }

  deleteRecommendation(id: string): void {
    const all = this.getItem<Recommendation[]>(STORAGE_KEYS.RECOMMENDATIONS) ?? []
    this.setItem(STORAGE_KEYS.RECOMMENDATIONS, all.filter((r) => r.id !== id))
  }

  replaceRecommendationsForProject(projectId: string, recs: Recommendation[]): void {
    const all = this.getItem<Recommendation[]>(STORAGE_KEYS.RECOMMENDATIONS) ?? []
    this.setItem(STORAGE_KEYS.RECOMMENDATIONS, [
      ...all.filter((r) => r.projectId !== projectId),
      ...recs,
    ])
  }

  // ---- Analysis results (persisted across page refresh) ----
  getAnalysisResults(): Record<string, AnalysisResult> {
    return this.getItem<Record<string, AnalysisResult>>(STORAGE_KEYS.ANALYSES) ?? {}
  }

  getAnalysisResult(projectId: string): AnalysisResult | null {
    return this.getAnalysisResults()[projectId] ?? null
  }

  saveAnalysisResult(result: AnalysisResult): void {
    const all = this.getAnalysisResults()
    all[result.projectId] = result
    this.setItem(STORAGE_KEYS.ANALYSES, all)
  }

  clearAnalysisResult(projectId: string): void {
    const all = this.getAnalysisResults()
    delete all[projectId]
    this.setItem(STORAGE_KEYS.ANALYSES, all)
  }

  // ---- Seed data ----
  seedIfEmpty(): void {
    const projects = this.getProjects()
    if (projects.length === 0) {
      const seedProjects: Project[] = [
        {
          id: 'proj-1',
          name: 'Modern Residential Building — Lekki',
          description: 'Two-storey modern family residence with climate-responsive design.',
          buildingType: 'Residential',
          location: { country: 'Nigeria', state: 'Lagos', city: 'Lagos', address: 'Lekki Phase 1, Lagos' },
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
            externalWall: 'reinforced-concrete',
            wallThickness: 200,
            roof: 'metal-aluminium',
            roofFinish: 'white-reflective',
            ceiling: 'plasterboard',
            windowGlass: 'double-low-e',
            windowFrame: 'aluminium',
            floor: 'ceramic-tiles',
            insulation: 'rockwool',
          },
          openings: {
            windowToWallRatio: 0.3,
            windowSizes: '1.2m x 1.2m',
            windowPositions: 'All facades',
            windowOrientation: 180,
            numberOfOpenings: 12,
            externalShading: true,
            roofOverhang: 0.9,
            louvers: true,
            shadingType: 'fixed-horizontal',
          },
          modelId: 'model-1',
          modelUrl: '/models/lagos-residence.glb',
          modelKind: 'residential',
          analysisStatus: 'ready',
          createdAt: '2026-11-15T09:00:00Z',
          updatedAt: '2026-11-20T14:30:00Z',
        },
        {
          id: 'proj-2',
          name: 'Two-Storey Office Building — Abuja',
          description: 'Commercial office building with natural ventilation focus.',
          buildingType: 'Office',
          location: { country: 'Nigeria', state: 'FCT Abuja', city: 'Abuja', address: 'Central Business District, Abuja' },
          buildingInfo: {
            buildingType: 'Office',
            floors: 2,
            floorArea: 480,
            height: 9,
            length: 20,
            width: 12,
            orientation: 90,
            northDirection: 0,
            rooms: 14,
            occupancyType: 'Open Plan Office',
          },
          materials: {
            externalWall: 'concrete-block',
            wallThickness: 150,
            roof: 'metal-zinc',
            roofFinish: 'light-grey',
            ceiling: 'suspended-acoustic',
            windowGlass: 'single-clear',
            windowFrame: 'aluminium',
            floor: 'terrazzo',
            insulation: 'none',
          },
          openings: {
            windowToWallRatio: 0.45,
            windowSizes: '1.5m x 1.5m',
            windowPositions: 'North and South facades',
            windowOrientation: 90,
            numberOfOpenings: 18,
            externalShading: false,
            roofOverhang: 0.6,
            louvers: false,
            shadingType: 'none',
          },
          modelId: 'model-2',
          modelUrl: '/models/abuja-office.glb',
          modelKind: 'office',
          analysisStatus: 'ready',
          createdAt: '2026-11-10T10:00:00Z',
          updatedAt: '2026-11-18T11:15:00Z',
        },
        {
          id: 'proj-3',
          name: 'Residential Apartment — Port Harcourt',
          description: 'Three-bedroom apartment block, model uploaded awaiting review.',
          buildingType: 'Residential',
          location: { country: 'Nigeria', state: 'Rivers', city: 'Port Harcourt', address: 'GRA Phase 2, Port Harcourt' },
          buildingInfo: {
            buildingType: 'Residential',
            floors: 3,
            floorArea: 410,
            height: 10.5,
            length: 16,
            width: 11,
            orientation: 270,
            northDirection: 0,
            rooms: 9,
            occupancyType: 'Multi-Family',
          },
          materials: {
            externalWall: 'concrete-block',
            wallThickness: 150,
            roof: 'flat-concrete',
            roofFinish: 'dark-charcoal',
            ceiling: 'plasterboard',
            windowGlass: 'single-clear',
            windowFrame: 'aluminium',
            floor: 'ceramic-tiles',
            insulation: 'none',
          },
          openings: {
            windowToWallRatio: 0.35,
            windowSizes: '1.0m x 1.2m',
            windowPositions: 'West and East facades',
            windowOrientation: 270,
            numberOfOpenings: 15,
            externalShading: false,
            roofOverhang: 0.4,
            louvers: false,
            shadingType: 'none',
          },
          modelId: 'model-3',
          modelUrl: '/models/portharcourt-apartment.glb',
          modelKind: 'apartment',
          analysisStatus: 'ready',
          createdAt: '2026-11-25T16:45:00Z',
          updatedAt: '2026-11-25T16:45:00Z',
        },
      ]
      this.saveProjects(seedProjects)

      // Seed models linked to each seeded project
      const seedModels: UploadedModel[] = [
        {
          id: 'model-1',
          projectId: 'proj-1',
          modelKind: 'residential',
          name: 'lagos-residence.glb',
          format: 'GLB',
          size: 2480000,
          url: '/models/lagos-residence.glb',
          status: 'processed',
          dimensions: { width: 10, depth: 14, height: 7.5 },
          floorCount: 2,
          detectedSurfaces: 18,
          detectedOpenings: 12,
          processedAt: '2026-11-15T09:05:00Z',
        },
        {
          id: 'model-2',
          projectId: 'proj-2',
          modelKind: 'office',
          name: 'abuja-office.obj',
          format: 'OBJ',
          size: 3120000,
          url: '/models/abuja-office.obj',
          status: 'processed',
          dimensions: { width: 12, depth: 20, height: 9 },
          floorCount: 2,
          detectedSurfaces: 22,
          detectedOpenings: 18,
          processedAt: '2026-11-20T10:15:00Z',
        },
        {
          id: 'model-3',
          projectId: 'proj-3',
          modelKind: 'apartment',
          name: 'portharcourt-apartment.glb',
          format: 'GLB',
          size: 2890000,
          url: '/models/portharcourt-apartment.glb',
          status: 'processed',
          dimensions: { width: 11, depth: 16, height: 10.5 },
          floorCount: 3,
          detectedSurfaces: 26,
          detectedOpenings: 15,
          processedAt: '2026-11-25T16:50:00Z',
        },
      ]
      this.setItem(STORAGE_KEYS.MODELS, seedModels)

      // Add seed activities (no analysis has been run yet for seeded projects)
      const now = new Date().toISOString()
      this.addActivity({
        id: 'act-1',
        projectId: 'proj-1',
        type: 'project_created',
        description: 'Modern Residential Building — Lekki created with demonstration 3D model',
        timestamp: now,
      })
      this.addActivity({
        id: 'act-2',
        projectId: 'proj-2',
        type: 'project_created',
        description: 'Two-Storey Office Building — Abuja created with demonstration 3D model',
        timestamp: now,
      })
      this.addActivity({
        id: 'act-3',
        projectId: 'proj-3',
        type: 'model_uploaded',
        description: 'Building model uploaded for Residential Apartment — Port Harcourt',
        timestamp: now,
      })
    }
  }
}

export const persistence = new PersistenceService()
