// Design tokens, constants, and reference data for Climate-Smart Design Toolkit

// Nigerian cities (initial geographical focus)
export const NIGERIAN_CITIES = [
  { city: 'Lagos', state: 'Lagos' },
  { city: 'Abuja', state: 'FCT' },
  { city: 'Port Harcourt', state: 'Rivers' },
  { city: 'Kano', state: 'Kano' },
  { city: 'Ibadan', state: 'Oyo' },
  { city: 'Enugu', state: 'Enugu' },
] as const

export const NIGERIAN_STATES = [
  'Lagos',
  'FCT Abuja',
  'Rivers',
  'Kano',
  'Oyo',
  'Enugu',
] as const

// Building types
export const BUILDING_TYPES = [
  'Residential',
  'Office',
  'Retail',
  'Educational',
  'Healthcare',
  'Hospitality',
  'Industrial',
  'Mixed-Use',
] as const

// Occupancy types
export const OCCUPANCY_TYPES = [
  'Single Family',
  'Multi-Family',
  'Open Plan Office',
  'Cellular Office',
  'Retail Store',
  'Classroom',
  'Clinic',
  'Hotel',
] as const

// Wall materials
export const WALL_MATERIALS = [
  { label: 'Concrete Block', value: 'concrete-block' },
  { label: 'Reinforced Concrete', value: 'reinforced-concrete' },
  { label: 'Brick', value: 'brick' },
  { label: 'Stone', value: 'stone' },
  { label: 'Compressed Earth Block', value: 'compressed-earth' },
  { label: 'Hollow Clay Block', value: 'hollow-clay' },
] as const

// Roof materials
export const ROOF_MATERIALS = [
  { label: 'Metal Sheet (Aluminium)', value: 'metal-aluminium' },
  { label: 'Metal Sheet (Zinc)', value: 'metal-zinc' },
  { label: 'Clay Tiles', value: 'clay-tiles' },
  { label: 'Concrete Tiles', value: 'concrete-tiles' },
  { label: 'Thatched', value: 'thatched' },
  { label: 'Flat Concrete', value: 'flat-concrete' },
] as const

// Roof finishes
export const ROOF_FINISHES = [
  { label: 'Natural (unpainted)', value: 'natural' },
  { label: 'White Reflective', value: 'white-reflective' },
  { label: 'Light Grey', value: 'light-grey' },
  { label: 'Terracotta', value: 'terracotta' },
  { label: 'Dark Charcoal', value: 'dark-charcoal' },
] as const

// Window glass types
export const WINDOW_GLASS_TYPES = [
  { label: 'Single Clear Glass', value: 'single-clear' },
  { label: 'Double Glazed (Low-E)', value: 'double-low-e' },
  { label: 'Tinted Glass', value: 'tinted' },
  { label: 'Reflective Glass', value: 'reflective' },
  { label: 'Laminated Glass', value: 'laminated' },
] as const

// Window frame materials
export const WINDOW_FRAME_MATERIALS = [
  { label: 'Aluminium', value: 'aluminium' },
  { label: 'uPVC', value: 'upvc' },
  { label: 'Timber', value: 'timber' },
  { label: 'Steel', value: 'steel' },
] as const

// Floor materials
export const FLOOR_MATERIALS = [
  { label: 'Ceramic Tiles', value: 'ceramic-tiles' },
  { label: 'Terrazzo', value: 'terrazzo' },
  { label: 'Polished Concrete', value: 'polished-concrete' },
  { label: 'Wood', value: 'wood' },
  { label: 'Marble', value: 'marble' },
] as const

// Insulation types
export const INSULATION_TYPES = [
  { label: 'None', value: 'none' },
  { label: 'Fiberglass Batts', value: 'fiberglass' },
  { label: 'Rockwool', value: 'rockwool' },
  { label: 'Expanded Polystyrene (EPS)', value: 'eps' },
  { label: 'Extruded Polystyrene (XPS)', value: 'xps' },
  { label: 'Reflective Foil', value: 'reflective-foil' },
] as const

// Ceiling types
export const CEILING_TYPES = [
  { label: 'Plasterboard', value: 'plasterboard' },
  { label: 'Suspended Acoustic', value: 'suspended-acoustic' },
  { label: 'Exposed Slab', value: 'exposed-slab' },
  { label: 'Timber', value: 'timber' },
] as const

// Shading types
export const SHADING_TYPES = [
  { label: 'None', value: 'none' },
  { label: 'Fixed Horizontal Louvers', value: 'fixed-horizontal' },
  { label: 'Fixed Vertical Fins', value: 'fixed-vertical' },
  { label: 'Adjustable Louvers', value: 'adjustable' },
  { label: 'Deep Roof Overhang', value: 'deep-overhang' },
  { label: 'External Blinds', value: 'external-blinds' },
] as const

// Default electricity tariff (NGN/kWh) — Band A approximate
export const DEFAULT_ELECTRICITY_TARIFF = 209.5

// Thermal color scale (blue → red) for heat analysis
export const THERMAL_COLOR_SCALE = [
  { value: 0.0, color: '#08306b' }, // dark blue - cool
  { value: 0.2, color: '#08589e' }, // blue
  { value: 0.4, color: '#2b8cbe' }, // light blue
  { value: 0.5, color: '#7fcdbb' }, // cyan/green - moderate
  { value: 0.6, color: '#fd8d3c' }, // orange - warm
  { value: 0.8, color: '#f03b20' }, // red-orange - hot
  { value: 1.0, color: '#bd0026' }, // dark red - very hot
] as const

// Simulation label (displayed on all climate results)
export const SIMULATION_LABEL = 'Simulated — Demonstration Data'
export const SIMULATION_NOTICE = 'Illustrative estimate only. Not a validated thermal simulation.'

// Local storage keys
export const STORAGE_KEYS = {
  PROJECTS: 'climate-toolkit-projects',
  SETTINGS: 'climate-toolkit-settings',
  REPORTS: 'climate-toolkit-reports',
  ACTIVITIES: 'climate-toolkit-activities',
  MODELS: 'climate-toolkit-models',
  RECOMMENDATIONS: 'climate-toolkit-recommendations',
} as const
