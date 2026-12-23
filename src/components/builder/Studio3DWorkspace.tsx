import { useCallback, useRef, useState } from 'react';
import {
  Move,
  RotateCw,
  Maximize2,
  MousePointer2,
  Grid3X3,
  Axis3D,
  Camera,
  Box,
  DoorOpen,
  Lightbulb,
  SlidersHorizontal,
  ArrowLeft,
} from 'lucide-react';
import { useBuilderStore } from '../../store/useBuilderStore';
import { Scene3DViewport } from '../canvas3d/Scene3DViewport';
import {
  CAMERA_PRESETS,
  CAR_CALIPER_SWATCHES,
  CAR_INTERIOR_SWATCHES,
  CAR_PAINT_SWATCHES,
  DEFAULT_INTERACTIVE_3D,
  PROVENANCE_LABELS,
  SHOWROOM_ENVIRONMENTS,
  isRealCarModel,
} from '../../utils/studioCore';
import type {
  CameraPresetId,
  CarPaintFinish,
  EnvironmentPreset,
  ShowroomEnvironment,
  TransformGizmoMode,
} from '../../types/schema';

export function Studio3DWorkspace() {
  const page = useBuilderStore((s) => s.page);
  const selectedSectionId = useBuilderStore((s) => s.selectedSectionId);
  const scrollPreviewProgress = useBuilderStore((s) => s.scrollPreviewProgress);
  const graphicsQuality = useBuilderStore((s) => s.graphicsQuality);
  const reducedMotion = useBuilderStore((s) => s.reducedMotion);

  const setWorkspaceView = useBuilderStore((s) => s.setWorkspaceView);
  const updateSectionScene3D = useBuilderStore((s) => s.updateSectionScene3D);
  const updateSectionMaterial3D = useBuilderStore((s) => s.updateSectionMaterial3D);
  const updateSectionInteractive3D = useBuilderStore((s) => s.updateSectionInteractive3D);
  const addMediaAsset = useBuilderStore((s) => s.addMediaAsset);
  const showNotice = useBuilderStore((s) => s.showNotice);

  const [gizmoMode, setGizmoMode] = useState<TransformGizmoMode>('none');
  const [showGrid, setShowGrid] = useState(true);
  const [showAxes, setShowAxes] = useState(false);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const captureRef = useRef<(() => string | null) | null>(null);

  const targetSection =
    page.sections.find((s) => s.id === selectedSectionId && Boolean(s.scene3d)) ??
    page.sections.find((s) => Boolean(s.scene3d));

  const handleRegisterCapture = useCallback((fn: (() => string | null) | null) => {
    captureRef.current = fn;
  }, []);

  if (!targetSection || !targetSection.scene3d) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center bg-[#08090D] p-8 text-center">
        <Box className="h-10 w-10 text-zinc-600" />
        <h2 className="mt-3 text-sm font-semibold text-zinc-200">
          Keine aktive 3D-Szene in diesem Projekt
        </h2>
        <p className="mt-1 max-w-md text-xs text-zinc-400">
          Füge links unter „3D Studio“ ein Modell hinzu oder wähle ein 3D-Starter-Template.
        </p>
        <button
          type="button"
          onClick={() => setWorkspaceView('website')}
          className="mt-4 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
        >
          Zurück zum Website-Canvas
        </button>
      </main>
    );
  }

  const scene = targetSection.scene3d;
  const interactive = { ...DEFAULT_INTERACTIVE_3D, ...(scene.interactive ?? {}) };
  const provenance = PROVENANCE_LABELS[scene.provenance ?? 'procedural-studio'];
  const screenAsset = scene.screenAssetId
    ? page.assets.find((a) => a.id === scene.screenAssetId)
    : undefined;

  const handleRenderToImage = () => {
    const dataUrl = captureRef.current?.();
    if (!dataUrl) {
      showNotice('3D-Snapshot nicht verfügbar (WebGL erforderlich).');
      return;
    }
    const stamp = new Date().toLocaleTimeString('de-DE', {
      hour: '2-digit',
      minute: '2-digit',
    });
    addMediaAsset(`3D-Render ${scene.customModelName || scene.modelType} (${stamp})`, dataUrl, 'render-3d');
    showNotice('Render-to-Image in der Medienbibliothek gespeichert');
  };

  return (
    <main
      aria-label="3D Studio Viewport"
      data-testid="studio-3d-workspace"
      className="relative flex flex-1 flex-col overflow-hidden bg-[#08090D]"
    >
      {/* Top Compact 3D Studio Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0F1117] px-3 py-2">
        {/* Left: Back to Website + Transform Tools */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setWorkspaceView('website')}
            className="flex h-7 items-center gap-1.5 rounded-md border border-white/10 bg-[#171922] px-2.5 text-[11px] font-medium text-zinc-200 hover:border-white/25 hover:text-white whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Website</span>
          </button>

          <div
            role="group"
            aria-label="Transformationswerkzeuge"
            className="flex items-center gap-0.5 rounded-md border border-white/10 bg-[#141720] p-0.5"
          >
            {(
              [
                { id: 'none', label: 'Kamera / Auswahl', icon: MousePointer2 },
                { id: 'translate', label: 'Verschieben', icon: Move },
                { id: 'rotate', label: 'Drehen', icon: RotateCw },
                { id: 'scale', label: 'Skalieren', icon: Maximize2 },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                title={label}
                aria-label={label}
                aria-pressed={gizmoMode === id}
                onClick={() => setGizmoMode(id)}
                className={`flex h-6 w-7 items-center justify-center rounded transition-colors ${
                  gizmoMode === id
                    ? 'bg-blue-600 text-white'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>

          {/* Projection & Helpers */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                updateSectionScene3D(targetSection.id, {
                  cameraProjection:
                    scene.cameraProjection === 'orthographic'
                      ? 'perspective'
                      : 'orthographic',
                })
              }
              aria-pressed={scene.cameraProjection === 'orthographic'}
              className="h-7 rounded-md border border-white/10 bg-[#171922] px-2 text-[11px] font-medium text-zinc-300 hover:border-white/25 hover:text-white whitespace-nowrap"
            >
              {scene.cameraProjection === 'orthographic' ? 'Orthografisch' : 'Perspektivisch'}
            </button>
            <button
              type="button"
              onClick={() => setShowGrid((v) => !v)}
              aria-label="Raster umschalten"
              aria-pressed={showGrid}
              title="Raster"
              className={`flex h-7 w-7 items-center justify-center rounded-md border transition-colors ${
                showGrid
                  ? 'border-blue-500/50 bg-blue-500/15 text-blue-200'
                  : 'border-white/10 bg-[#171922] text-zinc-400 hover:text-white'
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowAxes((v) => !v)}
              aria-label="Koordinatenachsen umschalten"
              aria-pressed={showAxes}
              title="Koordinatenachsen"
              className={`flex h-7 w-7 items-center justify-center rounded-md border transition-colors ${
                showAxes
                  ? 'border-blue-500/50 bg-blue-500/15 text-blue-200'
                  : 'border-white/10 bg-[#171922] text-zinc-400 hover:text-white'
              }`}
            >
              <Axis3D className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Center/Right: Showroom + Lighting + Camera Presets + Render-to-Image */}
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label="3D Studio Showroom"
            value={scene.showroom ?? 'none'}
            onChange={(e) =>
              updateSectionScene3D(targetSection.id, {
                showroom: e.target.value as ShowroomEnvironment,
              })
            }
            className="h-7 rounded-md border border-white/10 bg-[#171922] px-2 text-[11px] text-zinc-200 outline-none focus:border-blue-500"
          >
            {SHOWROOM_ENVIRONMENTS.map((sr) => (
              <option key={sr.id} value={sr.id}>
                {sr.name}
              </option>
            ))}
          </select>

          <select
            aria-label="3D Studio Lichtstimmung"
            value={scene.envPreset}
            onChange={(e) =>
              updateSectionScene3D(targetSection.id, {
                envPreset: e.target.value as EnvironmentPreset,
              })
            }
            className="h-7 rounded-md border border-white/10 bg-[#171922] px-2 text-[11px] text-zinc-200 outline-none focus:border-blue-500"
          >
            <option value="studio">Licht: Studio</option>
            <option value="city">Licht: City</option>
            <option value="sunset">Licht: Sunset</option>
            <option value="night">Licht: Night</option>
          </select>

          <div className="hidden xl:flex items-center gap-1 rounded-md border border-white/10 bg-[#141720] p-0.5">
            {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((presetId) => (
              <button
                key={presetId}
                type="button"
                onClick={() =>
                  updateSectionScene3D(targetSection.id, { cameraPreset: presetId })
                }
                aria-pressed={(scene.cameraPreset ?? 'hero') === presetId}
                className={`rounded px-2 py-1 text-[10px] font-medium transition-colors whitespace-nowrap ${
                  (scene.cameraPreset ?? 'hero') === presetId
                    ? 'bg-white/15 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {CAMERA_PRESETS[presetId].label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleRenderToImage}
            className="flex h-7 items-center gap-1.5 rounded-md border border-blue-500/40 bg-blue-600/20 px-2.5 text-[11px] font-medium text-blue-100 hover:bg-blue-600/35 whitespace-nowrap"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Render-to-Image</span>
          </button>
        </div>
      </div>

      {/* Unobstructed Central 3D Viewport */}
      <div className="relative flex-1 overflow-hidden">
        <Scene3DViewport
          config={scene}
          screenImageUrl={screenAsset?.src}
          scrollProgress={scrollPreviewProgress}
          isPreviewMode={false}
          studioMode
          gizmoMode={gizmoMode}
          showGrid={showGrid}
          showAxes={showAxes}
          graphicsQuality={graphicsQuality}
          reducedMotion={reducedMotion}
          activeHotspotId={activeHotspotId}
          onSelectHotspot={setActiveHotspotId}
          onTransformChange={(transform) =>
            updateSectionScene3D(targetSection.id, { transform })
          }
          onModelStats={(stats) => {
            if (scene.importedMeta) {
              updateSectionScene3D(targetSection.id, {
                importedMeta: {
                  ...scene.importedMeta,
                  meshCount: stats.meshCount,
                  triangleCount: stats.triangleCount,
                },
              });
            }
          }}
          onRegisterCapture={handleRegisterCapture}
          className="rounded-none"
        />

        {/* Minimal Top-Left Provenance & Scene Spec Label (Unboxed, No Clutter) */}
        <div className="pointer-events-none absolute left-4 top-3 flex items-center gap-2 rounded-md border border-white/10 bg-[#0d1018]/90 px-2.5 py-1 text-[11px] text-zinc-300">
          <span className="font-medium text-white">
            {scene.customModelName || targetSection.label}
          </span>
          <span aria-hidden="true" className="text-zinc-600">
            ·
          </span>
          <span>{provenance.badge}</span>
          {scene.importedMeta?.triangleCount ? (
            <>
              <span aria-hidden="true" className="text-zinc-600">
                ·
              </span>
              <span className="font-mono tabular-nums text-zinc-400">
                {scene.importedMeta.triangleCount.toLocaleString('de-DE')} Dreiecke
              </span>
            </>
          ) : null}
        </div>
      </div>

      {/* Compact Bottom Product Configurator Bar (Domain-Specific Interactive Controls) */}
      {(isRealCarModel(scene.modelType) ||
        scene.modelType === 'custom-glb' ||
        scene.modelType === 'artisan-table' ||
        scene.modelType === 'industrial-turbine' ||
        scene.modelType === 'luxury-chronograph') && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/[0.08] bg-[#0F1117] px-4 py-2 text-xs">
          {isRealCarModel(scene.modelType) && (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-zinc-400">Lack</span>
                  <div className="flex items-center gap-1">
                    {CAR_PAINT_SWATCHES.map((swatch) => (
                      <button
                        key={swatch.hex}
                        type="button"
                        title={swatch.label}
                        aria-label={`Lackfarbe ${swatch.label}`}
                        onClick={() =>
                          updateSectionMaterial3D(targetSection.id, {
                            color: swatch.hex,
                            metalness: 0.86,
                            roughness: 0.2,
                            clearcoat: 1,
                          })
                        }
                        style={{ backgroundColor: swatch.hex }}
                        className={`h-5 w-5 rounded-full border transition-transform hover:scale-110 ${
                          scene.material.color.toLowerCase() === swatch.hex.toLowerCase()
                            ? 'border-white ring-2 ring-blue-500/60'
                            : 'border-white/25'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1 rounded-md border border-white/10 bg-[#141720] p-0.5">
                  {(
                    [
                      { id: 'metallic', label: 'Metallic' },
                      { id: 'matte', label: 'Satin Matt' },
                      { id: 'chrome', label: 'Chrom' },
                    ] as { id: CarPaintFinish; label: string }[]
                  ).map((fin) => (
                    <button
                      key={fin.id}
                      type="button"
                      onClick={() =>
                        updateSectionInteractive3D(targetSection.id, {
                          paintFinish: fin.id,
                        })
                      }
                      aria-pressed={(interactive.paintFinish ?? 'metallic') === fin.id}
                      className={`rounded px-2 py-0.5 text-[10px] font-medium whitespace-nowrap ${
                        (interactive.paintFinish ?? 'metallic') === fin.id
                          ? 'bg-blue-600 text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {fin.label}
                    </button>
                  ))}
                </div>

                {scene.modelType === 'ferrari-458' && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-zinc-400">Bremse</span>
                    {CAR_CALIPER_SWATCHES.map((cal) => (
                      <button
                        key={cal.hex}
                        type="button"
                        title={`Bremssattel ${cal.label}`}
                        aria-label={`Bremssattel ${cal.label}`}
                        onClick={() =>
                          updateSectionInteractive3D(targetSection.id, {
                            caliperColor: cal.hex,
                          })
                        }
                        style={{ backgroundColor: cal.hex }}
                        className={`h-4 w-4 rounded-full border transition-transform hover:scale-110 ${
                          (interactive.caliperColor ?? '#eab308').toLowerCase() ===
                          cal.hex.toLowerCase()
                            ? 'border-white ring-2 ring-blue-500/60'
                            : 'border-white/25'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {scene.modelType === 'automotive-coupe' ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        updateSectionInteractive3D(targetSection.id, {
                          doorsOpen: !interactive.doorsOpen,
                        })
                      }
                      aria-pressed={interactive.doorsOpen}
                      className={`flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium whitespace-nowrap ${
                        interactive.doorsOpen
                          ? 'border-blue-500/60 bg-blue-600/20 text-blue-100'
                          : 'border-white/10 bg-[#171922] text-zinc-300 hover:text-white'
                      }`}
                    >
                      <DoorOpen className="h-3.5 w-3.5" />
                      <span>{interactive.doorsOpen ? 'Türen schließen' : 'Türen öffnen'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSectionInteractive3D(targetSection.id, {
                          hoodOpen: !interactive.hoodOpen,
                        })
                      }
                      aria-pressed={interactive.hoodOpen}
                      className={`flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium whitespace-nowrap ${
                        interactive.hoodOpen
                          ? 'border-blue-500/60 bg-blue-600/20 text-blue-100'
                          : 'border-white/10 bg-[#171922] text-zinc-300 hover:text-white'
                      }`}
                    >
                      <span>{interactive.hoodOpen ? 'Haube schließen' : 'Motorhaube öffnen'}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        updateSectionInteractive3D(targetSection.id, {
                          wheelsSpinning: !interactive.wheelsSpinning,
                        })
                      }
                      aria-pressed={Boolean(interactive.wheelsSpinning)}
                      className={`flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium whitespace-nowrap ${
                        interactive.wheelsSpinning
                          ? 'border-blue-500/60 bg-blue-600/20 text-blue-100'
                          : 'border-white/10 bg-[#171922] text-zinc-300 hover:text-white'
                      }`}
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      <span>{interactive.wheelsSpinning ? 'Räder stoppen' : 'Fahrt-Modus'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const curr = interactive.steerAngle ?? 0;
                        const next = curr > 0.1 ? -0.26 : curr < -0.1 ? 0 : 0.26;
                        updateSectionInteractive3D(targetSection.id, { steerAngle: next });
                      }}
                      className="flex h-7 items-center gap-1 rounded-md border border-white/10 bg-[#171922] px-2.5 text-[11px] font-medium text-zinc-300 hover:text-white whitespace-nowrap"
                    >
                      <span>Lenkung</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() =>
                    updateSectionInteractive3D(targetSection.id, {
                      headlightsOn: !interactive.headlightsOn,
                    })
                  }
                  aria-pressed={interactive.headlightsOn}
                  className={`flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium whitespace-nowrap ${
                    interactive.headlightsOn
                      ? 'border-amber-400/50 bg-amber-500/15 text-amber-100'
                      : 'border-white/10 bg-[#171922] text-zinc-300 hover:text-white'
                  }`}
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  <span>Licht</span>
                </button>

                <select
                  aria-label="Felgen-Finish"
                  value={interactive.wheelFinish}
                  onChange={(e) =>
                    updateSectionInteractive3D(targetSection.id, {
                      wheelFinish: e.target.value as
                        | 'silver'
                        | 'anthracite'
                        | 'bronze'
                        | 'black-gloss',
                    })
                  }
                  className="h-7 rounded-md border border-white/10 bg-[#171922] px-2 text-[11px] text-zinc-200 outline-none"
                >
                  <option value="silver">Felge: Sport-Silber</option>
                  <option value="anthracite">Felge: Anthrazit Matt</option>
                  <option value="bronze">Felge: Bronze Forged</option>
                  <option value="black-gloss">Felge: Schwarz Glanz</option>
                </select>

                {scene.modelType === 'ferrari-458' && (
                  <select
                    aria-label="Interieur-Leder"
                    value={interactive.interiorColor}
                    onChange={(e) =>
                      updateSectionInteractive3D(targetSection.id, {
                        interiorColor: e.target.value,
                      })
                    }
                    className="h-7 rounded-md border border-white/10 bg-[#171922] px-2 text-[11px] text-zinc-200 outline-none"
                  >
                    {CAR_INTERIOR_SWATCHES.map((int) => (
                      <option key={int.hex} value={int.hex}>
                        Leder: {int.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </>
          )}

          {scene.modelType === 'artisan-table' && (
            <div className="flex items-center gap-3">
              <span className="text-[11px] text-zinc-400">Holzart & Oberfläche</span>
              {(
                [
                  { id: 'oak', label: 'Eiche Natur' },
                  { id: 'walnut', label: 'Nussbaum Geölt' },
                  { id: 'smoked-oak', label: 'Räuchereiche' },
                ] as const
              ).map((wood) => (
                <button
                  key={wood.id}
                  type="button"
                  onClick={() =>
                    updateSectionInteractive3D(targetSection.id, { woodFinish: wood.id })
                  }
                  aria-pressed={interactive.woodFinish === wood.id}
                  className={`h-7 rounded-md border px-3 text-[11px] font-medium whitespace-nowrap ${
                    interactive.woodFinish === wood.id
                      ? 'border-amber-500/60 bg-amber-500/15 text-amber-100'
                      : 'border-white/10 bg-[#171922] text-zinc-300 hover:text-white'
                  }`}
                >
                  {wood.label}
                </button>
              ))}
            </div>
          )}

          {(scene.modelType === 'industrial-turbine' ||
            scene.modelType === 'luxury-chronograph') && (
            <div className="flex w-full max-w-md items-center gap-3">
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-blue-400" />
              <label htmlFor="studio-explode-slider" className="text-[11px] text-zinc-300 whitespace-nowrap">
                Explosionsansicht
              </label>
              <input
                id="studio-explode-slider"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={interactive.explodedAmount}
                onChange={(e) =>
                  updateSectionInteractive3D(targetSection.id, {
                    explodedAmount: parseFloat(e.target.value),
                  })
                }
                className="studio-slider flex-1"
              />
              <span className="w-10 text-right font-mono text-[11px] tabular-nums text-zinc-200">
                {Math.round(interactive.explodedAmount * 100)} %
              </span>
            </div>
          )}
          {scene.modelType === 'custom-glb' && (
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="flex cursor-pointer items-center gap-2 text-[11px] text-zinc-200">
                  <input
                    type="checkbox"
                    checked={Boolean(scene.importedMeta?.overrideMaterial)}
                    onChange={(e) =>
                      updateSectionScene3D(targetSection.id, {
                        importedMeta: {
                          ...(scene.importedMeta ?? {
                            fileName: scene.customModelName || 'Modell.glb',
                            format: scene.customModelFormat || 'glb',
                            fileSizeBytes: 0,
                            provenance: 'oem-cad' as const,
                            licenseNote: '',
                          }),
                          overrideMaterial: e.target.checked,
                        },
                      })
                    }
                    className="h-3.5 w-3.5 accent-blue-500"
                  />
                  <span>PBR-Finish überschreiben</span>
                </label>

                <div className="flex items-center gap-1">
                  {CAR_PAINT_SWATCHES.map((swatch) => (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.label}
                      aria-label={`Finish ${swatch.label}`}
                      onClick={() => {
                        updateSectionScene3D(targetSection.id, {
                          importedMeta: {
                            ...(scene.importedMeta ?? {
                              fileName: scene.customModelName || 'Modell.glb',
                              format: scene.customModelFormat || 'glb',
                              fileSizeBytes: 0,
                              provenance: 'oem-cad' as const,
                              licenseNote: '',
                            }),
                            overrideMaterial: true,
                          },
                        });
                        updateSectionMaterial3D(targetSection.id, {
                          color: swatch.hex,
                          metalness: 0.82,
                          roughness: 0.22,
                          clearcoat: 0.9,
                        });
                      }}
                      style={{ backgroundColor: swatch.hex }}
                      className={`h-5 w-5 rounded-full border transition-transform hover:scale-110 ${
                        scene.material.color.toLowerCase() === swatch.hex.toLowerCase()
                          ? 'border-white ring-2 ring-blue-500/60'
                          : 'border-white/25'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <span className="text-[11px] text-zinc-400">
                Original-Texturen oder Live-PBR für „{scene.customModelName || 'Import-Modell'}“
              </span>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
