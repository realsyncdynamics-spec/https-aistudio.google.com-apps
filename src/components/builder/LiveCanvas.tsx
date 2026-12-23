import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useBuilderStore } from '../../store/useBuilderStore';
import { getSurfaceTokens } from '../../utils/designConcepts';
import { SectionRenderer } from '../sections/SectionRenderer';
import { FreeformCanvas } from '../freeform/FreeformCanvas';

gsap.registerPlugin(ScrollTrigger);

const DENSITY_MAX_WIDTH = {
  narrow: 'max-w-5xl',
  standard: 'max-w-6xl',
  wide: 'max-w-7xl',
};

const RADIUS_BTN = {
  sharp: 'rounded-sm',
  medium: 'rounded-lg',
  soft: 'rounded-xl',
};

export function LiveCanvas() {
  const page = useBuilderStore((s) => s.page);
  const selectedSectionId = useBuilderStore((s) => s.selectedSectionId);
  const selectedNodeId = useBuilderStore((s) => s.selectedNodeId);
  const builderMode = useBuilderStore((s) => s.builderMode);
  const viewport = useBuilderStore((s) => s.viewport);
  const motionReplayKey = useBuilderStore((s) => s.motionReplayKey);
  const scrollPreviewProgress = useBuilderStore((s) => s.scrollPreviewProgress);
  const graphicsQuality = useBuilderStore((s) => s.graphicsQuality);
  const reducedMotion = useBuilderStore((s) => s.reducedMotion);

  const selectSection = useBuilderStore((s) => s.selectSection);
  const selectNode = useBuilderStore((s) => s.selectNode);
  const applyGraphOp = useBuilderStore((s) => s.applyGraphOp);
  const updateSectionContent = useBuilderStore((s) => s.updateSectionContent);
  const updateSectionScene3D = useBuilderStore((s) => s.updateSectionScene3D);
  const updateSectionMaterial3D = useBuilderStore((s) => s.updateSectionMaterial3D);
  const updateSectionInteractive3D = useBuilderStore((s) => s.updateSectionInteractive3D);
  const reorderSections = useBuilderStore((s) => s.reorderSections);
  const duplicateSection = useBuilderStore((s) => s.duplicateSection);
  const removeSection = useBuilderStore((s) => s.removeSection);
  const setScrollPreviewProgress = useBuilderStore((s) => s.setScrollPreviewProgress);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Wire GSAP ScrollTrigger to the isolated preview scroll container
  useEffect(() => {
    const scroller = scrollerRef.current;
    const content = contentRef.current;
    if (!scroller || !content) return;

    const trigger = ScrollTrigger.create({
      scroller,
      trigger: content,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        setScrollPreviewProgress(Number(self.progress.toFixed(3)));
      },
    });

    return () => {
      trigger.kill();
    };
  }, [page.id, page.sections.length, viewport, builderMode, setScrollPreviewProgress]);

  const isEditMode = builderMode === 'edit';

  if (page.canvasMode === 'freeform' && page.creativeGraph) {
    return (
      <FreeformCanvas
        graph={page.creativeGraph}
        viewport={viewport}
        isEditMode={isEditMode}
        selectedNodeId={selectedNodeId}
        scrollProgress={scrollPreviewProgress}
        graphicsQuality={graphicsQuality}
        reducedMotion={reducedMotion}
        onSelectNode={selectNode}
        onApplyOp={applyGraphOp}
        onScrollProgressChange={setScrollPreviewProgress}
      />
    );
  }

  const frameWidthClass =
    viewport === 'mobile'
      ? 'w-[390px] max-w-full'
      : viewport === 'tablet'
        ? 'w-[768px] max-w-full'
        : 'w-full';

  const headerTokens = getSurfaceTokens(
    page.theme.backgroundColor,
    page.theme.surfaceColor || page.theme.backgroundColor,
    page.theme.textColor,
    page.theme.accentColor,
    false,
  );

  const containerWidth =
    DENSITY_MAX_WIDTH[page.theme.containerDensity ?? 'standard'] ?? 'max-w-6xl';
  const btnRadius = RADIUS_BTN[page.theme.borderRadius] ?? 'rounded-lg';

  return (
    <main
      aria-label="Interaktive Seiten-Vorschau"
      className="relative flex flex-1 flex-col overflow-hidden bg-[#07080B]"
    >
      {/* Isolated Scroll Container */}
      <div
        ref={scrollerRef}
        data-testid="live-canvas-scroller"
        className={`flex-1 overflow-y-auto ${
          isEditMode ? 'p-3 lg:p-4' : 'p-0'
        }`}
        style={
          isEditMode
            ? {
                backgroundImage:
                  'radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }
            : undefined
        }
      >
        {/* Responsive Device Frame */}
        <div
          ref={contentRef}
          data-testid="live-canvas-frame"
          data-viewport={viewport}
          data-mode={builderMode}
          data-concept={page.theme.designConcept ?? 'custom'}
          data-composition={page.theme.layoutComposition ?? 'split-balanced'}
          style={{
            backgroundColor: page.theme.backgroundColor,
            color: page.theme.textColor,
            fontFamily: `'${page.theme.fontBody}', system-ui, sans-serif`,
          }}
          className={`mx-auto min-h-full transition-[width] duration-200 ${frameWidthClass} ${
            isEditMode
              ? 'overflow-hidden rounded-xl border border-white/12 shadow-2xl'
              : ''
          }`}
        >
          {/* Generated Website Sticky 3-Zone Top Bar */}
          <header
            style={{
              backgroundColor: headerTokens.headerBg,
              borderColor: headerTokens.borderColor,
            }}
            className="sticky top-0 z-10 border-b backdrop-blur-md"
          >
            <div
              className={`mx-auto flex ${containerWidth} items-center justify-between gap-4 px-5 py-4 min-w-0`}
            >
              <span
                className="min-w-0 truncate text-base font-bold tracking-tight"
                style={{
                  fontFamily: `'${page.theme.fontDisplay}', serif`,
                  color: headerTokens.primaryText,
                }}
              >
                {page.brandName}
              </span>

              {viewport !== 'mobile' && (
                <nav
                  aria-label="Seiten-Navigation"
                  className="hidden md:flex items-center gap-4 min-w-0 overflow-hidden text-xs font-medium"
                  style={{ color: headerTokens.navLinkColor }}
                >
                  {page.navLinks.map((link) => (
                    <a
                      key={link.label}
                      href={link.href}
                      onClick={(e) => isEditMode && e.preventDefault()}
                      className="transition-opacity hover:opacity-75 whitespace-nowrap shrink-0"
                    >
                      {link.label}
                    </a>
                  ))}
                </nav>
              )}

              <button
                type="button"
                onClick={(e) => isEditMode && e.preventDefault()}
                style={{
                  backgroundColor: page.theme.accentColor,
                  color: headerTokens.ctaText,
                }}
                className={`${btnRadius} px-3.5 py-2 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap shrink-0`}
              >
                {page.navCtaLabel}
              </button>
            </div>
          </header>

          {/* Sections Stack */}
          <div>
            {page.sections.map((section, index) => (
              <SectionRenderer
                key={section.id}
                section={section}
                index={index}
                total={page.sections.length}
                assets={page.assets}
                theme={page.theme}
                viewport={viewport}
                isSelected={section.id === selectedSectionId}
                isEditMode={isEditMode}
                motionReplayKey={motionReplayKey}
                scrollProgress={scrollPreviewProgress}
                graphicsQuality={graphicsQuality}
                reducedMotion={reducedMotion}
                onSelect={() => selectSection(section.id)}
                onSelect3D={() => selectSection(section.id, 'scene3d')}
                onUpdateContent={(patch) => updateSectionContent(section.id, patch)}
                onUpdateScene3D={(patch) => updateSectionScene3D(section.id, patch)}
                onUpdateMaterial3D={(patch) => updateSectionMaterial3D(section.id, patch)}
                onUpdateInteractive3D={(patch) =>
                  updateSectionInteractive3D(section.id, patch)
                }
                onMoveUp={() => reorderSections(index, index - 1)}
                onMoveDown={() => reorderSections(index, index + 1)}
                onDuplicate={() => duplicateSection(section.id)}
                onDelete={() => removeSection(section.id)}
              />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
