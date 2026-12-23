# Architecture Document
# Climate-Smart Design Toolkit

**Version:** 1.0  
**Status:** Phase 0 — Planning

---

## 1. Technology Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Framework | React 18 (TypeScript) | Industry standard, strong ecosystem, component model |
| Build Tool | Vite | Fast dev server, optimized production builds |
| Styling | Tailwind CSS | Utility-first, consistent design tokens, responsive |
| Routing | React Router v6 | Declarative routing, nested routes, loaders/actions |
| 3D Visualization | Three.js + @react-three/fiber + @react-three/drei | Declarative 3D, React-friendly, rich ecosystem |
| Forms | React Hook Form + Zod | Performant forms, schema validation, TypeScript inference |
| Charts | Recharts | React-native charts, accessible, composable |
| Icons | Lucide React | Clean, consistent, customizable |
| PDF Generation | jspdf + html2canvas | Client-side PDF generation, real downloadable file |
| State Management | React Context + useReducer (lightweight) or Zustand | Simple global state for projects, analysis, UI |
| Persistence | localStorage (wrapper service) | No backend needed for prototype; swappable for API |
| Notifications | Sonner | Accessible toast notifications |
| Type Checking | TypeScript | Type safety across domain models |

---

## 2. Folder Structure

```
climate-smart-design-toolkit/
├── public/
│   ├── models/              # Sample 3D building models (GLB, GLTF, OBJ)
│   │   ├── lagos-residence.glb
│   │   ├── abuja-office.glb
│   │   └── portharcourt-apartment.glb
│   └── favicon.svg
├── src/
│   ├── assets/              # Images, icons, static assets
│   ├── components/
│   │   ├── common/          # Reusable UI primitives
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Dialog.tsx
│   │   │   ├── Tabs.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Select.tsx
│   │   │   ├── Spinner.tsx
│   │   │   ├── Skeleton.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   ├── ConfirmDialog.tsx
│   │   │   └── Toast.tsx
│   │   ├── layout/          # Layout components
│   │   │   ├── Sidebar.tsx
│   │   │   ├── SidebarItem.tsx
│   │   │   ├── TopNav.tsx
│   │   │   ├── Breadcrumb.tsx
│   │   │   └── MainLayout.tsx
│   │   ├── analysis/        # Climate analysis components
│   │   │   ├── AnalysisViewer.tsx
│   │   │   ├── HeatMap.tsx
│   │   │   ├── SolarRadiation.tsx
│   │   │   ├── VentilationFlow.tsx
│   │   │   ├── CoolingEnergy.tsx
│   │   │   ├── SurfacePanel.tsx
│   │   │   └── AnalysisControls.tsx
│   │   ├── charts/          # Chart components
│   │   │   ├── MonthlyEnergyChart.tsx
│   │   │   ├── ComparisonChart.tsx
│   │   │   └── PerformanceChart.tsx
│   │   ├── models/          # 3D model components
│   │   │   ├── BuildingViewer.tsx
│   │   │   ├── ModelProcessor.tsx
│   │   │   └── SurfaceInspector.tsx
│   │   ├── projects/        # Project-related components
│   │   │   ├── ProjectCard.tsx
│   │   │   ├── ProjectList.tsx
│   │   │   ├── ProjectGrid.tsx
│   │   │   └── ProjectWizard.tsx
│   │   ├── recommendations/ # Recommendation components
│   │   │   ├── RecommendationCard.tsx
│   │   │   ├── RecommendationList.tsx
│   │   │   └── RecommendationFilters.tsx
│   │   ├── reports/         # Report components
│   │   │   ├── ReportPreview.tsx
│   │   │   ├── ReportHistory.tsx
│   │   │   └── PDFExport.tsx
│   │   ├── settings/        # Settings components
│   │   │   ├── SettingsForm.tsx
│   │   │   └── SettingSection.tsx
│   │   └── upload/          # Upload components
│   │       ├── DragDropZone.tsx
│   │       ├── FileList.tsx
│   │       └── UploadProgress.tsx
│   ├── contexts/            # React Context providers
│   │   ├── ProjectContext.tsx
│   │   ├── AnalysisContext.tsx
│   │   ├── UIContext.tsx
│   │   └── SettingsContext.tsx
│   ├── hooks/               # Custom hooks
│   │   ├── useProjects.ts
│   │   ├── useAnalysis.ts
│   │   ├── useLocalStorage.ts
│   │   └── useThreeViewer.ts
│   ├── pages/               # Page components (route-level)
│   │   ├── Dashboard.tsx
│   │   ├── Projects.tsx
│   │   ├── NewProject.tsx
│   │   ├── BuildingUpload.tsx
│   │   ├── ProjectDetails.tsx
│   │   ├── ClimateAnalysis.tsx
│   │   ├── Recommendations.tsx
│   │   ├── CompareDesigns.tsx
│   │   ├── ReportGeneration.tsx
│   │   ├── ProjectHistory.tsx
│   │   └── Settings.tsx
│   ├── services/            # Business logic services
│   │   ├── persistence.service.ts     # localStorage wrapper
│   │   ├── mock-analysis.service.ts   # Deterministic mock analysis engine
│   │   ├── recommendation.service.ts  # Recommendation rules engine
│   │   ├── report.service.ts          # PDF report generation
│   │   ├── upload.service.ts          # File upload/processing simulation
│   │   └── comparison.service.ts      # Design comparison logic
│   ├── types/               # TypeScript type definitions
│   │   ├── project.ts
│   │   ├── analysis.ts
│   │   ├── recommendation.ts
│   │   ├── model.ts
│   │   ├── report.ts
│   │   └── index.ts
│   ├── utils/               # Utility functions
│   │   ├── constants.ts     # Nigerian cities, materials, tariffs
│   │   ├── colors.ts        # Thermal color scale, design tokens
│   │   ├── formatting.ts    # Currency, number, date formatting
│   │   └── validation.ts    # Validation schemas/helpers
│   ├── App.tsx              # App root with routing
│   ├── main.tsx             # Entry point
│   └── index.css            # Global styles + Tailwind directives
├── .gitignore
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.ts
├── postcss.config.ts
├── PRD.md
├── DEVELOPMENT_PLAN.md
├── ARCHITECTURE.md
└── README.md
```

---

## 3. Domain Models (TypeScript)

### Project
```typescript
type ProjectStatus = 'draft' | 'uploading' | 'processing' | 'ready' | 'analysing' | 'analysed' | 'archived'

interface Project {
  id: string
  name: string
  description: string
  buildingType: string
  location: {
    country: string
    state: string
    city: string
    address: string
  }
  buildingInfo: {
    floors: number
    floorArea: number  // m²
    height: number     // m
    length: number     // m
    width: number      // m
    orientation: number // degrees from north
    northDirection: number
    rooms: number
    occupancyType: string
  }
  materials: {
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
  openings: {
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
  modelId?: string
  modelUrl?: string
  analysisStatus: ProjectStatus
  createdAt: string
  updatedAt: string
}
```

### AnalysisResult
```typescript
type AnalysisMode = 'overall' | 'heat' | 'solar' | 'ventilation' | 'cooling'

interface HeatResult {
  surfaces: SurfaceHeat[]
  minTemperature: number
  maxTemperature: number
  averageTemperature: number
  colorScale: 'blue-to-red'
}

interface SurfaceHeat {
  id: string
  name: string
  orientation: 'north' | 'south' | 'east' | 'west' | 'roof' | 'horizontal'
  temperature: number
  exposureLevel: 'low' | 'moderate' | 'high' | 'extreme'
  contributingFactor: string
  suggestedImprovement: string
}

interface SolarResult {
  dailyExposure: number
  morningExposure: number
  afternoonExposure: number
  eveningExposure: number
  sunPosition: { azimuth: number; altitude: number }
  shadowLength: number
  facadeExposure: Record<string, number>
}

interface VentilationResult {
  airflowPaths: AirflowPath[]
  inletMarkers: VentilationMarker[]
  outletMarkers: VentilationMarker[]
  crossVentilationOpportunities: string[]
  poorlyVentilatedSpaces: string[]
  averageAirflowSpeed: number
  windowRecommendations: string[]
}

interface CoolingResult {
  monthlyDemand: number[]       // kWh per month
  annualDemand: number          // kWh
  estimatedCost: number         // NGN
  electricityTariff: number     // NGN/kWh
  comfortScore: number          // 0-100
  improvedDesign: {
    annualDemand: number
    estimatedCost: number
    savings: number
  }
}
```

### Recommendation
```typescript
type Severity = 'low' | 'medium' | 'high' | 'critical'
type RecommendationStatus = 'pending' | 'reviewed' | 'resolved' | 'dismissed'
type Category = 'solar' | 'heat' | 'ventilation' | 'materials' | 'orientation' | 'shading'

interface Recommendation {
  id: string
  projectId: string
  title: string
  problem: string
  severity: Severity
  category: Category
  affectedComponent: string
  affectedSurfaceId?: string
  analysisEvidence: string
  suggestedSolution: string
  expectedBenefit: string
  priority: number
  status: RecommendationStatus
  createdAt: string
}
```

---

## 4. Service Layer Architecture

### Mock Analysis Service (`mock-analysis.service.ts`)
- Isolated from UI components
- Pure functions: takes Project + config → returns AnalysisResult
- Deterministic: same input always produces same output (seeded PRNG based on project ID)
- Different project configurations produce different results
- Stages: read geometry → load climate data → solar exposure → heat gain → ventilation → cooling demand → recommendations
- Clearly labels all results as "Simulated — Demonstration Data"

**Future integration point:** Replace `mock-analysis.service.ts` with a real service calling Ladybug Tools / Radiance / EnergyPlus / CFD APIs. Same interface, different implementation.

### Recommendation Service (`recommendation.service.ts`)
- Rule-based engine: takes AnalysisResult → returns Recommendation[]
- Deterministic rules based on actual simulated findings (not random)
- Contextual: references actual surface temperatures, solar exposure, ventilation data

### Report Service (`report.service.ts`)
- Generates PDF via jspdf + html2canvas
- Real downloadable file
- Contains all required sections

### Upload Service (`upload.service.ts`)
- File validation (size, format)
- Upload progress simulation
- Model processing simulation (8 stages)
- Returns processed model metadata

### Persistence Service (`persistence.service.ts`)
- localStorage wrapper with typed get/set
- Seed data initialization
- Auto-save on project changes
- Future: replaceable with REST/GraphQL API client

---

## 5. Data Flow

```
User Action → Component → Service → Persistence (localStorage)
                                              ↑
                                          (re-render via Context)
```

Example (Run Analysis):
1. User clicks "Run Climate Analysis" on ClimateAnalysis page
2. Component validates project info, shows confirmation dialog
3. On confirm: AnalysisContext sets status = 'analysing', opens progress UI
4. mock-analysis.service runs 7 staged stages, updating progress
5. On completion: stores AnalysisResult, sets status = 'analysed', navigates to results
6. UI re-renders with heat map, solar, ventilation, cooling data

---

## 6. 3D Viewer Architecture

- **BuildingViewer.tsx**: Main Three.js/R3F canvas with OrbitControls, lighting, environment
- **ModelLoader**: Loads GLB/GLTF/OBJ sample models; applies analysis materials
- **Analysis Modes**: Material/vertex-color overrides per mode:
  - Heat: vertex colors from blue→red thermal scale
  - Solar: intensity-based coloring + shadow mesh
  - Ventilation: particle system + arrow helpers
  - Cooling: overlay with energy cost indicators
- **Surface Interaction**: Raycasting on click → surface ID → open SurfacePanel
- **Recommendation Highlight**: Emissive highlight on affected surface

---

## 7. Future Integration Interfaces (not implemented in prototype)

| Integration | Interface Location | Notes |
|-------------|-------------------|-------|
| Autodesk Revit | `services/integrations/revit.service.ts` | Placeholder |
| SketchUp | `services/integrations/sketchup.service.ts` | Placeholder |
| IFC processing | `services/integrations/ifc.service.ts` | Placeholder |
| Ladybug Tools | `services/integrations/ladybug.service.ts` | Placeholder |
| Radiance | `services/integrations/radiance.service.ts` | Placeholder |
| EnergyPlus | `services/integrations/energyplus.service.ts` | Placeholder |
| CFD tools | `services/integrations/cfd.service.ts` | Placeholder |

Each follows the same service interface as `mock-analysis.service.ts` for swap-in replacement.

---

## 8. Persistence Strategy (Prototype)

- **Primary:** localStorage (key: `climate-toolkit-data`)
- Stores: projects, analysis results, recommendations, settings, report history, upload history
- Seed data: 3 sample projects inserted on first load if empty
- **Future:** Replace `persistence.service.ts` methods with API calls to a backend

---

## 9. Error Handling Strategy

- React Error Boundaries at route level
- Try/catch in all service calls with user-facing error messages
- Loading states on all async operations (spinners, skeletons)
- Confirmation dialogs for destructive actions (delete project, dismiss recommendation)
- Graceful degradation: if 3D viewer fails, show fallback 2D representation

---

## 10. Labeling Requirement (Critical)

Every simulated climate value displayed in the UI must carry a visible label:
- "Simulated — Demonstration Data"
- "Illustrative estimate only"
- "Not a validated thermal simulation"

This prevents misrepresentation per Rule 5 of the development policy.