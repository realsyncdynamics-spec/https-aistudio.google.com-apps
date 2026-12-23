import { useState } from 'react';
import { Palette, Type, Sparkles, Box } from 'lucide-react';
import { useBuilderStore } from '../../store/useBuilderStore';
import { ColorStudioPanel } from './ColorStudioPanel';
import { TypographyStudioPanel } from './TypographyStudioPanel';
import { EffectsStudioPanel } from './EffectsAndLayersPanels';
import { createColorValue, createSolidSurface } from '../../utils/colorEngine';
import type { EnvironmentPreset, Model3DType } from '../../types/schema';

type FreeformInspectorTab = 'color' | 'type' | 'effects' | 'scene3d';

const MODEL_OPTIONS: { id: Model3DType; label: string }[] = [
  { id: 'ferrari-458', label: 'Ferrari 458 Italia (Draco GLB)' },
  { id: 'gt-classic-rally', label: 'Classic GT Rallye (GLB)' },
  { id: 'artisan-table', label: 'Massivholz-Esstisch' },
  { id: 'architecture-villa', label: 'Architektur-Villa' },
  { id: 'industrial-turbine', label: 'Industrie-Turbine H2' },
  { id: 'luxury-chronograph', label: 'Luxus-Chronograph' },
  { id: 'kinetic-sculpture', label: 'Kinetische Lichtskulptur' },
  { id: 'glass-torus', label: 'Optischer Glas-Torus' },
];

export function FreeformInspector() {
  const [tab, setTab] = useState<FreeformInspectorTab>('color');
  const page = useBuilderStore((s) => s.page);
  const viewport = useBuilderStore((s) => s.viewport);
  const selectedNodeId = useBuilderStore((s) => s.selectedNodeId);
  const applyGraphOp = useBuilderStore((s) => s.applyGraphOp);

  const graph = page.creativeGraph;
  if (!graph) return null;

  const selectedNode = graph.nodes.find((n) => n.id === selectedNodeId) ?? null;
  const first3DNode = graph.nodes.find((n) => n.type === 'scene3d') ?? null;
  const active3DNode =
    selectedNode?.type === 'scene3d' ? selectedNode : first3DNode;

  const availableImages = page.assets.map((a) => ({ label: a.name, url: a.src }));

  return (
    <aside
      aria-label="Freiform Eigenschaften-Inspector"
      data-tour-target="tour-right-inspector"
      data-testid="freeform-right-inspector"
      className="flex h-full w-[312px] shrink-0 flex-col border-l border-white/[0.08] bg-[#101116]"
    >
      <div className="border-b border-white/[0.08] px-3.5 py-2.5">
        <p className="text-[10.5px] text-zinc-400">
          {selectedNode ? `Ebene (${selectedNode.type} · z${selectedNode.zIndex})` : 'Freiform-Canvas'}
        </p>
        <p className="truncate text-xs font-semibold text-zinc-100">
          {selectedNode ? selectedNode.name : graph.creativeDirection.brandName}
        </p>
      </div>

      {/* 4 Focused Creative Studio Tabs */}
      <div className="grid grid-cols-4 gap-1 border-b border-white/[0.08] p-1.5">
        {(
          [
            { id: 'color', label: 'Farbe', icon: Palette },
            { id: 'type', label: 'Typo', icon: Type },
            { id: 'effects', label: 'Effekte', icon: Sparkles },
            { id: 'scene3d', label: '3D', icon: Box },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-pressed={tab === id}
            className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
              tab === id
                ? 'bg-white/12 text-white'
                : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
        {tab === 'color' && (
          <>
            {selectedNode && (selectedNode.type === 'shape' || selectedNode.type === 'button') ? (
              <ColorStudioPanel
                title={`Fläche: ${selectedNode.name}`}
                surface={selectedNode.surface ?? createSolidSurface('#3B82F6')}
                palette={graph.palette}
                onChangeSurface={(surface) =>
                  applyGraphOp({
                    op: 'update_node',
                    nodeId: selectedNode.id,
                    patch: { surface },
                  })
                }
                onChangePalette={(palette) => applyGraphOp({ op: 'set_palette', palette })}
              />
            ) : selectedNode && selectedNode.typography && selectedNode.typography.fillMode === 'gradient' ? (
              <ColorStudioPanel
                title={`Typo-Verlauf: ${selectedNode.name}`}
                surface={
                  selectedNode.typography.gradientSurface ??
                  createSolidSurface(selectedNode.typography.color.hex)
                }
                palette={graph.palette}
                onChangeSurface={(gradientSurface) =>
                  applyGraphOp({
                    op: 'update_node',
                    nodeId: selectedNode.id,
                    patch: {
                      typography: {
                        ...selectedNode.typography!,
                        gradientSurface,
                      },
                    },
                  })
                }
                onChangePalette={(palette) => applyGraphOp({ op: 'set_palette', palette })}
              />
            ) : (
              <ColorStudioPanel
                title="Canvas-Hintergrund & Farbraum"
                surface={graph.background}
                palette={graph.palette}
                onChangeSurface={(surface) =>
                  applyGraphOp({ op: 'set_background', surface })
                }
                onChangePalette={(palette) => applyGraphOp({ op: 'set_palette', palette })}
              />
            )}
          </>
        )}

        {tab === 'type' && (
          <>
            {selectedNode?.typography ? (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label htmlFor="ff-node-text" className="text-[11px] text-zinc-400">
                    Textinhalt
                  </label>
                  <textarea
                    id="ff-node-text"
                    rows={3}
                    value={selectedNode.text ?? ''}
                    onChange={(e) =>
                      applyGraphOp({
                        op: 'update_node',
                        nodeId: selectedNode.id,
                        patch: { text: e.target.value },
                      })
                    }
                    className="w-full resize-none rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
                  />
                </div>
                <TypographyStudioPanel
                  typography={selectedNode.typography}
                  customFonts={graph.customFonts}
                  availableImages={availableImages}
                  onChange={(patch) =>
                    applyGraphOp({
                      op: 'update_node',
                      nodeId: selectedNode.id,
                      patch: {
                        typography: {
                          ...selectedNode.typography!,
                          ...patch,
                        },
                      },
                    })
                  }
                  onAddCustomFont={(font) => applyGraphOp({ op: 'add_custom_font', font })}
                />
              </div>
            ) : (
              <div className="rounded-lg border border-white/10 bg-[#14161F] p-3 text-xs text-zinc-400">
                Wähle auf dem Canvas ein Text-, Pfad-Text- oder Button-Element aus, um Schriftart, Variable Weights, vertikale Schreibrichtung, 3D-Extrusion oder Bild-Masken anzupassen.
              </div>
            )}
          </>
        )}

        {tab === 'effects' && (
          <EffectsStudioPanel
            globalEffects={graph.globalEffects}
            selectedNode={selectedNode}
            viewport={viewport}
            onChangeGlobal={(patch) => applyGraphOp({ op: 'set_global_effects', patch })}
            onChangeNodeEffects={(nodeId, patch) =>
              applyGraphOp({
                op: 'update_node',
                nodeId,
                patch: { effects: { ...(selectedNode?.effects ?? {}), ...patch } as NonNullable<typeof selectedNode>['effects'] },
              })
            }
            onMoveResize={(nodeId, frame) =>
              applyGraphOp({ op: 'move_resize_node', nodeId, viewport, frame })
            }
          />
        )}

        {tab === 'scene3d' && active3DNode?.scene3d && (
          <div className="space-y-3.5">
            <div className="space-y-1">
              <label htmlFor="ff-3d-model" className="text-[11px] text-zinc-400">
                3D-Modell ({active3DNode.name})
              </label>
              <select
                id="ff-3d-model"
                value={active3DNode.scene3d.modelType}
                onChange={(e) =>
                  applyGraphOp({
                    op: 'update_node',
                    nodeId: active3DNode.id,
                    patch: {
                      scene3d: {
                        ...active3DNode.scene3d!,
                        modelType: e.target.value as Model3DType,
                      },
                    },
                  })
                }
                className="w-full rounded border border-white/10 bg-[#171922] px-2 py-1.5 text-xs text-zinc-100"
              >
                {MODEL_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded border border-white/10 bg-[#151720] px-2.5 py-2 text-xs text-zinc-200">
              <span>Transparenter 3D-Canvas (Ebenen-Fusion)</span>
              <input
                type="checkbox"
                checked={active3DNode.sceneTransparent !== false}
                onChange={(e) =>
                  applyGraphOp({
                    op: 'update_node',
                    nodeId: active3DNode.id,
                    patch: { sceneTransparent: e.target.checked },
                  })
                }
                className="h-3.5 w-3.5 accent-blue-500"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label htmlFor="ff-3d-env" className="text-[10.5px] text-zinc-400">
                  Licht-Umgebung
                </label>
                <select
                  id="ff-3d-env"
                  value={active3DNode.scene3d.envPreset}
                  onChange={(e) =>
                    applyGraphOp({
                      op: 'update_node',
                      nodeId: active3DNode.id,
                      patch: {
                        scene3d: {
                          ...active3DNode.scene3d!,
                          envPreset: e.target.value as EnvironmentPreset,
                        },
                      },
                    })
                  }
                  className="w-full rounded border border-white/10 bg-[#171922] px-2 py-1 text-[11px] text-zinc-100"
                >
                  <option value="studio">Studio</option>
                  <option value="city">City</option>
                  <option value="sunset">Sunset</option>
                  <option value="night">Night</option>
                </select>
              </div>
              <div className="space-y-1">
                <span className="text-[10.5px] text-zinc-400">Material-Farbe</span>
                <div className="flex items-center gap-1.5 rounded border border-white/10 bg-[#171922] px-2 py-1">
                  <input
                    aria-label="3D Materialfarbe"
                    type="color"
                    value={active3DNode.scene3d.material.color}
                    onChange={(e) =>
                      applyGraphOp({
                        op: 'update_node',
                        nodeId: active3DNode.id,
                        patch: {
                          scene3d: {
                            ...active3DNode.scene3d!,
                            material: {
                              ...active3DNode.scene3d!.material,
                              color: createColorValue(e.target.value).hex,
                            },
                          },
                        },
                      })
                    }
                    className="h-4 w-6 rounded bg-transparent"
                  />
                  <span className="font-mono text-[10px] text-zinc-300">
                    {active3DNode.scene3d.material.color}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10.5px] text-zinc-400">
                <span>Explosionsansicht</span>
                <span className="font-mono text-zinc-200">
                  {Math.round((active3DNode.scene3d.interactive?.explodedAmount ?? 0) * 100)}%
                </span>
              </div>
              <input
                aria-label="3D Explosionsansicht"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={active3DNode.scene3d.interactive?.explodedAmount ?? 0}
                onChange={(e) =>
                  applyGraphOp({
                    op: 'update_node',
                    nodeId: active3DNode.id,
                    patch: {
                      scene3d: {
                        ...active3DNode.scene3d!,
                        interactive: {
                          doorsOpen: false,
                          hoodOpen: false,
                          headlightsOn: true,
                          wheelFinish: 'anthracite',
                          interiorColor: '#1E293B',
                          woodFinish: 'walnut',
                          ...(active3DNode.scene3d!.interactive ?? {}),
                          explodedAmount: Number(e.target.value),
                        },
                      },
                    },
                  })
                }
                className="studio-slider w-full"
              />
            </div>

            <div className="grid grid-cols-3 gap-1 pt-1">
              {(['hero', 'side', 'top', 'detail', 'low-angle'] as const).map((cam) => (
                <button
                  key={cam}
                  type="button"
                  onClick={() =>
                    applyGraphOp({
                      op: 'update_node',
                      nodeId: active3DNode.id,
                      patch: {
                        scene3d: {
                          ...active3DNode.scene3d!,
                          cameraPreset: cam,
                        },
                      },
                    })
                  }
                  className={`rounded border py-1 text-[10px] font-medium ${
                    active3DNode.scene3d!.cameraPreset === cam
                      ? 'border-blue-500 bg-blue-600/25 text-white'
                      : 'border-white/10 bg-[#151720] text-zinc-300'
                  }`}
                >
                  {cam}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
