import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { motion } from 'framer-motion';
import { ArrowUp, ArrowDown, Box, Copy, Trash2, Check, Lightbulb } from 'lucide-react';
import type {
  CameraPresetId,
  CarPaintFinish,
  GraphicsQuality,
  InteractiveProduct3D,
  Material3DConfig,
  MediaAsset,
  Model3DType,
  PageTheme,
  Scene3DConfig,
  SectionContent,
  SectionSchema,
  ViewportMode,
} from '../../types/schema';
import { resolveMotionTransition, resolveMotionVariants } from '../../utils/schemaUtils';
import { DEFAULT_RESPONSIVE_CONFIG, getSurfaceTokens } from '../../utils/designConcepts';
import {
  CAR_PAINT_SWATCHES,
  DEFAULT_INTERACTIVE_3D,
  isRealCarModel,
} from '../../utils/studioCore';
import { Scene3DViewport } from '../canvas3d/Scene3DViewport';

interface SectionRendererProps {
  section: SectionSchema;
  index: number;
  total: number;
  assets: MediaAsset[];
  theme: PageTheme;
  viewport: ViewportMode;
  isSelected: boolean;
  isEditMode: boolean;
  motionReplayKey: number;
  scrollProgress: number;
  graphicsQuality?: GraphicsQuality;
  reducedMotion?: boolean;
  onSelect: () => void;
  onSelect3D: () => void;
  onUpdateContent: (patch: Partial<SectionContent>) => void;
  onUpdateScene3D?: (patch: Partial<Scene3DConfig>) => void;
  onUpdateMaterial3D?: (patch: Partial<Material3DConfig>) => void;
  onUpdateInteractive3D?: (patch: Partial<InteractiveProduct3D>) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

const PADDING_MAP = {
  compact: 'py-10',
  normal: 'py-14 lg:py-16',
  spacious: 'py-16 lg:py-20',
};

const RADIUS_MAP = {
  sharp: 'rounded-none',
  medium: 'rounded-xl',
  soft: 'rounded-2xl',
};

const BUTTON_RADIUS_MAP = {
  sharp: 'rounded-sm',
  medium: 'rounded-lg',
  soft: 'rounded-xl',
};

const DENSITY_MAP = {
  narrow: 'max-w-5xl',
  standard: 'max-w-6xl',
  wide: 'max-w-7xl',
};

function InlineEditableText({
  as: Tag,
  value,
  isEditMode,
  fieldName,
  className = '',
  style,
  onSelect,
  onCommit,
}: {
  as: 'h1' | 'h2' | 'p';
  value: string;
  isEditMode: boolean;
  fieldName: string;
  className?: string;
  style?: CSSProperties;
  onSelect: () => void;
  onCommit: (nextValue: string) => void;
}) {
  const ref = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (document.activeElement !== el && el.textContent !== value) {
      el.textContent = value;
    }
  }, [value]);

  if (!isEditMode) {
    return (
      <Tag className={className} style={style}>
        {value}
      </Tag>
    );
  }

  return (
    <Tag
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      data-inline-field={fieldName}
      title="Klicken zum direkten Bearbeiten"
      style={style}
      onFocus={() => onSelect()}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && Tag !== 'p') {
          e.preventDefault();
          e.currentTarget.blur();
        }
        if (e.key === 'Escape') {
          e.currentTarget.textContent = value;
          e.currentTarget.blur();
        }
      }}
      onBlur={(e) => {
        const next = (e.currentTarget.textContent ?? '').trim();
        if (next !== value) {
          onCommit(next || value);
        }
      }}
      className={`${className} cursor-text rounded-sm outline-none transition-colors hover:outline hover:outline-1 hover:outline-dashed hover:outline-blue-400/60 focus:bg-blue-500/10 focus:outline focus:outline-2 focus:outline-blue-500`}
    >
      {value}
    </Tag>
  );
}

function SectionImage({
  asset,
  alt,
  className = '',
}: {
  asset?: MediaAsset;
  alt: string;
  className?: string;
}) {
  if (!asset) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-zinc-800/70 to-zinc-900/90 text-xs text-zinc-400 ${className}`}
      >
        Kein Bild zugewiesen
      </div>
    );
  }
  return (
    <img
      src={asset.src}
      alt={alt}
      referrerPolicy="no-referrer"
      className={`object-cover ${className}`}
    />
  );
}

function InlineCarConfiguratorBar({
  scene,
  borderColor,
  surfaceColor,
  textColor,
  mutedText,
  onUpdateScene3D,
  onUpdateMaterial3D,
  onUpdateInteractive3D,
}: {
  scene: Scene3DConfig;
  borderColor: string;
  surfaceColor: string;
  textColor: string;
  mutedText: string;
  onUpdateScene3D?: (patch: Partial<Scene3DConfig>) => void;
  onUpdateMaterial3D?: (patch: Partial<Material3DConfig>) => void;
  onUpdateInteractive3D?: (patch: Partial<InteractiveProduct3D>) => void;
}) {
  if (!isRealCarModel(scene.modelType)) return null;
  const interactive = { ...DEFAULT_INTERACTIVE_3D, ...(scene.interactive ?? {}) };

  const cameraQuick: { id: CameraPresetId; label: string }[] = [
    { id: 'hero', label: '3/4 Front' },
    { id: 'side', label: 'Profil' },
    { id: 'detail', label: 'Felge & Detail' },
    { id: 'low-angle', label: 'Heck / Tief' },
  ];

  const carModels: { id: Model3DType; label: string }[] = [
    { id: 'ferrari-458', label: 'Ferrari 458' },
    { id: 'gt-classic-rally', label: 'GT Classic' },
    { id: 'automotive-coupe', label: 'Studie' },
  ];

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{ borderColor, backgroundColor: surfaceColor, color: textColor }}
      className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs"
    >
      {/* Paint Swatches + Finish */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-medium" style={{ color: mutedText }}>
            Lack
          </span>
          {CAR_PAINT_SWATCHES.slice(0, 6).map((swatch) => (
            <button
              key={swatch.hex}
              type="button"
              title={swatch.label}
              aria-label={`Fahrzeugfarbe ${swatch.label}`}
              onClick={() =>
                onUpdateMaterial3D?.({
                  color: swatch.hex,
                  metalness: 0.86,
                  roughness: 0.2,
                  clearcoat: 1,
                })
              }
              style={{ backgroundColor: swatch.hex }}
              className={`h-5 w-5 rounded-full border transition-transform hover:scale-110 ${
                scene.material.color.toLowerCase() === swatch.hex.toLowerCase()
                  ? 'border-white ring-2 ring-blue-500/70'
                  : 'border-white/25'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-0.5 rounded-md border border-white/10 bg-black/25 p-0.5">
          {(
            [
              { id: 'metallic', label: 'Metallic' },
              { id: 'matte', label: 'Satin' },
            ] as { id: CarPaintFinish; label: string }[]
          ).map((fin) => (
            <button
              key={fin.id}
              type="button"
              onClick={() => onUpdateInteractive3D?.({ paintFinish: fin.id })}
              aria-pressed={(interactive.paintFinish ?? 'metallic') === fin.id}
              className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                (interactive.paintFinish ?? 'metallic') === fin.id
                  ? 'bg-white text-zinc-950'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              {fin.label}
            </button>
          ))}
        </div>
      </div>

      {/* Camera Presets + Vehicle Switch + Lights */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-0.5 rounded-md border border-white/10 bg-black/25 p-0.5">
          {cameraQuick.map((cam) => (
            <button
              key={cam.id}
              type="button"
              onClick={() => onUpdateScene3D?.({ cameraPreset: cam.id })}
              aria-pressed={(scene.cameraPreset ?? 'hero') === cam.id}
              className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                (scene.cameraPreset ?? 'hero') === cam.id
                  ? 'bg-white/20 text-white'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {cam.label}
            </button>
          ))}
        </div>

        <div className="hidden @xl:flex items-center gap-0.5 rounded-md border border-white/10 bg-black/25 p-0.5">
          {carModels.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() =>
                onUpdateScene3D?.({
                  modelType: m.id,
                  provenance: m.id === 'automotive-coupe' ? 'procedural-studio' : 'licensed-library',
                })
              }
              aria-pressed={scene.modelType === m.id}
              className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                scene.modelType === m.id
                  ? 'bg-blue-600 text-white'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            onUpdateInteractive3D?.({ headlightsOn: !interactive.headlightsOn })
          }
          aria-pressed={interactive.headlightsOn}
          title="Scheinwerfer umschalten"
          className={`flex h-6 items-center gap-1 rounded-md border px-2 text-[11px] font-medium whitespace-nowrap ${
            interactive.headlightsOn
              ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
              : 'border-white/15 text-zinc-400 hover:text-white'
          }`}
        >
          <Lightbulb className="h-3 w-3" />
          <span>Licht</span>
        </button>
      </div>
    </div>
  );
}

export function SectionRenderer({
  section,
  index,
  total,
  assets,
  theme,
  viewport,
  isSelected,
  isEditMode,
  motionReplayKey,
  scrollProgress,
  graphicsQuality = 'high',
  reducedMotion = false,
  onSelect,
  onSelect3D,
  onUpdateContent,
  onUpdateScene3D,
  onUpdateMaterial3D,
  onUpdateInteractive3D,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onDelete,
}: SectionRendererProps) {
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const assetById = (id?: string) => assets.find((a) => a.id === id);
  const variants = resolveMotionVariants(section.motion);
  const transition = resolveMotionTransition(section.motion);
  const padClass = PADDING_MAP[section.style.paddingY] ?? PADDING_MAP.normal;
  const radiusClass = RADIUS_MAP[theme.borderRadius] ?? 'rounded-xl';
  const btnRadiusClass = BUTTON_RADIUS_MAP[theme.borderRadius] ?? 'rounded-lg';
  const containerMaxW = DENSITY_MAP[theme.containerDensity ?? 'standard'] ?? 'max-w-6xl';

  const composition = theme.layoutComposition ?? 'split-balanced';
  const isCinematic = composition === 'cinematic-stage';
  const isEditorial = composition === 'editorial-asymmetric';
  const isAtelier = composition === 'craft-atelier';

  const responsive = (theme.responsive ?? DEFAULT_RESPONSIVE_CONFIG)[viewport];
  const headlineScale = responsive?.headlineScale ?? 1;
  const scene3dHeight = responsive?.scene3dHeight ?? 420;

  const tokens = getSurfaceTokens(
    section.style.backgroundColor,
    section.style.surfaceColor,
    section.style.textColor,
    section.style.accentColor,
    section.style.glassmorphism,
  );

  const screenAsset = assetById(section.scene3d?.screenAssetId);

  const parallaxOffset =
    section.motion.parallaxStrength > 0
      ? (scrollProgress - 0.5) * -28 * section.motion.parallaxStrength
      : 0;

  const displayFontStyle: CSSProperties = {
    fontFamily: `'${theme.fontDisplay}', Georgia, serif`,
    color: tokens.primaryText,
  };

  const heroHeadlineSize = `${(viewport === 'mobile' ? 2.0 : isEditorial ? 3.25 : 2.85) * headlineScale}rem`;
  const sectionHeadlineSize = `${(viewport === 'mobile' ? 1.6 : isEditorial ? 2.35 : 2.05) * headlineScale}rem`;

  const cardBaseStyle: CSSProperties = {
    backgroundColor: tokens.cardBg,
    borderColor: tokens.borderColor,
  };

  const headerAlignClass = isCinematic ? 'mx-auto text-center max-w-2xl' : 'max-w-2xl';

  return (
    <div
      data-testid={`canvas-section-${section.type}`}
      data-section-id={section.id}
      style={{
        backgroundColor: section.style.backgroundColor,
        color: tokens.primaryText,
        borderColor: tokens.dividerColor,
      }}
      className={`group relative border-b transition-shadow @container ${
        isEditMode && isSelected
          ? 'ring-2 ring-inset ring-blue-500/80'
          : isEditMode
            ? 'hover:ring-1 hover:ring-inset hover:ring-blue-400/35'
            : ''
      }`}
    >
      {/* Edit-Mode Selection Hitbox & Floating Toolbar */}
      {isEditMode && (
        <div className="pointer-events-none absolute inset-x-0 top-2.5 z-20 flex items-center justify-between px-4">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            aria-label={`Sektion auswählen: ${section.label}`}
            className={`pointer-events-auto flex items-center gap-2 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              isSelected
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-[#12141C] text-zinc-300 border border-white/10 opacity-85 group-hover:opacity-100 hover:text-white'
            }`}
          >
            <span>{section.label}</span>
          </button>

          {isSelected && (
            <div className="pointer-events-auto flex items-center gap-1 rounded-md border border-white/15 bg-[#11131A] p-1 shadow-lg">
              {section.scene3d && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect3D();
                  }}
                  aria-label="3D-Szene bearbeiten"
                  className="flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-blue-300 hover:bg-white/10 whitespace-nowrap"
                >
                  <Box className="h-3.5 w-3.5" />
                  <span>3D</span>
                </button>
              )}
              <button
                type="button"
                disabled={index === 0}
                onClick={(e) => {
                  e.stopPropagation();
                  onMoveUp();
                }}
                aria-label="Sektion nach oben"
                className="rounded p-1 text-zinc-300 hover:bg-white/10 disabled:opacity-35"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={index === total - 1}
                onClick={(e) => {
                  e.stopPropagation();
                  onMoveDown();
                }}
                aria-label="Sektion nach unten"
                className="rounded p-1 text-zinc-300 hover:bg-white/10 disabled:opacity-35"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDuplicate();
                }}
                aria-label="Sektion duplizieren"
                className="rounded p-1 text-zinc-300 hover:bg-white/10"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={total <= 1}
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
                aria-label="Sektion entfernen"
                className="rounded p-1 text-red-400 hover:bg-red-500/15 disabled:opacity-35"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Animated Section Body */}
      <motion.section
        key={`${section.id}-${motionReplayKey}-${section.motion.preset}`}
        initial="hidden"
        animate="visible"
        variants={variants}
        transition={transition}
        onClick={isEditMode ? onSelect : undefined}
        className={`mx-auto ${containerMaxW} px-6 ${
          section.type === 'hero3d' && isCinematic && section.scene3d && isRealCarModel(section.scene3d.modelType)
            ? isEditMode
              ? 'pt-12 pb-8'
              : 'py-6'
            : `${padClass} ${isEditMode ? 'pt-14' : ''}`
        }`}
      >
        {/* 1. HERO 3D — REAL-CAR ABOVE-THE-FOLD SHOWROOM OR 4 COMPOSITIONS */}
        {section.type === 'hero3d' &&
        isCinematic &&
        section.scene3d &&
        isRealCarModel(section.scene3d.modelType) ? (
          <div className="space-y-4">
            {/* Compact Editorial Automotive Header Row so the 3D car fills the first viewport */}
            <div
              className="flex flex-col gap-4 @3xl:flex-row @3xl:items-end @3xl:justify-between"
              style={{ transform: `translate3d(0, ${parallaxOffset}px, 0)` }}
            >
              <div className="max-w-3xl space-y-2">
                {section.content.kicker && (
                  <InlineEditableText
                    as="p"
                    fieldName="kicker"
                    value={section.content.kicker}
                    isEditMode={isEditMode}
                    onSelect={onSelect}
                    onCommit={(kicker) => onUpdateContent({ kicker })}
                    className="text-xs font-medium tracking-wide"
                    style={{ color: section.style.accentColor }}
                  />
                )}
                <InlineEditableText
                  as="h1"
                  fieldName="headline"
                  value={section.content.headline}
                  isEditMode={isEditMode}
                  onSelect={onSelect}
                  onCommit={(headline) => onUpdateContent({ headline })}
                  className="font-bold leading-[1.06] tracking-tight [text-wrap:balance]"
                  style={{
                    ...displayFontStyle,
                    fontSize: `${(viewport === 'mobile' ? 1.8 : 2.35) * headlineScale}rem`,
                  }}
                />
                <InlineEditableText
                  as="p"
                  fieldName="subheadline"
                  value={section.content.subheadline}
                  isEditMode={isEditMode}
                  onSelect={onSelect}
                  onCommit={(subheadline) => onUpdateContent({ subheadline })}
                  className="max-w-2xl text-xs leading-relaxed @3xl:text-sm"
                  style={{ color: tokens.mutedText }}
                />
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                {section.content.primaryCtaLabel && (
                  <a
                    href={section.content.primaryCtaHref || '#'}
                    onClick={(e) => isEditMode && e.preventDefault()}
                    style={{
                      backgroundColor: section.style.accentColor,
                      color: tokens.ctaText,
                    }}
                    className={`${btnRadiusClass} px-5 py-2.5 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap @3xl:text-sm`}
                  >
                    {section.content.primaryCtaLabel}
                  </a>
                )}
                {section.content.secondaryCtaLabel && (
                  <a
                    href={section.content.secondaryCtaHref || '#'}
                    onClick={(e) => isEditMode && e.preventDefault()}
                    style={{
                      borderColor: tokens.secondaryBtnBorder,
                      color: tokens.secondaryBtnText,
                      backgroundColor: tokens.secondaryBtnBg,
                    }}
                    className={`${btnRadiusClass} border px-5 py-2.5 text-xs font-medium transition-opacity hover:opacity-80 whitespace-nowrap @3xl:text-sm`}
                  >
                    {section.content.secondaryCtaLabel}
                  </a>
                )}
              </div>
            </div>

            {/* Full-Width Photorealistic 3D Car Stage — 100% visible above the fold */}
            <div className="w-full">
              <div
                onClick={(e) => {
                  if (isEditMode) {
                    e.stopPropagation();
                    onSelect3D();
                  }
                }}
                style={{
                  height: `${viewport === 'mobile' ? 360 : Math.min(500, Math.max(430, scene3dHeight - 20))}px`,
                  borderColor: tokens.borderColor,
                  backgroundColor: '#07090d',
                }}
                className={`w-full overflow-hidden border ${radiusClass}`}
              >
                <Scene3DViewport
                  config={section.scene3d}
                  screenImageUrl={screenAsset?.src}
                  scrollProgress={scrollProgress}
                  isPreviewMode={!isEditMode}
                  graphicsQuality={graphicsQuality}
                  reducedMotion={reducedMotion}
                />
              </div>
              <InlineCarConfiguratorBar
                scene={section.scene3d}
                borderColor={tokens.borderColor}
                surfaceColor={tokens.cardBg}
                textColor={tokens.primaryText}
                mutedText={tokens.mutedText}
                onUpdateScene3D={onUpdateScene3D}
                onUpdateMaterial3D={onUpdateMaterial3D}
                onUpdateInteractive3D={onUpdateInteractive3D}
              />
            </div>

            {section.content.highlights && section.content.highlights.length > 0 && (
              <div
                style={{ borderColor: tokens.dividerColor }}
                className="grid grid-cols-1 @sm:grid-cols-3 gap-4 border-t pt-4"
              >
                {section.content.highlights.map((h, i) => (
                  <div key={i} className="min-w-0">
                    <p
                      className="font-mono text-sm font-semibold tabular-nums break-words"
                      style={{ color: tokens.primaryText }}
                    >
                      {h.value}
                    </p>
                    <p
                      className="mt-0.5 text-[11px] break-words"
                      style={{ color: tokens.mutedText }}
                    >
                      {h.label}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : section.type === 'hero3d' && (
          <div
            className={
              isCinematic
                ? 'flex flex-col items-center gap-9 text-center'
                : 'grid grid-cols-1 items-center gap-8 @2xl:grid-cols-12'
            }
          >
            <div
              className={
                isCinematic
                  ? 'mx-auto max-w-3xl space-y-5'
                  : isEditorial
                    ? 'space-y-6 @2xl:col-span-7'
                    : isAtelier
                      ? 'space-y-6 @2xl:col-span-5'
                      : 'space-y-5 @2xl:col-span-6'
              }
              style={{ transform: `translate3d(0, ${parallaxOffset}px, 0)` }}
            >
              {section.content.kicker && (
                <InlineEditableText
                  as="p"
                  fieldName="kicker"
                  value={section.content.kicker}
                  isEditMode={isEditMode}
                  onSelect={onSelect}
                  onCommit={(kicker) => onUpdateContent({ kicker })}
                  className={`text-xs font-medium @3xl:text-sm ${
                    isAtelier ? 'italic' : ''
                  }`}
                  style={{
                    color: isAtelier ? section.style.accentColor : tokens.mutedText,
                    fontFamily: isAtelier ? `'${theme.fontDisplay}', serif` : undefined,
                  }}
                />
              )}
              <InlineEditableText
                as="h1"
                fieldName="headline"
                value={section.content.headline}
                isEditMode={isEditMode}
                onSelect={onSelect}
                onCommit={(headline) => onUpdateContent({ headline })}
                className={`font-bold leading-[1.08] tracking-tight [text-wrap:balance] ${
                  isEditorial ? 'font-semibold tracking-[-0.025em]' : ''
                }`}
                style={{
                  ...displayFontStyle,
                  fontSize: isCinematic
                    ? heroHeadlineSize
                    : `clamp(1.65rem, 4.1cqw, ${heroHeadlineSize})`,
                }}
              />
              <InlineEditableText
                as="p"
                fieldName="subheadline"
                value={section.content.subheadline}
                isEditMode={isEditMode}
                onSelect={onSelect}
                onCommit={(subheadline) => onUpdateContent({ subheadline })}
                className={`text-sm leading-relaxed @3xl:text-base ${
                  isCinematic ? 'mx-auto max-w-2xl' : 'max-w-xl'
                }`}
                style={{ color: tokens.mutedText }}
              />

              <div
                className={`flex flex-wrap items-center gap-2.5 pt-1 ${
                  isCinematic ? 'justify-center' : ''
                }`}
              >
                {section.content.primaryCtaLabel && (
                  <a
                    href={section.content.primaryCtaHref || '#'}
                    onClick={(e) => isEditMode && e.preventDefault()}
                    style={{
                      backgroundColor: section.style.accentColor,
                      color: tokens.ctaText,
                    }}
                    className={`${btnRadiusClass} px-5 py-2.5 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap @3xl:px-6 @3xl:text-sm`}
                  >
                    {section.content.primaryCtaLabel}
                  </a>
                )}
                {section.content.secondaryCtaLabel && (
                  <a
                    href={section.content.secondaryCtaHref || '#'}
                    onClick={(e) => isEditMode && e.preventDefault()}
                    style={{
                      borderColor: tokens.secondaryBtnBorder,
                      color: tokens.secondaryBtnText,
                      backgroundColor: tokens.secondaryBtnBg,
                    }}
                    className={`${btnRadiusClass} border px-5 py-2.5 text-xs font-medium transition-opacity hover:opacity-80 whitespace-nowrap @3xl:px-6 @3xl:text-sm`}
                  >
                    {section.content.secondaryCtaLabel}
                  </a>
                )}
              </div>

              {section.content.highlights && section.content.highlights.length > 0 && (
                <div
                  style={{ borderColor: tokens.dividerColor }}
                  className={`grid grid-cols-1 gap-3 @3xl:gap-4 border-t pt-5 ${
                    isCinematic
                      ? 'mx-auto max-w-xl text-center @sm:grid-cols-3'
                      : '@4xl:grid-cols-3'
                  }`}
                >
                  {section.content.highlights.map((h, i) => (
                    <div key={i} className="min-w-0">
                      <p
                        className="font-mono text-xs font-semibold tabular-nums break-words @3xl:text-sm"
                        style={{ color: tokens.primaryText }}
                      >
                        {h.value}
                      </p>
                      <p
                        className="mt-0.5 text-[11px] break-words"
                        style={{ color: tokens.mutedText }}
                      >
                        {h.label}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div
              className={
                isCinematic
                  ? 'w-full max-w-5xl'
                  : isEditorial
                    ? '@2xl:col-span-5'
                    : isAtelier
                      ? '@2xl:col-span-7'
                      : '@2xl:col-span-6'
              }
            >
              <div
                onClick={(e) => {
                  if (isEditMode) {
                    e.stopPropagation();
                    onSelect3D();
                  }
                }}
                style={{
                  height: `${isCinematic ? Math.min(580, scene3dHeight + 40) : scene3dHeight}px`,
                  borderColor: tokens.borderColor,
                  backgroundColor: tokens.stageBg,
                }}
                className={`w-full overflow-hidden border ${radiusClass}`}
              >
                {section.scene3d && (
                  <Scene3DViewport
                    config={section.scene3d}
                    screenImageUrl={screenAsset?.src}
                    scrollProgress={scrollProgress}
                    isPreviewMode={!isEditMode}
                    graphicsQuality={graphicsQuality}
                    reducedMotion={reducedMotion}
                    activeHotspotId={activeHotspotId}
                    onSelectHotspot={setActiveHotspotId}
                  />
                )}
              </div>
              {section.scene3d && (
                <InlineCarConfiguratorBar
                  scene={section.scene3d}
                  borderColor={tokens.borderColor}
                  surfaceColor={tokens.cardBg}
                  textColor={tokens.primaryText}
                  mutedText={tokens.mutedText}
                  onUpdateScene3D={onUpdateScene3D}
                  onUpdateMaterial3D={onUpdateMaterial3D}
                  onUpdateInteractive3D={onUpdateInteractive3D}
                />
              )}
            </div>
          </div>
        )}

        {/* 2. SCROLL-3D-SHOWCASE */}
        {section.type === 'showcase3d' && (
          <div className="grid grid-cols-1 items-center gap-8 @2xl:grid-cols-12">
            <div className="order-2 @2xl:order-1 @2xl:col-span-7">
              <div
                onClick={(e) => {
                  if (isEditMode) {
                    e.stopPropagation();
                    onSelect3D();
                  }
                }}
                style={{
                  height: `${scene3dHeight}px`,
                  borderColor: tokens.borderColor,
                  backgroundColor: tokens.stageBg,
                }}
                className={`w-full overflow-hidden border ${radiusClass}`}
              >
                {section.scene3d && (
                  <Scene3DViewport
                    config={section.scene3d}
                    screenImageUrl={screenAsset?.src}
                    scrollProgress={scrollProgress}
                    isPreviewMode={!isEditMode}
                    graphicsQuality={graphicsQuality}
                    reducedMotion={reducedMotion}
                    activeHotspotId={activeHotspotId}
                    onSelectHotspot={setActiveHotspotId}
                  />
                )}
              </div>
              {section.scene3d && (
                <InlineCarConfiguratorBar
                  scene={section.scene3d}
                  borderColor={tokens.borderColor}
                  surfaceColor={tokens.cardBg}
                  textColor={tokens.primaryText}
                  mutedText={tokens.mutedText}
                  onUpdateScene3D={onUpdateScene3D}
                  onUpdateMaterial3D={onUpdateMaterial3D}
                  onUpdateInteractive3D={onUpdateInteractive3D}
                />
              )}
            </div>

            <div className="order-1 space-y-5 @2xl:order-2 @2xl:col-span-5">
              {section.content.kicker && (
                <InlineEditableText
                  as="p"
                  fieldName="kicker"
                  value={section.content.kicker}
                  isEditMode={isEditMode}
                  onSelect={onSelect}
                  onCommit={(kicker) => onUpdateContent({ kicker })}
                  className="text-sm font-medium"
                  style={{ color: tokens.mutedText }}
                />
              )}
              <InlineEditableText
                as="h2"
                fieldName="headline"
                value={section.content.headline}
                isEditMode={isEditMode}
                onSelect={onSelect}
                onCommit={(headline) => onUpdateContent({ headline })}
                className="font-bold tracking-tight [text-wrap:balance]"
                style={{ ...displayFontStyle, fontSize: sectionHeadlineSize }}
              />
              <InlineEditableText
                as="p"
                fieldName="subheadline"
                value={section.content.subheadline}
                isEditMode={isEditMode}
                onSelect={onSelect}
                onCommit={(subheadline) => onUpdateContent({ subheadline })}
                className="text-base leading-relaxed"
                style={{ color: tokens.mutedText }}
              />

              {section.content.highlights && section.content.highlights.length > 0 && (
                <div
                  style={{ borderColor: tokens.dividerColor }}
                  className="space-y-3 border-t pt-5"
                >
                  {section.content.highlights.map((h, i) => (
                    <div key={i} className="flex items-baseline justify-between gap-4">
                      <span className="text-xs" style={{ color: tokens.mutedText }}>
                        {h.label}
                      </span>
                      <span
                        className="font-mono text-sm font-medium tabular-nums"
                        style={{ color: tokens.primaryText }}
                      >
                        {h.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {section.content.primaryCtaLabel && (
                <div className="pt-2">
                  <a
                    href={section.content.primaryCtaHref || '#'}
                    onClick={(e) => isEditMode && e.preventDefault()}
                    style={{
                      backgroundColor: section.style.accentColor,
                      color: tokens.ctaText,
                    }}
                    className={`inline-block ${btnRadiusClass} px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90`}
                  >
                    {section.content.primaryCtaLabel}
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. BENTO FEATURE GRID */}
        {section.type === 'bento' && (
          <div className="space-y-10">
            <div
              className={`space-y-3 ${headerAlignClass} ${
                isEditorial ? 'border-t pt-6' : ''
              }`}
              style={isEditorial ? { borderColor: tokens.borderColor } : undefined}
            >
              {section.content.kicker && (
                <InlineEditableText
                  as="p"
                  fieldName="kicker"
                  value={section.content.kicker}
                  isEditMode={isEditMode}
                  onSelect={onSelect}
                  onCommit={(kicker) => onUpdateContent({ kicker })}
                  className="text-sm font-medium"
                  style={{ color: isAtelier ? section.style.accentColor : tokens.mutedText }}
                />
              )}
              <InlineEditableText
                as="h2"
                fieldName="headline"
                value={section.content.headline}
                isEditMode={isEditMode}
                onSelect={onSelect}
                onCommit={(headline) => onUpdateContent({ headline })}
                className="font-bold tracking-tight [text-wrap:balance]"
                style={{ ...displayFontStyle, fontSize: sectionHeadlineSize }}
              />
              <InlineEditableText
                as="p"
                fieldName="subheadline"
                value={section.content.subheadline}
                isEditMode={isEditMode}
                onSelect={onSelect}
                onCommit={(subheadline) => onUpdateContent({ subheadline })}
                className="text-base leading-relaxed"
                style={{ color: tokens.mutedText }}
              />
            </div>

            <div
              className={`grid grid-cols-1 gap-5 ${
                isEditorial ? '@2xl:grid-cols-2' : '@2xl:grid-cols-3'
              }`}
            >
              {(section.content.bentoItems ?? []).map((item) => {
                const media = assetById(item.assetId);
                return (
                  <div
                    key={item.id}
                    style={cardBaseStyle}
                    className={`${radiusClass} border flex flex-col justify-between overflow-hidden ${
                      !isEditorial && item.span === 2 ? '@2xl:col-span-2' : ''
                    }`}
                  >
                    {media && (
                      <div
                        style={{ borderColor: tokens.borderColor }}
                        className="group h-56 w-full overflow-hidden border-b bg-black/40"
                      >
                        <SectionImage
                          asset={media}
                          alt={item.title}
                          className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <p className="text-xs" style={{ color: tokens.mutedText }}>
                          {item.kicker}
                        </p>
                        <h3
                          className="mt-1.5 text-lg font-semibold"
                          style={displayFontStyle}
                        >
                          {item.title}
                        </h3>
                        <p
                          className="mt-2 text-sm leading-relaxed"
                          style={{ color: tokens.mutedText }}
                        >
                          {item.description}
                        </p>
                      </div>
                      {item.metric && (
                        <p
                          className="mt-5 font-mono text-sm font-medium tabular-nums"
                          style={{ color: section.style.accentColor }}
                        >
                          {item.metric}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. TESTIMONIALS */}
        {section.type === 'testimonials' && (
          <div className="space-y-10">
            <div
              className={`space-y-3 ${headerAlignClass} ${
                isEditorial ? 'border-t pt-6' : ''
              }`}
              style={isEditorial ? { borderColor: tokens.borderColor } : undefined}
            >
              {section.content.kicker && (
                <InlineEditableText
                  as="p"
                  fieldName="kicker"
                  value={section.content.kicker}
                  isEditMode={isEditMode}
                  onSelect={onSelect}
                  onCommit={(kicker) => onUpdateContent({ kicker })}
                  className="text-sm font-medium"
                  style={{ color: isAtelier ? section.style.accentColor : tokens.mutedText }}
                />
              )}
              <InlineEditableText
                as="h2"
                fieldName="headline"
                value={section.content.headline}
                isEditMode={isEditMode}
                onSelect={onSelect}
                onCommit={(headline) => onUpdateContent({ headline })}
                className="font-bold tracking-tight [text-wrap:balance]"
                style={{ ...displayFontStyle, fontSize: sectionHeadlineSize }}
              />
              <InlineEditableText
                as="p"
                fieldName="subheadline"
                value={section.content.subheadline}
                isEditMode={isEditMode}
                onSelect={onSelect}
                onCommit={(subheadline) => onUpdateContent({ subheadline })}
                className="text-base"
                style={{ color: tokens.mutedText }}
              />
            </div>

            <div className="grid grid-cols-1 gap-6 @2xl:grid-cols-3">
              {(section.content.testimonials ?? []).map((item) => (
                <blockquote
                  key={item.id}
                  style={
                    isEditorial
                      ? { borderColor: tokens.borderColor }
                      : cardBaseStyle
                  }
                  className={
                    isEditorial
                      ? 'flex flex-col justify-between border-t pt-6'
                      : `${radiusClass} border flex flex-col justify-between p-6`
                  }
                >
                  <p
                    className={`leading-relaxed ${
                      isEditorial ? 'text-base italic' : 'text-sm'
                    }`}
                    style={{
                      color: tokens.primaryText,
                      fontFamily: isEditorial
                        ? `'${theme.fontDisplay}', Georgia, serif`
                        : undefined,
                    }}
                  >
                    „{item.quote}“
                  </p>
                  <footer
                    style={{ borderColor: tokens.dividerColor }}
                    className="mt-6 border-t pt-4"
                  >
                    <p
                      className="font-mono text-xs font-medium tabular-nums"
                      style={{ color: section.style.accentColor }}
                    >
                      {item.outcome}
                    </p>
                    <p
                      className="mt-2 text-sm font-semibold"
                      style={{ color: tokens.primaryText }}
                    >
                      {item.author}
                    </p>
                    <p className="text-xs" style={{ color: tokens.mutedText }}>
                      {item.role} · {item.company}
                    </p>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        )}

        {/* 5. PRICING */}
        {section.type === 'pricing' && (
          <div className="space-y-10">
            <div
              className={`space-y-3 ${headerAlignClass} ${
                isEditorial ? 'border-t pt-6' : ''
              }`}
              style={isEditorial ? { borderColor: tokens.borderColor } : undefined}
            >
              {section.content.kicker && (
                <InlineEditableText
                  as="p"
                  fieldName="kicker"
                  value={section.content.kicker}
                  isEditMode={isEditMode}
                  onSelect={onSelect}
                  onCommit={(kicker) => onUpdateContent({ kicker })}
                  className="text-sm font-medium"
                  style={{ color: isAtelier ? section.style.accentColor : tokens.mutedText }}
                />
              )}
              <InlineEditableText
                as="h2"
                fieldName="headline"
                value={section.content.headline}
                isEditMode={isEditMode}
                onSelect={onSelect}
                onCommit={(headline) => onUpdateContent({ headline })}
                className="font-bold tracking-tight [text-wrap:balance]"
                style={{ ...displayFontStyle, fontSize: sectionHeadlineSize }}
              />
              <InlineEditableText
                as="p"
                fieldName="subheadline"
                value={section.content.subheadline}
                isEditMode={isEditMode}
                onSelect={onSelect}
                onCommit={(subheadline) => onUpdateContent({ subheadline })}
                className="text-base"
                style={{ color: tokens.mutedText }}
              />
            </div>

            <div className="grid grid-cols-1 gap-6 @2xl:grid-cols-3">
              {(section.content.pricingTiers ?? []).map((tier) => (
                <div
                  key={tier.id}
                  style={{
                    ...cardBaseStyle,
                    borderColor: tier.highlighted
                      ? section.style.accentColor
                      : tokens.borderColor,
                  }}
                  className={`${radiusClass} border flex flex-col justify-between p-6`}
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-lg font-semibold" style={displayFontStyle}>
                        {tier.name}
                      </h3>
                      {tier.highlighted && (
                        <span
                          className="text-xs font-medium"
                          style={{ color: section.style.accentColor }}
                        >
                          Empfohlen
                        </span>
                      )}
                    </div>
                    <div className="mt-4 flex items-baseline gap-2">
                      <span
                        className="text-3xl font-bold tracking-tight tabular-nums"
                        style={{ color: tokens.primaryText }}
                      >
                        {tier.price}
                      </span>
                      <span className="text-xs" style={{ color: tokens.mutedText }}>
                        {tier.period}
                      </span>
                    </div>
                    <p className="mt-3 text-sm" style={{ color: tokens.mutedText }}>
                      {tier.description}
                    </p>
                    <ul
                      style={{ borderColor: tokens.dividerColor, color: tokens.primaryText }}
                      className="mt-6 space-y-2.5 border-t pt-5 text-sm"
                    >
                      {tier.features.map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0"
                            style={{ color: section.style.accentColor }}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => isEditMode && e.preventDefault()}
                    style={
                      tier.highlighted
                        ? {
                            backgroundColor: section.style.accentColor,
                            color: tokens.ctaText,
                          }
                        : {
                            backgroundColor: tokens.secondaryBtnBg,
                            color: tokens.secondaryBtnText,
                            borderColor: tokens.secondaryBtnBorder,
                          }
                    }
                    className={`mt-7 w-full ${btnRadiusClass} border border-transparent py-2.5 text-sm font-semibold transition-opacity hover:opacity-90`}
                  >
                    {tier.ctaLabel}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6. CTA & FOOTER */}
        {section.type === 'ctaFooter' && (
          <div className="space-y-12">
            <div
              style={{
                backgroundColor: section.style.surfaceColor,
                borderColor: tokens.borderColor,
              }}
              className={`${radiusClass} border p-8 @2xl:flex @2xl:items-center @2xl:justify-between @2xl:gap-10 @2xl:p-12`}
            >
              <div className="max-w-xl space-y-3">
                {section.content.kicker && (
                  <InlineEditableText
                    as="p"
                    fieldName="kicker"
                    value={section.content.kicker}
                    isEditMode={isEditMode}
                    onSelect={onSelect}
                    onCommit={(kicker) => onUpdateContent({ kicker })}
                    className="text-sm font-medium"
                    style={{ color: isAtelier ? section.style.accentColor : tokens.mutedText }}
                  />
                )}
                <InlineEditableText
                  as="h2"
                  fieldName="headline"
                  value={section.content.headline}
                  isEditMode={isEditMode}
                  onSelect={onSelect}
                  onCommit={(headline) => onUpdateContent({ headline })}
                  className="font-bold tracking-tight [text-wrap:balance]"
                  style={{ ...displayFontStyle, fontSize: sectionHeadlineSize }}
                />
                <InlineEditableText
                  as="p"
                  fieldName="subheadline"
                  value={section.content.subheadline}
                  isEditMode={isEditMode}
                  onSelect={onSelect}
                  onCommit={(subheadline) => onUpdateContent({ subheadline })}
                  className="text-sm leading-relaxed"
                  style={{ color: tokens.mutedText }}
                />
              </div>
              {section.content.primaryCtaLabel && (
                <div className="mt-6 shrink-0 @2xl:mt-0">
                  <a
                    href={section.content.primaryCtaHref || '#'}
                    onClick={(e) => isEditMode && e.preventDefault()}
                    style={{
                      backgroundColor: section.style.accentColor,
                      color: tokens.ctaText,
                    }}
                    className={`inline-block ${btnRadiusClass} px-6 py-3 text-sm font-semibold transition-opacity hover:opacity-90 whitespace-nowrap`}
                  >
                    {section.content.primaryCtaLabel}
                  </a>
                </div>
              )}
            </div>

            <footer
              style={{ borderColor: tokens.dividerColor, color: tokens.mutedText }}
              className="flex flex-col items-start justify-between gap-4 border-t pt-8 text-xs @2xl:flex-row @2xl:items-center"
            >
              <p>{section.content.copyright || '© 2026 Studio'}</p>
              <nav className="flex flex-wrap items-center gap-6">
                {(section.content.footerLinks ?? []).map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => isEditMode && e.preventDefault()}
                    className="transition-opacity hover:opacity-75 whitespace-nowrap"
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
            </footer>
          </div>
        )}
      </motion.section>
    </div>
  );
}
