import { useEffect } from 'react';
import {
  Undo2,
  Redo2,
  Monitor,
  Tablet,
  Smartphone,
  Eye,
  Layout,
  Box,
  Wand2,
  Download,
  HelpCircle,
  Film,
  Gauge,
} from 'lucide-react';
import { useStore } from 'zustand';
import { useBuilderStore } from '../../store/useBuilderStore';
import { STARTER_TEMPLATES } from '../../templates';
import type { GraphicsQuality, ViewportMode } from '../../types/schema';

export function TopBar() {
  const page = useBuilderStore((s) => s.page);
  const builderMode = useBuilderStore((s) => s.builderMode);
  const workspaceView = useBuilderStore((s) => s.workspaceView);
  const viewport = useBuilderStore((s) => s.viewport);
  const timelineOpen = useBuilderStore((s) => s.timelineOpen);
  const graphicsQuality = useBuilderStore((s) => s.graphicsQuality);

  const loadTemplate = useBuilderStore((s) => s.loadTemplate);
  const setBuilderMode = useBuilderStore((s) => s.setBuilderMode);
  const setWorkspaceView = useBuilderStore((s) => s.setWorkspaceView);
  const setViewport = useBuilderStore((s) => s.setViewport);
  const setTimelineOpen = useBuilderStore((s) => s.setTimelineOpen);
  const setGraphicsQuality = useBuilderStore((s) => s.setGraphicsQuality);
  const setMagicModalOpen = useBuilderStore((s) => s.setMagicModalOpen);
  const setExportModalOpen = useBuilderStore((s) => s.setExportModalOpen);
  const openOnboarding = useBuilderStore((s) => s.openOnboarding);

  const pastStates = useStore(useBuilderStore.temporal, (s) => s.pastStates);
  const futureStates = useStore(useBuilderStore.temporal, (s) => s.futureStates);
  const undo = useStore(useBuilderStore.temporal, (s) => s.undo);
  const redo = useStore(useBuilderStore.temporal, (s) => s.redo);

  const canUndo = pastStates.length > 0;
  const canRedo = futureStates.length > 0;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          if (useBuilderStore.temporal.getState().futureStates.length > 0) redo();
        } else {
          if (useBuilderStore.temporal.getState().pastStates.length > 0) undo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  const devices: { id: ViewportMode; label: string; icon: typeof Monitor }[] = [
    { id: 'desktop', label: 'Desktop Ansicht (100%)', icon: Monitor },
    { id: 'tablet', label: 'Tablet Ansicht (768px)', icon: Tablet },
    { id: 'mobile', label: 'Mobil Ansicht (390px)', icon: Smartphone },
  ];

  const isWebsiteEdit = builderMode === 'edit' && workspaceView === 'website';
  const isStudio3D = builderMode === 'edit' && workspaceView === 'studio3d';
  const isPreview = builderMode === 'preview';

  return (
    <header
      data-tour-target="tour-topbar"
      className="flex h-13 shrink-0 items-center justify-between gap-1.5 sm:gap-2 border-b border-white/[0.08] bg-[#101116] px-2.5 sm:px-3"
    >
      {/* Left Zone: Brand + Template Selector + Undo/Redo */}
      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
        <div
          className="flex items-center gap-2 shrink-0"
          title="SYNC Studio — 3D · DESIGN · AI · MOTION · WEB · by RealSync Dynamics & AI"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-600 text-white">
            <Box className="h-4 w-4" />
          </span>
          <div className="hidden sm:block leading-none">
            <span className="block text-xs font-bold tracking-tight text-white whitespace-nowrap">
              SYNC Studio
            </span>
            <span className="hidden xl:block text-[9px] font-medium text-zinc-400 whitespace-nowrap">
              by RealSync Dynamics & AI
            </span>
          </div>
        </div>

        <span className="hidden md:block h-4 w-px bg-white/10 shrink-0" aria-hidden="true" />

        <label className="sr-only" htmlFor="template-selector">
          Branchenvorlage auswählen
        </label>
        <select
          id="template-selector"
          aria-label="Vorlage auswählen"
          value={
            STARTER_TEMPLATES.some((t) => t.id === page.templateId)
              ? page.templateId
              : 'custom'
          }
          onChange={(e) => {
            if (e.target.value !== 'custom') {
              loadTemplate(e.target.value);
            }
          }}
          className="hidden md:block h-8 max-w-[195px] truncate rounded-md border border-white/10 bg-[#171922] px-2 text-xs font-medium text-zinc-200 outline-none transition-colors hover:border-white/20 focus:border-blue-500"
        >
          {STARTER_TEMPLATES.map((tpl) => (
            <option key={tpl.id} value={tpl.id} className="bg-[#171922]">
              {tpl.name}
            </option>
          ))}
          {!STARTER_TEMPLATES.some((t) => t.id === page.templateId) && (
            <option value="custom" className="bg-[#171922]">
              {page.brandName} (Benutzerdefiniert)
            </option>
          )}
        </select>

        <div className="hidden md:flex items-center gap-0.5 rounded-md border border-white/10 bg-[#161820] p-0.5 shrink-0">
          <button
            type="button"
            disabled={!canUndo}
            onClick={() => undo()}
            aria-label="Rückgängig"
            title="Rückgängig (Strg+Z)"
            className="flex h-7 w-7 items-center justify-center rounded text-zinc-300 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={() => redo()}
            aria-label="Wiederholen"
            title="Wiederholen (Strg+Shift+Z)"
            className="flex h-7 w-7 items-center justify-center rounded text-zinc-300 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Center Zone: Website / 3D Studio / Vorschau + Viewport Devices + Motion Timeline */}
      <div
        data-tour-target="tour-viewport-mode"
        className="flex items-center gap-2 shrink-0"
      >
        <div
          role="group"
          aria-label="Arbeitsbereich wechseln"
          className="flex items-center gap-0.5 rounded-md border border-white/10 bg-[#161820] p-0.5"
        >
          <button
            type="button"
            onClick={() => {
              setBuilderMode('edit');
              setWorkspaceView('website');
            }}
            aria-pressed={isWebsiteEdit}
            className={`flex h-7 items-center gap-1 sm:gap-1.5 rounded px-2 sm:px-2.5 text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap ${
              isWebsiteEdit
                ? 'bg-blue-600 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Layout className="h-3 w-3" />
            <span>Website</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setBuilderMode('edit');
              setWorkspaceView('studio3d');
            }}
            aria-pressed={isStudio3D}
            className={`flex h-7 items-center gap-1 sm:gap-1.5 rounded px-2 sm:px-2.5 text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap ${
              isStudio3D
                ? 'bg-blue-600 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Box className="h-3 w-3" />
            <span>
              3D<span className="hidden sm:inline"> Studio</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => setBuilderMode('preview')}
            aria-pressed={isPreview}
            className={`flex h-7 items-center gap-1 sm:gap-1.5 rounded px-2 sm:px-2.5 text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap ${
              isPreview
                ? 'bg-blue-600 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Eye className="h-3 w-3" />
            <span>Vorschau</span>
          </button>
        </div>

        {!isStudio3D && (
          <div
            role="group"
            aria-label="Geräte-Vorschau"
            className="hidden md:flex items-center gap-0.5 rounded-md border border-white/10 bg-[#161820] p-0.5"
          >
            {devices.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setViewport(id)}
                aria-label={label}
                aria-pressed={viewport === id}
                title={label}
                className={`flex h-7 w-7 items-center justify-center rounded transition-colors ${
                  viewport === id
                    ? 'bg-white/15 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
        )}

        {builderMode === 'edit' && (
          <button
            type="button"
            onClick={() => setTimelineOpen(!timelineOpen)}
            aria-pressed={timelineOpen}
            title="Motion Studio Keyframe-Timeline ein-/ausblenden"
            className={`hidden lg:flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
              timelineOpen
                ? 'border-blue-500/50 bg-blue-600/20 text-blue-200'
                : 'border-white/10 bg-[#171922] text-zinc-300 hover:border-white/25 hover:text-white'
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            <span>Timeline</span>
          </button>
        )}
      </div>

      {/* Right Zone: Grafikqualität + Hilfe + Magic Generate + Export ZIP */}
      <div
        data-tour-target="tour-export-actions"
        className="flex items-center gap-1.5 shrink-0"
      >
        <div
          className="hidden xl:flex items-center gap-1 rounded-md border border-white/10 bg-[#171922] px-2 h-8"
          title="3D-Grafikqualität & Mobil-Fallback"
        >
          <Gauge className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
          <label htmlFor="graphics-quality" className="sr-only">
            Grafikqualität
          </label>
          <select
            id="graphics-quality"
            aria-label="3D-Grafikqualität"
            value={graphicsQuality}
            onChange={(e) => setGraphicsQuality(e.target.value as GraphicsQuality)}
            className="bg-transparent text-[11px] font-medium text-zinc-200 outline-none"
          >
            <option value="high" className="bg-[#171922]">
              3D Hoch
            </option>
            <option value="balanced" className="bg-[#171922]">
              3D Mobil
            </option>
            <option value="static-fallback" className="bg-[#171922]">
              Statisch
            </option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => openOnboarding(0)}
          aria-label="Hilfe und Einführungstour öffnen"
          title="Einführungstour öffnen"
          className="hidden sm:flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-[#171922] text-zinc-300 transition-colors hover:border-white/25 hover:text-white shrink-0"
        >
          <HelpCircle className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setMagicModalOpen(true)}
          className="hidden sm:flex h-8 items-center gap-1.5 rounded-md border border-white/15 bg-[#171922] px-2.5 text-xs font-medium text-zinc-100 transition-colors hover:border-blue-400/50 hover:bg-[#1d2130] whitespace-nowrap"
        >
          <Wand2 className="h-3.5 w-3.5 text-blue-400" />
          <span className="hidden lg:inline">Magic Generate</span>
        </button>

        <button
          type="button"
          onClick={() => setExportModalOpen(true)}
          className="flex h-8 items-center gap-1.5 rounded-md bg-blue-600 px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Export ZIP</span>
          <span className="sm:hidden">Export</span>
        </button>
      </div>
    </header>
  );
}
