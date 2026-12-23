import type { CreativeGraphDocument } from './creativeGraph';

export type ViewportMode = 'desktop' | 'tablet' | 'mobile';
export type BuilderMode = 'edit' | 'preview';
export type WorkspaceView = 'website' | 'studio3d';

export type SectionType =
  | 'hero3d'
  | 'bento'
  | 'showcase3d'
  | 'testimonials'
  | 'pricing'
  | 'ctaFooter';

export type MotionPreset = 'fade-up' | 'blur-in' | 'spring-pop' | 'slide-left';

export type MotionEasing = 'easeOutExpo' | 'easeInOutCubic' | 'springSoft' | 'linear';

export type Model3DType =
  | 'ferrari-458'
  | 'gt-classic-rally'
  | 'automotive-coupe'
  | 'architecture-villa'
  | 'artisan-table'
  | 'industrial-turbine'
  | 'luxury-chronograph'
  | 'glass-torus'
  | 'smartphone-mockup'
  | 'laptop-mockup'
  | 'floating-panel'
  | 'kinetic-sculpture'
  | 'custom-glb';

export type Supported3DFormat = 'glb' | 'gltf' | 'obj' | 'stl' | 'fbx';

export type AssetProvenance =
  | 'procedural-studio'
  | 'oem-cad'
  | 'licensed-library'
  | '3d-scan'
  | 'ai-approximation';

export type EnvironmentPreset = 'studio' | 'city' | 'sunset' | 'night';

export type ShowroomEnvironment =
  | 'none'
  | 'photo-studio'
  | 'automotive-pavilion'
  | 'furniture-atelier'
  | 'industrial-hall'
  | 'architecture-site';

export type CameraPresetId = 'hero' | 'side' | 'top' | 'detail' | 'low-angle';

export type CameraProjection = 'perspective' | 'orthographic';

export type TransformGizmoMode = 'none' | 'translate' | 'rotate' | 'scale';

export type GraphicsQuality = 'high' | 'balanced' | 'static-fallback';

export type ApprovalStatus = 'draft' | 'review' | 'approved';

export type IndustrySector =
  | 'automotive'
  | 'architecture'
  | 'craft-furniture'
  | 'industrial'
  | 'luxury-goods'
  | 'saas-tech';

export interface Hotspot3D {
  id: string;
  label: string;
  description: string;
  position: [number, number, number];
  cameraTarget?: [number, number, number];
}

export interface Transform3D {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
}

export type CarPaintFinish = 'metallic' | 'matte' | 'chrome';

export interface InteractiveProduct3D {
  // Automotive & mechanical interactivity
  doorsOpen: boolean;
  hoodOpen: boolean;
  headlightsOn: boolean;
  explodedAmount: number; // 0..1
  wheelFinish: 'silver' | 'anthracite' | 'bronze' | 'black-gloss';
  paintFinish?: CarPaintFinish;
  caliperColor?: string;
  wheelsSpinning?: boolean;
  steerAngle?: number; // -0.45..0.45 radians
  interiorColor: string;
  woodFinish: 'oak' | 'walnut' | 'smoked-oak';
  // Automotive catalog metadata (for dealership / configurator use)
  vehicleMake?: string;
  vehicleModel?: string;
  vehicleYear?: string;
  vehicleTrim?: string;
}

export interface ImportedModelMeta {
  format: Supported3DFormat;
  fileName: string;
  fileSizeBytes: number;
  meshCount?: number;
  triangleCount?: number;
  provenance: AssetProvenance;
  licenseNote: string;
  overrideMaterial: boolean;
}

export interface TimelineKeyframe {
  id: string;
  time: number; // 0..1
  label: string;
  rotationY: number; // radians
  cameraZoom: number; // 0.6..2.0
  explodedAmount: number; // 0..1
  lightIntensity: number; // 0.5..2.0
  easing: MotionEasing;
}

export interface MotionConfig {
  preset: MotionPreset;
  duration: number;
  delay: number;
  easing: MotionEasing;
  parallaxStrength: number;
}

export interface Material3DConfig {
  color: string;
  accentColor: string;
  roughness: number;
  metalness: number;
  transmission: number;
  ior: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  emissive: string;
  emissiveIntensity: number;
}

export interface ScrollChoreographyConfig {
  enabled: boolean;
  rotationX: number;
  rotationY: number;
  rotationZ: number;
  scaleDelta: number;
  zoomDelta: number;
}

export interface Scene3DConfig {
  enabled: boolean;
  modelType: Model3DType;
  customModelAssetId?: string;
  customModelUrl?: string;
  customModelName?: string;
  customModelFormat?: Supported3DFormat;
  importedMeta?: ImportedModelMeta;
  provenance?: AssetProvenance;
  licenseNote?: string;
  customHdriUrl?: string;
  customHdriName?: string;
  material: Material3DConfig;
  envPreset: EnvironmentPreset;
  showroom?: ShowroomEnvironment;
  cameraPreset?: CameraPresetId;
  cameraProjection?: CameraProjection;
  transform?: Transform3D;
  interactive?: InteractiveProduct3D;
  hotspots?: Hotspot3D[];
  keyframes?: TimelineKeyframe[];
  autoRotate: boolean;
  autoRotateSpeed: number;
  orbitControls: boolean;
  cameraZoom: number;
  bloomIntensity: number;
  screenAssetId?: string;
  scrollChoreography: ScrollChoreographyConfig;
}

export interface ImageFilterConfig {
  brightness: number; // 0.5 - 1.8 (1 = neutral)
  contrast: number; // 0.5 - 1.8 (1 = neutral)
  saturation: number; // 0 - 2 (1 = neutral)
  blur: number; // 0 - 12 px
  tintColor: string;
  tintOpacity: number; // 0 - 0.85
  webpQuality: number; // 0.5 - 1.0
}

export interface MediaAsset {
  id: string;
  name: string;
  src: string;
  originalSrc: string;
  width?: number;
  height?: number;
  licenseNote?: string;
  sourceType?: 'upload' | 'builtin' | 'render-3d' | 'ai-generated';
  filters: ImageFilterConfig;
  createdAt: number;
}

export interface BentoItem {
  id: string;
  kicker: string;
  title: string;
  description: string;
  metric?: string;
  span: 1 | 2;
  assetId?: string;
}

export interface TestimonialItem {
  id: string;
  quote: string;
  author: string;
  role: string;
  company: string;
  outcome: string;
}

export interface PricingTier {
  id: string;
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  ctaLabel: string;
  highlighted?: boolean;
}

export interface SectionStyleConfig {
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  accentColor: string;
  paddingY: 'compact' | 'normal' | 'spacious';
  glassmorphism: boolean;
}

export interface SectionContent {
  kicker?: string;
  headline: string;
  subheadline: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  assetId?: string;
  highlights?: { label: string; value: string }[];
  bentoItems?: BentoItem[];
  testimonials?: TestimonialItem[];
  pricingTiers?: PricingTier[];
  footerLinks?: { label: string; href: string }[];
  copyright?: string;
}

export interface SectionSchema {
  id: string;
  type: SectionType;
  label: string;
  content: SectionContent;
  style: SectionStyleConfig;
  motion: MotionConfig;
  scene3d?: Scene3DConfig;
}

export type DesignConceptId =
  | 'white-premium'
  | 'cinematic-3d'
  | 'editorial-design'
  | 'craft-luxury';

export type LayoutComposition =
  | 'split-balanced'
  | 'cinematic-stage'
  | 'editorial-asymmetric'
  | 'craft-atelier';

export type ContainerDensity = 'narrow' | 'standard' | 'wide';

export type MotionProfileId = 'cinematic' | 'crisp' | 'editorial' | 'minimal';

export type DisplayFontFamily =
  | 'Plus Jakarta Sans'
  | 'Outfit'
  | 'Playfair Display'
  | 'Fraunces';

export type BodyFontFamily = 'DM Sans' | 'Plus Jakarta Sans';

export interface ResponsiveBreakpointConfig {
  headlineScale: number; // 0.8 - 1.25
  scene3dHeight: number; // 260 - 540 px
}

export interface ResponsiveDesignConfig {
  desktop: ResponsiveBreakpointConfig;
  tablet: ResponsiveBreakpointConfig;
  mobile: ResponsiveBreakpointConfig;
}

export interface ClientBrief {
  clientName: string;
  tenantId: string;
  industry: IndustrySector;
  targetAudience: string;
  brandIdentity: string;
  creativeDirection: string;
  moodboardNotes: string;
  approvalStatus: ApprovalStatus;
}

export interface PageTheme {
  fontDisplay: DisplayFontFamily;
  fontBody: BodyFontFamily;
  backgroundColor: string;
  surfaceColor?: string;
  textColor: string;
  accentColor: string;
  borderRadius: 'sharp' | 'medium' | 'soft';
  designConcept?: DesignConceptId;
  layoutComposition?: LayoutComposition;
  containerDensity?: ContainerDensity;
  motionProfile?: MotionProfileId;
  responsive?: ResponsiveDesignConfig;
}

export interface PageNavLink {
  label: string;
  href: string;
}

export interface PageSchema {
  id: string;
  name: string;
  templateId: string;
  brandName: string;
  navLinks: PageNavLink[];
  navCtaLabel: string;
  theme: PageTheme;
  brief?: ClientBrief;
  canvasMode?: 'freeform' | 'sections';
  creativeGraph?: CreativeGraphDocument;
  sections: SectionSchema[];
  assets: MediaAsset[];
}

export interface DesignVariantSnapshot {
  id: string;
  label: string;
  conceptId?: DesignConceptId;
  savedAt: number;
  pageSnapshot: PageSchema;
}

export interface StudioProjectRecord {
  id: string;
  name: string;
  clientName: string;
  tenantId: string;
  industry: IndustrySector;
  approvalStatus: ApprovalStatus;
  updatedAt: number;
  page: PageSchema;
}

export interface AiBudgetTracker {
  monthlyLimitEur: number;
  estimatedSpentEur: number;
  requestCount: number;
}
