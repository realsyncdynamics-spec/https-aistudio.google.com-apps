import type {
  ColorSpaceMode,
  ColorSurfaceConfig,
  ColorValue,
  GradientStop,
} from '../types/creativeGraph';

export interface RgbColor {
  r: number; // 0..255
  g: number; // 0..255
  b: number; // 0..255
}

export interface HslColor {
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
}

export interface HsvColor {
  h: number; // 0..360
  s: number; // 0..100
  v: number; // 0..100
}

export interface OklchColor {
  l: number; // 0..1
  c: number; // 0..0.4
  h: number; // 0..360
}

export interface DisplayP3Color {
  r: number; // 0..1
  g: number; // 0..1
  b: number; // 0..1
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function normalizeHex(hex: string): string {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`.toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `#${clean}`.toUpperCase();
  }
  return '#3B82F6';
}

export function hexToRgb(hex: string): RgbColor {
  const norm = normalizeHex(hex).slice(1);
  return {
    r: parseInt(norm.slice(0, 2), 16),
    g: parseInt(norm.slice(2, 4), 16),
    b: parseInt(norm.slice(4, 6), 16),
  };
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const toHex = (n: number) =>
    clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsl({ r, g, b }: RgbColor): HslColor {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));

  if (d !== 0) {
    switch (max) {
      case rn:
        h = ((gn - bn) / d) % 6;
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
    if (h < 0) h += 360;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToRgb({ h, s, l }: HslColor): RgbColor {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;

  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hn < 60) [rp, gp, bp] = [c, x, 0];
  else if (hn < 120) [rp, gp, bp] = [x, c, 0];
  else if (hn < 180) [rp, gp, bp] = [0, c, x];
  else if (hn < 240) [rp, gp, bp] = [0, x, c];
  else if (hn < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];

  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

export function rgbToHsv({ r, g, b }: RgbColor): HsvColor {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    v: Math.round(max * 100),
  };
}

export function hsvToRgb({ h, s, v }: HsvColor): RgbColor {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 100) / 100;
  const vn = clamp(v, 0, 100) / 100;
  const c = vn * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = vn - c;

  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hn < 60) [rp, gp, bp] = [c, x, 0];
  else if (hn < 120) [rp, gp, bp] = [x, c, 0];
  else if (hn < 180) [rp, gp, bp] = [0, c, x];
  else if (hn < 240) [rp, gp, bp] = [0, x, c];
  else if (hn < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];

  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  const clamped = clamp(c, 0, 1);
  return clamped <= 0.0031308
    ? 12.92 * clamped
    : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
}

/**
 * Exact Björn Ottosson sRGB -> OKLCH perceptual color-space conversion.
 */
export function rgbToOklch({ r, g, b }: RgbColor): OklchColor {
  const lr = srgbToLinear(clamp(r, 0, 255) / 255);
  const lg = srgbToLinear(clamp(g, 0, 255) / 255);
  const lb = srgbToLinear(clamp(b, 0, 255) / 255);

  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bVal = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;

  const C = Math.sqrt(a * a + bVal * bVal);
  let H = (Math.atan2(bVal, a) * 180) / Math.PI;
  if (H < 0) H += 360;

  return {
    l: Number(clamp(L, 0, 1).toFixed(3)),
    c: Number(clamp(C, 0, 0.4).toFixed(3)),
    h: Number((C < 0.0005 ? 0 : H).toFixed(1)),
  };
}

/**
 * Exact OKLCH -> sRGB conversion (gamut-clamped for canonical hex preview).
 */
export function oklchToRgb({ l: L, c: C, h: H }: OklchColor): RgbColor {
  const rad = (H * Math.PI) / 180;
  const a = C * Math.cos(rad);
  const bVal = C * Math.sin(rad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * bVal;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * bVal;
  const s_ = L - 0.0894841775 * a - 1.291485548 * bVal;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const lr = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const lb = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  return {
    r: Math.round(linearToSrgb(lr) * 255),
    g: Math.round(linearToSrgb(lg) * 255),
    b: Math.round(linearToSrgb(lb) * 255),
  };
}

/**
 * Converts sRGB to Display-P3 wide-gamut coordinates (CIE XYZ D65 bridge).
 */
export function rgbToDisplayP3({ r, g, b }: RgbColor): DisplayP3Color {
  const lr = srgbToLinear(clamp(r, 0, 255) / 255);
  const lg = srgbToLinear(clamp(g, 0, 255) / 255);
  const lb = srgbToLinear(clamp(b, 0, 255) / 255);

  const pr = 0.8224621 * lr + 0.177538 * lg + 0.0 * lb;
  const pg = 0.0331941 * lr + 0.9668058 * lg + 0.0 * lb;
  const pb = 0.0170827 * lr + 0.0723974 * lg + 0.9105199 * lb;

  return {
    r: Number(linearToSrgb(pr).toFixed(3)),
    g: Number(linearToSrgb(pg).toFixed(3)),
    b: Number(linearToSrgb(pb).toFixed(3)),
  };
}

export function supportsDisplayP3(): boolean {
  if (typeof window === 'undefined' || !window.CSS?.supports) return false;
  try {
    return window.CSS.supports('color', 'color(display-p3 1 0.5 0)');
  } catch {
    return false;
  }
}

export function createColorValue(
  hex: string,
  alpha = 1,
  space: ColorSpaceMode = 'hex',
): ColorValue {
  const norm = normalizeHex(hex);
  const rgb = hexToRgb(norm);
  return {
    hex: norm,
    alpha: clamp(Number(alpha), 0, 1),
    space,
    oklch: rgbToOklch(rgb),
    displayP3: rgbToDisplayP3(rgb),
  };
}

/**
 * Formats a ColorValue into valid modern CSS (supporting OKLCH, Display-P3, RGBA, HSL, HEX).
 */
export function formatCssColor(color: ColorValue): string {
  const alpha = clamp(Number(color.alpha ?? 1), 0, 1);
  const rgb = hexToRgb(color.hex);

  if (color.space === 'oklch') {
    const ok = color.oklch ?? rgbToOklch(rgb);
    return alpha < 0.999
      ? `oklch(${(ok.l * 100).toFixed(1)}% ${ok.c.toFixed(3)} ${ok.h.toFixed(1)} / ${alpha.toFixed(2)})`
      : `oklch(${(ok.l * 100).toFixed(1)}% ${ok.c.toFixed(3)} ${ok.h.toFixed(1)})`;
  }

  if (color.space === 'display-p3') {
    const p3 = color.displayP3 ?? rgbToDisplayP3(rgb);
    return alpha < 0.999
      ? `color(display-p3 ${p3.r.toFixed(3)} ${p3.g.toFixed(3)} ${p3.b.toFixed(3)} / ${alpha.toFixed(2)})`
      : `color(display-p3 ${p3.r.toFixed(3)} ${p3.g.toFixed(3)} ${p3.b.toFixed(3)})`;
  }

  if (color.space === 'hsl') {
    const hsl = rgbToHsl(rgb);
    return alpha < 0.999
      ? `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${alpha.toFixed(2)})`
      : `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
  }

  if (color.space === 'rgba' || color.space === 'rgb' || alpha < 0.999) {
    return alpha < 0.999
      ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha.toFixed(2)})`
      : `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
  }

  return normalizeHex(color.hex);
}

/**
 * Builds rich CSS `background` & animation metadata for every ColorSurfaceConfig:
 * solid, linear, radial, conic, multi-point mesh, organic liquid, iridescent/holographic, and shader-field.
 */
export function buildColorSurfaceCss(surface: ColorSurfaceConfig): {
  background: string;
  className: string;
} {
  const stops: GradientStop[] =
    surface.stops && surface.stops.length > 0
      ? surface.stops
      : [
          {
            id: 's0',
            color: createColorValue('#0B0C10'),
            position: 0,
            x: 20,
            y: 20,
          },
        ];

  const sorted = stops.slice().sort((a, b) => a.position - b.position);
  const stopList = sorted
    .map((s) => `${formatCssColor(s.color)} ${clamp(s.position, 0, 100)}%`)
    .join(', ');

  switch (surface.kind) {
    case 'solid':
      return {
        background: formatCssColor(sorted[0].color),
        className: '',
      };

    case 'linear':
      return {
        background: `linear-gradient(${Math.round(surface.angle || 135)}deg, ${stopList})`,
        className: surface.animated ? 'sync-animated-gradient' : '',
      };

    case 'radial':
      return {
        background: `radial-gradient(circle at 50% 45%, ${stopList})`,
        className: surface.animated ? 'sync-animated-gradient' : '',
      };

    case 'conic':
      return {
        background: `conic-gradient(from ${Math.round(surface.angle || 0)}deg at 50% 50%, ${stopList})`,
        className: surface.animated ? 'sync-animated-gradient' : '',
      };

    case 'mesh': {
      const baseColor = formatCssColor(sorted[0].color);
      const layers = sorted.map((s, idx) => {
        const cx = s.x ?? ((idx * 37 + 18) % 86);
        const cy = s.y ?? ((idx * 29 + 22) % 82);
        const rad = 54 + (idx % 3) * 14;
        return `radial-gradient(circle at ${cx}% ${cy}%, ${formatCssColor(s.color)} 0%, transparent ${rad}%)`;
      });
      return {
        background: `${layers.join(', ')}, ${baseColor}`,
        className: surface.animated ? 'sync-animated-gradient' : '',
      };
    }

    case 'liquid': {
      const baseColor = formatCssColor(sorted[0].color);
      const blobs = sorted.map((s, idx) => {
        const cx = s.x ?? (15 + ((idx * 31) % 72));
        const cy = s.y ?? (20 + ((idx * 41) % 65));
        return `radial-gradient(ellipse ${48 + (idx % 3) * 16}% ${36 + (idx % 2) * 18}% at ${cx}% ${cy}%, ${formatCssColor(s.color)} 0%, transparent 68%)`;
      });
      const flowWash = `linear-gradient(${Math.round(surface.angle || 125)}deg, ${stopList})`;
      return {
        background: `${blobs.join(', ')}, ${flowWash}, ${baseColor}`,
        className: surface.animated ? 'sync-animated-gradient' : '',
      };
    }

    case 'iridescent': {
      const holo = `linear-gradient(${Math.round(surface.angle || 118)}deg, ${stopList})`;
      const prism = `conic-gradient(from ${(surface.angle || 0) + 45}deg at 58% 42%, ${stopList})`;
      return {
        background: `${holo}, ${prism}`,
        className: surface.animated ? 'sync-iridescent-surface' : '',
      };
    }

    case 'shader-field': {
      const baseColor = formatCssColor(sorted[0].color);
      const bands = sorted.map((s, idx) => {
        const cx = s.x ?? (20 + idx * 24) % 90;
        const cy = s.y ?? (25 + idx * 28) % 85;
        return `radial-gradient(ellipse 64% 42% at ${cx}% ${cy}%, ${formatCssColor(s.color)} 0%, transparent 64%)`;
      });
      const diagonal = `repeating-linear-gradient(${Math.round(surface.angle || 135)}deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 14px)`;
      return {
        background: `${diagonal}, ${bands.join(', ')}, ${baseColor}`,
        className: surface.animated ? 'sync-animated-gradient' : '',
      };
    }
  }
}

export function createSolidSurface(hex: string, alpha = 1, space: ColorSpaceMode = 'hex'): ColorSurfaceConfig {
  return {
    kind: 'solid',
    angle: 135,
    animated: false,
    stops: [{ id: 'stop-0', color: createColorValue(hex, alpha, space), position: 0, x: 50, y: 50 }],
  };
}

/**
 * Generates perceptual OKLCH color harmonies (analogous, complementary, triadic, editorial-split).
 */
export function generateHarmonyPalette(
  seedHex: string,
  mode: 'analogous' | 'complementary' | 'triadic' | 'monochrome-editorial',
): ColorValue[] {
  const ok = rgbToOklch(hexToRgb(seedHex));
  const make = (l: number, c: number, h: number): ColorValue => {
    const wrappedH = ((h % 360) + 360) % 360;
    const rgb = oklchToRgb({ l: clamp(l, 0.08, 0.96), c: clamp(c, 0, 0.34), h: wrappedH });
    const hex = rgbToHex(rgb);
    return {
      hex,
      alpha: 1,
      space: 'oklch',
      oklch: { l: Number(clamp(l, 0.08, 0.96).toFixed(3)), c: Number(clamp(c, 0, 0.34).toFixed(3)), h: Number(wrappedH.toFixed(1)) },
      displayP3: rgbToDisplayP3(rgb),
    };
  };

  switch (mode) {
    case 'analogous':
      return [
        make(ok.l * 0.35, ok.c * 0.45, ok.h - 32),
        make(ok.l, ok.c, ok.h),
        make(Math.min(0.86, ok.l + 0.14), ok.c * 0.92, ok.h + 28),
        make(Math.min(0.92, ok.l + 0.24), ok.c * 0.7, ok.h + 56),
        make(0.95, 0.02, ok.h),
      ];
    case 'complementary':
      return [
        make(0.14, ok.c * 0.3, ok.h),
        make(ok.l, ok.c, ok.h),
        make(Math.min(0.82, ok.l + 0.1), Math.min(0.3, ok.c * 1.1), ok.h + 180),
        make(0.88, ok.c * 0.28, ok.h + 180),
        make(0.96, 0.015, ok.h),
      ];
    case 'triadic':
      return [
        make(0.13, ok.c * 0.35, ok.h),
        make(ok.l, ok.c, ok.h),
        make(Math.min(0.78, ok.l + 0.06), ok.c, ok.h + 120),
        make(Math.min(0.84, ok.l + 0.12), ok.c * 0.95, ok.h + 240),
        make(0.95, 0.02, ok.h + 120),
      ];
    case 'monochrome-editorial':
      return [
        make(0.12, ok.c * 0.2, ok.h),
        make(0.24, ok.c * 0.32, ok.h),
        make(ok.l, ok.c, ok.h),
        make(0.78, ok.c * 0.35, ok.h),
        make(0.95, ok.c * 0.08, ok.h),
      ];
  }
}
