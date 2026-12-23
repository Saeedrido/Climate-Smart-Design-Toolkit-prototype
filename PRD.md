# Product Requirements Document (PRD)
# Climate-Smart Design Toolkit

**Product:** Climate-Smart Design Toolkit  
**Version:** 1.0 (Prototype / MVP Demonstration)  
**Status:** Draft — Phase 0 Planning  
**Target Audience:** Architects, architectural firms, stakeholders, potential investors  
**Geographic Focus:** Nigeria (Lagos, Abuja, Port Harcourt, Kano, Ibadan, Enugu)

---

## 1. Vision Statement

"Design buildings that fit their climate, rather than forcing occupants to fight the weather."

Climate-Smart Design Toolkit is an architectural climate analysis platform that helps architects understand how their proposed buildings may respond to their local climate. It explores solar exposure, building heat gain, natural ventilation, cooling energy requirements, building orientation, roof and wall materials, window positioning and shading, and climate-responsive design recommendations.

**Important:** This is a demonstration prototype. All climate calculations and environmental results are simulated demonstration data, clearly labelled as such. The prototype performs NO scientifically validated CFD, thermal, or energy simulations. The architecture is designed so real analysis engines (Ladybug Tools, Radiance, EnergyPlus, CFD tools) can replace mock services later.

---

## 2. User Personas

| Persona | Role | Goals |
|---------|------|-------|
| Architect | Building designer | Understand climate impact on design decisions; generate reports for clients |
| Architectural Firm Partner | Firm principal | Review project portfolio; compare design alternatives; assess feasibility |
| Stakeholder / Investor | Product evaluator | Evaluate prototype capabilities and market potential |
| Student / Academic | Learner | Explore climate-responsive design principles |

---

## 3. User Journeys

### Journey 1: Create and analyse a new project
1. Architect opens the application and lands on the Dashboard.
2. Clicks "Create New Project" and steps through a 5-step wizard:
   - Basic information (name, location, building type, address)
   - Building information (floors, area, dimensions, orientation)
   - Building materials (walls, roof, windows, floor, insulation)
   - Openings and shading (window-to-wall ratio, shading devices, louvers)
   - Review (summary + Create Project)
3. Uploads a sample 3D building model (GLB/GLTF/OBJ).
4. Views the model in the interactive 3D viewer.
5. Clicks "Run Climate Analysis" and watches the simulated analysis progress.
6. Reviews results: Heat Analysis, Solar Radiation, Natural Ventilation, Cooling Energy.
7. Reads contextual design recommendations; clicks one to highlight the affected surface in 3D.
8. Generates and downloads a PDF report.

### Journey 2: Compare two design alternatives
1. From a project with completed analysis, navigates to Compare Designs.
2. Selects Design A (existing) and Design B (improved).
3. Reviews side-by-side comparison charts for solar exposure, heat gain, ventilation, cooling energy, and cost.
4. Reads the professional summary indicating which design performs better.

### Journey 3: Manage project portfolio
1. Navigates to Projects page.
2. Views projects in grid or list view; searches and filters by status/location.
3. Edits, duplicates, archives, or deletes a project (with confirmation).
4. Opens a project details page to view the workspace tabs.

### Journey 4: Review project history
1. Navigates to Project History.
2. Views created projects, uploaded models, previous analyses, and generated reports.
3. Filters and searches activity history.

### Journey 5: Configure settings
1. Navigates to Settings.
2. Updates user profile, organisation info, default location, units, electricity tariff (NGN/kWh), and notification preferences.

---

## 4. Functional Requirements

### FR-1: Application Layout & Navigation
- FR-1.1: Desktop-first layout with collapsible left sidebar and top navigation.
- FR-1.2: Sidebar items: Overview, Projects, New Project, Building Models, Climate Analysis, Design Recommendations, Compare Designs, Reports, Project History, Settings.
- FR-1.3: Top navigation: current project/breadcrumb, search, notifications, user profile, contextual actions.
- FR-1.4: Responsive layouts for tablets and mobile (sidebar collapses to drawer).
- FR-1.5: Every button, dropdown, tab, modal, filter, upload control, and form has a meaningful working interaction.

### FR-2: Dashboard
- FR-2.1: Welcome message, total projects, completed analyses, projects awaiting analysis, average simulated thermal performance.
- FR-2.2: Recent projects list with name, location, building type, analysis status, last modified date, view action.
- FR-2.3: Recent analysis activities.
- FR-2.4: Climate performance summary.
- FR-2.5: Quick actions: create new project, upload building model.
- FR-2.6: Visual section showing a sample analysed building.
- FR-2.7: Realistic demonstration data.

### FR-3: Project Management
- FR-3.1: Projects page with grid and list views.
- FR-3.2: Search, filter by status, filter by location, sort projects.
- FR-3.3: Create, edit, duplicate, archive, delete project (delete with confirmation).
- FR-3.4: Every project has a details page.
- FR-3.5: Project details tabs: Overview, Building Model, Building Information, Materials, Analysis, Recommendations, Reports.

### FR-4: New Project Wizard (5 steps)
- FR-4.1: Step 1 — Basic information: project name, description, building type, location, country (default Nigeria), state, city, address. Location selector with Nigerian cities.
- FR-4.2: Step 2 — Building information: building type, floors, floor area, height, length, width, orientation, north direction, rooms, occupancy type.
- FR-4.3: Step 3 — Building materials: external wall material, wall thickness, roof material, roof finish/colour, ceiling type, window glass type, window frame material, floor material, insulation type.
- FR-4.4: Step 4 — Openings and shading: window-to-wall ratio, window sizes, positions, orientation, number of openings, external shading devices, roof overhang, louvers, external shading type.
- FR-4.5: Step 5 — Review: complete summary, edit previous steps, final Create Project action.
- FR-4.6: All validation works (required fields, numeric ranges, etc.).

### FR-5: Building Model Upload
- FR-5.1: Drag and drop upload, browse files.
- FR-5.2: Supported format labels: IFC, OBJ, GLB, GLTF, FBX, SKP, RVT.
- FR-5.3: Only parse formats supported by selected libraries; unsupported formats get a clearly labelled demonstration import option.
- FR-5.4: File validation, upload progress, file info (size, format), success and error states.
- FR-5.5: Remove and replace uploaded model.
- FR-5.6: After selecting a supported 3D model, display it in the 3D viewer.
- FR-5.7: Sample building models provided for stakeholders to test without uploading.
- FR-5.8: Model processing simulation with staged progress: uploading, reading geometry, identifying surfaces, detecting floors, walls, roof, windows, preparing for analysis.
- FR-5.9: After processing: 3D preview, dimensions, floor count, detected surfaces, detected openings, processing status.
- FR-5.10: Allow manual correction of auto-detected information.

### FR-6: 3D Building Viewer
- FR-6.1: Interactive Three.js / React Three Fiber viewer.
- FR-6.2: Rotatable, zoomable, pannable, inspectable, viewable from different angles.
- FR-6.3: Realistic architectural building model with multiple floors, windows, walls, roof, architectural details.
- FR-6.4: Capable of displaying different analysis visualisation modes (heat, solar, ventilation, cooling).
- FR-6.5: Sample residential building with modern Nigerian architectural design.

### FR-7: Climate Analysis Workspace
- FR-7.1: Large interactive 3D building viewer.
- FR-7.2: Analysis mode selectors: Overall View, Heat Analysis, Solar Radiation, Natural Ventilation, Cooling Energy.
- FR-7.3: Heat Analysis — blue-to-red thermal colour scale (dark blue cool → red hot), non-uniform surface temperatures, temperature legend, min/max/average temperature, selected surface details, heat exposure severity.
- FR-7.4: Surface inspection side panel: name, orientation, simulated temperature, exposure level, contributing factor, suggested improvement.
- FR-7.5: Solar Radiation — solar intensity legend, daily exposure estimate, morning/afternoon/evening controls, sun position controls, shadow visualisation, facade exposure comparison, sun movement simulation with updating shadows.
- FR-7.6: Natural Ventilation — animated airflow (particles/arrows/streamlines), blue/cyan paths, direction indicators, inlet/outlet markers, window opening indicators, ventilation performance indicators, cross-ventilation opportunities, poorly ventilated spaces, window opening recommendations, airflow speed, interactive floor selection.
- FR-7.7: Cooling Energy — estimated cooling demand, monthly/annual cooling energy, electricity consumption, cooling cost, temperature comfort indicators, electricity tariff configurable in NGN/kWh, monthly energy charts, current vs improved design comparison, all values labelled as simulated estimates.

### FR-8: Run Analysis Workflow
- FR-8.1: Prominent "Run Climate Analysis" button.
- FR-8.2: Validates required project information before running.
- FR-8.3: Confirmation dialog on click.
- FR-8.4: Analysis progress interface with staged progress.
- FR-8.5: Simulated stages: reading geometry, loading climate data, analysing solar exposure, estimating heat gain, assessing ventilation, estimating cooling demand, generating recommendations.
- FR-8.6: Completion status, generated simulated results, navigation to results dashboard.
- FR-8.7: Deterministic results for same project configuration; different configurations produce different results.
- FR-8.8: Dedicated mock analysis service (isolated from UI components).

### FR-9: Design Recommendations
- FR-9.1: Dedicated page showing contextual recommendations from simulated analysis.
- FR-9.2: Each recommendation: title, problem, severity, affected component, analysis evidence, suggested solution, expected benefit, priority, implementation status.
- FR-9.3: Actions: mark as reviewed, mark as resolved, dismiss, filter by severity, filter by category, view affected surface.
- FR-9.4: Clicking a recommendation highlights the corresponding surface/room in the 3D viewer.
- FR-9.5: Overall building performance summary.
- FR-9.6: Deterministic rules based on simulated analysis (not random).

### FR-10: Project Comparison
- FR-10.1: Compare at least two design configurations (Design A, Design B).
- FR-10.2: Comparison metrics: solar exposure, heat gain, ventilation, cooling energy, estimated cooling costs.
- FR-10.3: Comparison charts, performance indicators, visual differences, improvement percentages.
- FR-10.4: Professional summary showing which design performs better.

### FR-11: Report Generation
- FR-11.1: Generate professional PDF report (real downloadable file).
- FR-11.2: Report contents: project overview, location, building info, materials, orientation, model preview, heat analysis, solar analysis, ventilation findings, cooling energy estimates, design recommendations, project comparison (where available), overall performance summary, simulation limitations.
- FR-11.3: Charts and visualisations where possible.
- FR-11.4: Download PDF, view report, generate new report, view report history.

### FR-12: Project History
- FR-12.1: Show created projects, uploaded models, previous analyses, analysis dates, reports generated, project modifications.
- FR-12.2: Filters, search, project activity details.

### FR-13: Settings
- FR-13.1: User profile, organisation information, default project location, units of measurement, electricity tariff, notification preferences.
- FR-13.2: Working forms with validation.

### FR-14: Sample Demonstration Projects
- FR-14.1: At least three seeded projects:
  1. Modern Residential Building – Lekki, Lagos (completed analysis)
  2. Two-Storey Office Building – Abuja (completed analysis)
  3. Residential Apartment – Port Harcourt (pending analysis / uploaded model awaiting review)
- FR-14.2: At least one project with completed heat maps, solar exposure, ventilation, cooling energy, and several recommendations.
- FR-14.3: Application must not look empty when first opened.

### FR-15: Persistence & Integration
- FR-15.1: Persist demonstration projects and user changes (page refresh does not reset data).
- FR-15.2: Mock analysis services isolated for future replacement by real simulation services.
- FR-15.3: Interfaces for future integration with Revit, SketchUp, IFC processing, Ladybug Tools, Radiance, EnergyPlus, CFD tools (not implemented in prototype).
- FR-15.4: All results clearly labelled as simulated demonstration data.

---

## 5. Non-Functional Requirements

| Requirement | Description |
|-------------|-------------|
| Performance | Initial load < 3 seconds; 3D viewer renders at 30+ fps on desktop |
| Responsiveness | Works on desktop, tablet, mobile |
| Accessibility | WCAG 2.1 AA contrast, keyboard navigable, focus indicators |
| Reliability | No console errors, no broken routes, no dead buttons |
| Data integrity | Simulated results are deterministic for identical inputs |
| Labeling | All climate results clearly marked "Simulated — Demonstration Data" |

---

## 6. Page Requirements Summary

| Page | Key Elements |
|------|-------------|
| Dashboard | Overview stats, recent projects, quick actions, sample building visual |
| Projects | Grid/list views, search, filters, sort, CRUD |
| Create New Project | 5-step wizard with validation |
| Building Model Upload | Drag/drop, validation, progress, 3D preview, processing simulation |
| Project Details | 7 tabs, model preview, analysis status |
| Climate Analysis | 3D viewer, 5 analysis modes, controls, results |
| Design Recommendations | Contextual recs, severity, status, surface highlighting |
| Compare Designs | Side-by-side comparison, charts, improvement % |
| Report Generation | PDF download, view, history |
| Project History | Activity log, filters, search |
| Settings | Profile, org, location, units, tariff, notifications |

---

## 7. MVP Scope (Included)

- All 11 pages listed above
- Interactive Three.js 3D building viewer with heat/solar/ventilation modes
- Mock analysis engine with deterministic simulated results
- Design recommendation engine with contextual rules
- PDF report generation (downloadable file)
- Project CRUD and persistence (localStorage)
- 3 seeded sample projects
- Responsive design (desktop + tablet + mobile)
- Settings with working forms

---

## 8. Out of Scope (MVP)

- Actual validated CFD, thermal, or energy simulations
- Real Revit / SketchUp / IFC / Ladybug Tools / EnergyPlus integrations
- User authentication / multi-tenant accounts
- Real backend API (persistence via localStorage in prototype)
- Cloud model storage / collaboration

---

## 9. Success Criteria

- Stakeholder can complete the full demonstration workflow (acceptance criteria in DEVELOPMENT_PLAN.md) without encountering broken routes, dead buttons, or console errors.
- All climate values are clearly labelled as simulated demonstration data.
- Application looks and behaves like a professional architectural technology product suitable for investor demonstration.