import type {
  ClipShapePreset,
  ColorSurfaceConfig,
  CreativeGraphDocument,
  CreativeStyleId,
  DesignNode,
  GlobalVisualEffectsConfig,
  GraphOperation,
  NodeFrame,
  NodeVisualEffects,
} from '../types/creativeGraph';
import { createColorValue, createSolidSurface } from './colorEngine';

export interface CreativeStyleDefinition {
  id: CreativeStyleId;
  label: string;
  tagline: string;
  displayFont: string;
  bodyFont: string;
  background: ColorSurfaceConfig;
  textColor: string;
  accentColor: string;
  effectsPatch: Partial<GlobalVisualEffectsConfig>;
}

export const CREATIVE_STYLE_DEFINITIONS: CreativeStyleDefinition[] = [
  {
    id: 'editorial',
    label: 'Editorial',
    tagline: 'Magazin-Dramaturgie, Serif-Kontraste & asymmetrischer Weißraum',
    displayFont: 'Bodoni Moda',
    bodyFont: 'DM Sans',
    background: createSolidSurface('#F4EFE6'),
    textColor: '#141210',
    accentColor: '#9A3412',
    effectsPatch: { grainOpacity: 0.08, filmLook: true, vignette: 0.14 },
  },
  {
    id: 'cinematic',
    label: 'Cinematic',
    tagline: 'Tiefe Kontraste, Breitwand-Bühne & präzise Lichtkanten',
    displayFont: 'Antonio',
    bodyFont: 'DM Sans',
    background: createSolidSurface('#090A0D'),
    textColor: '#F4F4F5',
    accentColor: '#DC2626',
    effectsPatch: { grainOpacity: 0.06, vignette: 0.35, bloomGlow: 0.25 },
  },
  {
    id: 'avantgarde',
    label: 'Avantgarde',
    tagline: 'Überlagerte Typo-Ebenen, Rotation & gebrochene Achsen',
    displayFont: 'Syne',
    bodyFont: 'Bricolage Grotesque',
    background: {
      kind: 'mesh',
      angle: 128,
      animated: true,
      stops: [
        { id: 'av1', color: createColorValue('#0B0617', 1, 'oklch'), position: 0, x: 18, y: 22 },
        { id: 'av2', color: createColorValue('#7C2D12', 0.85, 'oklch'), position: 48, x: 78, y: 30 },
        { id: 'av3', color: createColorValue('#1D4ED8', 0.78, 'oklch'), position: 100, x: 45, y: 82 },
      ],
    },
    textColor: '#FAF5FF',
    accentColor: '#F97316',
    effectsPatch: { chromaticAberration: 0.22, cursorEffect: 'chromatic-halo' },
  },
  {
    id: 'brutalism',
    label: 'Brutalism',
    tagline: 'Rohe Kanten, 0px Radius, harte Linien & plakative Monolithen',
    displayFont: 'Archivo Black',
    bodyFont: 'Space Mono',
    background: createSolidSurface('#F0EFEA'),
    textColor: '#111214',
    accentColor: '#E63918',
    effectsPatch: { grainOpacity: 0.04, filmLook: false, vignette: 0, chromaticAberration: 0 },
  },
  {
    id: 'organic',
    label: 'Organic',
    tagline: 'Warme Naturmaterialien, taktile Körnung & weiche Kurven',
    displayFont: 'Fraunces',
    bodyFont: 'DM Sans',
    background: createSolidSurface('#F4ECE1'),
    textColor: '#1F1812',
    accentColor: '#9A6338',
    effectsPatch: { grainOpacity: 0.09, filmLook: true, vignette: 0.12 },
  },
  {
    id: 'luxury',
    label: 'Luxury',
    tagline: 'Haute-Couture-Typografie, Gold- & Smoked-Glass-Inszenierung',
    displayFont: 'Cormorant Garamond',
    bodyFont: 'DM Sans',
    background: createSolidSurface('#110F0E'),
    textColor: '#F3ECE2',
    accentColor: '#C9A46C',
    effectsPatch: { grainOpacity: 0.07, filmLook: true, vignette: 0.28 },
  },
  {
    id: 'minimalism',
    label: 'Minimalism',
    tagline: 'Maximale Reduktion, präzise Proportionen & stille Autorität',
    displayFont: 'Plus Jakarta Sans',
    bodyFont: 'DM Sans',
    background: createSolidSurface('#F8F9FA'),
    textColor: '#111318',
    accentColor: '#18181B',
    effectsPatch: { grainOpacity: 0, filmLook: false, vignette: 0, particles: 'none' },
  },
  {
    id: 'maximalism',
    label: 'Maximalism',
    tagline: 'Satte Farbfelder, dichte Schichtung & mutige Typo-Dimensionen',
    displayFont: 'Bricolage Grotesque',
    bodyFont: 'Syne',
    background: {
      kind: 'iridescent',
      angle: 112,
      animated: true,
      stops: [
        { id: 'mx1', color: createColorValue('#19082E', 1, 'display-p3'), position: 0, x: 14, y: 18 },
        { id: 'mx2', color: createColorValue('#D946EF', 0.9, 'display-p3'), position: 42, x: 74, y: 26 },
        { id: 'mx3', color: createColorValue('#F59E0B', 0.85, 'display-p3'), position: 76, x: 32, y: 78 },
        { id: 'mx4', color: createColorValue('#06B6D4', 0.88, 'display-p3'), position: 100, x: 84, y: 76 },
      ],
    },
    textColor: '#FFFBEB',
    accentColor: '#F43F5E',
    effectsPatch: { particles: 'bokeh', cursorEffect: 'chromatic-halo' },
  },
  {
    id: 'retro',
    label: 'Retro',
    tagline: 'Analog-Film-Ästhetik, warme Kodachrome-Töne & 70s-Editorial',
    displayFont: 'Fraunces',
    bodyFont: 'Space Mono',
    background: createSolidSurface('#EDE2CE'),
    textColor: '#261C15',
    accentColor: '#C2410C',
    effectsPatch: { grainOpacity: 0.14, filmLook: true, vignette: 0.26 },
  },
  {
    id: 'futurism',
    label: 'Futurism',
    tagline: 'Präzise Raumtiefe, tiefe Nacht-Optik & kalibrierte Lichtakzente',
    displayFont: 'Outfit',
    bodyFont: 'JetBrains Mono',
    background: {
      kind: 'shader-field',
      angle: 140,
      animated: true,
      stops: [
        { id: 'ft1', color: createColorValue('#050814', 1, 'oklch'), position: 0, x: 20, y: 20 },
        { id: 'ft2', color: createColorValue('#1E3A8A', 0.58, 'oklch'), position: 55, x: 75, y: 35 },
        { id: 'ft3', color: createColorValue('#D97706', 0.35, 'oklch'), position: 100, x: 28, y: 80 },
      ],
    },
    textColor: '#F1F5F9',
    accentColor: '#38BDF8',
    effectsPatch: { particles: 'sparks', cursorEffect: 'spotlight', bloomGlow: 0.3 },
  },
  {
    id: 'industrial',
    label: 'Industrial',
    tagline: 'Maschinenbau-Strenge, technische Monospace-Daten & gebürstetes Metall',
    displayFont: 'Antonio',
    bodyFont: 'JetBrains Mono',
    background: createSolidSurface('#111317'),
    textColor: '#E4E4E7',
    accentColor: '#F59E0B',
    effectsPatch: { grainOpacity: 0.05, vignette: 0.22 },
  },
  {
    id: 'liquid-design',
    label: 'Liquid Design',
    tagline: 'Fließende OKLCH-Farbfelder, weiche Refraktion & kinetische Kurven',
    displayFont: 'Syne',
    bodyFont: 'Bricolage Grotesque',
    background: {
      kind: 'liquid',
      angle: 122,
      animated: true,
      stops: [
        { id: 'lq1', color: createColorValue('#0B081B', 1, 'oklch'), position: 0, x: 15, y: 18 },
        { id: 'lq2', color: createColorValue('#DB2777', 0.82, 'display-p3'), position: 34, x: 76, y: 24 },
        { id: 'lq3', color: createColorValue('#2563EB', 0.82, 'display-p3'), position: 68, x: 26, y: 74 },
        { id: 'lq4', color: createColorValue('#F59E0B', 0.72, 'oklch'), position: 100, x: 82, y: 82 },
      ],
    },
    textColor: '#F8FAFC',
    accentColor: '#EC4899',
    effectsPatch: { liquidDistortion: 0.25, cursorEffect: 'chromatic-halo', particles: 'bokeh' },
  },
  {
    id: 'swiss-typography',
    label: 'Swiss Typography',
    tagline: 'Internationaler Typografischer Stil, striktes Raster & Signal-Rot',
    displayFont: 'Archivo Black',
    bodyFont: 'JetBrains Mono',
    background: createSolidSurface('#F2F1EE'),
    textColor: '#111214',
    accentColor: '#E63918',
    effectsPatch: { grainOpacity: 0.03, filmLook: false, vignette: 0 },
  },
  {
    id: 'immersive-3d',
    label: 'Immersive 3D',
    tagline: 'Transparente 3D-Bühne direkt zwischen Hintergrund- und Vordergrund-Typo',
    displayFont: 'Outfit',
    bodyFont: 'DM Sans',
    background: createSolidSurface('#090B10'),
    textColor: '#F8FAFC',
    accentColor: '#3B82F6',
    effectsPatch: { bloomGlow: 0.28, cursorEffect: 'magnetic-ring' },
  },
  {
    id: 'experimental-web-art',
    label: 'Experimental Web Art',
    tagline: 'Unkonventionelle Web-Skulptur, Blend-Modes & Pfad-Typografie',
    displayFont: 'Syne',
    bodyFont: 'Space Mono',
    background: {
      kind: 'iridescent',
      angle: 145,
      animated: true,
      stops: [
        { id: 'ex1', color: createColorValue('#090714', 1, 'display-p3'), position: 0, x: 20, y: 20 },
        { id: 'ex2', color: createColorValue('#0EA5E9', 0.8, 'display-p3'), position: 45, x: 80, y: 30 },
        { id: 'ex3', color: createColorValue('#E11D48', 0.75, 'display-p3'), position: 100, x: 50, y: 85 },
      ],
    },
    textColor: '#FFFFFF',
    accentColor: '#38BDF8',
    effectsPatch: { chromaticAberration: 0.35, cursorEffect: 'chromatic-halo', particles: 'dust' },
  },
];

export const DEFAULT_NODE_EFFECTS: NodeVisualEffects = {
  opacity: 1,
  blendMode: 'normal',
  blur: 0,
  backdropBlur: 0,
  glassmorphism: false,
  refraction: false,
  glowIntensity: 0,
  chromaticEdge: false,
  parallaxDepth: 0,
  hoverMorph: 'none',
  clipShape: 'none',
  borderWidth: 0,
  borderRadius: 0,
};

export const DEFAULT_GLOBAL_EFFECTS: GlobalVisualEffectsConfig = {
  grainOpacity: 0.05,
  filmLook: false,
  vignette: 0.16,
  chromaticAberration: 0,
  liquidDistortion: 0,
  bloomGlow: 0.15,
  particles: 'none',
  cursorEffect: 'none',
};

export function getClipPathCss(clip: ClipShapePreset): string | undefined {
  switch (clip) {
    case 'arch':
      return 'inset(0 round 999px 999px 0 0)';
    case 'pill':
      return 'inset(0 round 999px)';
    case 'diagonal':
      return 'polygon(0 6%, 100% 0, 100% 94%, 0 100%)';
    case 'chamfer':
      return 'polygon(24px 0, 100% 0, 100% calc(100% - 24px), calc(100% - 24px) 100%, 0 100%, 0 24px)';
    case 'circle':
      return 'circle(48% at 50% 50%)';
    case 'organic-blob':
      return 'polygon(8% 12%, 42% 2%, 86% 8%, 98% 42%, 91% 86%, 56% 98%, 14% 92%, 2% 52%)';
    case 'frame-cut':
      return 'polygon(0 0, 88% 0, 100% 12%, 100% 100%, 12% 100%, 0 88%)';
    case 'none':
    default:
      return undefined;
  }
}

function clampFrame(frame: NodeFrame, maxArtboardWidth: number): NodeFrame {
  const width = Math.max(40, Math.min(maxArtboardWidth * 1.35, Math.round(frame.width)));
  const height = Math.max(28, Math.min(2600, Math.round(frame.height)));
  return {
    x: Math.round(frame.x),
    y: Math.round(Math.max(-240, frame.y)),
    width,
    height,
    rotation: Number.isFinite(frame.rotation) ? Math.round(frame.rotation) : 0,
  };
}

/**
 * Automatically computes clean, legible, collision-free Tablet (768px) and Mobile (390px)
 * frames from Desktop (1440px) node order & hierarchy while preserving visual character.
 */
export function optimizeResponsiveFrames(graph: CreativeGraphDocument): CreativeGraphDocument {
  const visibleSorted = graph.nodes
    .slice()
    .sort((a, b) => a.frames.desktop.y - b.frames.desktop.y || a.zIndex - b.zIndex);

  let mobileCursorY = 28;
  let tabletCursorY = 36;
  const mobileMap = new Map<string, NodeFrame>();
  const tabletMap = new Map<string, NodeFrame>();

  for (const node of visibleSorted) {
    const d = node.frames.desktop;
    const isDecorativeShape = node.type === 'shape' && d.width > 900 && d.height > 400;

    // Tablet (768px) proportional scale with safe clamping
    const tScale = 768 / 1440;
    const tWidth = Math.max(120, Math.min(720, Math.round(d.width * tScale * 1.15)));
    const tX = Math.max(24, Math.min(768 - tWidth - 24, Math.round(d.x * tScale)));
    const tHeight = Math.max(
      node.type === 'scene3d' ? 360 : 44,
      Math.round(d.height * (node.type === 'text' ? 0.85 : 0.78)),
    );
    const tY = isDecorativeShape ? Math.round(d.y * 0.75) : Math.max(Math.round(d.y * 0.78), tabletCursorY);
    tabletMap.set(node.id, {
      x: isDecorativeShape ? 0 : tX,
      y: tY,
      width: isDecorativeShape ? 768 : tWidth,
      height: tHeight,
      rotation: Math.abs(d.rotation) > 20 ? 0 : d.rotation,
    });
    if (!isDecorativeShape && node.type !== 'shape') {
      tabletCursorY = Math.max(tabletCursorY, tY + Math.min(tHeight, 120));
    }

    // Mobile (390px) clean vertical editorial flow — zero horizontal clipping
    if (isDecorativeShape) {
      mobileMap.set(node.id, {
        x: 0,
        y: Math.max(0, mobileCursorY - 24),
        width: 390,
        height: Math.min(420, Math.round(d.height * 0.55)),
        rotation: 0,
      });
    } else if (node.typography?.writingMode === 'vertical-rl' || node.typography?.writingMode === 'vertical-lr') {
      // Keep vertical accent labels compact along right edge on mobile
      mobileMap.set(node.id, {
        x: 344,
        y: Math.max(24, mobileCursorY - 120),
        width: 34,
        height: 180,
        rotation: 0,
      });
    } else {
      const mWidth = node.type === 'button' ? Math.min(280, Math.max(170, Math.round(d.width))) : 342;
      const mHeight =
        node.type === 'scene3d'
          ? 340
          : node.type === 'image'
            ? Math.max(200, Math.min(340, Math.round((d.height / Math.max(1, d.width)) * 342)))
            : node.type === 'button'
              ? 48
              : node.type === 'path-text'
                ? 110
                : Math.max(44, Math.min(220, Math.round(d.height * 0.65)));

      mobileMap.set(node.id, {
        x: 24,
        y: mobileCursorY,
        width: mWidth,
        height: mHeight,
        rotation: 0,
      });
      mobileCursorY += mHeight + 20;
    }
  }

  const nextNodes = graph.nodes.map((node) => ({
    ...node,
    frames: {
      desktop: node.frames.desktop,
      tablet: tabletMap.get(node.id) ?? node.frames.tablet,
      mobile: mobileMap.get(node.id) ?? node.frames.mobile,
    },
  }));

  const maxTabletY = Math.max(1080, ...nextNodes.map((n) => n.frames.tablet.y + n.frames.tablet.height + 80));
  const maxMobileY = Math.max(900, mobileCursorY + 60);

  return {
    ...graph,
    artboardHeight: {
      desktop: graph.artboardHeight.desktop,
      tablet: maxTabletY,
      mobile: maxMobileY,
    },
    nodes: nextNodes,
  };
}

/**
 * Pure, deterministic, immutable reducer for all UI and AI Layout Composer operations.
 */
export function applyGraphOperation(
  graph: CreativeGraphDocument,
  operation: GraphOperation,
): CreativeGraphDocument {
  switch (operation.op) {
    case 'add_node': {
      const exists = graph.nodes.some((n) => n.id === operation.node.id);
      const id = exists
        ? `${operation.node.id}-${Math.random().toString(36).slice(2, 6)}`
        : operation.node.id;
      const nextNode: DesignNode = {
        ...operation.node,
        id,
        frames: {
          desktop: clampFrame(operation.node.frames.desktop, 1440),
          tablet: clampFrame(operation.node.frames.tablet, 768),
          mobile: clampFrame(operation.node.frames.mobile, 390),
        },
        effects: { ...DEFAULT_NODE_EFFECTS, ...(operation.node.effects ?? {}) },
      };
      return {
        ...graph,
        nodes: [...graph.nodes, nextNode],
      };
    }

    case 'update_node': {
      return {
        ...graph,
        nodes: graph.nodes.map((node) => {
          if (node.id !== operation.nodeId) return node;
          return {
            ...node,
            ...operation.patch,
            id: node.id,
            typography:
              operation.patch.typography !== undefined
                ? { ...(node.typography ?? {}), ...operation.patch.typography } as DesignNode['typography']
                : node.typography,
            effects:
              operation.patch.effects !== undefined
                ? { ...node.effects, ...operation.patch.effects }
                : node.effects,
            scene3d:
              operation.patch.scene3d !== undefined && node.scene3d
                ? {
                    ...node.scene3d,
                    ...operation.patch.scene3d,
                    material: {
                      ...node.scene3d.material,
                      ...(operation.patch.scene3d.material ?? {}),
                    },
                    interactive: node.scene3d.interactive || operation.patch.scene3d.interactive
                      ? {
                          doorsOpen: false,
                          hoodOpen: false,
                          headlightsOn: true,
                          explodedAmount: 0,
                          wheelFinish: 'anthracite',
                          interiorColor: '#27272a',
                          woodFinish: 'walnut',
                          ...(node.scene3d.interactive ?? {}),
                          ...(operation.patch.scene3d.interactive ?? {}),
                        }
                      : undefined,
                  }
                : operation.patch.scene3d ?? node.scene3d,
          };
        }),
      };
    }

    case 'move_resize_node': {
      const maxW = operation.viewport === 'desktop' ? 1440 : operation.viewport === 'tablet' ? 768 : 390;
      return {
        ...graph,
        nodes: graph.nodes.map((node) => {
          if (node.id !== operation.nodeId) return node;
          const current = node.frames[operation.viewport];
          const merged = clampFrame({ ...current, ...operation.frame }, maxW);
          return {
            ...node,
            frames: {
              ...node.frames,
              [operation.viewport]: merged,
            },
          };
        }),
      };
    }

    case 'delete_node': {
      if (graph.nodes.length <= 1) return graph;
      return {
        ...graph,
        nodes: graph.nodes.filter((n) => n.id !== operation.nodeId),
      };
    }

    case 'duplicate_node': {
      const found = graph.nodes.find((n) => n.id === operation.nodeId);
      if (!found) return graph;
      const clone: DesignNode = JSON.parse(JSON.stringify(found));
      clone.id = `node-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
      clone.name = `${found.name} (Kopie)`;
      clone.zIndex = Math.max(...graph.nodes.map((n) => n.zIndex), 1) + 1;
      clone.frames.desktop.x += 28;
      clone.frames.desktop.y += 28;
      clone.frames.tablet.x += 20;
      clone.frames.tablet.y += 20;
      clone.frames.mobile.y += 28;
      return {
        ...graph,
        nodes: [...graph.nodes, clone],
      };
    }

    case 'reorder_z': {
      const target = graph.nodes.find((n) => n.id === operation.nodeId);
      if (!target) return graph;
      const zValues = graph.nodes.map((n) => n.zIndex);
      const maxZ = Math.max(...zValues, 1);
      const minZ = Math.min(...zValues, 1);
      let nextZ = target.zIndex;
      if (operation.direction === 'front') nextZ = maxZ + 1;
      else if (operation.direction === 'back') nextZ = Math.max(0, minZ - 1);
      else if (operation.direction === 'forward') nextZ = target.zIndex + 2;
      else if (operation.direction === 'backward') nextZ = Math.max(0, target.zIndex - 2);

      return {
        ...graph,
        nodes: graph.nodes.map((n) => (n.id === operation.nodeId ? { ...n, zIndex: nextZ } : n)),
      };
    }

    case 'set_background':
      return {
        ...graph,
        background: operation.surface,
      };

    case 'set_palette':
      return {
        ...graph,
        palette: operation.palette,
      };

    case 'set_global_effects':
      return {
        ...graph,
        globalEffects: {
          ...graph.globalEffects,
          ...operation.patch,
        },
      };

    case 'set_creative_direction':
      return {
        ...graph,
        creativeDirection: {
          ...graph.creativeDirection,
          ...operation.patch,
        },
      };

    case 'set_artboard_height':
      return {
        ...graph,
        artboardHeight: {
          ...graph.artboardHeight,
          [operation.viewport]: Math.max(640, Math.min(4800, Math.round(operation.height))),
        },
      };

    case 'apply_style_fusion': {
      const styles = operation.styles.length > 0 ? operation.styles : ['editorial' as CreativeStyleId];
      const primary =
        CREATIVE_STYLE_DEFINITIONS.find((s) => s.id === styles[0]) ??
        CREATIVE_STYLE_DEFINITIONS[0];
      const secondary = styles[1]
        ? CREATIVE_STYLE_DEFINITIONS.find((s) => s.id === styles[1])
        : undefined;

      const mergedEffects: GlobalVisualEffectsConfig = {
        ...graph.globalEffects,
        ...primary.effectsPatch,
        ...(secondary?.effectsPatch ?? {}),
      };

      const nextNodes = graph.nodes.map((node) => {
        if ((node.type === 'text' || node.type === 'path-text') && node.typography) {
          const isHeadline = node.typography.fontSize >= 36;
          return {
            ...node,
            typography: {
              ...node.typography,
              fontFamily: isHeadline ? primary.displayFont : secondary?.bodyFont ?? primary.bodyFont,
              color:
                node.typography.fillMode === 'solid'
                  ? createColorValue(primary.textColor, node.typography.color.alpha, node.typography.color.space)
                  : node.typography.color,
            },
          };
        }
        if (node.type === 'button') {
          return {
            ...node,
            surface: createSolidSurface(primary.accentColor),
            effects: {
              ...node.effects,
              borderRadius: styles.includes('brutalism') || styles.includes('swiss-typography') ? 0 : node.effects.borderRadius,
            },
          };
        }
        return node;
      });

      return {
        ...graph,
        activeStyles: styles,
        background: JSON.parse(JSON.stringify(primary.background)),
        globalEffects: mergedEffects,
        nodes: nextNodes,
      };
    }

    case 'add_custom_font':
      return {
        ...graph,
        customFonts: [
          operation.font,
          ...graph.customFonts.filter((f) => f.family !== operation.font.family),
        ],
      };

    case 'optimize_responsive':
      return optimizeResponsiveFrames(graph);
  }
}

export function applyGraphOperations(
  graph: CreativeGraphDocument,
  operations: GraphOperation[],
): CreativeGraphDocument {
  return operations.reduce((acc, op) => applyGraphOperation(acc, op), graph);
}
