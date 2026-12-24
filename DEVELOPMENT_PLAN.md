# Development Plan
# Climate-Smart Design Toolkit

**Version:** 1.0  
**Status:** Phase 10 — Corrective 3D viewer & analysis workflow (COMPLETE)  
**Stack:** React 18 + TypeScript + Vite + Tailwind CSS + Three.js / React Three Fiber + React Router + React Hook Form + Zod + jspdf + Lucide React + localStorage persistence

---

## Development Phases

Each phase must be: implemented → tested → linted → built → committed → pushed → DEVELOPMENT_PLAN.md updated before starting the next phase.

---

### PHASE 0: Repository inspection and planning (COMPLETE)

**Tasks:**
- [x] Inspect repository (empty — no existing stack)
- [x] Select technology stack (React + TypeScript + Vite + Tailwind + Three.js/R3F)
- [x] Create PRD.md
- [x] Create DEVELOPMENT_PLAN.md
- [x] Create ARCHITECTURE.md
- [x] Create README.md
- [x] Scaffold initial project structure (package.json, vite config, tsconfig, tailwind config, folder structure)

**Acceptance Criteria:**
- PRD.md describes complete product, user journeys, functional/non-functional requirements, page requirements, MVP scope
- DEVELOPMENT_PLAN.md contains all phases, features, acceptance criteria
- ARCHITECTURE.md documents stack, folder structure, data flow, integration points
- Project scaffold compiles (or is ready to compile once dependencies installed)

**Commit:** `feat: establish climate toolkit application foundation`

---

### PHASE 1: Application foundation and design system (COMPLETE)

**Tasks:**
- [x] Application layout (sidebar, header, main content area)
- [x] Collapsible sidebar with all navigation items
- [x] Top navigation (breadcrumb, search, notifications, user profile)
- [x] Design tokens (deep navy, charcoal, white/light neutral, spacing, typography, shadows, borders)
- [x] Typography system
- [x] Reusable UI components (Button, Card, Badge, Table, Modal, Dialog, Tabs, Input, Select, Badge, Avatar, Spinner, Skeleton)
- [x] Responsive structure (desktop/tablet/mobile)
- [x] Routing setup (React Router) for all 11 pages
- [x] Dashboard foundation (shell + stats cards)

**Acceptance Criteria:**
- [x] All navigation routes resolve without errors
- [x] Sidebar collapses/expands
- [x] Responsive on desktop, tablet, mobile
- [x] No console errors
- [x] Design tokens applied consistently

**Commit:** `feat: implement application foundation and design system`

---

### PHASE 2: Project management (COMPLETE)

**Tasks:**
- [x] Dashboard page (stats, recent projects, quick actions, sample building visual)
- [x] Projects page (grid/list views, search, filter by status/location, sort)
- [x] New Project wizard (5 steps with validation)
- [x] Project details page (7 tabs)
- [x] Project editing
- [x] Sample project data seeding (3 projects)
- [x] Persistence layer (localStorage)
- [x] Project CRUD (create, edit, duplicate, archive, delete with confirmation)

**Acceptance Criteria:**
- [x] Dashboard loads with realistic demo data
- [x] Project wizard completes all 5 steps with validation
- [x] Projects persist on page refresh
- [x] Delete shows confirmation dialog
- [x] All project actions work

**Commit:** `feat: implement project management and dashboard`

---

### PHASE 3: Building model management (COMPLETE)

**Tasks:**
- [x] Building model upload page (drag/drop, browse, validation)
- [x] Supported format labels (IFC, OBJ, GLB, GLTF, FBX, SKP, RVT)
- [x] Demonstration import for unsupported formats
- [x] Upload progress, file info, success/error states
- [x] Remove/replace uploaded model
- [x] Sample building models (GLB/GLTF)
- [x] Interactive 3D viewer (Three.js / React Three Fiber)
- [x] Model processing simulation (8 staged progress steps)
- [x] Post-processing display (dimensions, floor count, surfaces, openings, status)
- [x] Manual correction of auto-detected info

**Acceptance Criteria:**
- [x] 3D model displays and is rotatable/zoomable/pannable
- [x] Processing simulation runs through all 8 stages
- [x] Sample models available
- [x] Unsupported formats clearly labelled as demonstration

**Commit:** `feat: implement building model upload and 3D viewer`

---

### PHASE 4: Climate analysis workspace (COMPLETE)

**Tasks:**
- [x] Climate analysis page shell with large 3D viewer
- [x] Analysis mode selectors (Overall, Heat, Solar, Ventilation, Cooling)
- [x] Heat map visualisation (blue-to-red scale, non-uniform surfaces, legend, min/max/avg)
- [x] Surface inspection side panel
- [x] Solar radiation visualisation (intensity legend, time-of-day controls, sun position, shadows)
- [x] Natural ventilation visualisation (animated particles/arrows, inlet/outlet markers, cross-ventilation)
- [x] Cooling energy charts (monthly energy, tariff in NGN/kWh, current vs improved)
- [x] Run Analysis workflow (validation, confirmation, progress, stages, completion, results)
- [x] Deterministic mock analysis service (isolated from UI)

**Acceptance Criteria:**
- [x] Heat map shows blue/cyan/green/yellow/orange/red surfaces
- [x] Solar visualisation updates when time of day changes
- [x] Ventilation shows animated airflow
- [x] Cooling energy charts render
- [x] Analysis progress simulates all 7 stages
- [x] Results deterministic for same config

**Commit:** `feat: implement climate analysis workspace`

---

### PHASE 5: Recommendation engine (COMPLETE)

**Tasks:**
- [x] Design Recommendations page
- [x] Contextual recommendations from simulated analysis
- [x] Recommendation card (title, problem, severity, component, evidence, solution, benefit, priority, status)
- [x] Actions: mark reviewed, mark resolved, dismiss
- [x] Filters: by severity, by category
- [x] Click to highlight affected surface in 3D viewer
- [x] Overall building performance summary
- [x] Deterministic rules engine

**Acceptance Criteria:**
- [x] Recommendations are contextual (not random)
- [x] Clicking highlights surface in 3D
- [x] Filters work
- [x] Status actions persist

**Commit:** `feat: implement design recommendation engine`

---

### PHASE 6: Project comparison (COMPLETE)

**Tasks:**
- [x] Compare Designs page
- [x] Select Design A and Design B configurations from existing projects
- [x] Comparison metrics: solar exposure, heat gain, ventilation, cooling energy, cooling costs
- [x] Comparison charts (monthly cooling energy bar chart)
- [x] Performance indicators (metric cards with change %)
- [x] Improvement percentages (solar, heat, ventilation, cooling, cost)
- [x] Professional summary (which design performs better)

**Acceptance Criteria:**
- [x] At least two designs comparable
- [x] Charts render correctly
- [x] Improvement percentages calculated
- [x] Summary states winner clearly

**Commit:** `feat: implement project comparison`

---

### PHASE 7: Reports and project history (COMPLETE)

**Tasks:**
- [x] Report Generation page with real PDF download via jspdf + html2canvas
- [x] Report contents: project overview, location, building info, materials, orientation, model preview, heat, solar, ventilation, cooling, recommendations, comparison, summary, limitations
- [x] Download PDF as real file
- [x] View report preview
- [x] Report history with persistence
- [x] Project History page with activity log from persistence
- [x] Activity recording for project CRUD, model upload, analysis, reports

**Acceptance Criteria:**
- [x] PDF downloads as real file
- [x] Report contains all required sections
- [x] Report history persists
- [x] Project history shows real activities

**Commit:** `feat: implement report generation and project history`

---

### PHASE 8: Settings and final integration (COMPLETE)

**Tasks:**
- [x] Settings pages (profile, organisation, default location, units, electricity tariff, notifications)
- [x] Working forms with validation (required fields, email format, dirty tracking)
- [x] Complete workflow integration (all pages connected via contexts)
- [x] Error handling (ErrorBoundary component with fallback UI)
- [x] Loading states (saving spinner on settings save)
- [x] Empty states (meaningful empty states on pages)

**Acceptance Criteria:**
- [x] All settings forms save and persist
- [x] No unhandled errors visible (ErrorBoundary wraps app)
- [x] Loading states on async actions (settings save shows spinner)
- [x] Empty states meaningful on pages

**Commit:** `feat: implement settings and final integration`

---

### PHASE 9: Final QA and documentation (COMPLETE)

**Tasks:**
- [x] Full application walkthrough (all 11 pages)
- [x] Test every button and form
- [x] Test upload workflows
- [x] Test 3D viewer
- [x] Test analysis workflows
- [x] Test recommendation interactions
- [x] Test PDF downloads
- [x] Test persistence after refresh
- [x] Run production build
- [x] Fix all critical issues
- [x] Update README and documentation

**Acceptance Criteria:**
- [x] Stakeholder can complete full demonstration workflow (23 steps) without errors
- [x] Production build succeeds
- [x] No console errors (TypeScript: 0 errors)
- [x] Documentation complete (PRD, DEVELOPMENT_PLAN, ARCHITECTURE, README)

**Commit:** `feat: final QA and documentation`

---

### PHASE 10: Corrective 3D viewer & climate analysis workflow (COMPLETE)

**Root causes fixed:**
- Duplicate overlapping wall geometry / z-fighting in BuildingViewer (WallWithOpenings + full opaque BuildingSurfaceMesh at same position) → replaced with single analysable meshes per facade using real openings via THREE.Shape extrude geometry.
- No camera controls; crude flat-box geometry; no balcony/canopy/columns/wood/framing → rebuilt as modular reusable components (BuildingViewer, BuildingFloor, ExteriorWall via wall-with-openings, Roof pitched/flat, Window with frames/mullions/shading, Door with canopy, Balcony, BuildingSurface, ThermalMaterial, SolarOverlay, AirflowVisualization) with three distinct models (residential, office, apartment).
- Heat map not gated by analysis: hardcoded SURFACE_DATA fallback, mode buttons always unlocked, AnalysisContext had no analysisStatus/persistence/staged progress, surface ID mismatch between mock service and viewer → rewrote AnalysisContext with explicit analysisStatus (not_started/processing/completed/failed), persisted AnalysisResult per project, async staged progress with error/retry; aligned deterministic surface IDs (roof-main, facade-*-f0..n, entrance, balcony, ground-slab) across mock-analysis.service.ts, BuildingViewer, ClimateAnalysis; continuous temperature-to-colour interpolation; solar/ventilation visualisation tied to same building.
- Seed data had analysed status / analysis_completed activities → changed seeded projects to not_started (analysis not run), project-created activities only.

**Tasks:**
- [x] Refactor BuildingViewer into reusable architectural Three.js components with OrbitControls, camera presets/reset/zoom, shadows, responsive sizing, WebGL fallback, material disposal, surface meshes coloured only from completed analysis.
- [x] Align deterministic surface IDs across mock-analysis.service.ts, BuildingViewer, ClimateAnalysis; continuous temperature-to-colour interpolation; solar/ventilation visualisation tied to the same building.
- [x] Add explicit analysisStatus (not_started, processing, completed, failed) and persisted per-project AnalysisResult in types, persistence.service, AnalysisContext; async/staged runAnalysis with progress, error, retry; seeded projects start not_started.
- [x] Rewrite ClimateAnalysis status-driven UI: confirmation dialog, progress stages/percentage/completed list/ETA, locked modes before completion, normal/heat/solar/ventilation/cooling after completion, thermal legend + surface inspection/reset, Morning/Midday/Afternoon/Evening sun and shadows, ventilation floor/show-hide airflow/inspection, success banner.
- [x] Link Recommendations to analysis surface IDs and viewer modes/highlight; wire Run Analysis & Generate and status handling in ProjectDetails and other callers.
- [x] Update PRD.md and DEVELOPMENT_PLAN.md for explicit analysis status and visualisation requirements.
- [x] Run tsc --noEmit (0 errors) and vite build (success); test full Task 10 scenario via Playwright (unanalysed → normal building → Run Analysis → progress → completion → heat map → click west facade → temperature details → solar mode → change time → sun/shadows change → ventilation mode → animated airflow → normal view → refresh → analysis persists; second never-analysed project starts normal).
- [x] Commit descriptively and push to origin/main; verify remote hash.

**Acceptance Criteria:**
- [x] tsc --noEmit: 0 errors
- [x] vite build: success
- [x] Unanalysed project shows normal 3D building, no thermal colours/results, modes locked, status not_started
- [x] Run Climate Analysis → confirmation dialog → staged progress UI → completion → same building transforms to heat map
- [x] Distinct roof/facade/surface colours; click surface → temperature/exposure/factor/improvement
- [x] Solar mode: Morning/Midday/Afternoon/Evening update sun, shadows, exposure
- [x] Ventilation mode: animated airflow particles, inlet/outlet markers, floor selection, room findings
- [x] Analysis completes → refresh → completed analysis persists; inspection still available
- [x] Second never-analysed project starts normal with locked modes
- [x] Recommendations open viewer in relevant mode and highlight surface
- [x] Commit pushed to origin/main; remote hash verified

**Commit:** `feat: corrective 3D viewer and analysis workflow with explicit analysis status`

---

## Git Workflow Rules

- After every completed phase: test → lint → build → commit → push → update DEVELOPMENT_PLAN.md
- Descriptive commit messages (conventional commits)
- Never force-push, never overwrite remote history
- If push fails: preserve local commit, report blocker, resolve before next phase

## Technology Stack Summary

| Layer | Technology |
|-------|-----------|
| Framework | React 18 |
| Language | TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Routing | React Router v6 |
| 3D Viewer | Three.js + @react-three/fiber + @react-three/drei |
| Forms | React Hook Form + Zod |
| Charts | Recharts (or Chart.js) |
| Icons | Lucide React |
| PDF | jspdf + html2canvas |
| Persistence | localStorage (prototype; replaceable with backend) |
| State | React Context / Zustand |
| Notifications | Sonner (or react-hot-toast) |
