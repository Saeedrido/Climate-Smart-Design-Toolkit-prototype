// Shared mock model-import helpers used by New Project and Building Model Upload.
// All models belong to a project; these helpers build realistic demonstration model records.

import type { BuildingInfo, Materials, Openings, Project, UploadedModel } from '@/types'
import type { ModelKind } from '@/utils/building-model'
import { modelDb } from '@/utils/indexedDb'

export const SUPPORTED_FORMATS = ['IFC', 'OBJ', 'GLB', 'GLTF', 'FBX', 'SKP', 'RVT']
export const PARSEABLE_FORMATS = ['GLB', 'GLTF', 'OBJ']

export interface SampleModel {
  id: string
  name: string
  city: string
  buildingType: string
  floors: number
  floorArea: number
  height: number
  length: number
  width: number
  orientation: number
  roofFinish: string
  externalWall: string
  windowGlass: string
  externalShading: boolean
  louvers: boolean
  shadingType: string
  numberOfOpenings: number
  detectedSurfaces: number
  detectedOpenings: number
  modelKind: ModelKind
}

export const SAMPLE_MODELS: SampleModel[] = [
  {
    id: 'sample-1',
    name: 'Lagos Residence',
    city: 'Lagos, Nigeria',
    buildingType: 'Residential',
    floors: 2,
    floorArea: 320,
    height: 7.5,
    length: 14,
    width: 10,
    orientation: 180,
    roofFinish: 'white-reflective',
    externalWall: 'reinforced-concrete',
    windowGlass: 'double-low-e',
    externalShading: true,
    louvers: true,
    shadingType: 'fixed-horizontal',
    numberOfOpenings: 12,
    detectedSurfaces: 18,
    detectedOpenings: 12,
    modelKind: 'residential',
  },
  {
    id: 'sample-2',
    name: 'Abuja Office',
    city: 'Abuja, Nigeria',
    buildingType: 'Office',
    floors: 2,
    floorArea: 480,
    height: 9,
    length: 20,
    width: 12,
    orientation: 90,
    roofFinish: 'light-grey',
    externalWall: 'concrete-block',
    windowGlass: 'single-clear',
    externalShading: false,
    louvers: false,
    shadingType: 'none',
    numberOfOpenings: 18,
    detectedSurfaces: 22,
    detectedOpenings: 18,
    modelKind: 'office',
  },
  {
    id: 'sample-3',
    name: 'Port Harcourt Apartment',
    city: 'Port Harcourt, Nigeria',
    buildingType: 'Residential',
    floors: 3,
    floorArea: 410,
    height: 10.5,
    length: 16,
    width: 11,
    orientation: 270,
    roofFinish: 'dark-charcoal',
    externalWall: 'concrete-block',
    windowGlass: 'single-clear',
    externalShading: false,
    louvers: false,
    shadingType: 'none',
    numberOfOpenings: 15,
    detectedSurfaces: 26,
    detectedOpenings: 15,
    modelKind: 'apartment',
  },
]

export function generateModelId() {
  return 'model-' + Math.random().toString(36).slice(2, 11)
}

export function getFileExtension(file: File) {
  return file.name.split('.').pop()?.toUpperCase() ?? ''
}

// Read an uploaded file as an ArrayBuffer for IndexedDB storage
// localStorage has a ~5MB quota which is too small for FBX/GLB models.
// IndexedDB offers much larger storage (typically 50%+ of disk space).
async function fileToArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as ArrayBuffer)
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read file'))
    reader.readAsArrayBuffer(file)
  })
}

export async function createModelFromFile(
  file: File,
  project: Pick<Project, 'id' | 'buildingInfo' | 'openings'>,
): Promise<UploadedModel> {
  const format = getFileExtension(file)
  const floors = Math.max(1, project.buildingInfo.floors || 2)
  const openings = Math.max(4, project.openings.numberOfOpenings || floors * 6)
  const kind: ModelKind =
    project.buildingInfo.buildingType?.toLowerCase().includes('office') ||
    project.buildingInfo.buildingType?.toLowerCase().includes('commercial')
      ? 'office'
      : project.buildingInfo.floors && project.buildingInfo.floors >= 3
        ? 'apartment'
        : 'residential'
  const id = generateModelId()
  const arrayBuffer = await fileToArrayBuffer(file)

  // Store binary data in IndexedDB (localStorage ~5MB quota is too small)
  await modelDb.put({
    id,
    projectId: project.id,
    data: arrayBuffer,
    name: file.name,
    format,
  })

  return {
    id,
    projectId: project.id,
    modelKind: kind,
    name: file.name,
    format,
    size: file.size,
    // Store IndexedDB key so the blob URL can be recreated after page reload
    url: `idb:${id}`,
    status: 'processed',
    dimensions: {
      width: project.buildingInfo.width || 10,
      depth: project.buildingInfo.length || 14,
      height: project.buildingInfo.height || floors * 3.2,
    },
    floorCount: floors,
    detectedSurfaces: 8 + floors * 5,
    detectedOpenings: openings,
    processedAt: new Date().toISOString(),
  }
}

export function createModelFromSample(sample: SampleModel, projectId: string): UploadedModel {
  return {
    id: generateModelId(),
    projectId,
    modelKind: sample.modelKind,
    name: `${sample.name}.glb`,
    format: 'GLB',
    size: 2450000,
    url: `/models/${sample.id}.glb`,
    status: 'processed',
    dimensions: { width: sample.width, depth: sample.length, height: sample.height },
    floorCount: sample.floors,
    detectedSurfaces: sample.detectedSurfaces,
    detectedOpenings: sample.detectedOpenings,
    processedAt: new Date().toISOString(),
  }
}

// Sample buildings also update the project's design inputs so the 3D viewer,
// climate analysis, and project details all show the same building.
export function sampleProjectUpdates(sample: SampleModel): {
  buildingType: string
  buildingInfo: BuildingInfo
  materials: Materials
  openings: Openings
} {
  return {
    buildingType: sample.buildingType,
    buildingInfo: {
      buildingType: sample.buildingType,
      floors: sample.floors,
      floorArea: sample.floorArea,
      height: sample.height,
      length: sample.length,
      width: sample.width,
      orientation: sample.orientation,
      northDirection: 0,
      rooms: sample.floors * 3,
      occupancyType: sample.buildingType === 'Office' ? 'Open Plan Office' : 'Single Family',
    },
    materials: {
      externalWall: sample.externalWall,
      wallThickness: 200,
      roof: sample.roofFinish === 'white-reflective' ? 'metal-aluminium' : 'metal-zinc',
      roofFinish: sample.roofFinish,
      ceiling: 'plasterboard',
      windowGlass: sample.windowGlass,
      windowFrame: 'aluminium',
      floor: 'ceramic-tiles',
      insulation: sample.externalShading ? 'rockwool' : 'none',
    },
    openings: {
      windowToWallRatio: 0.3,
      windowSizes: '1.2m x 1.2m',
      windowPositions: 'All facades',
      windowOrientation: sample.orientation,
      numberOfOpenings: sample.numberOfOpenings,
      externalShading: sample.externalShading,
      roofOverhang: sample.externalShading ? 0.9 : 0.3,
      louvers: sample.louvers,
      shadingType: sample.shadingType,
    },
  }
}
