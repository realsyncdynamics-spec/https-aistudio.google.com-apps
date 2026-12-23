import type { CameraPresetId, Model3DType } from '../types/schema';

export type ProductSubjectCategory =
  | 'automotive'
  | 'architecture'
  | 'furniture'
  | 'luxury-macro'
  | 'industrial'
  | 'abstract';

export interface SubjectBounds {
  width: number;
  height: number;
  depth: number;
  centerX: number;
  centerY: number;
  centerZ: number;
}

export interface OptimalCameraPose {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  distance: number;
  fillRatio: number;
  category: ProductSubjectCategory;
}

export function classifyModelCategory(modelType: Model3DType): ProductSubjectCategory {
  if (
    modelType === 'ferrari-458' ||
    modelType === 'gt-classic-rally' ||
    modelType === 'automotive-coupe'
  ) {
    return 'automotive';
  }
  if (modelType === 'architecture-villa') return 'architecture';
  if (modelType === 'artisan-table') return 'furniture';
  if (modelType === 'luxury-chronograph') return 'luxury-macro';
  if (modelType === 'industrial-turbine') return 'industrial';
  return 'abstract';
}

interface PresetAngleSpec {
  azimuthDeg: number;
  elevationDeg: number;
  fov: number;
  fillRatio: number;
  targetYRatio: number;
  targetXBias: number;
}

const CATEGORY_PRESET_SPECS: Record<
  ProductSubjectCategory,
  Record<CameraPresetId, PresetAngleSpec>
> = {
  automotive: {
    // Classic 85mm telephoto studio hero 3/4 — low, planted, commanding silhouette
    hero: {
      azimuthDeg: 38,
      elevationDeg: 10.5,
      fov: 28,
      fillRatio: 0.84,
      targetYRatio: 0.44,
      targetXBias: 0,
    },
    side: {
      azimuthDeg: 89,
      elevationDeg: 7.5,
      fov: 26,
      fillRatio: 0.86,
      targetYRatio: 0.44,
      targetXBias: 0,
    },
    top: {
      azimuthDeg: 6,
      elevationDeg: 76,
      fov: 32,
      fillRatio: 0.78,
      targetYRatio: 0.2,
      targetXBias: 0,
    },
    detail: {
      azimuthDeg: 46,
      elevationDeg: 11,
      fov: 24,
      fillRatio: 1.25,
      targetYRatio: 0.4,
      targetXBias: 0.22,
    },
    'low-angle': {
      azimuthDeg: -36,
      elevationDeg: 6.5,
      fov: 28,
      fillRatio: 0.86,
      targetYRatio: 0.42,
      targetXBias: 0,
    },
  },
  architecture: {
    hero: {
      azimuthDeg: 39,
      elevationDeg: 15,
      fov: 30,
      fillRatio: 0.8,
      targetYRatio: 0.46,
      targetXBias: 0,
    },
    side: {
      azimuthDeg: 88,
      elevationDeg: 10,
      fov: 28,
      fillRatio: 0.82,
      targetYRatio: 0.45,
      targetXBias: 0,
    },
    top: {
      azimuthDeg: 12,
      elevationDeg: 72,
      fov: 34,
      fillRatio: 0.78,
      targetYRatio: 0.2,
      targetXBias: 0,
    },
    detail: {
      azimuthDeg: 32,
      elevationDeg: 12,
      fov: 26,
      fillRatio: 1.15,
      targetYRatio: 0.5,
      targetXBias: 0.15,
    },
    'low-angle': {
      azimuthDeg: -34,
      elevationDeg: 8,
      fov: 30,
      fillRatio: 0.82,
      targetYRatio: 0.48,
      targetXBias: 0,
    },
  },
  furniture: {
    hero: {
      azimuthDeg: 34,
      elevationDeg: 21,
      fov: 30,
      fillRatio: 0.8,
      targetYRatio: 0.46,
      targetXBias: 0,
    },
    side: {
      azimuthDeg: 88,
      elevationDeg: 12,
      fov: 28,
      fillRatio: 0.82,
      targetYRatio: 0.46,
      targetXBias: 0,
    },
    top: {
      azimuthDeg: 0,
      elevationDeg: 78,
      fov: 32,
      fillRatio: 0.78,
      targetYRatio: 0.3,
      targetXBias: 0,
    },
    detail: {
      azimuthDeg: 42,
      elevationDeg: 18,
      fov: 26,
      fillRatio: 1.18,
      targetYRatio: 0.55,
      targetXBias: 0.18,
    },
    'low-angle': {
      azimuthDeg: -32,
      elevationDeg: 11,
      fov: 30,
      fillRatio: 0.8,
      targetYRatio: 0.44,
      targetXBias: 0,
    },
  },
  'luxury-macro': {
    hero: {
      azimuthDeg: 26,
      elevationDeg: 19,
      fov: 28,
      fillRatio: 0.76,
      targetYRatio: 0.5,
      targetXBias: 0,
    },
    side: {
      azimuthDeg: 85,
      elevationDeg: 12,
      fov: 28,
      fillRatio: 0.78,
      targetYRatio: 0.5,
      targetXBias: 0,
    },
    top: {
      azimuthDeg: 0,
      elevationDeg: 82,
      fov: 30,
      fillRatio: 0.76,
      targetYRatio: 0.5,
      targetXBias: 0,
    },
    detail: {
      azimuthDeg: 18,
      elevationDeg: 16,
      fov: 24,
      fillRatio: 1.15,
      targetYRatio: 0.52,
      targetXBias: 0.08,
    },
    'low-angle': {
      azimuthDeg: -28,
      elevationDeg: 10,
      fov: 28,
      fillRatio: 0.78,
      targetYRatio: 0.48,
      targetXBias: 0,
    },
  },
  industrial: {
    hero: {
      azimuthDeg: 36,
      elevationDeg: 16,
      fov: 30,
      fillRatio: 0.8,
      targetYRatio: 0.5,
      targetXBias: 0,
    },
    side: {
      azimuthDeg: 88,
      elevationDeg: 8,
      fov: 28,
      fillRatio: 0.82,
      targetYRatio: 0.5,
      targetXBias: 0,
    },
    top: {
      azimuthDeg: 8,
      elevationDeg: 74,
      fov: 34,
      fillRatio: 0.78,
      targetYRatio: 0.4,
      targetXBias: 0,
    },
    detail: {
      azimuthDeg: 28,
      elevationDeg: 14,
      fov: 26,
      fillRatio: 1.16,
      targetYRatio: 0.5,
      targetXBias: 0.14,
    },
    'low-angle': {
      azimuthDeg: -36,
      elevationDeg: 9,
      fov: 30,
      fillRatio: 0.82,
      targetYRatio: 0.48,
      targetXBias: 0,
    },
  },
  abstract: {
    hero: {
      azimuthDeg: 32,
      elevationDeg: 16,
      fov: 32,
      fillRatio: 0.74,
      targetYRatio: 0.5,
      targetXBias: 0,
    },
    side: {
      azimuthDeg: 86,
      elevationDeg: 10,
      fov: 30,
      fillRatio: 0.76,
      targetYRatio: 0.5,
      targetXBias: 0,
    },
    top: {
      azimuthDeg: 0,
      elevationDeg: 76,
      fov: 34,
      fillRatio: 0.76,
      targetYRatio: 0.4,
      targetXBias: 0,
    },
    detail: {
      azimuthDeg: 24,
      elevationDeg: 14,
      fov: 26,
      fillRatio: 1.12,
      targetYRatio: 0.5,
      targetXBias: 0,
    },
    'low-angle': {
      azimuthDeg: -34,
      elevationDeg: 8,
      fov: 32,
      fillRatio: 0.78,
      targetYRatio: 0.48,
      targetXBias: 0,
    },
  },
};

export const DEFAULT_SUBJECT_BOUNDS: Record<ProductSubjectCategory, SubjectBounds> = {
  automotive: { width: 1.82, height: 1.08, depth: 4.35, centerX: 0, centerY: 0.54, centerZ: 0 },
  architecture: { width: 3.2, height: 1.65, depth: 2.5, centerX: 0, centerY: 0.82, centerZ: 0 },
  furniture: { width: 2.6, height: 0.92, depth: 1.25, centerX: 0, centerY: 0.46, centerZ: 0 },
  'luxury-macro': { width: 1.45, height: 1.65, depth: 0.95, centerX: 0, centerY: 0.82, centerZ: 0 },
  industrial: { width: 2.65, height: 1.55, depth: 1.75, centerX: 0, centerY: 0.78, centerZ: 0 },
  abstract: { width: 2.1, height: 2.1, depth: 2.1, centerX: 0, centerY: 0.75, centerZ: 0 },
};

/**
 * Calculates an exact telephoto/studio camera position and target from a 3D object's
 * world bounding box so the hero product commands 74%–86% of the canvas without clipping
 * or shrinking into an empty void.
 */
export function computeOptimalCameraFraming(params: {
  modelType: Model3DType;
  bounds?: SubjectBounds | null;
  aspect: number;
  preset?: CameraPresetId;
  cameraZoom?: number;
}): OptimalCameraPose {
  const category = classifyModelCategory(params.modelType);
  const presetId = params.preset ?? 'hero';
  const spec = CATEGORY_PRESET_SPECS[category][presetId] ?? CATEGORY_PRESET_SPECS[category].hero;
  const b = params.bounds && params.bounds.width > 0.05 ? params.bounds : DEFAULT_SUBJECT_BOUNDS[category];

  const aspect = Math.max(0.45, Math.min(3.5, params.aspect || 1.6));
  const zoom = Math.max(0.55, Math.min(2.2, params.cameraZoom ?? 1));

  const azRad = (spec.azimuthDeg * Math.PI) / 180;
  const elRad = (spec.elevationDeg * Math.PI) / 180;

  // Projected visible width and height of the bounding box from the camera's azimuth/elevation
  const cosAz = Math.abs(Math.cos(azRad));
  const sinAz = Math.abs(Math.sin(azRad));
  const cosEl = Math.abs(Math.cos(elRad));
  const sinEl = Math.abs(Math.sin(elRad));

  const projectedWidth = b.width * cosAz + b.depth * sinAz;
  const depthAlongView = b.width * sinAz + b.depth * cosAz;
  const projectedHeight = b.height * cosEl + depthAlongView * sinEl;

  const vFovRad = (spec.fov * Math.PI) / 180;
  const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * aspect);

  const effectiveFill = Math.max(0.45, Math.min(1.45, spec.fillRatio * zoom));
  const distForHeight = projectedHeight / (2 * Math.tan(vFovRad / 2) * effectiveFill);
  const distForWidth = projectedWidth / (2 * Math.tan(hFovRad / 2) * effectiveFill);

  // Use the tighter constraint plus half the bounding depth so front corners stay well inside the frustum
  const baseDistance = Math.max(distForHeight, distForWidth) + depthAlongView * 0.28;
  const distance = Math.max(1.85, Math.min(14, Number(baseDistance.toFixed(3))));

  const targetX = b.centerX + b.width * spec.targetXBias;
  const targetY = b.centerY - b.height * (0.5 - spec.targetYRatio);
  const targetZ = b.centerZ;

  const horiz = Math.cos(elRad) * distance;
  const camX = targetX + Math.sin(azRad) * horiz;
  const camY = targetY + Math.sin(elRad) * distance;
  const camZ = targetZ + Math.cos(azRad) * horiz;

  return {
    position: [Number(camX.toFixed(3)), Number(camY.toFixed(3)), Number(camZ.toFixed(3))],
    target: [Number(targetX.toFixed(3)), Number(targetY.toFixed(3)), Number(targetZ.toFixed(3))],
    fov: spec.fov,
    distance,
    fillRatio: Number(Math.min(0.95, effectiveFill).toFixed(2)),
    category,
  };
}
