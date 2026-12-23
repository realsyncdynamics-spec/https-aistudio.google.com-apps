import { useEffect } from 'react';
import { TopBar } from './components/builder/TopBar';
import { LeftSidebar } from './components/builder/LeftSidebar';
import { LiveCanvas } from './components/builder/LiveCanvas';
import { Studio3DWorkspace } from './components/builder/Studio3DWorkspace';
import { RightInspector } from './components/builder/RightInspector';
import { MotionTimelineDock } from './components/builder/MotionTimelineDock';
import { ImageEditorModal } from './components/editor/ImageEditorModal';
import { MagicGenerateModal } from './components/modals/MagicGenerateModal';
import { ExportModal } from './components/modals/ExportModal';
import { OnboardingTour } from './components/modals/OnboardingTour';
import { useBuilderStore } from './store/useBuilderStore';

export default function App() {
  const builderMode = useBuilderStore((s) => s.builderMode);
  const workspaceView = useBuilderStore((s) => s.workspaceView);
  const notice = useBuilderStore((s) => s.notice);
  const clearNotice = useBuilderStore((s) => s.clearNotice);
  const hydrateModelLibrary = useBuilderStore((s) => s.hydrateModelLibrary);

  useEffect(() => {
    void hydrateModelLibrary();
  }, [hydrateModelLibrary]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => clearNotice(), 3200);
    return () => window.clearTimeout(timer);
  }, [notice, clearNotice]);

  const show3DStudio = builderMode === 'edit' && workspaceView === 'studio3d';

  return (
    <div
      data-testid="studio-workspace"
      data-mode={builderMode}
      data-workspace={workspaceView}
      className="flex h-screen w-screen flex-col overflow-hidden bg-[#0B0C10] text-zinc-100"
    >
      <TopBar />

      <div className="flex flex-1 overflow-hidden">
        {builderMode === 'edit' && <LeftSidebar />}
        {show3DStudio ? <Studio3DWorkspace /> : <LiveCanvas />}
        {builderMode === 'edit' && <RightInspector />}
      </div>

      {builderMode === 'edit' && <MotionTimelineDock />}

      {/* Modals & Onboarding */}
      <ImageEditorModal />
      <MagicGenerateModal />
      <ExportModal />
      <OnboardingTour />

      {/* Subtle Action Toast */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-white/15 bg-[#151822] px-4 py-2 text-xs font-medium text-zinc-100 shadow-xl"
        >
          {notice}
        </div>
      )}
    </div>
  );
}
