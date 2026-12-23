import { useCallback, useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useBuilderStore } from '../../store/useBuilderStore';
import {
  computeSpotlightPopoverPosition,
  computeUnionRect,
  type RectBox,
} from '../../utils/onboardingUtils';

interface TourStep {
  id: string;
  title: string;
  areaLabel: string;
  description: string;
  highlights: string[];
  targetSelectors: string[];
  preferredSide: 'bottom' | 'right' | 'left';
}

export const ONBOARDING_STEPS: TourStep[] = [
  {
    id: 'step-1-templates',
    title: 'Vorlage wählen oder per Magic Generate starten',
    areaLabel: 'Top-Bar',
    description:
      'Wähle eine sofort einsatzbereite Vorlage oder erstelle per KI-Briefing in Sekunden eine komplette Landing Page samt abgestimmter 3D-Szene.',
    highlights: [
      '3 Starter-Vorlagen: SaaS Dark Glassmorphism, 3D Product Launch, Creative Studio Kinetic',
      'Magic Generate mit Schnell-Beispielen für sofortige Struktur, Texte & 3D-Szene',
    ],
    targetSelectors: ['[data-tour-target="tour-topbar"]'],
    preferredSide: 'bottom',
  },
  {
    id: 'step-2-sections-canvas',
    title: 'Sektionen, Canvas-Texte & Inhalt-Inspector',
    areaLabel: 'Sidebar „Sektionen“ & Canvas',
    description:
      'Sortiere Abschnitte per Drag-and-Drop und füge Bausteine hinzu (Hero 3D, Scroll-3D-Showcase, Bento Grid, Testimonials, Preise, CTA & Footer).',
    highlights: [
      'Im Modus „Bearbeiten“ Texte direkt auf dem Live-Canvas anklicken und umschreiben',
      'Im Inspector „Inhalt“ Farben, Display-Schrift, Ecken-Radius, Bento-Karten, Tarife und Kundenstimmen anpassen',
    ],
    targetSelectors: ['[data-tour-target="tour-left-sidebar"]'],
    preferredSide: 'right',
  },
  {
    id: 'step-3-3d-motion',
    title: '3D-Szene, Materialien & Motion Graphics',
    areaLabel: 'Inspector „3D-Szene“ & „Motion“',
    description:
      'Tausche das 3D-Modell oder lade ein eigenes .glb/.gltf hoch und steuere PBR-Materialien, Beleuchtung und Scroll-Choreografie in Echtzeit.',
    highlights: [
      'PBR-Material-Presets (Glas, Titan, Keramik, Chrom, Neon), Licht (Studio, City, Sunset, Night) & Bloom',
      'Scroll-Trigger-Choreografie mit Scroll-Fortschritt-Slider sowie Einblend-Animation im Tab „Motion“ mit „Abspielen“',
    ],
    targetSelectors: ['[data-tour-target="tour-right-inspector"]'],
    preferredSide: 'left',
  },
  {
    id: 'step-4-media-bridge',
    title: 'Medien-Manager & 3D-Textur-Bridge',
    areaLabel: 'Sidebar „Medien“',
    description:
      'Lade eigene Bilder per Drag-and-Drop hoch, veredle sie im integrierten Bild-Editor und projiziere sie direkt auf das 3D-Display.',
    highlights: [
      'Zuschnitt (16:9, 4:3, 1:1, 9:16), Studio-Filter-Presets & Farb-Tints',
      'Mit „Speichern & auf 3D-Screen“ optimiert als WebP direkt auf das 3D-Mockup projizieren',
    ],
    targetSelectors: ['[data-tour-target="tour-left-sidebar"]'],
    preferredSide: 'right',
  },
  {
    id: 'step-5-preview-export',
    title: 'Vorschau testen, Export ZIP & Schema-Import',
    areaLabel: 'Top-Bar',
    description:
      'Prüfe das Responsive-Verhalten auf Desktop, Tablet und Mobil oder wechsle in die Live-Vorschau, bevor du deinen sauberen Code exportierst.',
    highlights: [
      'Mit „Export ZIP“ das eigenständige React- und 3D-Projekt inkl. README herunterladen',
      'Mit „Schema-JSON laden“ exportierte Entwürfe jederzeit wieder in den Builder importieren',
    ],
    targetSelectors: [
      '[data-tour-target="tour-viewport-mode"]',
      '[data-tour-target="tour-export-actions"]',
    ],
    preferredSide: 'bottom',
  },
];

const CARD_WIDTH = 388;
const CARD_HEIGHT = 278;

export function OnboardingTour() {
  const open = useBuilderStore((s) => s.onboardingOpen);
  const stepIndex = useBuilderStore((s) => s.onboardingStep);
  const setOnboardingStep = useBuilderStore((s) => s.setOnboardingStep);
  const closeOnboarding = useBuilderStore((s) => s.closeOnboarding);
  const setBuilderMode = useBuilderStore((s) => s.setBuilderMode);
  const setLeftTab = useBuilderStore((s) => s.setLeftTab);
  const setInspectorTab = useBuilderStore((s) => s.setInspectorTab);
  const selectSection = useBuilderStore((s) => s.selectSection);
  const sections = useBuilderStore((s) => s.page.sections);

  const [spotlightRect, setSpotlightRect] = useState<RectBox | null>(null);
  const [viewport, setViewport] = useState({ width: 1440, height: 900 });

  const step = ONBOARDING_STEPS[stepIndex] ?? ONBOARDING_STEPS[0];

  // Sync workspace tabs so the spotlighted UI area displays the exact controls described
  useEffect(() => {
    if (!open) return;
    setBuilderMode('edit');

    if (stepIndex === 1) {
      setLeftTab('sections');
      setInspectorTab('content');
    } else if (stepIndex === 2) {
      const first3D = sections.find((s) => Boolean(s.scene3d));
      if (first3D) {
        selectSection(first3D.id, 'scene3d');
      } else {
        setInspectorTab('scene3d');
      }
    } else if (stepIndex === 3) {
      setLeftTab('media');
    } else if (stepIndex === 4) {
      setLeftTab('sections');
    }
  }, [open, stepIndex, setBuilderMode, setLeftTab, setInspectorTab, selectSection, sections]);

  const measureTarget = useCallback(() => {
    if (!open || typeof window === 'undefined') return;
    setViewport({ width: window.innerWidth, height: window.innerHeight });

    const rects: RectBox[] = [];
    for (const selector of step.targetSelectors) {
      const el = document.querySelector(selector);
      if (el) {
        const r = el.getBoundingClientRect();
        rects.push({ left: r.left, top: r.top, width: r.width, height: r.height });
      }
    }
    setSpotlightRect(computeUnionRect(rects, 6));
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(measureTarget);
    const timer = window.setTimeout(measureTarget, 80);
    window.addEventListener('resize', measureTarget);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener('resize', measureTarget);
    };
  }, [open, measureTarget]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeOnboarding();
      } else if (e.key === 'ArrowRight') {
        if (stepIndex < ONBOARDING_STEPS.length - 1) {
          setOnboardingStep(stepIndex + 1);
        } else {
          closeOnboarding();
        }
      } else if (e.key === 'ArrowLeft' && stepIndex > 0) {
        setOnboardingStep(stepIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, stepIndex, setOnboardingStep, closeOnboarding]);

  if (!open) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === ONBOARDING_STEPS.length - 1;

  const popoverPos = computeSpotlightPopoverPosition(
    spotlightRect,
    viewport.width,
    viewport.height,
    CARD_WIDTH,
    CARD_HEIGHT,
    step.preferredSide,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Einführungstour Schritt ${stepIndex + 1} von ${ONBOARDING_STEPS.length}`}
      data-testid="onboarding-tour"
      data-step={stepIndex + 1}
      className="fixed inset-0 z-50"
    >
      {/* Dimmed Backdrop with Crisp SVG Spotlight Cutout */}
      <svg
        aria-hidden="true"
        className="fixed inset-0 h-full w-full"
        width={viewport.width}
        height={viewport.height}
      >
        <defs>
          <mask id="forma3d-spotlight-mask">
            <rect x="0" y="0" width={viewport.width} height={viewport.height} fill="white" />
            {spotlightRect && (
              <rect
                x={spotlightRect.left}
                y={spotlightRect.top}
                width={spotlightRect.width}
                height={spotlightRect.height}
                rx="10"
                ry="10"
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width={viewport.width}
          height={viewport.height}
          fill="rgba(5, 6, 10, 0.72)"
          mask="url(#forma3d-spotlight-mask)"
        />
      </svg>

      {/* Spotlight Ring around highlighted UI element */}
      {spotlightRect && (
        <div
          aria-hidden="true"
          data-testid="onboarding-spotlight"
          style={{
            left: spotlightRect.left,
            top: spotlightRect.top,
            width: spotlightRect.width,
            height: spotlightRect.height,
          }}
          className="pointer-events-none fixed rounded-[10px] border-2 border-blue-500 shadow-[0_0_0_1px_rgba(59,130,246,0.35),0_0_24px_rgba(37,99,235,0.28)] transition-all duration-200"
        />
      )}

      {/* Floating Tour Card */}
      <div
        style={{
          left: popoverPos.left,
          top: popoverPos.top,
          width: CARD_WIDTH,
        }}
        className="fixed z-10 overflow-hidden rounded-xl border border-white/15 bg-[#11131A] shadow-2xl transition-all duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-blue-400" />
            <span className="text-[11px] font-medium text-blue-300 whitespace-nowrap">
              Schritt {stepIndex + 1} von {ONBOARDING_STEPS.length}
            </span>
            <span className="text-[11px] text-zinc-500">·</span>
            <span className="truncate text-[11px] text-zinc-400">{step.areaLabel}</span>
          </div>
          <button
            type="button"
            onClick={closeOnboarding}
            aria-label="Tour schließen"
            className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-3 px-4 py-3.5">
          <h2 className="text-sm font-semibold leading-snug text-white">{step.title}</h2>
          <p className="text-xs leading-relaxed text-zinc-300">{step.description}</p>
          <ul className="space-y-1.5 border-t border-white/[0.08] pt-2.5 text-[11px] leading-relaxed text-zinc-400">
            {step.highlights.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-blue-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Step Progress Bars + Actions */}
        <div className="space-y-3 border-t border-white/10 bg-[#0D0F15] px-4 py-3">
          <div className="grid grid-cols-5 gap-1.5" role="group" aria-label="Tour-Schritte">
            {ONBOARDING_STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Zu Schritt ${idx + 1} wechseln: ${s.title}`}
                aria-current={idx === stepIndex ? 'step' : undefined}
                onClick={() => setOnboardingStep(idx)}
                className={`h-1.5 rounded-full transition-colors ${
                  idx <= stepIndex ? 'bg-blue-500' : 'bg-white/12 hover:bg-white/25'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={closeOnboarding}
              className="text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200 whitespace-nowrap"
            >
              Überspringen
            </button>

            <div className="flex items-center gap-1.5">
              {!isFirst && (
                <button
                  type="button"
                  onClick={() => setOnboardingStep(stepIndex - 1)}
                  className="flex items-center gap-1 rounded-md border border-white/12 bg-[#161922] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10 whitespace-nowrap"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Zurück</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (isLast) {
                    closeOnboarding();
                  } else {
                    setOnboardingStep(stepIndex + 1);
                  }
                }}
                className="flex items-center gap-1 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
              >
                <span>{isLast ? 'Loslegen' : 'Weiter'}</span>
                {!isLast && <ChevronRight className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
