import {
  Type,
  Sparkles,
  Box,
  Play,
  SlidersHorizontal,
  Plus,
  Trash2,
} from 'lucide-react';
import { useBuilderStore } from '../../store/useBuilderStore';
import type {
  EnvironmentPreset,
  Material3DConfig,
  Model3DType,
  MotionEasing,
  MotionPreset,
  ShowroomEnvironment,
} from '../../types/schema';
import { SHOWROOM_ENVIRONMENTS } from '../../utils/studioCore';
import { FreeformInspector } from '../freeform/FreeformInspector';

const PBR_MATERIAL_PRESETS: {
  id: string;
  label: string;
  patch: Partial<Material3DConfig>;
}[] = [
  {
    id: 'clearcoat-rosso',
    label: 'Klarlack Rot',
    patch: {
      color: '#B91C1C',
      roughness: 0.16,
      metalness: 0.84,
      transmission: 0,
      ior: 1.52,
      clearcoat: 1.0,
      emissive: '#000000',
      emissiveIntensity: 0,
    },
  },
  {
    id: 'satin-carbon',
    label: 'Carbon Matt',
    patch: {
      color: '#181A20',
      roughness: 0.44,
      metalness: 0.38,
      transmission: 0,
      ior: 1.5,
      clearcoat: 0.2,
      emissive: '#000000',
      emissiveIntensity: 0,
    },
  },
  {
    id: 'titanium',
    label: 'Titan',
    patch: {
      color: '#94A3B8',
      roughness: 0.24,
      metalness: 0.92,
      transmission: 0,
      ior: 1.5,
      clearcoat: 0.35,
      emissive: '#0F172A',
      emissiveIntensity: 0.04,
    },
  },
  {
    id: 'bronze',
    label: 'Bronze',
    patch: {
      color: '#B08D57',
      roughness: 0.22,
      metalness: 0.9,
      transmission: 0,
      ior: 1.54,
      clearcoat: 0.6,
      emissive: '#000000',
      emissiveIntensity: 0,
    },
  },
  {
    id: 'glass',
    label: 'Glas',
    patch: {
      color: '#60A5FA',
      roughness: 0.08,
      metalness: 0.06,
      transmission: 0.88,
      ior: 1.52,
      clearcoat: 1.0,
      emissive: '#1D4ED8',
      emissiveIntensity: 0.22,
    },
  },
  {
    id: 'ceramic',
    label: 'Keramik',
    patch: {
      color: '#E4E4E7',
      roughness: 0.32,
      metalness: 0.08,
      transmission: 0,
      ior: 1.48,
      clearcoat: 0.5,
      emissive: '#27272A',
      emissiveIntensity: 0,
    },
  },
  {
    id: 'chrome',
    label: 'Chrom',
    patch: {
      color: '#F1F5F9',
      roughness: 0.06,
      metalness: 1.0,
      transmission: 0,
      ior: 1.6,
      clearcoat: 1.0,
      emissive: '#1E293B',
      emissiveIntensity: 0.04,
    },
  },
  {
    id: 'neon',
    label: 'Neon',
    patch: {
      color: '#1E1B4B',
      roughness: 0.16,
      metalness: 0.55,
      transmission: 0.18,
      ior: 1.65,
      clearcoat: 0.85,
      emissive: '#38BDF8',
      emissiveIntensity: 1.15,
    },
  },
];

function SliderField({
  id,
  label,
  value,
  min,
  max,
  step,
  suffix = '',
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <label htmlFor={id} className="text-zinc-400">
          {label}
        </label>
        <span className="font-mono text-zinc-200 tabular-nums">
          {value.toFixed(step < 0.1 ? 2 : 1)}
          {suffix}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="studio-slider w-full"
      />
    </div>
  );
}

export function RightInspector() {
  const page = useBuilderStore((s) => s.page);
  const selectedSectionId = useBuilderStore((s) => s.selectedSectionId);
  const inspectorTab = useBuilderStore((s) => s.inspectorTab);
  const scrollPreviewProgress = useBuilderStore((s) => s.scrollPreviewProgress);

  const setInspectorTab = useBuilderStore((s) => s.setInspectorTab);
  const selectSection = useBuilderStore((s) => s.selectSection);
  const updatePageMeta = useBuilderStore((s) => s.updatePageMeta);
  const updatePageTheme = useBuilderStore((s) => s.updatePageTheme);
  const updateSectionContent = useBuilderStore((s) => s.updateSectionContent);
  const updateSectionStyle = useBuilderStore((s) => s.updateSectionStyle);
  const updateSectionMotion = useBuilderStore((s) => s.updateSectionMotion);
  const updateSectionScene3D = useBuilderStore((s) => s.updateSectionScene3D);
  const updateSectionMaterial3D = useBuilderStore((s) => s.updateSectionMaterial3D);
  const updateSectionScrollChoreography = useBuilderStore(
    (s) => s.updateSectionScrollChoreography,
  );
  const triggerMotionReplay = useBuilderStore((s) => s.triggerMotionReplay);
  const setScrollPreviewProgress = useBuilderStore((s) => s.setScrollPreviewProgress);
  const openImageEditor = useBuilderStore((s) => s.openImageEditor);
  const addSection = useBuilderStore((s) => s.addSection);
  const setWorkspaceView = useBuilderStore((s) => s.setWorkspaceView);

  if (page.canvasMode === 'freeform' && page.creativeGraph) {
    return <FreeformInspector />;
  }

  const section =
    page.sections.find((s) => s.id === selectedSectionId) ?? page.sections[0];

  if (!section) return null;

  const first3DSection = page.sections.find((s) => Boolean(s.scene3d));

  return (
    <aside
      aria-label="Eigenschaften-Inspector"
      data-tour-target="tour-right-inspector"
      className="flex h-full w-[304px] shrink-0 flex-col border-l border-white/[0.08] bg-[#101116]"
    >
      {/* Active Section Banner */}
      <div className="border-b border-white/[0.08] px-3.5 py-2.5">
        <p className="text-[11px] text-zinc-400">Aktive Sektion</p>
        <p className="truncate text-xs font-semibold text-zinc-100">{section.label}</p>
      </div>

      {/* Inspector Tabs */}
      <div className="grid grid-cols-3 gap-1 border-b border-white/[0.08] p-1.5">
        {[
          { id: 'content' as const, label: 'Inhalt', icon: Type },
          { id: 'motion' as const, label: 'Motion', icon: Sparkles },
          { id: 'scene3d' as const, label: '3D-Szene', icon: Box },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setInspectorTab(id)}
            aria-pressed={inspectorTab === id}
            className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              inspectorTab === id
                ? 'bg-white/12 text-white'
                : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Inspector Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
        {/* TAB 1: CONTENT & STYLE */}
        {inspectorTab === 'content' && (
          <>
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-zinc-200">Marke & Texte</h3>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label htmlFor="insp-brand" className="text-[11px] text-zinc-400">
                    Markenname
                  </label>
                  <input
                    id="insp-brand"
                    type="text"
                    value={page.brandName}
                    onChange={(e) => updatePageMeta({ brandName: e.target.value })}
                    className="w-full rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="insp-nav-cta" className="text-[11px] text-zinc-400">
                    Header-Button
                  </label>
                  <input
                    id="insp-nav-cta"
                    type="text"
                    value={page.navCtaLabel}
                    onChange={(e) => updatePageMeta({ navCtaLabel: e.target.value })}
                    className="w-full rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="insp-kicker" className="text-[11px] text-zinc-400">
                  Kicker / Dachzeile
                </label>
                <input
                  id="insp-kicker"
                  type="text"
                  value={section.content.kicker ?? ''}
                  onChange={(e) =>
                    updateSectionContent(section.id, { kicker: e.target.value })
                  }
                  className="w-full rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="insp-headline" className="text-[11px] text-zinc-400">
                  Überschrift
                </label>
                <textarea
                  id="insp-headline"
                  rows={2}
                  value={section.content.headline}
                  onChange={(e) =>
                    updateSectionContent(section.id, { headline: e.target.value })
                  }
                  className="w-full resize-none rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="insp-subheadline" className="text-[11px] text-zinc-400">
                  Beschreibung
                </label>
                <textarea
                  id="insp-subheadline"
                  rows={3}
                  value={section.content.subheadline}
                  onChange={(e) =>
                    updateSectionContent(section.id, { subheadline: e.target.value })
                  }
                  className="w-full resize-none rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
                />
              </div>

              {section.content.primaryCtaLabel !== undefined && (
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label htmlFor="insp-cta-label" className="text-[11px] text-zinc-400">
                      Button-Text
                    </label>
                    <input
                      id="insp-cta-label"
                      type="text"
                      value={section.content.primaryCtaLabel}
                      onChange={(e) =>
                        updateSectionContent(section.id, {
                          primaryCtaLabel: e.target.value,
                        })
                      }
                      className="w-full rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="insp-cta-href" className="text-[11px] text-zinc-400">
                      Button-Link
                    </label>
                    <input
                      id="insp-cta-href"
                      type="text"
                      value={section.content.primaryCtaHref ?? '#'}
                      onChange={(e) =>
                        updateSectionContent(section.id, {
                          primaryCtaHref: e.target.value,
                        })
                      }
                      className="w-full rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 font-mono text-xs text-zinc-100 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              )}

              {section.content.secondaryCtaLabel !== undefined && (
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label htmlFor="insp-cta2-label" className="text-[11px] text-zinc-400">
                      Sekundär-Button
                    </label>
                    <input
                      id="insp-cta2-label"
                      type="text"
                      value={section.content.secondaryCtaLabel}
                      onChange={(e) =>
                        updateSectionContent(section.id, {
                          secondaryCtaLabel: e.target.value,
                        })
                      }
                      className="w-full rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="insp-cta2-href" className="text-[11px] text-zinc-400">
                      Sekundär-Link
                    </label>
                    <input
                      id="insp-cta2-href"
                      type="text"
                      value={section.content.secondaryCtaHref ?? '#'}
                      onChange={(e) =>
                        updateSectionContent(section.id, {
                          secondaryCtaHref: e.target.value,
                        })
                      }
                      className="w-full rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 font-mono text-xs text-zinc-100 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              )}

              {(section.type === 'hero3d' || section.type === 'showcase3d') && (
                <div className="space-y-2 border-t border-white/[0.08] pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-zinc-300">
                      Kennzahlen ({section.content.highlights?.length ?? 0})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const list = section.content.highlights ?? [];
                        updateSectionContent(section.id, {
                          highlights: [...list, { value: '99 %', label: 'Neue Metrik' }],
                        });
                      }}
                      className="flex items-center gap-1 rounded border border-white/10 bg-[#171922] px-1.5 py-0.5 text-[10px] font-medium text-zinc-200 hover:border-blue-500/50"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Kennzahl</span>
                    </button>
                  </div>
                  {(section.content.highlights ?? []).map((item, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <input
                        aria-label={`Kennzahl ${idx + 1} Wert`}
                        type="text"
                        value={item.value}
                        onChange={(e) => {
                          const next = (section.content.highlights ?? []).map((h, i) =>
                            i === idx ? { ...h, value: e.target.value } : h,
                          );
                          updateSectionContent(section.id, { highlights: next });
                        }}
                        className="w-20 shrink-0 rounded-md border border-white/10 bg-[#171922] px-2 py-1 font-mono text-[11px] text-zinc-100 outline-none focus:border-blue-500"
                      />
                      <input
                        aria-label={`Kennzahl ${idx + 1} Beschriftung`}
                        type="text"
                        value={item.label}
                        onChange={(e) => {
                          const next = (section.content.highlights ?? []).map((h, i) =>
                            i === idx ? { ...h, label: e.target.value } : h,
                          );
                          updateSectionContent(section.id, { highlights: next });
                        }}
                        className="min-w-0 flex-1 rounded-md border border-white/10 bg-[#171922] px-2 py-1 text-[11px] text-zinc-200 outline-none focus:border-blue-500"
                      />
                      <button
                        type="button"
                        aria-label={`Kennzahl ${idx + 1} entfernen`}
                        onClick={() => {
                          const next = (section.content.highlights ?? []).filter(
                            (_, i) => i !== idx,
                          );
                          updateSectionContent(section.id, { highlights: next });
                        }}
                        className="rounded p-1 text-zinc-500 hover:bg-red-500/15 hover:text-red-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {section.type === 'ctaFooter' && (
                <>
                  <div className="space-y-1">
                    <label htmlFor="insp-copyright" className="text-[11px] text-zinc-400">
                      Footer Copyright
                    </label>
                    <input
                      id="insp-copyright"
                      type="text"
                      value={section.content.copyright ?? ''}
                      onChange={(e) =>
                        updateSectionContent(section.id, { copyright: e.target.value })
                      }
                      className="w-full rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="space-y-2 border-t border-white/[0.08] pt-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-zinc-300">
                        Footer-Links ({section.content.footerLinks?.length ?? 0})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const list = section.content.footerLinks ?? [];
                          updateSectionContent(section.id, {
                            footerLinks: [...list, { label: 'Neuer Link', href: '#' }],
                          });
                        }}
                        className="flex items-center gap-1 rounded border border-white/10 bg-[#171922] px-1.5 py-0.5 text-[10px] font-medium text-zinc-200 hover:border-blue-500/50"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Link</span>
                      </button>
                    </div>
                    {(section.content.footerLinks ?? []).map((link, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <input
                          aria-label={`Footer-Link ${idx + 1} Text`}
                          type="text"
                          value={link.label}
                          onChange={(e) => {
                            const next = (section.content.footerLinks ?? []).map((l, i) =>
                              i === idx ? { ...l, label: e.target.value } : l,
                            );
                            updateSectionContent(section.id, { footerLinks: next });
                          }}
                          className="min-w-0 flex-1 rounded-md border border-white/10 bg-[#171922] px-2 py-1 text-[11px] text-zinc-100 outline-none focus:border-blue-500"
                        />
                        <input
                          aria-label={`Footer-Link ${idx + 1} Ziel`}
                          type="text"
                          value={link.href}
                          onChange={(e) => {
                            const next = (section.content.footerLinks ?? []).map((l, i) =>
                              i === idx ? { ...l, href: e.target.value } : l,
                            );
                            updateSectionContent(section.id, { footerLinks: next });
                          }}
                          className="w-24 shrink-0 rounded-md border border-white/10 bg-[#171922] px-2 py-1 font-mono text-[11px] text-zinc-300 outline-none focus:border-blue-500"
                        />
                        <button
                          type="button"
                          aria-label={`Footer-Link ${idx + 1} entfernen`}
                          onClick={() => {
                            const next = (section.content.footerLinks ?? []).filter(
                              (_, i) => i !== idx,
                            );
                            updateSectionContent(section.id, { footerLinks: next });
                          }}
                          className="rounded p-1 text-zinc-500 hover:bg-red-500/15 hover:text-red-400"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Layout & Colors */}
            <div className="space-y-3 border-t border-white/[0.08] pt-4">
              <h3 className="text-xs font-semibold text-zinc-200">Layout & Farben</h3>

              <div className="space-y-1.5">
                <span className="text-[11px] text-zinc-400">Vertikaler Abstand</span>
                <div className="grid grid-cols-3 gap-1 rounded-md border border-white/10 bg-[#151720] p-0.5">
                  {(
                    [
                      { id: 'compact', label: 'Kompakt' },
                      { id: 'normal', label: 'Normal' },
                      { id: 'spacious', label: 'Groß' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        updateSectionStyle(section.id, { paddingY: opt.id })
                      }
                      className={`rounded py-1 text-[11px] font-medium transition-colors ${
                        section.style.paddingY === opt.id
                          ? 'bg-white/15 text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label htmlFor="insp-bg" className="text-[11px] text-zinc-400">
                    Hintergrund
                  </label>
                  <div className="flex items-center gap-2 rounded-md border border-white/10 bg-[#171922] px-2 py-1">
                    <input
                      id="insp-bg"
                      type="color"
                      value={section.style.backgroundColor}
                      onChange={(e) =>
                        updateSectionStyle(section.id, {
                          backgroundColor: e.target.value,
                        })
                      }
                      className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent"
                    />
                    <span className="font-mono text-[11px] text-zinc-300">
                      {section.style.backgroundColor}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="insp-accent" className="text-[11px] text-zinc-400">
                    Akzentfarbe
                  </label>
                  <div className="flex items-center gap-2 rounded-md border border-white/10 bg-[#171922] px-2 py-1">
                    <input
                      id="insp-accent"
                      type="color"
                      value={section.style.accentColor}
                      onChange={(e) =>
                        updateSectionStyle(section.id, {
                          accentColor: e.target.value,
                        })
                      }
                      className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent"
                    />
                    <span className="font-mono text-[11px] text-zinc-300">
                      {section.style.accentColor}
                    </span>
                  </div>
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-md border border-white/[0.08] bg-[#151720] px-3 py-2 text-xs text-zinc-200">
                <span>Glassmorphism-Flächen</span>
                <input
                  type="checkbox"
                  checked={section.style.glassmorphism}
                  onChange={(e) =>
                    updateSectionStyle(section.id, {
                      glassmorphism: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-blue-500"
                />
              </label>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="space-y-1">
                  <label htmlFor="insp-font-display" className="text-[11px] text-zinc-400">
                    Display-Schrift
                  </label>
                  <select
                    id="insp-font-display"
                    value={page.theme.fontDisplay}
                    onChange={(e) =>
                      updatePageTheme({
                        fontDisplay: e.target.value as
                          | 'Plus Jakarta Sans'
                          | 'Outfit'
                          | 'Playfair Display'
                          | 'Fraunces',
                      })
                    }
                    className="w-full rounded-md border border-white/10 bg-[#171922] px-2 py-1.5 text-[11px] text-zinc-100 outline-none focus:border-blue-500"
                  >
                    <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                    <option value="Outfit">Outfit</option>
                    <option value="Playfair Display">Playfair Display</option>
                    <option value="Fraunces">Fraunces</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="insp-radius" className="text-[11px] text-zinc-400">
                    Ecken-Radius
                  </label>
                  <select
                    id="insp-radius"
                    value={page.theme.borderRadius}
                    onChange={(e) =>
                      updatePageTheme({
                        borderRadius: e.target.value as 'sharp' | 'medium' | 'soft',
                      })
                    }
                    className="w-full rounded-md border border-white/10 bg-[#171922] px-2 py-1.5 text-[11px] text-zinc-100 outline-none focus:border-blue-500"
                  >
                    <option value="sharp">Kantig</option>
                    <option value="medium">Mittel</option>
                    <option value="soft">Weich</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Item-Level Editor: Bento Grid Cards */}
            {section.type === 'bento' && (
              <div className="space-y-3 border-t border-white/[0.08] pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-zinc-200">
                    Bento-Karten ({section.content.bentoItems?.length ?? 0})
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      const items = section.content.bentoItems ?? [];
                      updateSectionContent(section.id, {
                        bentoItems: [
                          ...items,
                          {
                            id: `bento-${Date.now().toString(36)}`,
                            kicker: 'Feature',
                            title: 'Neue Bento-Kachel',
                            description: 'Kompakte Beschreibung für diese Funktion.',
                            metric: '100 %',
                            span: 1,
                          },
                        ],
                      });
                    }}
                    className="flex items-center gap-1 rounded-md border border-white/12 bg-[#171922] px-2 py-1 text-[11px] font-medium text-zinc-200 hover:border-blue-500/50"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Karte</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {(section.content.bentoItems ?? []).map((item, idx) => (
                    <div
                      key={item.id}
                      className="space-y-2 rounded-lg border border-white/[0.08] bg-[#14161F] p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-zinc-400">
                          Karte {idx + 1}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const next = (section.content.bentoItems ?? []).map((b) =>
                                b.id === item.id
                                  ? { ...b, span: (b.span === 2 ? 1 : 2) as 1 | 2 }
                                  : b,
                              );
                              updateSectionContent(section.id, { bentoItems: next });
                            }}
                            className="rounded border border-white/10 bg-[#1A1D28] px-1.5 py-0.5 text-[10px] font-medium text-zinc-300 hover:text-white"
                          >
                            {item.span === 2 ? '2 Spalten' : '1 Spalte'}
                          </button>
                          {(section.content.bentoItems?.length ?? 0) > 1 && (
                            <button
                              type="button"
                              aria-label={`Karte ${idx + 1} entfernen`}
                              onClick={() => {
                                const next = (section.content.bentoItems ?? []).filter(
                                  (b) => b.id !== item.id,
                                );
                                updateSectionContent(section.id, { bentoItems: next });
                              }}
                              className="rounded p-1 text-zinc-500 hover:bg-red-500/15 hover:text-red-400"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      <input
                        aria-label={`Bento Karte ${idx + 1} Titel`}
                        type="text"
                        value={item.title}
                        onChange={(e) => {
                          const next = (section.content.bentoItems ?? []).map((b) =>
                            b.id === item.id ? { ...b, title: e.target.value } : b,
                          );
                          updateSectionContent(section.id, { bentoItems: next });
                        }}
                        className="w-full rounded-md border border-white/10 bg-[#171922] px-2 py-1 text-xs text-zinc-100 outline-none focus:border-blue-500"
                      />

                      <textarea
                        aria-label={`Bento Karte ${idx + 1} Beschreibung`}
                        rows={2}
                        value={item.description}
                        onChange={(e) => {
                          const next = (section.content.bentoItems ?? []).map((b) =>
                            b.id === item.id ? { ...b, description: e.target.value } : b,
                          );
                          updateSectionContent(section.id, { bentoItems: next });
                        }}
                        className="w-full resize-none rounded-md border border-white/10 bg-[#171922] px-2 py-1 text-[11px] text-zinc-200 outline-none focus:border-blue-500"
                      />

                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          aria-label={`Bento Karte ${idx + 1} Kennzahl`}
                          type="text"
                          placeholder="Kennzahl"
                          value={item.metric ?? ''}
                          onChange={(e) => {
                            const next = (section.content.bentoItems ?? []).map((b) =>
                              b.id === item.id ? { ...b, metric: e.target.value } : b,
                            );
                            updateSectionContent(section.id, { bentoItems: next });
                          }}
                          className="w-full rounded-md border border-white/10 bg-[#171922] px-2 py-1 font-mono text-[11px] text-zinc-200 outline-none focus:border-blue-500"
                        />
                        <select
                          aria-label={`Bento Karte ${idx + 1} Bild`}
                          value={item.assetId ?? ''}
                          onChange={(e) => {
                            const next = (section.content.bentoItems ?? []).map((b) =>
                              b.id === item.id
                                ? { ...b, assetId: e.target.value || undefined }
                                : b,
                            );
                            updateSectionContent(section.id, { bentoItems: next });
                          }}
                          className="w-full rounded-md border border-white/10 bg-[#171922] px-1.5 py-1 text-[11px] text-zinc-200 outline-none focus:border-blue-500"
                        >
                          <option value="">Kein Bild</option>
                          {page.assets.map((asset) => (
                            <option key={asset.id} value={asset.id}>
                              {asset.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {item.assetId && (
                        <button
                          type="button"
                          onClick={() => openImageEditor(item.assetId!)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-md border border-white/10 bg-[#171922] py-1.5 text-[11px] font-medium text-zinc-200 hover:border-blue-500/50"
                        >
                          <SlidersHorizontal className="h-3 w-3 text-blue-400" />
                          <span>Bild im Editor bearbeiten</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Item-Level Editor: Pricing Tiers */}
            {section.type === 'pricing' && (
              <div className="space-y-3 border-t border-white/[0.08] pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-zinc-200">
                    Preistarife ({section.content.pricingTiers?.length ?? 0})
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      const tiers = section.content.pricingTiers ?? [];
                      updateSectionContent(section.id, {
                        pricingTiers: [
                          ...tiers,
                          {
                            id: `tier-${Date.now().toString(36)}`,
                            name: 'Neu',
                            price: '49 €',
                            period: 'pro Monat',
                            description: 'Flexibler Tarif für wachsende Teams.',
                            features: ['Unbegrenzte Projekte', '3D-Export inklusive'],
                            ctaLabel: 'Auswählen',
                            highlighted: false,
                          },
                        ],
                      });
                    }}
                    className="flex items-center gap-1 rounded-md border border-white/12 bg-[#171922] px-2 py-1 text-[11px] font-medium text-zinc-200 hover:border-blue-500/50"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Tarif</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {(section.content.pricingTiers ?? []).map((tier, idx) => (
                    <div
                      key={tier.id}
                      className="space-y-2 rounded-lg border border-white/[0.08] bg-[#14161F] p-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-zinc-400">
                          Tarif {idx + 1}
                        </span>
                        <div className="flex items-center gap-2">
                          <label className="flex cursor-pointer items-center gap-1 text-[10px] text-zinc-300">
                            <input
                              type="checkbox"
                              checked={Boolean(tier.highlighted)}
                              onChange={(e) => {
                                const next = (section.content.pricingTiers ?? []).map(
                                  (t) =>
                                    t.id === tier.id
                                      ? { ...t, highlighted: e.target.checked }
                                      : t,
                                );
                                updateSectionContent(section.id, { pricingTiers: next });
                              }}
                              className="h-3 w-3 accent-blue-500"
                            />
                            <span>Hervorheben</span>
                          </label>
                          {(section.content.pricingTiers?.length ?? 0) > 1 && (
                            <button
                              type="button"
                              aria-label={`Tarif ${idx + 1} entfernen`}
                              onClick={() => {
                                const next = (section.content.pricingTiers ?? []).filter(
                                  (t) => t.id !== tier.id,
                                );
                                updateSectionContent(section.id, { pricingTiers: next });
                              }}
                              className="rounded p-1 text-zinc-500 hover:bg-red-500/15 hover:text-red-400"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          aria-label={`Tarif ${idx + 1} Name`}
                          type="text"
                          value={tier.name}
                          onChange={(e) => {
                            const next = (section.content.pricingTiers ?? []).map((t) =>
                              t.id === tier.id ? { ...t, name: e.target.value } : t,
                            );
                            updateSectionContent(section.id, { pricingTiers: next });
                          }}
                          className="w-full rounded-md border border-white/10 bg-[#171922] px-2 py-1 text-xs text-zinc-100 outline-none focus:border-blue-500"
                        />
                        <input
                          aria-label={`Tarif ${idx + 1} Preis`}
                          type="text"
                          value={tier.price}
                          onChange={(e) => {
                            const next = (section.content.pricingTiers ?? []).map((t) =>
                              t.id === tier.id ? { ...t, price: e.target.value } : t,
                            );
                            updateSectionContent(section.id, { pricingTiers: next });
                          }}
                          className="w-full rounded-md border border-white/10 bg-[#171922] px-2 py-1 font-mono text-xs text-zinc-100 outline-none focus:border-blue-500"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          aria-label={`Tarif ${idx + 1} Zeitraum`}
                          type="text"
                          value={tier.period}
                          onChange={(e) => {
                            const next = (section.content.pricingTiers ?? []).map((t) =>
                              t.id === tier.id ? { ...t, period: e.target.value } : t,
                            );
                            updateSectionContent(section.id, { pricingTiers: next });
                          }}
                          className="w-full rounded-md border border-white/10 bg-[#171922] px-2 py-1 text-[11px] text-zinc-200 outline-none focus:border-blue-500"
                        />
                        <input
                          aria-label={`Tarif ${idx + 1} Button`}
                          type="text"
                          value={tier.ctaLabel}
                          onChange={(e) => {
                            const next = (section.content.pricingTiers ?? []).map((t) =>
                              t.id === tier.id ? { ...t, ctaLabel: e.target.value } : t,
                            );
                            updateSectionContent(section.id, { pricingTiers: next });
                          }}
                          className="w-full rounded-md border border-white/10 bg-[#171922] px-2 py-1 text-[11px] text-zinc-200 outline-none focus:border-blue-500"
                        />
                      </div>

                      <textarea
                        aria-label={`Tarif ${idx + 1} Leistungen`}
                        rows={3}
                        placeholder="Eine Leistung pro Zeile"
                        value={tier.features.join('\n')}
                        onChange={(e) => {
                          const features = e.target.value
                            .split('\n')
                            .map((line) => line.trim())
                            .filter(Boolean);
                          const next = (section.content.pricingTiers ?? []).map((t) =>
                            t.id === tier.id ? { ...t, features } : t,
                          );
                          updateSectionContent(section.id, { pricingTiers: next });
                        }}
                        className="w-full resize-none rounded-md border border-white/10 bg-[#171922] px-2 py-1 text-[11px] text-zinc-200 outline-none focus:border-blue-500"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Item-Level Editor: Testimonials */}
            {section.type === 'testimonials' && (
              <div className="space-y-3 border-t border-white/[0.08] pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-zinc-200">
                    Kundenstimmen ({section.content.testimonials?.length ?? 0})
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      const list = section.content.testimonials ?? [];
                      updateSectionContent(section.id, {
                        testimonials: [
                          ...list,
                          {
                            id: `test-${Date.now().toString(36)}`,
                            quote: 'Überzeugende 3D-Qualität direkt im Browser.',
                            author: 'Hannah Bergmann',
                            role: 'Creative Director',
                            company: 'Studio Nord',
                            outcome: '+32 % Verweildauer',
                          },
                        ],
                      });
                    }}
                    className="flex items-center gap-1 rounded-md border border-white/12 bg-[#171922] px-2 py-1 text-[11px] font-medium text-zinc-200 hover:border-blue-500/50"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Stimme</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {(section.content.testimonials ?? []).map((item, idx) => (
                    <div
                      key={item.id}
                      className="space-y-2 rounded-lg border border-white/[0.08] bg-[#14161F] p-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-zinc-400">
                          Zitat {idx + 1}
                        </span>
                        {(section.content.testimonials?.length ?? 0) > 1 && (
                          <button
                            type="button"
                            aria-label={`Zitat ${idx + 1} entfernen`}
                            onClick={() => {
                              const next = (section.content.testimonials ?? []).filter(
                                (t) => t.id !== item.id,
                              );
                              updateSectionContent(section.id, { testimonials: next });
                            }}
                            className="rounded p-1 text-zinc-500 hover:bg-red-500/15 hover:text-red-400"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>

                      <textarea
                        aria-label={`Zitat ${idx + 1} Text`}
                        rows={2}
                        value={item.quote}
                        onChange={(e) => {
                          const next = (section.content.testimonials ?? []).map((t) =>
                            t.id === item.id ? { ...t, quote: e.target.value } : t,
                          );
                          updateSectionContent(section.id, { testimonials: next });
                        }}
                        className="w-full resize-none rounded-md border border-white/10 bg-[#171922] px-2 py-1 text-[11px] text-zinc-200 outline-none focus:border-blue-500"
                      />

                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          aria-label={`Zitat ${idx + 1} Autor`}
                          type="text"
                          value={item.author}
                          onChange={(e) => {
                            const next = (section.content.testimonials ?? []).map((t) =>
                              t.id === item.id ? { ...t, author: e.target.value } : t,
                            );
                            updateSectionContent(section.id, { testimonials: next });
                          }}
                          className="w-full rounded-md border border-white/10 bg-[#171922] px-2 py-1 text-[11px] text-zinc-100 outline-none focus:border-blue-500"
                        />
                        <input
                          aria-label={`Zitat ${idx + 1} Ergebnis`}
                          type="text"
                          value={item.outcome}
                          onChange={(e) => {
                            const next = (section.content.testimonials ?? []).map((t) =>
                              t.id === item.id ? { ...t, outcome: e.target.value } : t,
                            );
                            updateSectionContent(section.id, { testimonials: next });
                          }}
                          className="w-full rounded-md border border-white/10 bg-[#171922] px-2 py-1 font-mono text-[11px] text-zinc-200 outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* TAB 2: MOTION GRAPHICS */}
        {inspectorTab === 'motion' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-zinc-200">
                Einblend-Animation
              </h3>
              <button
                type="button"
                onClick={triggerMotionReplay}
                className="flex items-center gap-1 rounded-md bg-blue-600/20 border border-blue-500/40 px-2.5 py-1 text-[11px] font-medium text-blue-200 hover:bg-blue-600/35"
              >
                <Play className="h-3 w-3" />
                <span>Abspielen</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'fade-up', label: 'Fade Up' },
                  { id: 'blur-in', label: 'Blur In' },
                  { id: 'spring-pop', label: 'Spring Pop' },
                  { id: 'slide-left', label: 'Slide Left' },
                ] as { id: MotionPreset; label: string }[]
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    updateSectionMotion(section.id, { preset: preset.id });
                    triggerMotionReplay();
                  }}
                  className={`rounded-md border px-2.5 py-2 text-xs font-medium transition-colors ${
                    section.motion.preset === preset.id
                      ? 'border-blue-500 bg-blue-500/20 text-white'
                      : 'border-white/10 bg-[#151720] text-zinc-300 hover:border-white/25'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <SliderField
              id="motion-duration"
              label="Dauer"
              value={section.motion.duration}
              min={0.2}
              max={1.8}
              step={0.05}
              suffix=" s"
              onChange={(duration) => updateSectionMotion(section.id, { duration })}
            />

            <SliderField
              id="motion-delay"
              label="Verzögerung (Delay)"
              value={section.motion.delay}
              min={0}
              max={0.8}
              step={0.05}
              suffix=" s"
              onChange={(delay) => updateSectionMotion(section.id, { delay })}
            />

            <div className="space-y-1">
              <label htmlFor="motion-easing" className="text-[11px] text-zinc-400">
                Easing-Kurve
              </label>
              <select
                id="motion-easing"
                value={section.motion.easing}
                onChange={(e) =>
                  updateSectionMotion(section.id, {
                    easing: e.target.value as MotionEasing,
                  })
                }
                className="w-full rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
              >
                <option value="easeOutExpo">Ease Out Expo (Weich)</option>
                <option value="easeInOutCubic">Ease In-Out Cubic</option>
                <option value="springSoft">Federphysik (Spring)</option>
                <option value="linear">Linear</option>
              </select>
            </div>

            <div className="border-t border-white/[0.08] pt-4">
              <SliderField
                id="motion-parallax"
                label="Scroll-Parallax-Stärke"
                value={section.motion.parallaxStrength}
                min={0}
                max={1}
                step={0.05}
                onChange={(parallaxStrength) =>
                  updateSectionMotion(section.id, { parallaxStrength })
                }
              />
            </div>
          </div>
        )}

        {/* TAB 3: 3D SCENE & OBJECT INSPECTOR */}
        {inspectorTab === 'scene3d' && (
          <>
            {!section.scene3d ? (
              <div className="space-y-3 rounded-lg border border-white/10 bg-[#151720] p-4 text-center">
                <Box className="mx-auto h-6 w-6 text-zinc-400" />
                <p className="text-xs font-medium text-zinc-200">
                  Diese Sektion enthält keine 3D-Szene.
                </p>
                <p className="text-[11px] text-zinc-400">
                  Wähle eine 3D-Sektion aus oder füge eine neue 3D-Showcase-Sektion hinzu.
                </p>
                <div className="flex flex-col gap-2 pt-1">
                  {first3DSection && (
                    <button
                      type="button"
                      onClick={() => selectSection(first3DSection.id, 'scene3d')}
                      className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      Zur 3D-Sektion wechseln
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => addSection('showcase3d')}
                    className="flex items-center justify-center gap-1.5 rounded-md border border-white/15 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/5"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>3D-Showcase hinzufügen</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Model Selector */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="scene3d-model" className="text-xs font-semibold text-zinc-200">
                      3D-Modell
                    </label>
                    <button
                      type="button"
                      onClick={() => setWorkspaceView('studio3d')}
                      className="text-[11px] font-medium text-blue-400 hover:text-blue-300"
                    >
                      3D Studio öffnen
                    </button>
                  </div>
                  <select
                    id="scene3d-model"
                    value={section.scene3d.modelType}
                    onChange={(e) =>
                      updateSectionScene3D(section.id, {
                        modelType: e.target.value as Model3DType,
                      })
                    }
                    className="w-full rounded-md border border-white/10 bg-[#171922] px-2.5 py-2 text-xs text-zinc-100 outline-none focus:border-blue-500"
                  >
                    <optgroup label="Echte 3D-Fahrzeuge (GLB)">
                      <option value="ferrari-458">Ferrari 458 Italia (High-Poly GLB)</option>
                      <option value="gt-classic-rally">GT Classic Sport-Coupé (GLB)</option>
                    </optgroup>
                    <optgroup label="Praxis-Branchenmodelle">
                      <option value="automotive-coupe">GT-E Konzeptstudie (Türen & Haube)</option>
                      <option value="architecture-villa">Architektur-Villa (2-geschossig)</option>
                      <option value="artisan-table">Massivholz-Esstisch (Manufaktur)</option>
                      <option value="industrial-turbine">Industrie-Turbine (Explosionsansicht)</option>
                      <option value="luxury-chronograph">Mechanischer Chronograph</option>
                    </optgroup>
                    <optgroup label="Studio- & Screen-Mockups">
                      <option value="glass-torus">Optischer Glas-Torus</option>
                      <option value="smartphone-mockup">3D Smartphone Mockup (Screen)</option>
                      <option value="laptop-mockup">3D Studio Laptop (Screen)</option>
                      <option value="floating-panel">Schwebendes 3D-Panel (Screen)</option>
                      <option value="kinetic-sculpture">Kinetische Skulptur</option>
                    </optgroup>
                    {section.scene3d.customModelUrl && (
                      <option value="custom-glb">
                        Import: {section.scene3d.customModelName || 'Eigenes 3D-Modell'}
                      </option>
                    )}
                  </select>

                  <div className="space-y-1 pt-1">
                    <label htmlFor="scene3d-showroom" className="text-[11px] text-zinc-400">
                      Virtueller Showroom
                    </label>
                    <select
                      id="scene3d-showroom"
                      value={section.scene3d.showroom ?? 'none'}
                      onChange={(e) =>
                        updateSectionScene3D(section.id, {
                          showroom: e.target.value as ShowroomEnvironment,
                        })
                      }
                      className="w-full rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
                    >
                      {SHOWROOM_ENVIRONMENTS.map((env) => (
                        <option key={env.id} value={env.id}>
                          {env.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 3D-Textur-Bridge */}
                <div className="space-y-2 border-t border-white/[0.08] pt-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-zinc-200">
                      3D-Textur-Bridge (Screen)
                    </h3>
                    {section.scene3d.screenAssetId && (
                      <button
                        type="button"
                        onClick={() => openImageEditor(section.scene3d!.screenAssetId!)}
                        className="text-[11px] font-medium text-blue-400 hover:text-blue-300"
                      >
                        Bild bearbeiten
                      </button>
                    )}
                  </div>
                  <select
                    aria-label="Screen-Textur auswählen"
                    value={section.scene3d.screenAssetId ?? ''}
                    onChange={(e) =>
                      updateSectionScene3D(section.id, {
                        screenAssetId: e.target.value || undefined,
                      })
                    }
                    className="w-full rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
                  >
                    <option value="">Standard-Studio-Screen</option>
                    {page.assets.map((asset) => (
                      <option key={asset.id} value={asset.id}>
                        {asset.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* PBR Material Editor */}
                <div className="space-y-3 border-t border-white/[0.08] pt-4">
                  <h3 className="text-xs font-semibold text-zinc-200">Material-Editor</h3>

                  <div className="flex flex-wrap gap-1">
                    {PBR_MATERIAL_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          updateSectionMaterial3D(section.id, preset.patch)
                        }
                        className="rounded border border-white/10 bg-[#171922] px-2 py-1 text-[10px] font-medium text-zinc-300 transition-colors hover:border-blue-500/50 hover:text-white whitespace-nowrap"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label htmlFor="mat-color" className="text-[11px] text-zinc-400">
                        Grundfarbe
                      </label>
                      <div className="flex items-center gap-2 rounded-md border border-white/10 bg-[#171922] px-2 py-1">
                        <input
                          id="mat-color"
                          type="color"
                          value={section.scene3d.material.color}
                          onChange={(e) =>
                            updateSectionMaterial3D(section.id, { color: e.target.value })
                          }
                          className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent"
                        />
                        <span className="font-mono text-[11px] text-zinc-300">
                          {section.scene3d.material.color}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="mat-emissive" className="text-[11px] text-zinc-400">
                        Emissive Glow
                      </label>
                      <div className="flex items-center gap-2 rounded-md border border-white/10 bg-[#171922] px-2 py-1">
                        <input
                          id="mat-emissive"
                          type="color"
                          value={section.scene3d.material.emissive}
                          onChange={(e) =>
                            updateSectionMaterial3D(section.id, {
                              emissive: e.target.value,
                            })
                          }
                          className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent"
                        />
                        <span className="font-mono text-[11px] text-zinc-300">
                          {section.scene3d.material.emissive}
                        </span>
                      </div>
                    </div>
                  </div>

                  <SliderField
                    id="mat-roughness"
                    label="Roughness"
                    value={section.scene3d.material.roughness}
                    min={0}
                    max={1}
                    step={0.02}
                    onChange={(roughness) =>
                      updateSectionMaterial3D(section.id, { roughness })
                    }
                  />
                  <SliderField
                    id="mat-metalness"
                    label="Metalness"
                    value={section.scene3d.material.metalness}
                    min={0}
                    max={1}
                    step={0.02}
                    onChange={(metalness) =>
                      updateSectionMaterial3D(section.id, { metalness })
                    }
                  />
                  <SliderField
                    id="mat-transmission"
                    label="Transmission (Glas)"
                    value={section.scene3d.material.transmission}
                    min={0}
                    max={1}
                    step={0.02}
                    onChange={(transmission) =>
                      updateSectionMaterial3D(section.id, { transmission })
                    }
                  />
                  <SliderField
                    id="mat-ior"
                    label="Brechungsindex (IOR)"
                    value={section.scene3d.material.ior}
                    min={1.0}
                    max={2.33}
                    step={0.02}
                    onChange={(ior) => updateSectionMaterial3D(section.id, { ior })}
                  />
                  <SliderField
                    id="mat-clearcoat"
                    label="Klarlack (Clearcoat)"
                    value={section.scene3d.material.clearcoat ?? 0.3}
                    min={0}
                    max={1}
                    step={0.05}
                    onChange={(clearcoat) =>
                      updateSectionMaterial3D(section.id, { clearcoat })
                    }
                  />
                  <SliderField
                    id="mat-emissive-int"
                    label="Glow-Intensität"
                    value={section.scene3d.material.emissiveIntensity}
                    min={0}
                    max={1.5}
                    step={0.05}
                    onChange={(emissiveIntensity) =>
                      updateSectionMaterial3D(section.id, { emissiveIntensity })
                    }
                  />
                </div>

                {/* Lighting & Environment */}
                <div className="space-y-3 border-t border-white/[0.08] pt-4">
                  <h3 className="text-xs font-semibold text-zinc-200">
                    Licht & Umgebung
                  </h3>
                  <div className="grid grid-cols-4 gap-1 rounded-md border border-white/10 bg-[#151720] p-0.5">
                    {(
                      [
                        { id: 'studio', label: 'Studio' },
                        { id: 'city', label: 'City' },
                        { id: 'sunset', label: 'Sunset' },
                        { id: 'night', label: 'Night' },
                      ] as { id: EnvironmentPreset; label: string }[]
                    ).map((env) => (
                      <button
                        key={env.id}
                        type="button"
                        onClick={() =>
                          updateSectionScene3D(section.id, { envPreset: env.id })
                        }
                        className={`rounded py-1.5 text-[11px] font-medium transition-colors ${
                          section.scene3d!.envPreset === env.id
                            ? 'bg-blue-600 text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {env.label}
                      </button>
                    ))}
                  </div>

                  <label className="flex cursor-pointer items-center justify-between rounded-md border border-white/[0.08] bg-[#151720] px-3 py-2 text-xs text-zinc-200">
                    <span>Auto-Rotation</span>
                    <input
                      type="checkbox"
                      checked={section.scene3d.autoRotate}
                      onChange={(e) =>
                        updateSectionScene3D(section.id, {
                          autoRotate: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-blue-500"
                    />
                  </label>

                  {section.scene3d.autoRotate && (
                    <SliderField
                      id="scene-rot-speed"
                      label="Rotations-Tempo"
                      value={section.scene3d.autoRotateSpeed}
                      min={0.1}
                      max={2.5}
                      step={0.1}
                      onChange={(autoRotateSpeed) =>
                        updateSectionScene3D(section.id, { autoRotateSpeed })
                      }
                    />
                  )}

                  <label className="flex cursor-pointer items-center justify-between rounded-md border border-white/[0.08] bg-[#151720] px-3 py-2 text-xs text-zinc-200">
                    <span>OrbitControls (Maus-Drehen)</span>
                    <input
                      type="checkbox"
                      checked={section.scene3d.orbitControls}
                      onChange={(e) =>
                        updateSectionScene3D(section.id, {
                          orbitControls: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-blue-500"
                    />
                  </label>

                  <SliderField
                    id="scene-zoom"
                    label="Kamera-Zoom"
                    value={section.scene3d.cameraZoom}
                    min={0.6}
                    max={1.6}
                    step={0.05}
                    suffix="x"
                    onChange={(cameraZoom) =>
                      updateSectionScene3D(section.id, { cameraZoom })
                    }
                  />

                  <SliderField
                    id="scene-bloom"
                    label="Bloom-Glow (Postprocessing)"
                    value={section.scene3d.bloomIntensity}
                    min={0}
                    max={1.2}
                    step={0.05}
                    onChange={(bloomIntensity) =>
                      updateSectionScene3D(section.id, { bloomIntensity })
                    }
                  />
                </div>

                {/* Scroll-Trigger Choreography */}
                <div className="space-y-3 border-t border-white/[0.08] pt-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-zinc-200">
                      Scroll-Trigger Choreografie
                    </h3>
                    <input
                      aria-label="Scroll-Trigger aktivieren"
                      type="checkbox"
                      checked={section.scene3d.scrollChoreography.enabled}
                      onChange={(e) =>
                        updateSectionScrollChoreography(section.id, {
                          enabled: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-blue-500"
                    />
                  </div>

                  {section.scene3d.scrollChoreography.enabled && (
                    <div className="space-y-2.5">
                      <div className="rounded-md border border-blue-500/25 bg-blue-500/10 p-2.5">
                        <SliderField
                          id="scroll-scrub-test"
                          label="Scroll-Fortschritt testen"
                          value={scrollPreviewProgress * 100}
                          min={0}
                          max={100}
                          step={1}
                          suffix="%"
                          onChange={(v) => setScrollPreviewProgress(v / 100)}
                        />
                      </div>
                      <SliderField
                        id="scroll-rot-x"
                        label="Scroll Rotation X"
                        value={section.scene3d.scrollChoreography.rotationX}
                        min={-3.1}
                        max={3.1}
                        step={0.1}
                        suffix=" rad"
                        onChange={(rotationX) =>
                          updateSectionScrollChoreography(section.id, { rotationX })
                        }
                      />
                      <SliderField
                        id="scroll-rot-y"
                        label="Scroll Rotation Y"
                        value={section.scene3d.scrollChoreography.rotationY}
                        min={-3.1}
                        max={3.1}
                        step={0.1}
                        suffix=" rad"
                        onChange={(rotationY) =>
                          updateSectionScrollChoreography(section.id, { rotationY })
                        }
                      />
                      <SliderField
                        id="scroll-rot-z"
                        label="Scroll Rotation Z"
                        value={section.scene3d.scrollChoreography.rotationZ}
                        min={-3.1}
                        max={3.1}
                        step={0.1}
                        suffix=" rad"
                        onChange={(rotationZ) =>
                          updateSectionScrollChoreography(section.id, { rotationZ })
                        }
                      />
                      <SliderField
                        id="scroll-scale"
                        label="Scroll Skalierung"
                        value={section.scene3d.scrollChoreography.scaleDelta}
                        min={-0.3}
                        max={0.5}
                        step={0.02}
                        onChange={(scaleDelta) =>
                          updateSectionScrollChoreography(section.id, { scaleDelta })
                        }
                      />
                      <SliderField
                        id="scroll-zoom"
                        label="Scroll Kamera-Zoom"
                        value={section.scene3d.scrollChoreography.zoomDelta}
                        min={-0.3}
                        max={0.6}
                        step={0.02}
                        onChange={(zoomDelta) =>
                          updateSectionScrollChoreography(section.id, { zoomDelta })
                        }
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
