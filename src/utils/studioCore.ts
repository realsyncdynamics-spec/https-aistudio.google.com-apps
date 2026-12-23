import type {
  AssetProvenance,
  CameraPresetId,
  ClientBrief,
  IndustrySector,
  InteractiveProduct3D,
  Model3DType,
  PageSchema,
  ShowroomEnvironment,
  StudioProjectRecord,
  Supported3DFormat,
  TimelineKeyframe,
  Transform3D,
} from '../types/schema';

export const MAX_3D_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB client safety cap

export const DEFAULT_TRANSFORM_3D: Transform3D = {
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
};

export const DEFAULT_INTERACTIVE_3D: InteractiveProduct3D = {
  doorsOpen: false,
  hoodOpen: false,
  headlightsOn: true,
  explodedAmount: 0,
  wheelFinish: 'silver',
  paintFinish: 'metallic',
  caliperColor: '#eab308',
  wheelsSpinning: false,
  steerAngle: 0.14,
  interiorColor: '#1f2128',
  woodFinish: 'oak',
  vehicleMake: 'Ferrari',
  vehicleModel: '458 Italia (GLB Referenz)',
  vehicleYear: '2026',
  vehicleTrim: 'Studio Showroom',
};

export const CAR_PAINT_SWATCHES = [
  { label: 'Rosso Corsa', hex: '#b91c1c' },
  { label: 'Nachtblau Metallic', hex: '#1e3a8a' },
  { label: 'Obsidian Schwarz', hex: '#161920' },
  { label: 'Bianco Avus', hex: '#e8ecf2' },
  { label: 'Grigio Titanio', hex: '#64748b' },
  { label: 'British Green', hex: '#14532d' },
  { label: 'Giallo Modena', hex: '#d99b18' },
  { label: 'Champagner', hex: '#b89462' },
] as const;

export const CAR_CALIPER_SWATCHES = [
  { label: 'Racing Gelb', hex: '#eab308' },
  { label: 'Rosso', hex: '#dc2626' },
  { label: 'Keramik Gold', hex: '#d4af37' },
  { label: 'Electric Blue', hex: '#38bdf8' },
] as const;

export const CAR_INTERIOR_SWATCHES = [
  { label: 'Obsidian', hex: '#1f2128' },
  { label: 'Rosso Leder', hex: '#7f1d1d' },
  { label: 'Sattelbraun', hex: '#6b4423' },
  { label: 'Kreide', hex: '#d6cfc4' },
] as const;

export function isRealCarModel(modelType: Model3DType): boolean {
  return (
    modelType === 'ferrari-458' ||
    modelType === 'gt-classic-rally' ||
    modelType === 'automotive-coupe'
  );
}

export const DEFAULT_CLIENT_BRIEF: ClientBrief = {
  clientName: 'RealSync Kunde',
  tenantId: 'mandant-standard',
  industry: 'automotive',
  targetAudience: 'Entscheider, Fachkäufer und qualitätsbewusste Interessenten',
  brandIdentity: 'Präzise, seriös, fotorealistisch und markenkonform',
  creativeDirection: 'Architektonische Ruhe mit klarem Fokus auf das reale Produkt',
  moodboardNotes: 'Natürliche Reflexionen, weiches Studio-Keylight, hohe Lesbarkeit',
  approvalStatus: 'draft',
};

export const DEFAULT_TIMELINE_KEYFRAMES: TimelineKeyframe[] = [
  {
    id: 'kf-start',
    time: 0,
    label: 'Hero 3/4 Einstieg',
    rotationY: -0.45,
    cameraZoom: 1,
    explodedAmount: 0,
    lightIntensity: 1,
    easing: 'easeOutExpo',
  },
  {
    id: 'kf-mid',
    time: 0.5,
    label: 'Profil & Detail',
    rotationY: 0.95,
    cameraZoom: 1.22,
    explodedAmount: 0.35,
    lightIntensity: 1.18,
    easing: 'easeInOutCubic',
  },
  {
    id: 'kf-end',
    time: 1,
    label: 'Finale Perspektive',
    rotationY: 2.2,
    cameraZoom: 1.08,
    explodedAmount: 0,
    lightIntensity: 1.05,
    easing: 'easeOutExpo',
  },
];

export const INDUSTRY_LABELS: Record<IndustrySector, string> = {
  automotive: 'Automobil & Mobilität',
  architecture: 'Immobilien & Architektur',
  'craft-furniture': 'Handwerk & Möbelmanufaktur',
  industrial: 'Industrie & Maschinenbau',
  'luxury-goods': 'Premium-Produkte & Uhren',
  'saas-tech': 'B2B-Software & Technologie',
};

export const PROVENANCE_LABELS: Record<
  AssetProvenance,
  { label: string; badge: string; hint: string }
> = {
  'procedural-studio': {
    label: 'Prozedurales Studio-Modell',
    badge: 'Studio-Studie',
    hint: 'Mehrteilige 3D-Konzeptstudie in Echtzeit — kein OEM-CAD-Original.',
  },
  'oem-cad': {
    label: 'Hersteller- / CAD-Modell',
    badge: 'Hersteller-CAD',
    hint: 'Importierte maßgetreue Konstruktions- oder Herstellerdaten.',
  },
  'licensed-library': {
    label: 'Lizenzierte 3D-Bibliothek',
    badge: 'Lizenziert',
    hint: 'Rechtmäßig lizenziertes 3D-Mesh (z. B. Sketchfab/TurboSquid/Hersteller).',
  },
  '3d-scan': {
    label: 'Fotogrammetrie / 3D-Scan',
    badge: '3D-Scan',
    hint: 'Aus realen Objektfotos oder LiDAR-Aufnahmen rekonstruiertes Mesh.',
  },
  'ai-approximation': {
    label: 'KI-generierte Annäherung',
    badge: 'KI-Annäherung',
    hint: 'Aus Text/Foto geschätztes 3D-Modell — nicht als geometrisch exaktes Herstellermodell ausweisen.',
  },
};

export const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; position: [number, number, number]; target: [number, number, number]; fov: number }
> = {
  hero: {
    label: 'Hero 3/4',
    position: [3.95, 1.38, 4.25],
    target: [0, 0.42, 0],
    fov: 35,
  },
  side: {
    label: 'Seitenprofil',
    position: [5.35, 0.96, 0.08],
    target: [0, 0.42, 0],
    fov: 32,
  },
  top: {
    label: 'Draufsicht',
    position: [0.05, 6.2, 0.6],
    target: [0, 0, 0],
    fov: 38,
  },
  detail: {
    label: 'Detail / Felge',
    position: [2.15, 0.86, 2.35],
    target: [0.3, 0.4, 0.55],
    fov: 32,
  },
  'low-angle': {
    label: 'Cineastisch Tief',
    position: [-3.95, 0.68, 3.7],
    target: [0, 0.44, 0],
    fov: 35,
  },
};

export interface ShowroomDefinition {
  id: ShowroomEnvironment;
  name: string;
  subtitle: string;
  floorColor: string;
  accentColor: string;
  fogColor: string;
}

export const SHOWROOM_ENVIRONMENTS: ShowroomDefinition[] = [
  {
    id: 'none',
    name: 'Freischwebend (Minimal)',
    subtitle: 'Kein Raum, reiner Kontakt-Schatten für transparente Website-Einbettung',
    floorColor: '#0c0e14',
    accentColor: '#3b82f6',
    fogColor: '#090b10',
  },
  {
    id: 'photo-studio',
    name: 'Fotostudio Cyclorama',
    subtitle: 'Nahtlose Hohlkehle mit weicher Softbox-Reflexion',
    floorColor: '#1d2028',
    accentColor: '#94a3b8',
    fogColor: '#161920',
  },
  {
    id: 'automotive-pavilion',
    name: 'Autohaus-Pavillon',
    subtitle: 'Dunkler Sichtbeton, LED-Lichtbänder & Showroom-Drehteller',
    floorColor: '#12151c',
    accentColor: '#38bdf8',
    fogColor: '#0b0e14',
  },
  {
    id: 'furniture-atelier',
    name: 'Möbel-Atelier',
    subtitle: 'Warmer Travertin-Sockel, Eichen-Wandlamellen & Galerie-Licht',
    floorColor: '#d6cfc4',
    accentColor: '#b48a5a',
    fogColor: '#cfc7bb',
  },
  {
    id: 'industrial-hall',
    name: 'Industrie-Prüfhalle',
    subtitle: 'Technischer Messboden, Rasterlinien & Prüfportal-Rahmen',
    floorColor: '#181c22',
    accentColor: '#f59e0b',
    fogColor: '#11151b',
  },
  {
    id: 'architecture-site',
    name: 'Architektur-Gelände',
    subtitle: 'Weitläufiges Gelände mit Wasserfläche & weichem Horizont-Nebel',
    floorColor: '#b8beb6',
    accentColor: '#2563eb',
    fogColor: '#d9dfe6',
  },
];

export interface ModelCatalogEntry {
  type: Model3DType;
  label: string;
  category: string;
  hint: string;
  provenance: AssetProvenance;
  supportsScreen?: boolean;
  supportsVehicleControls?: boolean;
  supportsExplodedView?: boolean;
  supportsWoodFinish?: boolean;
}

export const REAL_WORLD_MODEL_CATALOG: ModelCatalogEntry[] = [
  {
    type: 'ferrari-458',
    label: 'Ferrari 458 Italia (Echt-3D GLB)',
    category: 'Automobil · Echt-GLB',
    hint: 'High-Poly Draco GLB · Klarlack, Felgen, Bremssättel, Leder, Lenkung & Licht',
    provenance: 'licensed-library',
    supportsVehicleControls: true,
  },
  {
    type: 'gt-classic-rally',
    label: 'GT Classic Sport-Coupé (Echt-3D GLB)',
    category: 'Automobil · Echt-GLB',
    hint: 'Draco GLB Chassis + 4 Räder · Lack, Rennstreifen, Chrom & Licht',
    provenance: 'licensed-library',
    supportsVehicleControls: true,
  },
  {
    type: 'automotive-coupe',
    label: 'GT-E Konzeptstudie (Prozedural)',
    category: 'Automobil · Studie',
    hint: 'Öffnende Türen, Motorhaube, Lack & LED-Licht (Konzeptmodell)',
    provenance: 'procedural-studio',
    supportsVehicleControls: true,
  },
  {
    type: 'architecture-villa',
    label: 'Moderne Villa (Architektur-Studie)',
    category: 'Immobilien',
    hint: '10-teilig · Travertin, Glasfassade, Lamellen & Pool',
    provenance: 'procedural-studio',
  },
  {
    type: 'artisan-table',
    label: 'Massivholz-Esstisch (Manufaktur)',
    category: 'Handwerk & Möbel',
    hint: '8-teilig · Eiche/Nussbaum/Räuchereiche & Messing-Inlay',
    provenance: 'procedural-studio',
    supportsWoodFinish: true,
  },
  {
    type: 'industrial-turbine',
    label: 'Industrie-Turbinenmodul',
    category: 'Maschinenbau',
    hint: '9-teilig · Mit interaktiver Explosionsansicht',
    provenance: 'procedural-studio',
    supportsExplodedView: true,
  },
  {
    type: 'luxury-chronograph',
    label: 'Chronograph-Uhrwerk',
    category: 'Premium-Produkte',
    hint: '8-teilig · Gebürstetes Titan, Saphirglas & Zifferblatt',
    provenance: 'procedural-studio',
    supportsExplodedView: true,
  },
  {
    type: 'glass-torus',
    label: 'Optischer Glas-Torus',
    category: 'Abstrakt / SaaS',
    hint: '6-teilige Glasskulptur mit Gyroskop-Ringen',
    provenance: 'procedural-studio',
  },
  {
    type: 'smartphone-mockup',
    label: '3D Smartphone Mockup',
    category: 'Digital / App',
    hint: 'Titan-Chassis + 3D-Screen-Projektion',
    provenance: 'procedural-studio',
    supportsScreen: true,
  },
  {
    type: 'laptop-mockup',
    label: '3D Studio Laptop',
    category: 'Digital / Web',
    hint: 'Unibody + 16:9 Screen-Projektion',
    provenance: 'procedural-studio',
    supportsScreen: true,
  },
  {
    type: 'floating-panel',
    label: 'Schwebendes 3D-Panel',
    category: 'Digital / Galerie',
    hint: 'Rahmen + Echtzeit-Bildprojektion',
    provenance: 'procedural-studio',
    supportsScreen: true,
  },
  {
    type: 'kinetic-sculpture',
    label: 'Kinetische Skulptur',
    category: 'Creative Studio',
    hint: 'Lathe-Monolith + Orbital-Ribbon',
    provenance: 'procedural-studio',
  },
];

export interface ModelValidationResult {
  valid: boolean;
  format?: Supported3DFormat;
  error?: string;
  warning?: string;
}

/**
 * Validates user-uploaded 3D model files before passing them to Three.js loaders.
 */
export function validate3DModelFile(
  fileName: string,
  fileSizeBytes: number,
): ModelValidationResult {
  const clean = fileName.trim().toLowerCase();
  const ext = clean.includes('.') ? clean.split('.').pop() ?? '' : '';

  if (ext === 'usdz') {
    return {
      valid: false,
      error:
        'USDZ ist ein Apple-Quick-Look-Container und wird im Browser-WebGL nicht verlustfrei mit allen PBR-Materialien geparst. Konvertiere die Datei in .GLB (z. B. mit Blender oder Apple Reality Converter) für die volle Echtzeit-Bearbeitung.',
    };
  }

  const supported: Supported3DFormat[] = ['glb', 'gltf', 'obj', 'stl', 'fbx'];
  if (!supported.includes(ext as Supported3DFormat)) {
    return {
      valid: false,
      error: `Nicht unterstütztes Format „.${ext || '?'}“. Unterstützt werden: .glb, .gltf, .obj, .stl und .fbx.`,
    };
  }

  if (fileSizeBytes <= 0) {
    return { valid: false, error: 'Die ausgewählte 3D-Datei ist leer (0 Bytes).' };
  }

  if (fileSizeBytes > MAX_3D_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `Datei überschreitet das Browser-Limit von 50 MB (${(fileSizeBytes / (1024 * 1024)).toFixed(1)} MB). Optimiere das Mesh (Draco/Decimate) vor dem Upload.`,
    };
  }

  const warning =
    fileSizeBytes > 15 * 1024 * 1024
      ? `Großes 3D-Modell (${(fileSizeBytes / (1024 * 1024)).toFixed(1)} MB) — für mobile Websites wird Draco-Komprimierung empfohlen.`
      : undefined;

  return {
    valid: true,
    format: ext as Supported3DFormat,
    warning,
  };
}

export interface EvaluatedTimelineState {
  rotationY: number;
  cameraZoom: number;
  explodedAmount: number;
  lightIntensity: number;
}

function applyEase(t: number, easing: TimelineKeyframe['easing']): number {
  const x = Math.max(0, Math.min(1, t));
  switch (easing) {
    case 'easeOutExpo':
      return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
    case 'easeInOutCubic':
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'springSoft': {
      // Smooth overshoot-free soft curve
      const s = x * x * (3 - 2 * x);
      return s;
    }
    case 'linear':
    default:
      return x;
  }
}

/**
 * Evaluates keyframed Motion Studio tracks deterministically at normalized progress [0, 1].
 */
export function evaluateTimelineAtProgress(
  keyframes: TimelineKeyframe[] | undefined,
  progress: number,
): EvaluatedTimelineState {
  const list =
    keyframes && keyframes.length > 0
      ? [...keyframes].sort((a, b) => a.time - b.time)
      : DEFAULT_TIMELINE_KEYFRAMES;

  const t = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));

  if (list.length === 1 || t <= list[0].time) {
    const first = list[0];
    return {
      rotationY: first.rotationY,
      cameraZoom: first.cameraZoom,
      explodedAmount: first.explodedAmount,
      lightIntensity: first.lightIntensity,
    };
  }

  const last = list[list.length - 1];
  if (t >= last.time) {
    return {
      rotationY: last.rotationY,
      cameraZoom: last.cameraZoom,
      explodedAmount: last.explodedAmount,
      lightIntensity: last.lightIntensity,
    };
  }

  let prev = list[0];
  let next = list[1];
  for (let i = 0; i < list.length - 1; i++) {
    if (t >= list[i].time && t <= list[i + 1].time) {
      prev = list[i];
      next = list[i + 1];
      break;
    }
  }

  const span = Math.max(0.0001, next.time - prev.time);
  const localT = applyEase((t - prev.time) / span, next.easing);

  return {
    rotationY: prev.rotationY + (next.rotationY - prev.rotationY) * localT,
    cameraZoom: prev.cameraZoom + (next.cameraZoom - prev.cameraZoom) * localT,
    explodedAmount: prev.explodedAmount + (next.explodedAmount - prev.explodedAmount) * localT,
    lightIntensity: prev.lightIntensity + (next.lightIntensity - prev.lightIntensity) * localT,
  };
}

export function createProjectRecord(
  page: PageSchema,
  overrides?: Partial<Pick<StudioProjectRecord, 'name' | 'clientName' | 'tenantId' | 'industry' | 'approvalStatus'>>,
): StudioProjectRecord {
  const brief = page.brief ?? DEFAULT_CLIENT_BRIEF;
  return {
    id: `proj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: overrides?.name ?? page.name,
    clientName: overrides?.clientName ?? brief.clientName,
    tenantId: overrides?.tenantId ?? brief.tenantId,
    industry: overrides?.industry ?? brief.industry,
    approvalStatus: overrides?.approvalStatus ?? brief.approvalStatus,
    updatedAt: Date.now(),
    page: JSON.parse(JSON.stringify(page)),
  };
}

export function duplicateProjectRecord(record: StudioProjectRecord): StudioProjectRecord {
  const clonedPage: PageSchema = JSON.parse(JSON.stringify(record.page));
  clonedPage.id = `page-${Date.now().toString(36)}`;
  clonedPage.name = `${record.name} (Kopie)`;
  return {
    ...record,
    id: `proj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: `${record.name} (Kopie)`,
    approvalStatus: 'draft',
    updatedAt: Date.now(),
    page: clonedPage,
  };
}

export interface ProviderAdapterInfo {
  id: string;
  name: string;
  modality: 'Text & Design KI' | 'KI-Bild' | 'KI-Video' | 'Image-to-3D / Text-to-3D' | 'Fotogrammetrie / Splatting';
  outputNature: string;
  envVar: string;
  requiresServerConfig: boolean;
}

export const AI_PROVIDER_ADAPTERS: ProviderAdapterInfo[] = [
  {
    id: 'gemini-design',
    name: 'Gemini Interactions API (Serverseitig)',
    modality: 'Text & Design KI',
    outputNature: 'Strukturierte Seiten-Schemas, Design-Konzepte & Szenen-Befehle',
    envVar: 'GEMINI_API_KEY',
    requiresServerConfig: true,
  },
  {
    id: 'gemini-image',
    name: 'Gemini Image Adapter (Optional)',
    modality: 'KI-Bild',
    outputNature: 'Fotorealistische 2D-Produkt- und Hintergrundbilder',
    envVar: 'GEMINI_API_KEY',
    requiresServerConfig: true,
  },
  {
    id: 'external-3d-mesh',
    name: 'Externer Image-to-3D / Text-to-3D Adapter (z. B. Meshy / Tripo)',
    modality: 'Image-to-3D / Text-to-3D',
    outputNature: 'Rekonstruiertes 3D-Mesh (KI-Annäherung, kein maßgetreues CAD)',
    envVar: 'MESH3D_PROVIDER_API_KEY',
    requiresServerConfig: true,
  },
  {
    id: 'photogrammetry-splat',
    name: 'Fotogrammetrie & Gaussian-Splatting Pipeline',
    modality: 'Fotogrammetrie / Splatting',
    outputNature: 'Externe Multi-View-Rekonstruktion (.glb/.ply Import empfohlen)',
    envVar: 'RECONSTRUCTION_WEBHOOK_URL',
    requiresServerConfig: true,
  },
];

export interface FeatureMatrixItem {
  area: string;
  status: 'Implementiert' | 'Extern konfigurierbar' | 'Nicht verfügbar';
  detail: string;
}

export const FEATURE_STATUS_MATRIX: FeatureMatrixItem[] = [
  {
    area: 'Design Concept Studio & Varianten-Vergleich',
    status: 'Implementiert',
    detail: '4 holistische Designkonzepte, Kundenbriefing, A/B-Varianten, Global Styles, Layout & Responsive.',
  },
  {
    area: '3D Studio Viewport, Transform-Gizmo & Kamera',
    status: 'Implementiert',
    detail: 'Orbit/Pan/Zoom, Perspektive & Orthografisch, Raster/Achsen, Verschieben/Drehen/Skalieren, Kamera-Presets.',
  },
  {
    area: 'Echter 3D-Modellimport (.GLB/.GLTF/.OBJ/.STL/.FBX) + HDRI (.HDR)',
    status: 'Implementiert',
    detail: 'Three.js Parser inkl. Draco-Decoder, Validierung, Dreieckszähler, Herkunfts- & Lizenz-Nachweis.',
  },
  {
    area: 'Virtueller Showroom Builder & 3D-Hotspots',
    status: 'Implementiert',
    detail: '6 Showroom-Umgebungen, Fahrzeug-/Möbel-/Maschinen-Interaktion, frei platzierbare 3D-Hotspots.',
  },
  {
    area: 'Motion Studio Timeline & Scroll-Choreografie',
    status: 'Implementiert',
    detail: 'Keyframe-Timeline (Rotation, Zoom, Explosion, Licht), Play/Loop, Easing, Reduced-Motion-Modus.',
  },
  {
    area: 'Render-to-Image & Medien-Editor (WebP)',
    status: 'Implementiert',
    detail: '3D-Snapshot direkt in Medienbibliothek, Crop, Echtzeit-Filter, 3D-Textur-Bridge.',
  },
  {
    area: 'Multi-Projekt-Verwaltung, Undo/Redo & Standalone ZIP-Export',
    status: 'Implementiert',
    detail: 'Kundenprojekte mit Mandant/Freigabestatus, Zundo-Historie, eigenständiges React-3D-ZIP.',
  },
  {
    area: 'KI-Design-Assistent & Magic Generate (Gemini)',
    status: 'Extern konfigurierbar',
    detail: 'Serverseitige Routen aktiv — benötigt GEMINI_API_KEY in den Server-Secrets.',
  },
  {
    area: 'Image-to-3D / Text-to-3D / Fotogrammetrie / KI-Video',
    status: 'Extern konfigurierbar',
    detail: 'Adapter-Schnittstelle vorbereitet; keine lokale 3D-Generierung ohne externen Provider-Schlüssel.',
  },
  {
    area: 'Natives USDZ-Parsing & Cloud-Mandanten-DB',
    status: 'Nicht verfügbar',
    detail: 'USDZ bitte vorab als .GLB konvertieren; Projekte werden aktuell lokal im Browser gespeichert.',
  },
];
