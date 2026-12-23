import type { Scene3DConfig } from './schema';

/**
 * 15 freely combinable creative direction styles — never limited to generic SaaS.
 */
export type CreativeStyleId =
  | 'editorial'
  | 'cinematic'
  | 'avantgarde'
  | 'brutalism'
  | 'organic'
  | 'luxury'
  | 'minimalism'
  | 'maximalism'
  | 'retro'
  | 'futurism'
  | 'industrial'
  | 'liquid-design'
  | 'swiss-typography'
  | 'immersive-3d'
  | 'experimental-web-art';

export type ColorSpaceMode = 'hex' | 'rgb' | 'rgba' | 'hsl' | 'hsv' | 'oklch' | 'display-p3';

export interface ColorValue {
  hex: string; // canonical sRGB #RRGGBB
  alpha: number; // 0..1
  space: ColorSpaceMode;
  oklch?: { l: number; c: number; h: number }; // l: 0..1, c: 0..0.4, h: 0..360
  displayP3?: { r: number; g: number; b: number }; // 0..1 wide gamut
}

export interface GradientStop {
  id: string;
  color: ColorValue;
  position: number; // 0..100
  x?: number; // 0..100 for mesh/liquid focal point
  y?: number; // 0..100 for mesh/liquid focal point
}

export type ColorSurfaceKind =
  | 'solid'
  | 'linear'
  | 'radial'
  | 'conic'
  | 'mesh'
  | 'liquid'
  | 'iridescent'
  | 'shader-field';

export interface ColorSurfaceConfig {
  kind: ColorSurfaceKind;
  angle: number; // degrees for linear/conic
  stops: GradientStop[]; // unlimited color stops
  animated: boolean;
  animationSpeed?: number; // 0.2..3
  noiseBlend?: number; // 0..1 organic surface blend
}

export type TextFillMode = 'solid' | 'gradient' | 'outline' | 'transparent' | 'image-mask';
export type TextPathPreset = 'none' | 'arc-up' | 'arc-down' | 'wave' | 'circle';
export type KineticTextAnimation = 'none' | 'float' | 'shimmer' | 'tracking' | 'parallax';
export type WritingDirection = 'horizontal-tb' | 'vertical-rl' | 'vertical-lr';

export interface TypographyStyleConfig {
  fontFamily: string;
  fontSize: number; // px on desktop reference (1440px)
  fontWeight: number; // variable 100..900
  fontStyle?: 'normal' | 'italic';
  lineHeight: number; // 0.8..2.2
  letterSpacing: number; // em (-0.08..0.45)
  wordSpacing: number; // em (-0.1..0.6)
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  textAlign: 'left' | 'center' | 'right';
  writingMode: WritingDirection;
  fillMode: TextFillMode;
  color: ColorValue;
  gradientSurface?: ColorSurfaceConfig;
  strokeWidth?: number; // px for outline/transparent typography
  strokeColor?: ColorValue;
  maskImageUrl?: string;
  extrude3D?: {
    enabled: boolean;
    depth: number; // 1..18 px layers
    angleDeg: number;
    color: string;
  };
  pathPreset: TextPathPreset;
  kineticAnimation: KineticTextAnimation;
}

export type ClipShapePreset =
  | 'none'
  | 'arch'
  | 'pill'
  | 'diagonal'
  | 'chamfer'
  | 'circle'
  | 'organic-blob'
  | 'frame-cut';

export type CssBlendMode =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'difference'
  | 'exclusion'
  | 'color-dodge'
  | 'hard-light'
  | 'luminosity';

export interface NodeVisualEffects {
  opacity: number; // 0..1
  blendMode: CssBlendMode;
  blur: number; // 0..24 px
  backdropBlur: number; // 0..28 px (glassmorphism)
  glassmorphism: boolean;
  refraction: boolean;
  glowColor?: string;
  glowIntensity: number; // 0..1
  chromaticEdge: boolean;
  parallaxDepth: number; // -1..1
  hoverMorph: 'none' | 'lift' | 'skew' | 'scale-glow' | 'liquid-shift';
  clipShape: ClipShapePreset;
  borderWidth: number;
  borderColor?: string;
  borderRadius: number; // px
}

export interface NodeFrame {
  x: number; // px in artboard coordinates (1440 / 768 / 390)
  y: number;
  width: number;
  height: number;
  rotation: number; // degrees
}

export interface ResponsiveFrames {
  desktop: NodeFrame; // 1440px wide artboard
  tablet: NodeFrame; // 768px wide artboard
  mobile: NodeFrame; // 390px wide artboard
}

export type DesignNodeType =
  | 'text'
  | 'path-text'
  | 'image'
  | 'shape'
  | 'scene3d'
  | 'button'
  | 'group';

export type NodeInteractionAction =
  | { type: 'none' }
  | { type: 'scroll-to'; targetY: number }
  | { type: 'set-3d-paint'; targetNodeId: string; color: string; finish?: 'metallic' | 'matte' | 'chrome' }
  | { type: 'set-3d-camera'; targetNodeId: string; preset: 'hero' | 'side' | 'top' | 'detail' | 'low-angle' }
  | { type: 'toggle-3d-explode'; targetNodeId: string; amount: number }
  | { type: 'toggle-3d-doors'; targetNodeId: string };

export interface DesignNode {
  id: string;
  name: string;
  type: DesignNodeType;
  parentId?: string | null;
  visible: boolean;
  locked: boolean;
  zIndex: number;
  frames: ResponsiveFrames;
  // Content payload by type
  text?: string;
  typography?: TypographyStyleConfig;
  surface?: ColorSurfaceConfig;
  imageUrl?: string;
  imageAlt?: string;
  imageObjectFit?: 'cover' | 'contain';
  imageFilter?: string;
  scene3d?: Scene3DConfig;
  sceneTransparent?: boolean;
  buttonHref?: string;
  interaction?: NodeInteractionAction;
  effects: NodeVisualEffects;
}

export interface CustomFontAsset {
  id: string;
  family: string;
  format: 'woff2' | 'ttf' | 'otf';
  dataUrl: string;
  createdAt: number;
}

export interface GlobalVisualEffectsConfig {
  grainOpacity: number; // 0..0.35
  filmLook: boolean;
  vignette: number; // 0..0.85
  chromaticAberration: number; // 0..1
  liquidDistortion: number; // 0..1
  bloomGlow: number; // 0..1
  particles: 'none' | 'dust' | 'sparks' | 'bokeh';
  cursorEffect: 'none' | 'spotlight' | 'magnetic-ring' | 'chromatic-halo';
}

export interface CreativeDirectionBrief {
  brandName: string;
  industry: string;
  products: string;
  brandIdentity: string;
  targetAudience: string;
  brandValues: string[];
  emotions: string[];
  visualReferences: string;
  photographyStyle: string;
  materials: string;
  colorHarmony: string;
  typographyDirection: string;
  spatialImpact: string;
  dramaturgy: string;
  animationDirection: string;
}

export interface CreativeGraphDocument {
  version: 1;
  artboardHeight: {
    desktop: number;
    tablet: number;
    mobile: number;
  };
  activeStyles: CreativeStyleId[];
  creativeDirection: CreativeDirectionBrief;
  background: ColorSurfaceConfig;
  palette: ColorValue[];
  globalEffects: GlobalVisualEffectsConfig;
  customFonts: CustomFontAsset[];
  nodes: DesignNode[];
}

/**
 * Validated, serializable atomic mutations applied by the UI or the AI Layout Composer.
 */
export type GraphOperation =
  | { op: 'add_node'; node: DesignNode }
  | { op: 'update_node'; nodeId: string; patch: Partial<Omit<DesignNode, 'id'>> }
  | { op: 'move_resize_node'; nodeId: string; viewport: 'desktop' | 'tablet' | 'mobile'; frame: Partial<NodeFrame> }
  | { op: 'delete_node'; nodeId: string }
  | { op: 'duplicate_node'; nodeId: string }
  | { op: 'reorder_z'; nodeId: string; direction: 'front' | 'back' | 'forward' | 'backward' }
  | { op: 'set_background'; surface: ColorSurfaceConfig }
  | { op: 'set_palette'; palette: ColorValue[] }
  | { op: 'set_global_effects'; patch: Partial<GlobalVisualEffectsConfig> }
  | { op: 'set_creative_direction'; patch: Partial<CreativeDirectionBrief> }
  | { op: 'set_artboard_height'; viewport: 'desktop' | 'tablet' | 'mobile'; height: number }
  | { op: 'apply_style_fusion'; styles: CreativeStyleId[] }
  | { op: 'add_custom_font'; font: CustomFontAsset }
  | { op: 'optimize_responsive' };
