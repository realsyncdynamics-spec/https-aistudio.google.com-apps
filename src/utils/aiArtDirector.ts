import type {
  ColorSurfaceConfig,
  CreativeDirectionBrief,
  CreativeGraphDocument,
  CreativeStyleId,
  DesignNode,
} from '../types/creativeGraph';
import type { CameraPresetId, EnvironmentPreset } from '../types/schema';
import { createColorValue, createSolidSurface, hexToRgb } from './colorEngine';
import { applyGraphOperation, optimizeResponsiveFrames } from './creativeGraphEngine';

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export type BrandToneNuance =
  | 'sportlich'
  | 'exklusiv'
  | 'elegant'
  | 'experimentell'
  | 'klassisch'
  | 'modern'
  | 'minimalistisch'
  | 'ausdrucksstark';

export const BRAND_TONE_NUANCES: { id: BrandToneNuance; label: string; hint: string }[] = [
  { id: 'sportlich', label: 'Sportlich', hint: 'Dynamische Kontraste, enge Typo, tiefe 3D-Perspektive' },
  { id: 'exklusiv', label: 'Exklusiv', hint: 'Ruhige Autorität, tiefes Obsidian/Champagner, viel Raum' },
  { id: 'elegant', label: 'Elegant', hint: 'Edle Serifen, sanfte Übergänge, Editorial-Harmonie' },
  { id: 'experimentell', label: 'Experimentell', hint: 'OKLCH/Display-P3 Liquid-Flächen, Pfad-Typo, starke Spannung' },
  { id: 'klassisch', label: 'Klassisch', hint: 'Zeitlose Proportionen, handwerkliche Klarheit, warme Töne' },
  { id: 'modern', label: 'Modern', hint: 'Klare Geometrie, präzise Hierarchie, zeitgemäße Farbwelt' },
  { id: 'minimalistisch', label: 'Minimalistisch', hint: 'Radikale Reduktion, maximale Produktpräsenz, klare Kanten' },
  { id: 'ausdrucksstark', label: 'Ausdrucksstark', hint: 'Monumentale Headlines, asymmetrische Bühne, hohe Dramatik' },
];

export interface ArtDirectorConceptBlueprint {
  id: string;
  title: string;
  tagline: string;
  rationale: string;
  toneNuance: BrandToneNuance;
  layoutArchetype:
    | 'monolith-hero'
    | 'editorial-asymmetric'
    | 'brutalist-grid'
    | 'atelier-warm'
    | 'liquid-avantgarde'
    | 'aerospace-depth';
  activeStyles: CreativeStyleId[];
  palette: {
    background: string;
    backgroundSecondary: string;
    surface: string;
    text: string;
    mutedText: string;
    accent: string;
  };
  surfaceKind: ColorSurfaceConfig['kind'];
  typography: {
    displayFont: string;
    bodyFont: string;
    backdropText: string;
    headline: string;
    subheadline: string;
    specsLine: string;
    ctaLabel: string;
    fillMode: 'solid' | 'gradient' | 'outline';
    extrude3D?: boolean;
  };
  staging3d: {
    cameraPreset: CameraPresetId;
    cameraZoom: number;
    envPreset: EnvironmentPreset;
    paintColor: string;
    paintFinish: 'metallic' | 'matte' | 'chrome';
    heroPlacement: 'center-dominant' | 'right-stage' | 'lower-plinth';
  };
  effects: {
    grainOpacity: number;
    vignette: number;
    filmLook: boolean;
    cursorEffect: 'none' | 'spotlight' | 'magnetic-ring' | 'chromatic-halo';
    particles: 'none' | 'dust' | 'sparks' | 'bokeh';
  };
  reduceClutter?: boolean;
}

export interface ArtDirectorConceptsResponse {
  briefAnalysis: string;
  creativeDirection: Partial<CreativeDirectionBrief>;
  concepts: ArtDirectorConceptBlueprint[];
  modelUsed: string;
  latencyMs: number;
}

export interface VisualCritiqueIssue {
  dimension:
    | 'Hierarchie'
    | '3D-Inszenierung'
    | 'Typografie'
    | 'Farbdramaturgie'
    | 'Komposition'
    | 'Weißraum'
    | 'Responsive';
  severity: 'hoch' | 'mittel' | 'niedrig';
  finding: string;
  recommendation: string;
}

export interface VisualCritiqueReport {
  overallScore: number;
  dimensions: {
    hierarchy: number;
    staging3d: number;
    typography: number;
    colorContrast: number;
    composition: number;
    whitespace: number;
  };
  summary: string;
  weaknesses: VisualCritiqueIssue[];
  appliedSource: 'gemini-multimodal' | 'deterministic-audit';
  modelUsed?: string;
  latencyMs?: number;
  suggestedPatch?: {
    cameraZoom?: number;
    cameraPreset?: CameraPresetId;
    headlineFontSize?: number;
    backdropFontSize?: number;
    reduceVerticalGap?: boolean;
    boostContrast?: boolean;
    simplifyDecorativeNodes?: boolean;
    styles?: CreativeStyleId[];
  };
}

export interface AiProviderDescriptor {
  id: 'gemini' | 'openai-compatible' | 'ollama-local' | 'mesh3d' | 'reconstruction';
  label: string;
  category: 'llm-multimodal' | 'llm-text' | '3d-pipeline';
  configured: boolean;
  envVar: string;
  defaultModel?: string;
  availableModels?: { id: string; label: string; tier: 'standard' | 'pro' | 'fast'; multimodal: boolean }[];
  capabilities: string[];
  note: string;
}

export const GEMINI_SELECTABLE_MODELS = [
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash Lite (Empfohlen · Ultra-Schnell & Multimodal)',
    tier: 'fast' as const,
    multimodal: true,
    estCostEur: 0.006,
  },
  {
    id: 'gemini-helium',
    label: 'Gemini Helium (Multimodal · Kreativ-Analyse)',
    tier: 'standard' as const,
    multimodal: true,
    estCostEur: 0.01,
  },
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen (Art Director · Tiefen-Komposition)',
    tier: 'standard' as const,
    multimodal: true,
    estCostEur: 0.015,
  },
] as const;

export type SelectableGeminiModelId = (typeof GEMINI_SELECTABLE_MODELS)[number]['id'];

/**
 * Deterministic architectural quality audit for any CreativeGraphDocument.
 * Evaluates hero 3D dominance, typographic scale contrast, vertical dead space,
 * color legibility, and mobile frame cleanliness.
 */
export function analyzeDesignGraphQuality(graph: CreativeGraphDocument): VisualCritiqueReport {
  const visibleNodes = graph.nodes.filter((n) => n.visible);
  const sceneNodes = visibleNodes.filter((n) => n.type === 'scene3d');
  const textNodes = visibleNodes.filter((n) => n.type === 'text' || n.type === 'path-text');

  const weaknesses: VisualCritiqueIssue[] = [];

  // 1. 3D Hero Staging Dominance
  let staging3d = 88;
  if (sceneNodes.length > 0) {
    const hero3d = sceneNodes.reduce((best, n) => {
      const area = n.frames.desktop.width * n.frames.desktop.height;
      const bestArea = best.frames.desktop.width * best.frames.desktop.height;
      return area > bestArea ? n : best;
    }, sceneNodes[0]);
    const widthRatio = hero3d.frames.desktop.width / 1440;
    const zoom = hero3d.scene3d?.cameraZoom ?? 1;
    if (widthRatio < 0.48 || zoom < 1.05) {
      staging3d = Math.max(48, Math.round(widthRatio * 100));
      weaknesses.push({
        dimension: '3D-Inszenierung',
        severity: 'hoch',
        finding: `3D-Hauptobjekt nutzt nur ${Math.round(widthRatio * 100)} % der Breite (Zoom ${zoom.toFixed(2)}×) und wirkt zu zurückhaltend.`,
        recommendation: '3D-Bühne verbreitern und Tele-Kamera-Zoom auf >= 1.24× anheben.',
      });
    } else if (widthRatio >= 0.5 && zoom >= 1.18) {
      staging3d = 95;
    }
  } else {
    staging3d = 75;
  }

  // 2. Typographic Hierarchy
  const fontSizes = textNodes.map((n) => n.typography?.fontSize ?? 16);
  const maxFont = fontSizes.length ? Math.max(...fontSizes) : 16;
  const minFont = fontSizes.length ? Math.min(...fontSizes) : 16;
  const scaleRatio = maxFont / Math.max(11, minFont);
  let typography = 92;
  let hierarchy = 92;
  if (scaleRatio < 3.2 || maxFont < 48) {
    typography = 68;
    hierarchy = 66;
    weaknesses.push({
      dimension: 'Typografie',
      severity: 'mittel',
      finding: `Geringe typografische Spannung (Max ${maxFont}px, Skalenfaktor ${scaleRatio.toFixed(1)}×).`,
      recommendation: 'Hero-Display-Headline deutlicher vom Fließtext absetzen (>= 64px).',
    });
  }

  // 3. Whitespace & Dead-Space Detection (check vertical gaps between consecutive desktop bands)
  const sortedByY = visibleNodes
    .slice()
    .sort((a, b) => a.frames.desktop.y - b.frames.desktop.y);
  let maxGap = 0;
  let runningMaxBottom = 0;
  for (const node of sortedByY) {
    const f = node.frames.desktop;
    if (runningMaxBottom > 0 && f.y > runningMaxBottom) {
      maxGap = Math.max(maxGap, f.y - runningMaxBottom);
    }
    runningMaxBottom = Math.max(runningMaxBottom, f.y + f.height);
  }
  const trailingSpace = Math.max(0, graph.artboardHeight.desktop - runningMaxBottom);
  let whitespace = 92;
  let composition = 91;
  if (maxGap > 180 || trailingSpace > 240) {
    whitespace = 66;
    composition = 72;
    weaknesses.push({
      dimension: 'Weißraum',
      severity: 'mittel',
      finding: `Große ungenutzte vertikale Lücke erkannt (max. Abstand ${Math.round(maxGap)}px, Restfläche ${Math.round(trailingSpace)}px).`,
      recommendation: 'Vertikalen Seitenrhythmus straffen und Elemente dichter auf die Hero-Achse binden.',
    });
  }

  // 4. Color Contrast between Canvas Background and Primary Text
  const bgStop = graph.background.stops[0]?.color?.hex ?? '#090A0E';
  const bgLum = relativeLuminance(bgStop);
  let colorContrast = 93;
  const solidTexts = textNodes.filter(
    (n) => n.typography?.fillMode === 'solid' && (n.typography.color.alpha ?? 1) > 0.7,
  );
  if (solidTexts.length > 0) {
    let lowContrastCount = 0;
    for (const tn of solidTexts) {
      const txtLum = relativeLuminance(tn.typography!.color.hex);
      const ratio = (Math.max(bgLum, txtLum) + 0.05) / (Math.min(bgLum, txtLum) + 0.05);
      if (ratio < 3.6) lowContrastCount += 1;
    }
    if (lowContrastCount > Math.ceil(solidTexts.length * 0.35)) {
      colorContrast = 68;
      weaknesses.push({
        dimension: 'Farbdramaturgie',
        severity: 'hoch',
        finding: `${lowContrastCount} Textebenen weisen zu geringen Kontrast zum Canvas-Hintergrund auf.`,
        recommendation: 'Textfarbe auf klaren Hell-/Dunkel-Kontrast (>= 4.5:1) anheben.',
      });
    }
  }

  // 5. Mobile Frame Overflow Check
  const mobileOverflowNodes = visibleNodes.filter(
    (n) => n.frames.mobile.x + n.frames.mobile.width > 392,
  );
  if (mobileOverflowNodes.length > 0) {
    composition = Math.min(composition, 74);
    weaknesses.push({
      dimension: 'Responsive',
      severity: 'mittel',
      finding: `${mobileOverflowNodes.length} Ebenen überschreiten die 390px-Mobilbreite.`,
      recommendation: 'Automatisches Responsive-Layout für 390px neu berechnen.',
    });
  }

  const overallScore = Math.round(
    hierarchy * 0.2 +
      staging3d * 0.24 +
      typography * 0.16 +
      colorContrast * 0.14 +
      composition * 0.14 +
      whitespace * 0.12,
  );

  return {
    overallScore,
    dimensions: {
      hierarchy,
      staging3d,
      typography,
      colorContrast,
      composition,
      whitespace,
    },
    summary:
      weaknesses.length === 0
        ? 'Hohe Kampagnenqualität: Starke 3D-Hero-Präsenz, klare typografische Hierarchie und ausgewogener Seitenrhythmus.'
        : `${weaknesses.length} gezielte Optimierungspotenziale identifiziert — mit 1 Klick verbesserbar.`,
    weaknesses,
    appliedSource: 'deterministic-audit',
    suggestedPatch: {
      cameraZoom: staging3d < 85 ? 1.28 : undefined,
      reduceVerticalGap: whitespace < 80,
      boostContrast: colorContrast < 80,
    },
  };
}

/**
 * Applies a Gemini-generated Art Director Concept Blueprint onto an existing
 * CreativeGraphDocument, transforming layout archetype, typography, color world,
 * 3D staging, effects, and responsive mobile frames holistically.
 */
export function applyArtDirectorConceptToGraph(
  baseGraph: CreativeGraphDocument,
  concept: ArtDirectorConceptBlueprint,
): CreativeGraphDocument {
  const isLightBg = relativeLuminance(concept.palette.background) > 0.45;
  const safeText = concept.palette.text || (isLightBg ? '#111214' : '#F8FAFC');
  const safeMuted = concept.palette.mutedText || (isLightBg ? '#3F3F46' : '#CBD5E1');
  const safeAccent = concept.palette.accent || '#B91C1C';

  // Build rich multi-stop background surface according to concept.surfaceKind
  const background: ColorSurfaceConfig =
    concept.surfaceKind === 'solid'
      ? createSolidSurface(concept.palette.background)
      : {
          kind: concept.surfaceKind,
          angle: concept.layoutArchetype === 'liquid-avantgarde' ? 128 : 168,
          animated:
            concept.surfaceKind === 'liquid' ||
            concept.surfaceKind === 'iridescent' ||
            concept.surfaceKind === 'shader-field',
          stops: [
            {
              id: `ad-bg-1-${concept.id}`,
              color: createColorValue(concept.palette.backgroundSecondary || concept.palette.surface),
              position: 0,
              x: 42,
              y: 28,
            },
            {
              id: `ad-bg-2-${concept.id}`,
              color: createColorValue(concept.palette.background),
              position: 68,
              x: 50,
              y: 54,
            },
            {
              id: `ad-bg-3-${concept.id}`,
              color: createColorValue(
                concept.surfaceKind === 'mesh' || concept.surfaceKind === 'liquid'
                  ? safeAccent
                  : concept.palette.background,
                concept.surfaceKind === 'mesh' || concept.surfaceKind === 'liquid' ? 0.42 : 1,
                concept.surfaceKind === 'mesh' || concept.surfaceKind === 'liquid' ? 'oklch' : 'hex',
              ),
              position: 100,
              x: 82,
              y: 78,
            },
          ],
        };

  // Identify primary semantic nodes in the existing graph to reposition & restyle with agency precision
  const nodes: DesignNode[] = baseGraph.nodes.map((node) => ({
    ...node,
    frames: {
      desktop: { ...node.frames.desktop },
      tablet: { ...node.frames.tablet },
      mobile: { ...node.frames.mobile },
    },
    typography: node.typography
      ? {
          ...node.typography,
          color: { ...node.typography.color },
        }
      : undefined,
    scene3d: node.scene3d
      ? {
          ...node.scene3d,
          material: { ...node.scene3d.material },
          interactive: node.scene3d.interactive ? { ...node.scene3d.interactive } : undefined,
        }
      : undefined,
    effects: { ...node.effects },
  }));

  const textNodes = nodes.filter((n) => n.type === 'text');
  const sceneNode = nodes.find((n) => n.type === 'scene3d');
  const primaryButton = nodes.find(
    (n) => n.type === 'button' && (n.interaction?.type === 'scroll-to' || n.name.toLowerCase().includes('cta') || n.name.toLowerCase().includes('termin')),
  ) ?? nodes.find((n) => n.type === 'button');

  // Backdrop display text (largest fontSize or zIndex < 15)
  const backdropTextNode = textNodes
    .slice()
    .sort((a, b) => (b.typography?.fontSize ?? 0) - (a.typography?.fontSize ?? 0))[0];

  // Foreground hero statement (second largest fontSize, excluding brand header at y < 60)
  const foregroundHeadlineNode = textNodes
    .filter((n) => n.id !== backdropTextNode?.id && n.frames.desktop.y > 70)
    .sort((a, b) => (b.typography?.fontSize ?? 0) - (a.typography?.fontSize ?? 0))[0];

  // Specs or subtitle node
  const specsNode = textNodes.find(
    (n) =>
      n.id !== backdropTextNode?.id &&
      n.id !== foregroundHeadlineNode?.id &&
      n.frames.desktop.y > 70 &&
      n.frames.desktop.y < 900,
  );

  // Apply 3D staging & archetype geometry
  if (sceneNode?.scene3d) {
    sceneNode.scene3d.cameraPreset = concept.staging3d.cameraPreset;
    sceneNode.scene3d.cameraZoom = Math.max(1.18, Math.min(1.5, concept.staging3d.cameraZoom || 1.26));
    sceneNode.scene3d.envPreset = concept.staging3d.envPreset;
    sceneNode.scene3d.material.color = concept.staging3d.paintColor || safeAccent;
    if (sceneNode.scene3d.interactive) {
      sceneNode.scene3d.interactive.paintFinish = concept.staging3d.paintFinish;
    }

    if (concept.staging3d.heroPlacement === 'center-dominant') {
      sceneNode.frames.desktop = { x: 20, y: 102, width: 1400, height: 590, rotation: 0 };
      sceneNode.zIndex = 18;
    } else if (concept.staging3d.heroPlacement === 'right-stage') {
      sceneNode.frames.desktop = { x: 560, y: 90, width: 840, height: 610, rotation: 0 };
      sceneNode.zIndex = 22;
    } else {
      sceneNode.frames.desktop = { x: 80, y: 820, width: 780, height: 560, rotation: 0 };
      sceneNode.zIndex = 20;
    }
  }

  // Apply cohesive typography, color, and archetype placement across text nodes
  for (const node of nodes) {
    if (node.type === 'text' && node.typography) {
      const isDisplay = (node.typography.fontSize ?? 16) >= 34 || node.id === backdropTextNode?.id || node.id === foregroundHeadlineNode?.id;
      node.typography.fontFamily = isDisplay
        ? concept.typography.displayFont
        : concept.typography.bodyFont;

      if (node.id === backdropTextNode?.id && concept.typography.backdropText) {
        node.text = concept.typography.backdropText;
        node.typography.fillMode = concept.typography.fillMode;
        if (concept.typography.fillMode === 'outline') {
          node.typography.color = createColorValue(safeText, 0.1, 'rgba');
          node.typography.strokeColor = createColorValue(safeText, 0.28, 'rgba');
          node.typography.strokeWidth = 1.8;
        } else if (concept.typography.fillMode === 'gradient') {
          node.typography.gradientSurface = {
            kind: 'linear',
            angle: 112,
            animated: concept.toneNuance === 'experimentell',
            stops: [
              { id: 'adg1', color: createColorValue(safeText), position: 0 },
              { id: 'adg2', color: createColorValue(safeAccent), position: 100 },
            ],
          };
        } else {
          node.typography.color = createColorValue(safeText);
        }
        if (concept.typography.extrude3D) {
          node.typography.extrude3D = {
            enabled: true,
            depth: 7,
            angleDeg: 135,
            color: safeAccent,
          };
        }
      } else if (node.id === foregroundHeadlineNode?.id && concept.typography.headline) {
        node.text = concept.typography.headline;
        node.typography.color = createColorValue(safeText);
        node.typography.fillMode = 'solid';
      } else if (node.id === specsNode?.id && concept.typography.specsLine) {
        node.text = concept.typography.specsLine;
        node.typography.color = createColorValue(safeMuted);
      } else {
        const isSmallMeta = (node.typography.fontSize ?? 16) <= 15;
        node.typography.color = createColorValue(isSmallMeta ? safeMuted : safeText);
      }
    }

    if (node.type === 'path-text' && node.typography) {
      node.typography.fontFamily = concept.typography.displayFont;
      node.typography.color = createColorValue(safeAccent);
    }

    if (node.type === 'button' && node.typography) {
      if (node.id === primaryButton?.id) {
        if (concept.typography.ctaLabel) node.text = concept.typography.ctaLabel;
        node.surface = createSolidSurface(safeAccent);
        const accentLum = relativeLuminance(safeAccent);
        node.typography.color = createColorValue(accentLum > 0.45 ? '#0B0C10' : '#FFFFFF');
      }
      if (concept.layoutArchetype === 'brutalist-grid' || concept.toneNuance === 'minimalistisch') {
        node.effects.borderRadius = 0;
      }
    }

    if (node.type === 'shape' && node.id.includes('floor-pool')) {
      node.surface = {
        kind: 'radial',
        angle: 180,
        animated: false,
        stops: [
          { id: 'adfp1', color: createColorValue(safeAccent, 0.22, 'rgba'), position: 0, x: 50, y: 50 },
          { id: 'adfp2', color: createColorValue(concept.palette.background, 0, 'rgba'), position: 100, x: 50, y: 50 },
        ],
      };
    }
  }

  // Optional intentional reduction: hide purely decorative non-hero shapes when minimalist/editorial reduction is requested
  const finalNodes = concept.reduceClutter
    ? nodes.map((n) =>
        n.type === 'shape' && !n.id.includes('divider') && !n.id.includes('rule') && !n.id.includes('floor-pool')
          ? { ...n, visible: false }
          : n,
      )
    : nodes;

  let nextGraph: CreativeGraphDocument = {
    ...baseGraph,
    activeStyles: concept.activeStyles.length > 0 ? concept.activeStyles : baseGraph.activeStyles,
    background,
    palette: [
      createColorValue(concept.palette.background),
      createColorValue(safeAccent),
      createColorValue(safeText),
      createColorValue(concept.palette.surface),
      createColorValue(safeMuted),
    ],
    globalEffects: {
      ...baseGraph.globalEffects,
      grainOpacity: concept.effects.grainOpacity,
      vignette: concept.effects.vignette,
      filmLook: concept.effects.filmLook,
      cursorEffect: concept.effects.cursorEffect,
      particles: concept.effects.particles,
    },
    nodes: finalNodes,
  };

  if (concept.activeStyles.length > 0) {
    nextGraph = applyGraphOperation(nextGraph, {
      op: 'apply_style_fusion',
      styles: concept.activeStyles,
    });
  }

  return optimizeResponsiveFrames(nextGraph);
}

/**
 * Applies structured Visual Critique refinements to tighten spacing, boost 3D framing,
 * improve contrast, and recalculate clean mobile frames.
 */
export function applyVisualCritiqueRefinements(
  graph: CreativeGraphDocument,
  patch: NonNullable<VisualCritiqueReport['suggestedPatch']>,
): CreativeGraphDocument {
  let next: CreativeGraphDocument = {
    ...graph,
    nodes: graph.nodes.map((node) => {
      const cloned: DesignNode = {
        ...node,
        frames: {
          desktop: { ...node.frames.desktop },
          tablet: { ...node.frames.tablet },
          mobile: { ...node.frames.mobile },
        },
        typography: node.typography
          ? { ...node.typography, color: { ...node.typography.color } }
          : undefined,
        scene3d: node.scene3d
          ? {
              ...node.scene3d,
              material: { ...node.scene3d.material },
            }
          : undefined,
        effects: { ...node.effects },
      };

      if (cloned.type === 'scene3d' && cloned.scene3d) {
        if (typeof patch.cameraZoom === 'number') {
          cloned.scene3d.cameraZoom = Math.max(1.15, Math.min(1.55, patch.cameraZoom));
        }
        if (patch.cameraPreset) {
          cloned.scene3d.cameraPreset = patch.cameraPreset;
        }
        // Ensure hero 3D frame commands generous agency presence (>= 840px on desktop)
        if (cloned.frames.desktop.width < 840) {
          cloned.frames.desktop.width = Math.min(
            1360,
            Math.max(840, Math.round(cloned.frames.desktop.width * 1.35)),
          );
          if (cloned.frames.desktop.x + cloned.frames.desktop.width > 1420) {
            cloned.frames.desktop.x = Math.max(20, Math.round((1440 - cloned.frames.desktop.width) / 2));
          }
        }
      }

      if (cloned.type === 'text' && cloned.typography) {
        if (
          typeof patch.backdropFontSize === 'number' &&
          cloned.typography.fontSize >= 120
        ) {
          cloned.typography.fontSize = Math.max(160, Math.min(320, patch.backdropFontSize));
        } else if (
          typeof patch.headlineFontSize === 'number' &&
          cloned.typography.fontSize >= 36 &&
          cloned.typography.fontSize < 120
        ) {
          cloned.typography.fontSize = Math.max(44, Math.min(96, patch.headlineFontSize));
        }

        if (patch.boostContrast && cloned.typography.fillMode === 'solid') {
          const bgLum = relativeLuminance(graph.background.stops[0]?.color?.hex ?? '#090A0E');
          const txtLum = relativeLuminance(cloned.typography.color.hex);
          const ratio = (Math.max(bgLum, txtLum) + 0.05) / (Math.min(bgLum, txtLum) + 0.05);
          if (ratio < 4.5) {
            cloned.typography.color = createColorValue(bgLum > 0.45 ? '#111214' : '#F8FAFC');
          }
        }
      }

      if (patch.simplifyDecorativeNodes && cloned.type === 'shape' && !cloned.id.includes('floor-pool')) {
        cloned.effects.opacity = Math.min(cloned.effects.opacity, 0.45);
      }

      return cloned;
    }),
  };

  if (patch.reduceVerticalGap) {
    // Trim trailing dead canvas height cleanly
    const maxBottom = Math.max(
      ...next.nodes
        .filter((n) => n.visible)
        .map((n) => n.frames.desktop.y + n.frames.desktop.height),
      920,
    );
    next = {
      ...next,
      artboardHeight: {
        ...next.artboardHeight,
        desktop: Math.max(960, Math.round(maxBottom + 88)),
      },
    };
  }

  if (patch.styles && patch.styles.length > 0) {
    next = applyGraphOperation(next, { op: 'apply_style_fusion', styles: patch.styles });
  }

  return optimizeResponsiveFrames(next);
}
