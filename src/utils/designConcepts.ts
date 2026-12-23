import type {
  BodyFontFamily,
  CameraPresetId,
  CarPaintFinish,
  ContainerDensity,
  DesignConceptId,
  DisplayFontFamily,
  EnvironmentPreset,
  LayoutComposition,
  Material3DConfig,
  MotionConfig,
  MotionProfileId,
  PageSchema,
  ResponsiveDesignConfig,
  SectionStyleConfig,
  ShowroomEnvironment,
  TimelineKeyframe,
} from '../types/schema';

const VEHICLE_MODEL_TYPES = new Set(['ferrari-458', 'gt-classic-rally', 'automotive-coupe']);

export type MaterialPresetId = 'glass' | 'titanium' | 'ceramic' | 'chrome' | 'neon';

export const DEFAULT_RESPONSIVE_CONFIG: ResponsiveDesignConfig = {
  desktop: { headlineScale: 1, scene3dHeight: 430 },
  tablet: { headlineScale: 0.94, scene3dHeight: 370 },
  mobile: { headlineScale: 0.9, scene3dHeight: 310 },
};

export interface DesignConceptDefinition {
  id: DesignConceptId;
  name: string;
  subtitle: string;
  palettePreview: [string, string, string];
  fontDisplay: DisplayFontFamily;
  fontBody: BodyFontFamily;
  backgroundColor: string;
  altBackgroundColor: string;
  footerBackgroundColor: string;
  surfaceColor: string;
  textColor: string;
  accentColor: string;
  borderRadius: 'sharp' | 'medium' | 'soft';
  paddingY: SectionStyleConfig['paddingY'];
  glassmorphism: boolean;
  layoutComposition: LayoutComposition;
  containerDensity: ContainerDensity;
  motionProfile: MotionProfileId;
  envPreset: EnvironmentPreset;
  materialLabel: string;
  lightingLabel: string;
  motionLabel: string;
  material3d: Material3DConfig;
  bloomIntensity: number;
  autoRotateSpeed: number;
  showroom: ShowroomEnvironment;
  cameraPreset: CameraPresetId;
  vehicleArtDirection: {
    paintColor: string;
    paintFinish: CarPaintFinish;
    wheelFinish: 'silver' | 'anthracite' | 'bronze' | 'black-gloss';
    interiorColor: string;
    caliperColor: string;
  };
  timelineKeyframes: TimelineKeyframe[];
  scrollChoreography: {
    rotationX: number;
    rotationY: number;
    rotationZ: number;
    scaleDelta: number;
    zoomDelta: number;
  };
}

export const ART_DIRECTION_MATERIALS: Record<
  MaterialPresetId,
  { label: string; config: Partial<Material3DConfig>; bloomIntensity: number }
> = {
  glass: {
    label: 'Glas',
    config: {
      color: '#cbd5e1',
      accentColor: '#94a3b8',
      roughness: 0.1,
      metalness: 0.18,
      transmission: 0.92,
      ior: 1.54,
      emissiveIntensity: 0.22,
    },
    bloomIntensity: 0.35,
  },
  titanium: {
    label: 'Titan',
    config: {
      color: '#64748b',
      accentColor: '#cbd5e1',
      roughness: 0.28,
      metalness: 0.92,
      transmission: 0,
      ior: 1.5,
      emissiveIntensity: 0.06,
    },
    bloomIntensity: 0.18,
  },
  ceramic: {
    label: 'Keramik',
    config: {
      color: '#e7e5e4',
      accentColor: '#a8a29e',
      roughness: 0.68,
      metalness: 0.04,
      transmission: 0,
      ior: 1.48,
      emissiveIntensity: 0.02,
    },
    bloomIntensity: 0.05,
  },
  chrome: {
    label: 'Chrom',
    config: {
      color: '#e2e8f0',
      accentColor: '#94a3b8',
      roughness: 0.08,
      metalness: 1,
      transmission: 0,
      ior: 1.5,
      emissiveIntensity: 0.08,
    },
    bloomIntensity: 0.22,
  },
  neon: {
    label: 'Neon',
    config: {
      color: '#0e7490',
      accentColor: '#22d3ee',
      roughness: 0.16,
      metalness: 0.3,
      transmission: 0.45,
      ior: 1.6,
      emissive: '#06b6d4',
      emissiveIntensity: 0.72,
    },
    bloomIntensity: 0.75,
  },
};

export const MOTION_PROFILES: Record<
  MotionProfileId,
  { label: string; hint: string; config: MotionConfig }
> = {
  cinematic: {
    label: 'Cinematic',
    hint: 'Weicher Blur-In & tiefer Scroll-Parallax',
    config: {
      preset: 'blur-in',
      duration: 0.85,
      delay: 0.06,
      easing: 'easeOutExpo',
      parallaxStrength: 0.3,
    },
  },
  crisp: {
    label: 'Crisp',
    hint: 'Präziser Fade-Up für B2B & SaaS',
    config: {
      preset: 'fade-up',
      duration: 0.55,
      delay: 0.04,
      easing: 'easeOutExpo',
      parallaxStrength: 0.14,
    },
  },
  editorial: {
    label: 'Editorial',
    hint: 'Ruhige Übergänge, Fokus auf Typografie',
    config: {
      preset: 'fade-up',
      duration: 0.75,
      delay: 0.08,
      easing: 'easeInOutCubic',
      parallaxStrength: 0.08,
    },
  },
  minimal: {
    label: 'Minimal',
    hint: 'Sofortige Präsenz ohne Parallax',
    config: {
      preset: 'fade-up',
      duration: 0.35,
      delay: 0,
      easing: 'linear',
      parallaxStrength: 0,
    },
  },
};

export const DESIGN_CONCEPTS: DesignConceptDefinition[] = [
  {
    id: 'white-premium',
    name: 'White Premium',
    subtitle: 'Architektonisches Weiß, präzise Linien & Studio-Glas',
    palettePreview: ['#FAFAF9', '#0F172A', '#1D4ED8'],
    fontDisplay: 'Plus Jakarta Sans',
    fontBody: 'DM Sans',
    backgroundColor: '#FAFAF9',
    altBackgroundColor: '#F3F4F6',
    footerBackgroundColor: '#EFEFEF',
    surfaceColor: '#FFFFFF',
    textColor: '#0F172A',
    accentColor: '#1D4ED8',
    borderRadius: 'medium',
    paddingY: 'spacious',
    glassmorphism: true,
    layoutComposition: 'split-balanced',
    containerDensity: 'standard',
    motionProfile: 'crisp',
    envPreset: 'studio',
    materialLabel: 'Glas / Chrom',
    lightingLabel: 'Studio Light',
    motionLabel: 'Crisp',
    material3d: {
      color: '#dbeafe',
      accentColor: '#475569',
      roughness: 0.12,
      metalness: 0.32,
      transmission: 0.85,
      ior: 1.52,
      emissive: '#1d4ed8',
      emissiveIntensity: 0.06,
    },
    bloomIntensity: 0.1,
    autoRotateSpeed: 0.32,
    showroom: 'photo-studio',
    cameraPreset: 'hero',
    vehicleArtDirection: {
      paintColor: '#e2e8f0',
      paintFinish: 'metallic',
      wheelFinish: 'silver',
      interiorColor: '#1f2128',
      caliperColor: '#2563eb',
    },
    timelineKeyframes: [
      { id: 'kf-wp-0', time: 0, label: 'Studio Front', rotationY: 0, cameraZoom: 1.0, explodedAmount: 0, lightIntensity: 1.15, easing: 'easeOutExpo' },
      { id: 'kf-wp-1', time: 0.5, label: 'Profil-Fahrt', rotationY: 1.35, cameraZoom: 1.14, explodedAmount: 0, lightIntensity: 1.2, easing: 'easeInOutCubic' },
      { id: 'kf-wp-2', time: 1, label: 'Heck-Ansicht', rotationY: 2.6, cameraZoom: 1.05, explodedAmount: 0, lightIntensity: 1.1, easing: 'easeOutExpo' },
    ],
    scrollChoreography: {
      rotationX: 0.18,
      rotationY: 0.85,
      rotationZ: 0.05,
      scaleDelta: 0.06,
      zoomDelta: 0.12,
    },
  },
  {
    id: 'cinematic-3d',
    name: 'Cinematic 3D',
    subtitle: 'Große 3D-Bühne, Night-Licht & dramatischer Kontrast',
    palettePreview: ['#07090F', '#111827', '#0891B2'],
    fontDisplay: 'Outfit',
    fontBody: 'DM Sans',
    backgroundColor: '#07090F',
    altBackgroundColor: '#0A0E17',
    footerBackgroundColor: '#05070B',
    surfaceColor: '#101522',
    textColor: '#F4F6FA',
    accentColor: '#0891B2',
    borderRadius: 'soft',
    paddingY: 'spacious',
    glassmorphism: true,
    layoutComposition: 'cinematic-stage',
    containerDensity: 'wide',
    motionProfile: 'cinematic',
    envPreset: 'night',
    materialLabel: 'Optik-Glas',
    lightingLabel: 'Night',
    motionLabel: 'Cinematic',
    material3d: {
      color: '#cbd5e1',
      accentColor: '#94a3b8',
      roughness: 0.11,
      metalness: 0.28,
      transmission: 0.9,
      ior: 1.56,
      emissive: '#06b6d4',
      emissiveIntensity: 0.3,
    },
    bloomIntensity: 0.45,
    autoRotateSpeed: 0.42,
    showroom: 'automotive-pavilion',
    cameraPreset: 'hero',
    vehicleArtDirection: {
      paintColor: '#b91c1c',
      paintFinish: 'metallic',
      wheelFinish: 'silver',
      interiorColor: '#1f2128',
      caliperColor: '#eab308',
    },
    timelineKeyframes: [
      { id: 'kf-cin-0', time: 0, label: 'Hero 3/4', rotationY: 0, cameraZoom: 1.0, explodedAmount: 0, lightIntensity: 1.05, easing: 'easeOutExpo' },
      { id: 'kf-cin-1', time: 0.5, label: 'Licht-Tunnel Zoom', rotationY: 1.9, cameraZoom: 1.22, explodedAmount: 0, lightIntensity: 1.25, easing: 'easeInOutCubic' },
      { id: 'kf-cin-2', time: 1, label: 'Cinematic Finale', rotationY: 3.6, cameraZoom: 1.08, explodedAmount: 0, lightIntensity: 1.1, easing: 'easeOutExpo' },
    ],
    scrollChoreography: {
      rotationX: 0.3,
      rotationY: 1.45,
      rotationZ: 0.1,
      scaleDelta: 0.14,
      zoomDelta: 0.24,
    },
  },
  {
    id: 'editorial-design',
    name: 'Editorial Design',
    subtitle: 'Schweizer Raster, Serif-Typografie & feine Linien',
    palettePreview: ['#F7F7F5', '#111111', '#1E3A8A'],
    fontDisplay: 'Playfair Display',
    fontBody: 'DM Sans',
    backgroundColor: '#F7F7F5',
    altBackgroundColor: '#EFEFE9',
    footerBackgroundColor: '#EAEAE3',
    surfaceColor: '#FFFFFF',
    textColor: '#111111',
    accentColor: '#1E3A8A',
    borderRadius: 'sharp',
    paddingY: 'normal',
    glassmorphism: false,
    layoutComposition: 'editorial-asymmetric',
    containerDensity: 'narrow',
    motionProfile: 'editorial',
    envPreset: 'studio',
    materialLabel: 'Keramik Matt',
    lightingLabel: 'Studio',
    motionLabel: 'Editorial',
    material3d: {
      color: '#e5e5e0',
      accentColor: '#27272a',
      roughness: 0.72,
      metalness: 0.05,
      transmission: 0,
      ior: 1.48,
      emissive: '#000000',
      emissiveIntensity: 0,
    },
    bloomIntensity: 0.04,
    autoRotateSpeed: 0.24,
    showroom: 'photo-studio',
    cameraPreset: 'side',
    vehicleArtDirection: {
      paintColor: '#475569',
      paintFinish: 'matte',
      wheelFinish: 'anthracite',
      interiorColor: '#1f2128',
      caliperColor: '#dc2626',
    },
    timelineKeyframes: [
      { id: 'kf-ed-0', time: 0, label: 'Seitenprofil', rotationY: 0, cameraZoom: 1.02, explodedAmount: 0, lightIntensity: 1.1, easing: 'easeInOutCubic' },
      { id: 'kf-ed-1', time: 0.5, label: 'Linienführung', rotationY: 0.95, cameraZoom: 1.12, explodedAmount: 0, lightIntensity: 1.12, easing: 'easeInOutCubic' },
      { id: 'kf-ed-2', time: 1, label: 'Architektur-Ruhe', rotationY: 1.85, cameraZoom: 1.0, explodedAmount: 0, lightIntensity: 1.05, easing: 'easeOutExpo' },
    ],
    scrollChoreography: {
      rotationX: 0.14,
      rotationY: 0.7,
      rotationZ: 0.03,
      scaleDelta: 0.05,
      zoomDelta: 0.1,
    },
  },
  {
    id: 'craft-luxury',
    name: 'Craft & Luxury',
    subtitle: 'Manufaktur-Charakter, warmes Bronze-Titan & Atelier-Ruhe',
    palettePreview: ['#0E0C0A', '#1B1713', '#C8A26A'],
    fontDisplay: 'Fraunces',
    fontBody: 'DM Sans',
    backgroundColor: '#0E0C0A',
    altBackgroundColor: '#14110E',
    footerBackgroundColor: '#0A0807',
    surfaceColor: '#1A1612',
    textColor: '#F5EFE6',
    accentColor: '#C8A26A',
    borderRadius: 'sharp',
    paddingY: 'spacious',
    glassmorphism: false,
    layoutComposition: 'craft-atelier',
    containerDensity: 'standard',
    motionProfile: 'cinematic',
    envPreset: 'sunset',
    materialLabel: 'Bronze / Titan',
    lightingLabel: 'Sunset',
    motionLabel: 'Slow Luxury',
    material3d: {
      color: '#c8a26a',
      accentColor: '#44403c',
      roughness: 0.24,
      metalness: 0.92,
      transmission: 0.04,
      ior: 1.52,
      emissive: '#78350f',
      emissiveIntensity: 0.1,
    },
    bloomIntensity: 0.2,
    autoRotateSpeed: 0.28,
    showroom: 'furniture-atelier',
    cameraPreset: 'low-angle',
    vehicleArtDirection: {
      paintColor: '#14532d',
      paintFinish: 'metallic',
      wheelFinish: 'bronze',
      interiorColor: '#7c3f1d',
      caliperColor: '#eab308',
    },
    timelineKeyframes: [
      { id: 'kf-cr-0', time: 0, label: 'Atelier Low-Angle', rotationY: 0, cameraZoom: 1.04, explodedAmount: 0, lightIntensity: 1.05, easing: 'easeInOutCubic' },
      { id: 'kf-cr-1', time: 0.5, label: 'Bronze & Leder', rotationY: 1.25, cameraZoom: 1.18, explodedAmount: 0, lightIntensity: 1.22, easing: 'easeInOutCubic' },
      { id: 'kf-cr-2', time: 1, label: 'Slow Luxury Close', rotationY: 2.35, cameraZoom: 1.06, explodedAmount: 0, lightIntensity: 1.1, easing: 'easeOutExpo' },
    ],
    scrollChoreography: {
      rotationX: 0.16,
      rotationY: 0.95,
      rotationZ: 0.04,
      scaleDelta: 0.08,
      zoomDelta: 0.14,
    },
  },
];

export function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return [r, g, b];
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return [r, g, b];
  }
  return null;
}

/**
 * Relative sRGB luminance (WCAG 2.1 formula) in [0, 1].
 */
export function getRelativeLuminance(hex: string): number {
  const rgb = parseHexRgb(hex);
  if (!rgb) return 0.05;
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function isLightColor(hex: string): boolean {
  return getRelativeLuminance(hex) > 0.42;
}

export function getContrastInk(backgroundHex: string): '#FFFFFF' | '#0B0C10' {
  return getRelativeLuminance(backgroundHex) > 0.38 ? '#0B0C10' : '#FFFFFF';
}

export interface SurfaceTokens {
  isLight: boolean;
  primaryText: string;
  mutedText: string;
  subtleText: string;
  borderColor: string;
  dividerColor: string;
  cardBg: string;
  stageBg: string;
  ctaText: '#FFFFFF' | '#0B0C10';
  secondaryBtnBg: string;
  secondaryBtnText: string;
  secondaryBtnBorder: string;
  headerBg: string;
  navLinkColor: string;
}

export function getSurfaceTokens(
  backgroundHex: string,
  surfaceHex: string,
  textHex: string,
  accentHex: string,
  glassmorphism: boolean,
): SurfaceTokens {
  const light = isLightColor(backgroundHex);
  const ctaText = getContrastInk(accentHex);

  if (light) {
    return {
      isLight: true,
      primaryText: textHex || '#0F172A',
      mutedText: '#475569',
      subtleText: '#64748B',
      borderColor: 'rgba(15, 23, 42, 0.12)',
      dividerColor: 'rgba(15, 23, 42, 0.10)',
      cardBg: glassmorphism ? 'rgba(255, 255, 255, 0.82)' : surfaceHex || '#FFFFFF',
      stageBg: '#ECEFF4',
      ctaText,
      secondaryBtnBg: 'rgba(15, 23, 42, 0.04)',
      secondaryBtnText: '#0F172A',
      secondaryBtnBorder: 'rgba(15, 23, 42, 0.18)',
      headerBg: `${backgroundHex}eb`,
      navLinkColor: '#334155',
    };
  }

  return {
    isLight: false,
    primaryText: textHex || '#F4F6FA',
    mutedText: '#A1A1AA',
    subtleText: '#71717A',
    borderColor: 'rgba(255, 255, 255, 0.10)',
    dividerColor: 'rgba(255, 255, 255, 0.08)',
    cardBg: glassmorphism ? 'rgba(255, 255, 255, 0.035)' : surfaceHex || '#12151E',
    stageBg: '#0D1018',
    ctaText,
    secondaryBtnBg: 'rgba(255, 255, 255, 0.06)',
    secondaryBtnText: '#E4E4E7',
    secondaryBtnBorder: 'rgba(255, 255, 255, 0.15)',
    headerBg: `${backgroundHex}e6`,
    navLinkColor: '#D4D4D8',
  };
}

/**
 * Applies a complete creative direction (Design Concept) across the entire PageSchema,
 * transforming palette, typography, layout composition, spacing rhythm, 3D art direction,
 * lighting, and motion signature while preserving all user copy and media assets.
 */
export function applyDesignConceptToPage(
  page: PageSchema,
  conceptId: DesignConceptId,
): PageSchema {
  const concept = DESIGN_CONCEPTS.find((c) => c.id === conceptId);
  if (!concept) return page;

  const motionProfile = MOTION_PROFILES[concept.motionProfile].config;

  const nextSections = page.sections.map((section, idx) => {
    const bg =
      section.type === 'ctaFooter'
        ? concept.footerBackgroundColor
        : idx % 2 === 0
          ? concept.backgroundColor
          : concept.altBackgroundColor;

    const isVehicle = section.scene3d ? VEHICLE_MODEL_TYPES.has(section.scene3d.modelType) : false;

    const nextScene = section.scene3d
      ? {
          ...section.scene3d,
          envPreset: isVehicle && concept.id === 'cinematic-3d' ? 'studio' : concept.envPreset,
          showroom: concept.showroom,
          cameraPreset: concept.cameraPreset,
          autoRotateSpeed: concept.autoRotateSpeed,
          bloomIntensity: concept.bloomIntensity,
          keyframes: concept.timelineKeyframes.map((k) => ({ ...k })),
          material: isVehicle
            ? {
                ...section.scene3d.material,
                color: concept.vehicleArtDirection.paintColor,
                accentColor: concept.accentColor,
                metalness: concept.vehicleArtDirection.paintFinish === 'matte' ? 0.38 : 0.84,
                roughness: concept.vehicleArtDirection.paintFinish === 'matte' ? 0.44 : 0.18,
                transmission: 0,
                clearcoat: concept.vehicleArtDirection.paintFinish === 'matte' ? 0.18 : 1,
                clearcoatRoughness: 0.05,
                emissive: '#000000',
                emissiveIntensity: 0,
              }
            : {
                ...section.scene3d.material,
                ...concept.material3d,
              },
          interactive: isVehicle
            ? {
                doorsOpen: false,
                hoodOpen: false,
                headlightsOn: true,
                explodedAmount: 0,
                woodFinish: 'oak' as const,
                ...(section.scene3d.interactive ?? {}),
                paintFinish: concept.vehicleArtDirection.paintFinish,
                wheelFinish: concept.vehicleArtDirection.wheelFinish,
                interiorColor: concept.vehicleArtDirection.interiorColor,
                caliperColor: concept.vehicleArtDirection.caliperColor,
              }
            : section.scene3d.interactive,
          scrollChoreography: {
            ...section.scene3d.scrollChoreography,
            ...concept.scrollChoreography,
          },
        }
      : undefined;

    return {
      ...section,
      style: {
        ...section.style,
        backgroundColor: bg,
        surfaceColor: concept.surfaceColor,
        textColor: concept.textColor,
        accentColor: concept.accentColor,
        paddingY: section.type === 'hero3d' ? 'spacious' : concept.paddingY,
        glassmorphism: section.type === 'ctaFooter' ? false : concept.glassmorphism,
      },
      motion: {
        ...section.motion,
        ...motionProfile,
      },
      scene3d: nextScene,
    };
  });

  return {
    ...page,
    theme: {
      ...page.theme,
      designConcept: concept.id,
      fontDisplay: concept.fontDisplay,
      fontBody: concept.fontBody,
      backgroundColor: concept.backgroundColor,
      surfaceColor: concept.surfaceColor,
      textColor: concept.textColor,
      accentColor: concept.accentColor,
      borderRadius: concept.borderRadius,
      layoutComposition: concept.layoutComposition,
      containerDensity: concept.containerDensity,
      motionProfile: concept.motionProfile,
      responsive: page.theme.responsive ?? DEFAULT_RESPONSIVE_CONFIG,
    },
    sections: nextSections,
  };
}

export interface GlobalStylePatch {
  backgroundColor?: string;
  surfaceColor?: string;
  textColor?: string;
  accentColor?: string;
  fontDisplay?: DisplayFontFamily;
  fontBody?: BodyFontFamily;
  borderRadius?: 'sharp' | 'medium' | 'soft';
  paddingY?: SectionStyleConfig['paddingY'];
  glassmorphism?: boolean;
  layoutComposition?: LayoutComposition;
  containerDensity?: ContainerDensity;
  motionProfile?: MotionProfileId;
  envPreset?: EnvironmentPreset;
  showroom?: ShowroomEnvironment;
  materialPreset?: MaterialPresetId;
  responsive?: ResponsiveDesignConfig;
}

/**
 * Propagates global design system edits cleanly across PageTheme and every SectionSchema.
 */
export function applyGlobalStylePatchToPage(
  page: PageSchema,
  patch: GlobalStylePatch,
): PageSchema {
  const nextTheme = {
    ...page.theme,
    ...(patch.backgroundColor ? { backgroundColor: patch.backgroundColor } : {}),
    ...(patch.surfaceColor ? { surfaceColor: patch.surfaceColor } : {}),
    ...(patch.textColor ? { textColor: patch.textColor } : {}),
    ...(patch.accentColor ? { accentColor: patch.accentColor } : {}),
    ...(patch.fontDisplay ? { fontDisplay: patch.fontDisplay } : {}),
    ...(patch.fontBody ? { fontBody: patch.fontBody } : {}),
    ...(patch.borderRadius ? { borderRadius: patch.borderRadius } : {}),
    ...(patch.layoutComposition ? { layoutComposition: patch.layoutComposition } : {}),
    ...(patch.containerDensity ? { containerDensity: patch.containerDensity } : {}),
    ...(patch.motionProfile ? { motionProfile: patch.motionProfile } : {}),
    ...(patch.responsive ? { responsive: patch.responsive } : {}),
  };

  const motionCfg = patch.motionProfile
    ? MOTION_PROFILES[patch.motionProfile].config
    : null;
  const matPreset = patch.materialPreset
    ? ART_DIRECTION_MATERIALS[patch.materialPreset]
    : null;

  const nextSections = page.sections.map((section) => {
    const nextStyle: SectionStyleConfig = {
      ...section.style,
      ...(patch.backgroundColor ? { backgroundColor: patch.backgroundColor } : {}),
      ...(patch.surfaceColor ? { surfaceColor: patch.surfaceColor } : {}),
      ...(patch.textColor ? { textColor: patch.textColor } : {}),
      ...(patch.accentColor ? { accentColor: patch.accentColor } : {}),
      ...(patch.paddingY ? { paddingY: patch.paddingY } : {}),
      ...(typeof patch.glassmorphism === 'boolean'
        ? { glassmorphism: patch.glassmorphism }
        : {}),
    };

    const nextMotion = motionCfg ? { ...section.motion, ...motionCfg } : section.motion;

    const nextScene3d = section.scene3d
      ? {
          ...section.scene3d,
          ...(patch.envPreset ? { envPreset: patch.envPreset } : {}),
          ...(patch.showroom ? { showroom: patch.showroom } : {}),
          ...(matPreset
            ? {
                bloomIntensity: matPreset.bloomIntensity,
                material: {
                  ...section.scene3d.material,
                  ...matPreset.config,
                },
              }
            : {}),
        }
      : undefined;

    return {
      ...section,
      style: nextStyle,
      motion: nextMotion,
      scene3d: nextScene3d,
    };
  });

  return {
    ...page,
    theme: nextTheme,
    sections: nextSections,
  };
}
