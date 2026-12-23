import type {
  ImageFilterConfig,
  Model3DType,
  MotionConfig,
  PageSchema,
  ScrollChoreographyConfig,
  SectionSchema,
} from '../types/schema';
import {
  BUILTIN_ASSETS,
  createDefaultSection,
  createSaasDarkTemplate,
  DEFAULT_SCENE_3D,
} from '../templates';

/**
 * Computes frame-rate independent interpolated 3D transforms for a normalized
 * scroll progress value in [0, 1].
 */
export function computeScrollChoreographyTransform(
  config: ScrollChoreographyConfig,
  baseZoom: number,
  scrollProgress: number,
): {
  rotationX: number;
  rotationY: number;
  rotationZ: number;
  scale: number;
  cameraZ: number;
} {
  const t = Math.max(0, Math.min(1, Number.isFinite(scrollProgress) ? scrollProgress : 0));
  const safeBaseZoom = Math.max(0.4, Math.min(2.4, baseZoom || 1));

  if (!config.enabled) {
    return {
      rotationX: 0,
      rotationY: 0,
      rotationZ: 0,
      scale: 1,
      cameraZ: 5.2 / safeBaseZoom,
    };
  }

  // Smoothstep easing for cinematic acceleration/deceleration
  const eased = t * t * (3 - 2 * t);
  const effectiveZoom = Math.max(0.45, safeBaseZoom + config.zoomDelta * eased);

  return {
    rotationX: config.rotationX * eased,
    rotationY: config.rotationY * eased,
    rotationZ: config.rotationZ * eased,
    scale: 1 + config.scaleDelta * eased,
    cameraZ: 5.2 / effectiveZoom,
  };
}

/**
 * Builds a deterministic CSS filter string from ImageFilterConfig
 * for both HTML5 Canvas rendering and real-time preview.
 */
export function buildCssFilterString(filters: ImageFilterConfig): string {
  const b = Math.round(filters.brightness * 100);
  const c = Math.round(filters.contrast * 100);
  const s = Math.round(filters.saturation * 100);
  const blur = Math.max(0, Number(filters.blur.toFixed(1)));
  return `brightness(${b}%) contrast(${c}%) saturate(${s}%) blur(${blur}px)`;
}

/**
 * Reorders an array immutably from oldIndex to newIndex.
 */
export function reorderList<T>(items: T[], oldIndex: number, newIndex: number): T[] {
  if (
    oldIndex < 0 ||
    newIndex < 0 ||
    oldIndex >= items.length ||
    newIndex >= items.length ||
    oldIndex === newIndex
  ) {
    return items;
  }
  const copy = items.slice();
  const [moved] = copy.splice(oldIndex, 1);
  copy.splice(newIndex, 0, moved);
  return copy;
}

/**
 * Deep-clones a section with a fresh unique ID and "(Kopie)" label.
 */
export function duplicateSectionItem(section: SectionSchema): SectionSchema {
  const clone: SectionSchema = JSON.parse(JSON.stringify(section));
  clone.id = `sec-${section.type}-${Math.random().toString(36).slice(2, 8)}`;
  clone.label = `${section.label} (Kopie)`;
  return clone;
}

/**
 * Maps MotionEasing enum to Framer Motion transition ease config.
 */
export function resolveMotionTransition(motion: MotionConfig) {
  const duration = Math.max(0.15, Math.min(2.5, motion.duration));
  const delay = Math.max(0, Math.min(1.5, motion.delay));

  if (motion.easing === 'springSoft' || motion.preset === 'spring-pop') {
    return {
      type: 'spring' as const,
      stiffness: 180,
      damping: 22,
      mass: 0.9,
      delay,
    };
  }

  const easeMap: Record<string, [number, number, number, number]> = {
    easeOutExpo: [0.16, 1, 0.3, 1],
    easeInOutCubic: [0.65, 0, 0.35, 1],
    linear: [0, 0, 1, 1],
  };

  return {
    duration,
    delay,
    ease: easeMap[motion.easing] ?? [0.16, 1, 0.3, 1],
  };
}

/**
 * Maps MotionPreset to initial/visible Framer Motion variants.
 */
export function resolveMotionVariants(motion: MotionConfig) {
  switch (motion.preset) {
    case 'blur-in':
      return {
        hidden: { opacity: 0, filter: 'blur(10px)', y: 12 },
        visible: { opacity: 1, filter: 'blur(0px)', y: 0 },
      };
    case 'spring-pop':
      return {
        hidden: { opacity: 0, scale: 0.94, y: 18 },
        visible: { opacity: 1, scale: 1, y: 0 },
      };
    case 'slide-left':
      return {
        hidden: { opacity: 0, x: 32 },
        visible: { opacity: 1, x: 0 },
      };
    case 'fade-up':
    default:
      return {
        hidden: { opacity: 0, y: 24 },
        visible: { opacity: 1, y: 0 },
      };
  }
}

const VALID_MODELS: Model3DType[] = [
  'ferrari-458',
  'gt-classic-rally',
  'automotive-coupe',
  'architecture-villa',
  'artisan-table',
  'industrial-turbine',
  'luxury-chronograph',
  'glass-torus',
  'smartphone-mockup',
  'laptop-mockup',
  'floating-panel',
  'kinetic-sculpture',
  'custom-glb',
];

/**
 * Validates and normalizes an AI-generated or deserialized PageSchema so the
 * builder never crashes on malformed or partial JSON.
 */
export function normalizePageSchema(raw: unknown): PageSchema {
  const fallback = createSaasDarkTemplate();
  if (!raw || typeof raw !== 'object') return fallback;

  const obj = raw as Partial<PageSchema>;
  const accentColor =
    typeof obj.theme?.accentColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(obj.theme.accentColor)
      ? obj.theme.accentColor
      : fallback.theme.accentColor;

  const bgColor =
    typeof obj.theme?.backgroundColor === 'string' &&
    /^#[0-9a-fA-F]{3,8}$/.test(obj.theme.backgroundColor)
      ? obj.theme.backgroundColor
      : fallback.theme.backgroundColor;

  const rawSections = Array.isArray(obj.sections) ? obj.sections : [];
  const normalizedSections: SectionSchema[] = rawSections
    .filter((s): s is SectionSchema => Boolean(s && typeof s === 'object' && s.type))
    .map((s, idx) => {
      const base = createDefaultSection(s.type, accentColor, bgColor);
      const validModel =
        s.scene3d && VALID_MODELS.includes(s.scene3d.modelType)
          ? s.scene3d.modelType
          : base.scene3d?.modelType ?? 'glass-torus';

      return {
        ...base,
        id: typeof s.id === 'string' && s.id.trim() ? s.id : `sec-gen-${idx}-${s.type}`,
        label: typeof s.label === 'string' && s.label.trim() ? s.label : base.label,
        content: {
          ...base.content,
          ...(s.content ?? {}),
        },
        style: {
          ...base.style,
          ...(s.style ?? {}),
          accentColor: s.style?.accentColor || accentColor,
          backgroundColor: s.style?.backgroundColor || bgColor,
        },
        motion: {
          ...base.motion,
          ...(s.motion ?? {}),
        },
        scene3d:
          s.type === 'hero3d' || s.type === 'showcase3d' || s.scene3d?.enabled
            ? {
                ...DEFAULT_SCENE_3D,
                ...(base.scene3d ?? {}),
                ...(s.scene3d ?? {}),
                modelType: validModel,
                material: {
                  ...DEFAULT_SCENE_3D.material,
                  ...(base.scene3d?.material ?? {}),
                  ...(s.scene3d?.material ?? {}),
                },
                scrollChoreography: {
                  ...DEFAULT_SCENE_3D.scrollChoreography,
                  ...(base.scene3d?.scrollChoreography ?? {}),
                  ...(s.scene3d?.scrollChoreography ?? {}),
                },
              }
            : undefined,
      };
    });

  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : `page-gen-${Date.now()}`,
    name: typeof obj.name === 'string' && obj.name ? obj.name : 'Generierte 3D-Landingpage',
    templateId: typeof obj.templateId === 'string' ? obj.templateId : 'magic-generated',
    brandName: typeof obj.brandName === 'string' && obj.brandName ? obj.brandName : 'Nova Studio',
    navLinks:
      Array.isArray(obj.navLinks) && obj.navLinks.length > 0
        ? obj.navLinks.slice(0, 5)
        : fallback.navLinks,
    navCtaLabel:
      typeof obj.navCtaLabel === 'string' && obj.navCtaLabel ? obj.navCtaLabel : 'Jetzt starten',
    theme: {
      fontDisplay:
        obj.theme?.fontDisplay === 'Outfit' ||
        obj.theme?.fontDisplay === 'Playfair Display' ||
        obj.theme?.fontDisplay === 'Fraunces'
          ? obj.theme.fontDisplay
          : 'Plus Jakarta Sans',
      fontBody: obj.theme?.fontBody === 'Plus Jakarta Sans' ? 'Plus Jakarta Sans' : 'DM Sans',
      backgroundColor: bgColor,
      surfaceColor: obj.theme?.surfaceColor,
      textColor: obj.theme?.textColor || '#F4F4F5',
      accentColor,
      borderRadius: obj.theme?.borderRadius || 'medium',
      designConcept: obj.theme?.designConcept,
      layoutComposition: obj.theme?.layoutComposition,
      containerDensity: obj.theme?.containerDensity,
      motionProfile: obj.theme?.motionProfile,
      responsive: obj.theme?.responsive,
    },
    brief: obj.brief,
    canvasMode: obj.canvasMode === 'freeform' && obj.creativeGraph ? 'freeform' : obj.canvasMode,
    creativeGraph: obj.creativeGraph,
    assets:
      Array.isArray(obj.assets) && obj.assets.length > 0
        ? obj.assets
        : BUILTIN_ASSETS.map((a) => ({ ...a, filters: { ...a.filters } })),
    sections: normalizedSections.length > 0 ? normalizedSections : fallback.sections,
  };
}
