# Climate-Smart Design Toolkit

A high-fidelity, fully interactive software prototype of an architectural climate analysis platform. Designed to help architects understand how their proposed buildings may respond to their local climate — with an initial geographical focus on Nigeria (Lagos, Abuja, Port Harcourt, Kano, Ibadan, Enugu).

> **Central message:** "Design buildings that fit their climate, rather than forcing occupants to fight the weather."

---

## ⚠️ Important: Prototype Status

This is a **demonstration / mock prototype**. All climate calculations, environmental results, heat maps, solar exposure, ventilation airflow, and cooling energy estimates are **simulated demonstration data**.

The prototype does **not** perform scientifically validated CFD, thermal, or energy simulations. All results are clearly labelled as simulated throughout the interface. The architecture is designed so real analysis engines (Ladybug Tools, Radiance, EnergyPlus, CFD tools) can replace the mock services later.

---

## Features

- **Dashboard** — Project overview, stats, recent activities, quick actions
- **Project Management** — Grid/list views, search, filters, sort, CRUD (create, edit, duplicate, archive, delete)
- **New Project Wizard** — 5-step creation: basic info, building info, materials, openings/shading, review
- **Building Model Upload** — Drag & drop, file validation, progress, supported formats (IFC, OBJ, GLB, GLTF, FBX, SKP, RVT), sample models, processing simulation
- **Interactive 3D Building Viewer** — Three.js / React Three Fiber; rotatable, zoomable, pannable; heat, solar, ventilation, cooling modes
- **Climate Analysis Workspace** — Heat analysis (blue→red thermal scale), solar radiation (time-of-day controls, shadows), natural ventilation (animated airflow), cooling energy (charts, NGN/kWh tariff)
- **Run Analysis Workflow** — Validation, confirmation, staged progress, deterministic simulated results
- **Design Recommendations** — Contextual, severity-based, with 3D surface highlighting
- **Project Comparison** — Side-by-side design alternatives, charts, improvement percentages
- **Report Generation** — Real downloadable PDF reports with all analysis sections
- **Project History** — Activity log, filters, search
- **Settings** — Profile, organisation, location, units, electricity tariff (NGN/kWh), notifications
- **Sample Projects** — Three seeded projects (Lagos residence, Abuja office, Port Harcourt apartment)

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 + TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Routing | React Router v6 |
| 3D Visualization | Three.js + @react-three/fiber + @react-three/drei |
| Forms | React Hook Form + Zod |
| Charts | Recharts |
| Icons | Lucide React |
| PDF | jspdf + html2canvas |
| Persistence | localStorage (prototype; swappable for backend) |

---

## Project Structure

```
src/
  components/     # Reusable UI, layout, analysis, charts, models, projects, recommendations, reports, settings, upload
  contexts/       # React Context providers (Project, Analysis, UI, Settings)
  hooks/          # Custom hooks
  pages/          # Route-level pages (11 pages)
  services/       # Business logic (mock analysis, recommendations, reports, upload, persistence, comparison)
  types/          # TypeScript domain models
  utils/          # Constants, colors, formatting, validation
```

---

## Documentation

| Document | Purpose |
|----------|---------|
| `PRD.md` | Product Requirements Document — vision, user journeys, functional & non-functional requirements, page requirements, MVP scope |
| `DEVELOPMENT_PLAN.md` | Development phases, features, acceptance criteria, git workflow |
| `ARCHITECTURE.md` | Stack, folder structure, domain models, service layer, data flow, integration points |
| `README.md` | This file |

---

## Development Phases

See `DEVELOPMENT_PLAN.md` for the complete phased plan (PHASE 0 through PHASE 9).

---

## License

Internal prototype — for stakeholder and investor demonstration purposes.