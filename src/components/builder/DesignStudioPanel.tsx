import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Play,
  BookmarkPlus,
  Trash2,
  Loader2,
  AlertTriangle,
  Monitor,
  Tablet,
  Smartphone,
} from 'lucide-react';
import { useBuilderStore } from '../../store/useBuilderStore';
import {
  ART_DIRECTION_MATERIALS,
  DEFAULT_RESPONSIVE_CONFIG,
  DESIGN_CONCEPTS,
  MOTION_PROFILES,
  type MaterialPresetId,
} from '../../utils/designConcepts';
import { SHOWROOM_ENVIRONMENTS } from '../../utils/studioCore';
import type {
  BodyFontFamily,
  ContainerDensity,
  DisplayFontFamily,
  EnvironmentPreset,
  LayoutComposition,
  MotionProfileId,
  ShowroomEnvironment,
} from '../../types/schema';

const COMPOSITIONS: { id: LayoutComposition; label: string; hint: string }[] = [
  { id: 'split-balanced', label: 'Balanced Split', hint: '6/6 Architektur-Raster' },
  { id: 'cinematic-stage', label: 'Cinematic Stage', hint: 'Große zentrierte 3D-Bühne' },
  { id: 'editorial-asymmetric', label: 'Editorial Raster', hint: '7/5 Serif & Linien-Grid' },
  { id: 'craft-atelier', label: 'Craft Atelier', hint: 'Ruhige Manufaktur-Proportion' },
];

const AI_QUICK_PROMPTS = [
  'Heller White-Premium-Look mit Studio-Licht',
  'Editorial-Design mit Serif-Schrift & scharfen Kanten',
  'Warmes Manufaktur-Design in Bronze & Sunset-Licht',
];

export function DesignStudioPanel() {
  const page = useBuilderStore((s) => s.page);
  const viewport = useBuilderStore((s) => s.viewport);
  const setViewport = useBuilderStore((s) => s.setViewport);
  const designVariants = useBuilderStore((s) => s.designVariants);
  const applyDesignConcept = useBuilderStore((s) => s.applyDesignConcept);
  const applyGlobalDesignPatch = useBuilderStore((s) => s.applyGlobalDesignPatch);
  const saveDesignVariant = useBuilderStore((s) => s.saveDesignVariant);
  const loadDesignVariant = useBuilderStore((s) => s.loadDesignVariant);
  const deleteDesignVariant = useBuilderStore((s) => s.deleteDesignVariant);
  const triggerMotionReplay = useBuilderStore((s) => s.triggerMotionReplay);

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/generate-page/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.configured === 'boolean') {
          setApiConfigured(data.configured);
        }
      })
      .catch(() => {
        // Ignore transient status fetch failure
      });
    return () => {
      active = false;
    };
  }, []);

  const activeConceptId = page.theme.designConcept;
  const activeComposition = page.theme.layoutComposition ?? 'split-balanced';
  const activeDensity = page.theme.containerDensity ?? 'standard';
  const activeMotionProfile = page.theme.motionProfile ?? 'crisp';
  const responsiveCfg = page.theme.responsive ?? DEFAULT_RESPONSIVE_CONFIG;
  const activeBp = responsiveCfg[viewport];
  const first3d = page.sections.find((s) => s.scene3d)?.scene3d;
  const firstStyle = page.sections[0]?.style;

  const handleResponsiveChange = (patch: Partial<typeof activeBp>) => {
    applyGlobalDesignPatch({
      responsive: {
        ...responsiveCfg,
        [viewport]: { ...activeBp, ...patch },
      },
    });
  };

  const handleAiRestyle = async (e: React.FormEvent) => {
    e.preventDefault();
    const instruction = aiPrompt.trim();
    if (!instruction) {
      setAiError('Bitte beschreibe die gewünschte Design-Änderung.');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/restyle-design', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruction,
          currentTheme: page.theme,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Design-Anpassung fehlgeschlagen.');
      }
      if (data.patch?.designConcept) {
        applyDesignConcept(data.patch.designConcept);
      }
      applyGlobalDesignPatch(data.patch, 'KI-Design-Anpassung angewendet');
      setAiPrompt('');
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Verbindungsfehler beim KI-Design-Assistenten.',
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. DESIGN CONCEPT (4 KREATIVE RICHTUNGEN) */}
      <section className="space-y-2.5">
        <div>
          <h2 className="text-xs font-semibold text-zinc-200">Design Concept</h2>
          <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-400">
            Steuert Komposition, Typografie, Farbwelt, 3D-Licht &amp; Motion der gesamten Seite.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2">
          {DESIGN_CONCEPTS.map((concept) => {
            const isActive = activeConceptId === concept.id;
            return (
              <button
                key={concept.id}
                type="button"
                onClick={() => applyDesignConcept(concept.id)}
                aria-pressed={isActive}
                className={`flex flex-col gap-2 rounded-lg border p-2.5 text-left transition-colors ${
                  isActive
                    ? 'border-blue-500 bg-blue-500/12'
                    : 'border-white/[0.08] bg-[#151720] hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-white/15 text-xs font-semibold"
                      style={{
                        backgroundColor: concept.backgroundColor,
                        color: concept.textColor,
                        fontFamily: `'${concept.fontDisplay}', serif`,
                      }}
                    >
                      Aa
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-zinc-100">
                        {concept.name}
                      </p>
                      <p className="truncate text-[10px] text-zinc-400">
                        {concept.materialLabel} · {concept.lightingLabel} · {concept.motionLabel}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                    {concept.palettePreview.map((hex, i) => (
                      <span
                        key={i}
                        className="h-3 w-3 rounded-full border border-white/20"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-[11px] leading-snug text-zinc-400">{concept.subtitle}</p>
                <p className="font-mono text-[10px] text-zinc-500">
                  Showroom:{' '}
                  {SHOWROOM_ENVIRONMENTS.find((s) => s.id === concept.showroom)?.name ??
                    concept.showroom}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. DESIGNVARIANTEN VERGLEICHEN */}
      <section className="space-y-2 border-t border-white/[0.08] pt-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-zinc-200">
            Designvarianten ({designVariants.length})
          </h2>
          <button
            type="button"
            onClick={() => saveDesignVariant()}
            className="flex items-center gap-1 rounded border border-white/15 bg-[#171924] px-2 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:border-blue-500/60 hover:text-white whitespace-nowrap"
          >
            <BookmarkPlus className="h-3 w-3" />
            <span>Sichern</span>
          </button>
        </div>

        {designVariants.length === 0 ? (
          <p className="text-[11px] text-zinc-500">
            Sichere den aktuellen Stand, um verschiedene Designrichtungen direkt A/B zu vergleichen.
          </p>
        ) : (
          <div className="space-y-1.5">
            {designVariants.map((variant) => (
              <div
                key={variant.id}
                className="flex items-center justify-between gap-1.5 rounded-md border border-white/[0.08] bg-[#151720] px-2 py-1.5"
              >
                <button
                  type="button"
                  onClick={() => loadDesignVariant(variant.id)}
                  className="flex-1 truncate text-left text-[11px] font-medium text-zinc-200 hover:text-white"
                >
                  {variant.label}
                </button>
                <button
                  type="button"
                  onClick={() => deleteDesignVariant(variant.id)}
                  aria-label={`Variante löschen: ${variant.label}`}
                  className="rounded p-1 text-zinc-500 hover:bg-red-500/15 hover:text-red-400"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. GLOBAL STYLES */}
      <section className="space-y-2.5 border-t border-white/[0.08] pt-4">
        <h2 className="text-xs font-semibold text-zinc-200">Global Styles</h2>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-[11px] text-zinc-400">Hintergrund</span>
            <div className="flex items-center gap-1.5 rounded border border-white/10 bg-[#161822] px-2 py-1">
              <input
                type="color"
                aria-label="Globaler Hintergrund"
                value={page.theme.backgroundColor}
                onChange={(e) =>
                  applyGlobalDesignPatch({ backgroundColor: e.target.value })
                }
                className="h-4 w-5 cursor-pointer rounded bg-transparent"
              />
              <span className="font-mono text-[10px] text-zinc-300">
                {page.theme.backgroundColor}
              </span>
            </div>
          </label>

          <label className="space-y-1">
            <span className="text-[11px] text-zinc-400">Akzentfarbe</span>
            <div className="flex items-center gap-1.5 rounded border border-white/10 bg-[#161822] px-2 py-1">
              <input
                type="color"
                aria-label="Globale Akzentfarbe"
                value={page.theme.accentColor}
                onChange={(e) => applyGlobalDesignPatch({ accentColor: e.target.value })}
                className="h-4 w-5 cursor-pointer rounded bg-transparent"
              />
              <span className="font-mono text-[10px] text-zinc-300">
                {page.theme.accentColor}
              </span>
            </div>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-[11px] text-zinc-400">Display-Schrift</span>
            <select
              aria-label="Globale Display-Schrift"
              value={page.theme.fontDisplay}
              onChange={(e) =>
                applyGlobalDesignPatch({
                  fontDisplay: e.target.value as DisplayFontFamily,
                })
              }
              className="w-full rounded border border-white/10 bg-[#161822] px-2 py-1.5 text-[11px] text-zinc-100 outline-none focus:border-blue-500"
            >
              <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
              <option value="Outfit">Outfit</option>
              <option value="Playfair Display">Playfair Display</option>
              <option value="Fraunces">Fraunces</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[11px] text-zinc-400">Fließtext</span>
            <select
              aria-label="Globale Fließtext-Schrift"
              value={page.theme.fontBody}
              onChange={(e) =>
                applyGlobalDesignPatch({ fontBody: e.target.value as BodyFontFamily })
              }
              className="w-full rounded border border-white/10 bg-[#161822] px-2 py-1.5 text-[11px] text-zinc-100 outline-none focus:border-blue-500"
            >
              <option value="DM Sans">DM Sans</option>
              <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-[11px] text-zinc-400">Ecken-Radius</span>
            <select
              aria-label="Globaler Ecken-Radius"
              value={page.theme.borderRadius}
              onChange={(e) =>
                applyGlobalDesignPatch({
                  borderRadius: e.target.value as 'sharp' | 'medium' | 'soft',
                })
              }
              className="w-full rounded border border-white/10 bg-[#161822] px-2 py-1.5 text-[11px] text-zinc-100 outline-none focus:border-blue-500"
            >
              <option value="sharp">Kantig</option>
              <option value="medium">Mittel</option>
              <option value="soft">Weich</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[11px] text-zinc-400">Abstand-Rhythmus</span>
            <select
              aria-label="Globaler Abstand-Rhythmus"
              value={firstStyle?.paddingY ?? 'normal'}
              onChange={(e) =>
                applyGlobalDesignPatch({
                  paddingY: e.target.value as 'compact' | 'normal' | 'spacious',
                })
              }
              className="w-full rounded border border-white/10 bg-[#161822] px-2 py-1.5 text-[11px] text-zinc-100 outline-none focus:border-blue-500"
            >
              <option value="compact">Kompakt</option>
              <option value="normal">Normal</option>
              <option value="spacious">Großzügig</option>
            </select>
          </label>
        </div>
      </section>

      {/* 4. LAYOUT STUDIO */}
      <section className="space-y-2.5 border-t border-white/[0.08] pt-4">
        <h2 className="text-xs font-semibold text-zinc-200">Layout Studio</h2>
        <div className="grid grid-cols-2 gap-1.5">
          {COMPOSITIONS.map((comp) => (
            <button
              key={comp.id}
              type="button"
              onClick={() =>
                applyGlobalDesignPatch(
                  { layoutComposition: comp.id },
                  `Layout „${comp.label}“ aktiv`,
                )
              }
              aria-pressed={activeComposition === comp.id}
              className={`rounded-md border px-2 py-1.5 text-left transition-colors ${
                activeComposition === comp.id
                  ? 'border-blue-500 bg-blue-500/15 text-white'
                  : 'border-white/[0.08] bg-[#151720] text-zinc-300 hover:border-white/20'
              }`}
            >
              <p className="text-[11px] font-medium truncate">{comp.label}</p>
              <p className="text-[10px] text-zinc-400 truncate">{comp.hint}</p>
            </button>
          ))}
        </div>

        <div className="space-y-1">
          <span className="text-[11px] text-zinc-400">Container-Raster</span>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { id: 'narrow', label: 'Schmal' },
                { id: 'standard', label: 'Standard' },
                { id: 'wide', label: 'Weit' },
              ] as { id: ContainerDensity; label: string }[]
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => applyGlobalDesignPatch({ containerDensity: d.id })}
                aria-pressed={activeDensity === d.id}
                className={`rounded py-1.5 text-[11px] font-medium transition-colors ${
                  activeDensity === d.id
                    ? 'bg-blue-600 text-white'
                    : 'border border-white/10 bg-[#161822] text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. ART DIRECTION (GLOBALE 3D-MATERIALIEN & LICHT) */}
      <section className="space-y-2.5 border-t border-white/[0.08] pt-4">
        <h2 className="text-xs font-semibold text-zinc-200">Art Direction (3D &amp; Licht)</h2>

        <div className="space-y-1">
          <span className="text-[11px] text-zinc-400">Globales 3D-Material</span>
          <div className="grid grid-cols-5 gap-1">
            {(Object.keys(ART_DIRECTION_MATERIALS) as MaterialPresetId[]).map((matId) => (
              <button
                key={matId}
                type="button"
                onClick={() =>
                  applyGlobalDesignPatch(
                    { materialPreset: matId },
                    `Globales Material „${ART_DIRECTION_MATERIALS[matId].label}“ angewendet`,
                  )
                }
                className="rounded border border-white/10 bg-[#161822] py-1.5 text-[10px] font-medium text-zinc-300 transition-colors hover:border-blue-500/60 hover:text-white"
              >
                {ART_DIRECTION_MATERIALS[matId].label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <span className="text-[11px] text-zinc-400">Globale Beleuchtung</span>
          <div className="grid grid-cols-4 gap-1">
            {(['studio', 'city', 'sunset', 'night'] as EnvironmentPreset[]).map((env) => (
              <button
                key={env}
                type="button"
                onClick={() =>
                  applyGlobalDesignPatch(
                    { envPreset: env },
                    `Lichtstimmung „${env}“ global angewendet`,
                  )
                }
                aria-pressed={first3d?.envPreset === env}
                className={`rounded py-1.5 text-[11px] font-medium capitalize transition-colors ${
                  first3d?.envPreset === env
                    ? 'bg-blue-600 text-white'
                    : 'border border-white/10 bg-[#161822] text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {env}
              </button>
            ))}
          </div>
        </div>

        <label className="block space-y-1">
          <span className="text-[11px] text-zinc-400">Globaler 3D-Showroom</span>
          <select
            aria-label="Globaler 3D-Showroom"
            value={first3d?.showroom ?? 'automotive-pavilion'}
            onChange={(e) => {
              const showroom = e.target.value as ShowroomEnvironment;
              const srName =
                SHOWROOM_ENVIRONMENTS.find((s) => s.id === showroom)?.name ?? showroom;
              applyGlobalDesignPatch(
                { showroom },
                `Showroom „${srName}“ global angewendet`,
              );
            }}
            className="w-full rounded border border-white/10 bg-[#161822] px-2 py-1.5 text-[11px] text-zinc-100 outline-none focus:border-blue-500"
          >
            {SHOWROOM_ENVIRONMENTS.map((sr) => (
              <option key={sr.id} value={sr.id}>
                {sr.name}
              </option>
            ))}
          </select>
        </label>
      </section>

      {/* 6. ANIMATION STUDIO */}
      <section className="space-y-2.5 border-t border-white/[0.08] pt-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-zinc-200">Animation Studio</h2>
          <button
            type="button"
            onClick={triggerMotionReplay}
            className="flex items-center gap-1 rounded border border-white/15 bg-[#171924] px-2 py-1 text-[11px] font-medium text-zinc-200 hover:border-blue-500/60 hover:text-white whitespace-nowrap"
          >
            <Play className="h-3 w-3" />
            <span>Alle abspielen</span>
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {(Object.keys(MOTION_PROFILES) as MotionProfileId[]).map((pid) => (
            <button
              key={pid}
              type="button"
              onClick={() =>
                applyGlobalDesignPatch(
                  { motionProfile: pid },
                  `Motion-Profil „${MOTION_PROFILES[pid].label}“ aktiv`,
                )
              }
              aria-pressed={activeMotionProfile === pid}
              className={`rounded-md border px-2 py-1.5 text-left transition-colors ${
                activeMotionProfile === pid
                  ? 'border-blue-500 bg-blue-500/15 text-white'
                  : 'border-white/[0.08] bg-[#151720] text-zinc-300 hover:border-white/20'
              }`}
            >
              <p className="text-[11px] font-medium">{MOTION_PROFILES[pid].label}</p>
              <p className="text-[10px] text-zinc-400 truncate">{MOTION_PROFILES[pid].hint}</p>
            </button>
          ))}
        </div>
      </section>

      {/* 7. RESPONSIVE DESIGN (PRO BREAKPOINT) */}
      <section className="space-y-2.5 border-t border-white/[0.08] pt-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-zinc-200">Responsive Design</h2>
          <div className="flex items-center gap-0.5 rounded border border-white/10 bg-[#151720] p-0.5">
            {(
              [
                { id: 'desktop', icon: Monitor, label: 'Desktop Breakpoint' },
                { id: 'tablet', icon: Tablet, label: 'Tablet Breakpoint' },
                { id: 'mobile', icon: Smartphone, label: 'Mobil Breakpoint' },
              ] as const
            ).map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setViewport(id)}
                aria-label={label}
                aria-pressed={viewport === id}
                className={`rounded p-1 transition-colors ${
                  viewport === id ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon className="h-3 w-3" />
              </button>
            ))}
          </div>
        </div>

        <label className="block space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-zinc-400">Headline-Skalierung ({viewport})</span>
            <span className="font-mono text-zinc-300 tabular-nums">
              {Math.round(activeBp.headlineScale * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.8}
            max={1.25}
            step={0.02}
            value={activeBp.headlineScale}
            onChange={(e) =>
              handleResponsiveChange({ headlineScale: Number(e.target.value) })
            }
            className="w-full accent-blue-500"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-zinc-400">3D-Bühnenhöhe ({viewport})</span>
            <span className="font-mono text-zinc-300 tabular-nums">
              {activeBp.scene3dHeight} px
            </span>
          </div>
          <input
            type="range"
            min={260}
            max={540}
            step={10}
            value={activeBp.scene3dHeight}
            onChange={(e) =>
              handleResponsiveChange({ scene3dHeight: Number(e.target.value) })
            }
            className="w-full accent-blue-500"
          />
        </label>
      </section>

      {/* 8. KI-DESIGN-ASSISTENT */}
      <section className="space-y-2 border-t border-white/[0.08] pt-4">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-blue-400" />
          <h2 className="text-xs font-semibold text-zinc-200">KI-Design-Assistent</h2>
        </div>

        {apiConfigured === false && (
          <div className="flex items-start gap-2 rounded-md border border-amber-500/35 bg-amber-500/10 p-2 text-[11px] text-amber-100">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>
              Kein <code className="font-mono">GEMINI_API_KEY</code> hinterlegt. Nutze oben die 4
              Design Concepts oder hinterlege den Key in den App-Secrets.
            </span>
          </div>
        )}

        <div className="flex flex-wrap gap-1">
          {AI_QUICK_PROMPTS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                setAiPrompt(chip);
                setAiError(null);
              }}
              className="rounded border border-white/10 bg-[#151720] px-2 py-1 text-left text-[10px] text-zinc-400 hover:border-blue-500/50 hover:text-zinc-200"
            >
              {chip}
            </button>
          ))}
        </div>

        <form onSubmit={handleAiRestyle} className="space-y-2">
          <textarea
            rows={2}
            aria-label="KI-Design-Anweisung"
            placeholder="z. B. Mache das gesamte Design heller mit Serif-Schrift & Studio-Licht..."
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            className="w-full resize-none rounded-md border border-white/12 bg-[#161822] px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-blue-500"
          />
          {aiError && (
            <p role="alert" className="text-[11px] text-red-400">
              {aiError}
            </p>
          )}
          <button
            type="submit"
            disabled={aiLoading}
            className="flex w-full items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
          >
            {aiLoading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Passe Design an...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                <span>Gesamtdesign per KI anpassen</span>
              </>
            )}
          </button>
        </form>
      </section>
    </div>
  );
}
