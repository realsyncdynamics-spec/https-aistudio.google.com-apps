import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Film,
} from 'lucide-react';
import { useBuilderStore } from '../../store/useBuilderStore';
import { DEFAULT_TIMELINE_KEYFRAMES } from '../../utils/studioCore';
import type { MotionEasing } from '../../types/schema';

export function MotionTimelineDock() {
  const page = useBuilderStore((s) => s.page);
  const selectedSectionId = useBuilderStore((s) => s.selectedSectionId);
  const timelineOpen = useBuilderStore((s) => s.timelineOpen);
  const timelinePlaying = useBuilderStore((s) => s.timelinePlaying);
  const timelineSpeed = useBuilderStore((s) => s.timelineSpeed);
  const scrollPreviewProgress = useBuilderStore((s) => s.scrollPreviewProgress);
  const reducedMotion = useBuilderStore((s) => s.reducedMotion);

  const setTimelineOpen = useBuilderStore((s) => s.setTimelineOpen);
  const setTimelinePlaying = useBuilderStore((s) => s.setTimelinePlaying);
  const setTimelineSpeed = useBuilderStore((s) => s.setTimelineSpeed);
  const setScrollPreviewProgress = useBuilderStore((s) => s.setScrollPreviewProgress);
  const setReducedMotion = useBuilderStore((s) => s.setReducedMotion);
  const addTimelineKeyframe = useBuilderStore((s) => s.addTimelineKeyframe);
  const updateTimelineKeyframe = useBuilderStore((s) => s.updateTimelineKeyframe);
  const removeTimelineKeyframe = useBuilderStore((s) => s.removeTimelineKeyframe);

  const active3D =
    page.sections.find((s) => s.id === selectedSectionId && s.scene3d) ??
    page.sections.find((s) => Boolean(s.scene3d));

  const keyframes = active3D?.scene3d?.keyframes?.length
    ? active3D.scene3d.keyframes
    : DEFAULT_TIMELINE_KEYFRAMES;

  const [selectedKfId, setSelectedKfId] = useState<string | null>(
    keyframes[0]?.id ?? null,
  );
  const progressRef = useRef(scrollPreviewProgress);
  progressRef.current = scrollPreviewProgress;

  // Frame-rate independent animation loop for timeline playback
  useEffect(() => {
    if (!timelinePlaying || reducedMotion) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const next = (progressRef.current + dt * 0.14 * timelineSpeed) % 1;
      progressRef.current = next;
      setScrollPreviewProgress(Number(next.toFixed(3)));
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [timelinePlaying, timelineSpeed, reducedMotion, setScrollPreviewProgress]);

  if (!active3D?.scene3d) return null;

  const selectedKf =
    keyframes.find((k) => k.id === selectedKfId) ?? keyframes[0] ?? null;

  const handleAddKeyframe = () => {
    const t = Number(scrollPreviewProgress.toFixed(2));
    addTimelineKeyframe(active3D.id, t, `Stopp ${Math.round(t * 100)} %`);
  };

  if (!timelineOpen) {
    return null;
  }

  return (
    <section
      aria-label="Motion Studio Keyframe-Timeline"
      data-testid="motion-timeline-dock"
      className="shrink-0 border-t border-white/[0.08] bg-[#101116] px-4 py-2.5"
    >
      {/* Top Timeline Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Film className="h-3.5 w-3.5 text-blue-400" />
          <span className="text-xs font-semibold text-zinc-100 whitespace-nowrap">
            Motion Timeline
          </span>
          <span className="text-[11px] text-zinc-400 truncate max-w-[180px]">
            {active3D.label}
          </span>

          <div className="ml-2 flex items-center gap-1 rounded-md border border-white/10 bg-[#161820] p-0.5">
            <button
              type="button"
              disabled={reducedMotion}
              onClick={() => setTimelinePlaying(!timelinePlaying)}
              aria-label={timelinePlaying ? 'Timeline pausieren' : 'Timeline abspielen'}
              className="flex h-6 items-center gap-1 rounded bg-blue-600 px-2 text-[11px] font-medium text-white hover:bg-blue-500 disabled:opacity-40 whitespace-nowrap"
            >
              {timelinePlaying ? (
                <>
                  <Pause className="h-3 w-3" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" />
                  <span>Abspielen</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setTimelinePlaying(false);
                setScrollPreviewProgress(0);
              }}
              aria-label="Timeline zurücksetzen"
              title="Auf 0 % zurücksetzen"
              className="flex h-6 w-6 items-center justify-center rounded text-zinc-300 hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
            </button>

            {([0.5, 1, 2] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setTimelineSpeed(spd)}
                className={`h-6 rounded px-1.5 font-mono text-[10px] transition-colors ${
                  timelineSpeed === spd
                    ? 'bg-white/15 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-300 whitespace-nowrap">
            <input
              type="checkbox"
              checked={reducedMotion}
              onChange={(e) => setReducedMotion(e.target.checked)}
              className="h-3.5 w-3.5 accent-blue-500"
            />
            <span>Reduzierte Bewegung</span>
          </label>

          <button
            type="button"
            onClick={handleAddKeyframe}
            className="flex items-center gap-1 rounded-md border border-white/12 bg-[#171922] px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-blue-500/50 hover:text-white whitespace-nowrap"
          >
            <Plus className="h-3 w-3 text-blue-400" />
            <span>Keyframe bei {Math.round(scrollPreviewProgress * 100)} %</span>
          </button>

          <button
            type="button"
            onClick={() => setTimelineOpen(false)}
            aria-label="Timeline einklappen"
            className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            {timelineOpen ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Track + Keyframe Markers + Inspector Strip */}
      <div className="mt-2.5 grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-center">
        {/* Scrubber Track */}
        <div className="lg:col-span-7 space-y-1.5">
          <div className="relative flex items-center gap-2">
            <span className="w-10 font-mono text-[11px] text-zinc-300 tabular-nums">
              {Math.round(scrollPreviewProgress * 100)} %
            </span>
            <div className="relative flex-1">
              <input
                type="range"
                aria-label="Motion Timeline Fortschritt"
                min={0}
                max={100}
                step={1}
                value={Math.round(scrollPreviewProgress * 100)}
                onChange={(e) => {
                  setTimelinePlaying(false);
                  setScrollPreviewProgress(parseInt(e.target.value, 10) / 100);
                }}
                className="studio-slider w-full"
              />
              {/* Keyframe Pins */}
              <div className="relative mt-1 h-5">
                {keyframes.map((kf) => {
                  const isSel = selectedKf?.id === kf.id;
                  return (
                    <button
                      key={kf.id}
                      type="button"
                      onClick={() => {
                        setSelectedKfId(kf.id);
                        setScrollPreviewProgress(kf.time);
                      }}
                      style={{ left: `${Math.min(96, Math.max(0, kf.time * 100))}%` }}
                      title={`${kf.label} (${Math.round(kf.time * 100)} %)`}
                      className={`absolute -translate-x-1/2 rounded border px-1.5 py-0.5 font-mono text-[10px] transition-colors whitespace-nowrap ${
                        isSel
                          ? 'border-blue-400 bg-blue-600 text-white z-10'
                          : 'border-white/15 bg-[#191C26] text-zinc-300 hover:border-blue-400/60'
                      }`}
                    >
                      {Math.round(kf.time * 100)}%
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Selected Keyframe Inline Editor */}
        {selectedKf && (
          <div className="lg:col-span-5 flex flex-wrap items-center justify-end gap-2 rounded-md border border-white/[0.08] bg-[#151720] px-2.5 py-1.5 text-[11px]">
            <span className="font-medium text-zinc-200 truncate max-w-[90px]">
              {selectedKf.label}
            </span>
            <label className="flex items-center gap-1 text-zinc-400">
              <span>RotY</span>
              <input
                type="number"
                step={0.1}
                value={selectedKf.rotationY}
                onChange={(e) =>
                  updateTimelineKeyframe(active3D.id, selectedKf.id, {
                    rotationY: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-14 rounded border border-white/10 bg-[#101116] px-1.5 py-0.5 font-mono text-[11px] text-zinc-100"
              />
            </label>
            <label className="flex items-center gap-1 text-zinc-400">
              <span>Zoom</span>
              <input
                type="number"
                step={0.05}
                min={0.6}
                max={1.8}
                value={selectedKf.cameraZoom}
                onChange={(e) =>
                  updateTimelineKeyframe(active3D.id, selectedKf.id, {
                    cameraZoom: parseFloat(e.target.value) || 1,
                  })
                }
                className="w-14 rounded border border-white/10 bg-[#101116] px-1.5 py-0.5 font-mono text-[11px] text-zinc-100"
              />
            </label>
            <label className="flex items-center gap-1 text-zinc-400">
              <span>Expl.</span>
              <input
                type="number"
                step={0.1}
                min={0}
                max={1}
                value={selectedKf.explodedAmount}
                onChange={(e) =>
                  updateTimelineKeyframe(active3D.id, selectedKf.id, {
                    explodedAmount: Math.max(0, Math.min(1, parseFloat(e.target.value) || 0)),
                  })
                }
                className="w-12 rounded border border-white/10 bg-[#101116] px-1.5 py-0.5 font-mono text-[11px] text-zinc-100"
              />
            </label>
            <select
              aria-label="Keyframe Easing"
              value={selectedKf.easing}
              onChange={(e) =>
                updateTimelineKeyframe(active3D.id, selectedKf.id, {
                  easing: e.target.value as MotionEasing,
                })
              }
              className="rounded border border-white/10 bg-[#101116] px-1.5 py-0.5 text-[10px] text-zinc-200"
            >
              <option value="easeOutExpo">Expo</option>
              <option value="easeInOutCubic">Cubic</option>
              <option value="springSoft">Spring</option>
              <option value="linear">Linear</option>
            </select>
            {keyframes.length > 2 && (
              <button
                type="button"
                aria-label="Keyframe löschen"
                onClick={() => removeTimelineKeyframe(active3D.id, selectedKf.id)}
                className="rounded p-1 text-zinc-500 hover:bg-red-500/15 hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
