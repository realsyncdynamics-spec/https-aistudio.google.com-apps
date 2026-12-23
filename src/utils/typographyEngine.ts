import type React from 'react';
import type {
  CustomFontAsset,
  TextPathPreset,
  TypographyStyleConfig,
} from '../types/creativeGraph';
import { buildColorSurfaceCss, formatCssColor } from './colorEngine';

export interface FontCatalogItem {
  family: string;
  category: 'editorial-serif' | 'avantgarde-display' | 'condensed-impact' | 'swiss-grotesk' | 'technical-mono';
  label: string;
  weights: number[];
}

export const STUDIO_FONT_CATALOG: FontCatalogItem[] = [
  { family: 'Bodoni Moda', category: 'editorial-serif', label: 'Bodoni Moda (High-Fashion Serif)', weights: [400, 500, 600, 700, 900] },
  { family: 'Cormorant Garamond', category: 'editorial-serif', label: 'Cormorant Garamond (Luxury Atelier)', weights: [300, 500, 600, 700] },
  { family: 'Fraunces', category: 'editorial-serif', label: 'Fraunces (Organic Soft Serif)', weights: [300, 500, 700, 900] },
  { family: 'Playfair Display', category: 'editorial-serif', label: 'Playfair Display (Editorial Classic)', weights: [400, 600, 700, 900] },
  { family: 'Syne', category: 'avantgarde-display', label: 'Syne (Avantgarde Wide Display)', weights: [400, 600, 700, 800] },
  { family: 'Bricolage Grotesque', category: 'avantgarde-display', label: 'Bricolage Grotesque (Expressive Neo-Grotesk)', weights: [400, 600, 700, 800] },
  { family: 'Antonio', category: 'condensed-impact', label: 'Antonio (Condensed Automotive Monolith)', weights: [400, 600, 700] },
  { family: 'Archivo Black', category: 'condensed-impact', label: 'Archivo Black (Swiss Brutalist Heavy)', weights: [400] },
  { family: 'Outfit', category: 'swiss-grotesk', label: 'Outfit (Geometric Futurism)', weights: [300, 500, 700, 900] },
  { family: 'Plus Jakarta Sans', category: 'swiss-grotesk', label: 'Plus Jakarta Sans (Architectural Sans)', weights: [400, 500, 700, 800] },
  { family: 'DM Sans', category: 'swiss-grotesk', label: 'DM Sans (Clean Editorial Body)', weights: [400, 500, 700] },
  { family: 'JetBrains Mono', category: 'technical-mono', label: 'JetBrains Mono (Precision Spec Mono)', weights: [400, 500, 700] },
  { family: 'Space Mono', category: 'technical-mono', label: 'Space Mono (Swiss Brutalist Mono)', weights: [400, 700] },
];

const registeredFontIds = new Set<string>();

/**
 * Registers an uploaded custom font (.woff2 / .ttf / .otf) into document.fonts
 * using the standard browser FontFace API.
 */
export async function registerCustomFontFace(asset: CustomFontAsset): Promise<boolean> {
  if (typeof window === 'undefined' || typeof FontFace === 'undefined') return false;
  if (registeredFontIds.has(asset.id)) return true;
  try {
    const face = new FontFace(asset.family, `url(${asset.dataUrl})`);
    const loaded = await face.load();
    document.fonts.add(loaded);
    registeredFontIds.add(asset.id);
    return true;
  } catch {
    return false;
  }
}

/**
 * Generates layered CSS text-shadow strings for true 3D extruded typography.
 */
export function build3DTextExtrusionShadow(
  depth: number,
  angleDeg: number,
  color: string,
): string {
  const layers = Math.max(1, Math.min(18, Math.round(depth)));
  const rad = (angleDeg * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const parts: string[] = [];
  for (let i = 1; i <= layers; i++) {
    parts.push(`${(dx * i).toFixed(1)}px ${(dy * i).toFixed(1)}px 0 ${color}`);
  }
  parts.push(`${(dx * (layers + 4)).toFixed(1)}px ${(dy * (layers + 4)).toFixed(1)}px ${layers * 1.4}px rgba(0,0,0,0.42)`);
  return parts.join(', ');
}

/**
 * Generates SVG <path d="..."> geometry for curved/wave/circular path typography.
 */
export function buildTextPathGeometry(
  preset: TextPathPreset,
  width: number,
  height: number,
): string {
  const w = Math.max(120, width);
  const h = Math.max(80, height);
  switch (preset) {
    case 'arc-up':
      return `M ${w * 0.06},${h * 0.78} Q ${w * 0.5},${h * 0.08} ${w * 0.94},${h * 0.78}`;
    case 'arc-down':
      return `M ${w * 0.06},${h * 0.22} Q ${w * 0.5},${h * 0.92} ${w * 0.94},${h * 0.22}`;
    case 'wave':
      return `M ${w * 0.04},${h * 0.54} C ${w * 0.28},${h * 0.08} ${w * 0.52},${h * 0.96} ${w * 0.96},${h * 0.44}`;
    case 'circle': {
      const r = Math.min(w, h) * 0.38;
      const cx = w * 0.5;
      const cy = h * 0.5;
      return `M ${cx - r},${cy} A ${r},${r} 0 1,1 ${cx + r},${cy} A ${r},${r} 0 1,1 ${cx - r},${cy}`;
    }
    case 'none':
    default:
      return `M 0,${h * 0.5} L ${w},${h * 0.5}`;
  }
}

/**
 * Computes the complete React CSSProperties + kinetic animation class for a typography node.
 */
export function buildTypographyCss(
  typo: TypographyStyleConfig,
  scaleFactor = 1,
): { style: React.CSSProperties; className: string } {
  const scaledFontSize = Math.max(11, Math.round(typo.fontSize * scaleFactor));
  const textColor = formatCssColor(typo.color);

  const style: React.CSSProperties = {
    fontFamily: `'${typo.fontFamily}', system-ui, sans-serif`,
    fontSize: `${scaledFontSize}px`,
    fontWeight: typo.fontWeight,
    fontStyle: typo.fontStyle ?? 'normal',
    lineHeight: typo.lineHeight,
    letterSpacing: `${typo.letterSpacing}em`,
    wordSpacing: `${typo.wordSpacing}em`,
    textTransform: typo.textTransform ?? 'none',
    textAlign: typo.textAlign,
    writingMode: typo.writingMode,
    color: textColor,
  };

  const classes: string[] = [];

  if (typo.fillMode === 'gradient' && typo.gradientSurface) {
    const surface = buildColorSurfaceCss(typo.gradientSurface);
    style.backgroundImage = surface.background;
    style.WebkitBackgroundClip = 'text';
    style.backgroundClip = 'text';
    style.color = 'transparent';
    style.WebkitTextFillColor = 'transparent';
    if (typo.kineticAnimation === 'shimmer' || typo.gradientSurface.animated) {
      classes.push('sync-kinetic-shimmer');
    }
  } else if (typo.fillMode === 'image-mask' && typo.maskImageUrl) {
    style.backgroundImage = `url(${typo.maskImageUrl})`;
    style.backgroundSize = 'cover';
    style.backgroundPosition = 'center';
    style.WebkitBackgroundClip = 'text';
    style.backgroundClip = 'text';
    style.color = 'transparent';
    style.WebkitTextFillColor = 'transparent';
  } else if (typo.fillMode === 'outline' || typo.fillMode === 'transparent') {
    const strokeCol = typo.strokeColor ? formatCssColor(typo.strokeColor) : textColor;
    const strokeW = Math.max(1, typo.strokeWidth ?? 1.5);
    style.color = typo.fillMode === 'transparent' ? 'transparent' : textColor;
    style.WebkitTextFillColor =
      typo.fillMode === 'transparent' ? 'transparent' : textColor;
    style.WebkitTextStroke = `${strokeW}px ${strokeCol}`;
  }

  if (typo.extrude3D?.enabled) {
    style.textShadow = build3DTextExtrusionShadow(
      typo.extrude3D.depth,
      typo.extrude3D.angleDeg,
      typo.extrude3D.color,
    );
  }

  if (typo.kineticAnimation === 'float') classes.push('sync-kinetic-float');
  if (typo.kineticAnimation === 'tracking') classes.push('sync-kinetic-tracking');
  if (typo.kineticAnimation === 'shimmer' && typo.fillMode !== 'gradient') {
    classes.push('sync-kinetic-shimmer');
  }

  return { style, className: classes.join(' ') };
}
