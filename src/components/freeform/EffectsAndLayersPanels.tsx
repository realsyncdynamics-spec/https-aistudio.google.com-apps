import { useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  Unlock,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Sparkles,
  Smartphone,
  Wand2,
} from 'lucide-react';
import type {
  ClipShapePreset,
  CreativeGraphDocument,
  CreativeStyleId,
  CssBlendMode,
  DesignNode,
  DesignNodeType,
  GlobalVisualEffectsConfig,
  GraphOperation,
  NodeVisualEffects,
} from '../../types/creativeGraph';
import type { ViewportMode } from '../../types/schema';
import {
  CREATIVE_STYLE_DEFINITIONS,
  DEFAULT_NODE_EFFECTS,
} from '../../utils/creativeGraphEngine';
import { createColorValue, createSolidSurface } from '../../utils/colorEngine';
import { DEFAULT_SCENE_3D } from '../../templates';
import { ArtDirectorPanel } from './ArtDirectorPanel';

function buildNewFreeformNode(type: DesignNodeType, nextZ: number): DesignNode {
  const id = `node-${type}-${Date.now().toString(36)}`;
  const baseFrames = {
    desktop: { x: 180, y: 180, width: 420, height: 140, rotation: 0 },
    tablet: { x: 80, y: 160, width: 360, height: 120, rotation: 0 },
    mobile: { x: 24, y: 160, width: 342, height: 120, rotation: 0 },
  };

  if (type === 'text') {
    return {
      id,
      name: 'Neuer Textblock',
      type: 'text',
      visible: true,
      locked: false,
      zIndex: nextZ,
      frames: baseFrames,
      text: 'Individuelle Headline',
      typography: {
        fontFamily: 'Syne',
        fontSize: 54,
        fontWeight: 700,
        lineHeight: 1.05,
        letterSpacing: -0.01,
        wordSpacing: 0,
        textAlign: 'left',
        writingMode: 'horizontal-tb',
        fillMode: 'solid',
        color: createColorValue('#FFFFFF'),
        pathPreset: 'none',
        kineticAnimation: 'none',
      },
      effects: { ...DEFAULT_NODE_EFFECTS },
    };
  }

  if (type === 'path-text') {
    return {
      id,
      name: 'Neuer Pfad-Text',
      type: 'path-text',
      visible: true,
      locked: false,
      zIndex: nextZ,
      frames: {
        desktop: { x: 260, y: 200, width: 480, height: 160, rotation: 0 },
        tablet: { x: 120, y: 180, width: 400, height: 140, rotation: 0 },
        mobile: { x: 24, y: 180, width: 342, height: 120, rotation: 0 },
      },
      text: 'GESTALTUNGSFREIHEIT · SYNC STUDIO · FREIFORM ·',
      typography: {
        fontFamily: 'Cormorant Garamond',
        fontSize: 22,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacing: 0.16,
        wordSpacing: 0.08,
        textAlign: 'center',
        writingMode: 'horizontal-tb',
        fillMode: 'solid',
        color: createColorValue('#F5EFE6'),
        pathPreset: 'wave',
        kineticAnimation: 'float',
      },
      effects: { ...DEFAULT_NODE_EFFECTS },
    };
  }

  if (type === 'scene3d') {
    return {
      id,
      name: 'Transparente 3D-Szene',
      type: 'scene3d',
      visible: true,
      locked: false,
      zIndex: nextZ,
      frames: {
        desktop: { x: 420, y: 160, width: 620, height: 480, rotation: 0 },
        tablet: { x: 140, y: 180, width: 480, height: 380, rotation: 0 },
        mobile: { x: 24, y: 180, width: 342, height: 320, rotation: 0 },
      },
      scene3d: {
        ...DEFAULT_SCENE_3D,
        modelType: 'kinetic-sculpture',
        showroom: 'none',
      },
      sceneTransparent: true,
      effects: { ...DEFAULT_NODE_EFFECTS },
    };
  }

  if (type === 'image') {
    return {
      id,
      name: 'Studio-Fotografie',
      type: 'image',
      visible: true,
      locked: false,
      zIndex: nextZ,
      frames: {
        desktop: { x: 240, y: 220, width: 520, height: 360, rotation: 0 },
        tablet: { x: 100, y: 200, width: 420, height: 300, rotation: 0 },
        mobile: { x: 24, y: 200, width: 342, height: 240, rotation: 0 },
      },
      imageUrl: '/images/creative_liquid_prism.jpg',
      imageAlt: 'Eingefügte Studio-Fotografie',
      imageObjectFit: 'cover',
      effects: { ...DEFAULT_NODE_EFFECTS, borderRadius: 4 },
    };
  }

  if (type === 'button') {
    return {
      id,
      name: 'Interaktiver Button',
      type: 'button',
      visible: true,
      locked: false,
      zIndex: nextZ,
      frames: {
        desktop: { x: 180, y: 360, width: 220, height: 50, rotation: 0 },
        tablet: { x: 80, y: 320, width: 220, height: 48, rotation: 0 },
        mobile: { x: 24, y: 320, width: 240, height: 48, rotation: 0 },
      },
      text: 'Aktion auslösen',
      surface: createSolidSurface('#3B82F6'),
      typography: {
        fontFamily: 'DM Sans',
        fontSize: 13,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacing: 0.04,
        wordSpacing: 0,
        textAlign: 'center',
        writingMode: 'horizontal-tb',
        fillMode: 'solid',
        color: createColorValue('#FFFFFF'),
        pathPreset: 'none',
        kineticAnimation: 'none',
      },
      interaction: { type: 'scroll-to', targetY: 0 },
      effects: { ...DEFAULT_NODE_EFFECTS, borderRadius: 4, hoverMorph: 'lift' },
    };
  }

  return {
    id,
    name: 'Farb- / Glas-Fläche',
    type: 'shape',
    visible: true,
    locked: false,
    zIndex: nextZ,
    frames: {
      desktop: { x: 200, y: 220, width: 420, height: 240, rotation: 0 },
      tablet: { x: 100, y: 200, width: 360, height: 220, rotation: 0 },
      mobile: { x: 24, y: 200, width: 342, height: 200, rotation: 0 },
    },
    surface: {
      kind: 'linear',
      angle: 135,
      animated: false,
      stops: [
        { id: 'sh1', color: createColorValue('#3B82F6', 0.25, 'rgba'), position: 0 },
        { id: 'sh2', color: createColorValue('#EC4899', 0.22, 'rgba'), position: 100 },
      ],
    },
    effects: {
      ...DEFAULT_NODE_EFFECTS,
      glassmorphism: true,
      backdropBlur: 16,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.2)',
      borderRadius: 12,
    },
  };
}

export function FreeformLayersPanel({
  graph,
  selectedNodeId,
  onSelectNode,
  onApplyOp,
}: {
  graph: CreativeGraphDocument;
  selectedNodeId: string | null;
  onSelectNode: (id: string | null) => void;
  onApplyOp: (op: GraphOperation) => void;
}) {
  const ordered = graph.nodes.slice().sort((a, b) => b.zIndex - a.zIndex);
  const maxZ = Math.max(...graph.nodes.map((n) => n.zIndex), 10);

  return (
    <div className="space-y-4" data-testid="freeform-layers-panel">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-zinc-200">
            Freiform-Element hinzufügen
          </h2>
          <button
            type="button"
            onClick={() => onApplyOp({ op: 'optimize_responsive' })}
            title="Tablet- und Mobil-Layout automatisch aus Desktop berechnen"
            className="flex items-center gap-1 rounded border border-blue-500/40 bg-blue-600/15 px-1.5 py-0.5 text-[10px] font-medium text-blue-200 hover:bg-blue-600/25"
          >
            <Smartphone className="h-3 w-3" />
            <span>Responsive Auto</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { type: 'text', label: 'Text' },
              { type: 'path-text', label: 'Pfad-Text' },
              { type: 'scene3d', label: '3D-Szene' },
              { type: 'image', label: 'Bild' },
              { type: 'shape', label: 'Form' },
              { type: 'button', label: 'Button' },
            ] as { type: DesignNodeType; label: string }[]
          ).map((item) => (
            <button
              key={item.type}
              type="button"
              onClick={() => {
                const node = buildNewFreeformNode(item.type, maxZ + 2);
                onApplyOp({ op: 'add_node', node });
                onSelectNode(node.id);
              }}
              className="flex items-center justify-center gap-1 rounded border border-white/10 bg-[#151720] px-2 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-blue-500/50 hover:text-white"
            >
              <Plus className="h-3 w-3 text-blue-400" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5 border-t border-white/[0.08] pt-3">
        <h2 className="text-xs font-semibold text-zinc-200">
          Ebenen & Z-Index ({ordered.length})
        </h2>
        <div className="space-y-1">
          {ordered.map((node) => {
            const active = selectedNodeId === node.id;
            return (
              <div
                key={node.id}
                className={`flex items-center gap-1 rounded-md border px-2 py-1.5 text-[11px] transition-colors ${
                  active
                    ? 'border-blue-500/60 bg-blue-500/15 text-white'
                    : 'border-white/[0.06] bg-[#151720] text-zinc-300 hover:border-white/15'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectNode(node.id)}
                  className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                >
                  <span className="rounded bg-white/8 px-1 py-0.5 font-mono text-[9px] text-zinc-400">
                    z{node.zIndex}
                  </span>
                  <span className="truncate font-medium">{node.name}</span>
                </button>

                <button
                  type="button"
                  aria-label={`Ebene vor: ${node.name}`}
                  onClick={() =>
                    onApplyOp({ op: 'reorder_z', nodeId: node.id, direction: 'forward' })
                  }
                  className="rounded p-0.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  aria-label={`Ebene zurück: ${node.name}`}
                  onClick={() =>
                    onApplyOp({ op: 'reorder_z', nodeId: node.id, direction: 'backward' })
                  }
                  className="rounded p-0.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  aria-label={node.visible ? `Ausblenden: ${node.name}` : `Einblenden: ${node.name}`}
                  onClick={() =>
                    onApplyOp({
                      op: 'update_node',
                      nodeId: node.id,
                      patch: { visible: !node.visible },
                    })
                  }
                  className="rounded p-0.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  {node.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                </button>
                <button
                  type="button"
                  aria-label={node.locked ? `Entsperren: ${node.name}` : `Sperren: ${node.name}`}
                  onClick={() =>
                    onApplyOp({
                      op: 'update_node',
                      nodeId: node.id,
                      patch: { locked: !node.locked },
                    })
                  }
                  className="rounded p-0.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  {node.locked ? <Lock className="h-3 w-3 text-amber-400" /> : <Unlock className="h-3 w-3" />}
                </button>
                {graph.nodes.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Löschen: ${node.name}`}
                    onClick={() => onApplyOp({ op: 'delete_node', nodeId: node.id })}
                    className="rounded p-0.5 text-zinc-500 hover:bg-red-500/15 hover:text-red-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function EffectsStudioPanel({
  globalEffects,
  selectedNode,
  viewport,
  onChangeGlobal,
  onChangeNodeEffects,
  onMoveResize,
}: {
  globalEffects: GlobalVisualEffectsConfig;
  selectedNode: DesignNode | null;
  viewport: ViewportMode;
  onChangeGlobal: (patch: Partial<GlobalVisualEffectsConfig>) => void;
  onChangeNodeEffects: (nodeId: string, patch: Partial<NodeVisualEffects>) => void;
  onMoveResize: (
    nodeId: string,
    frame: Partial<{ x: number; y: number; width: number; height: number; rotation: number }>,
  ) => void;
}) {
  return (
    <div className="space-y-4" data-testid="effects-studio-panel">
      {/* Node Transform & Effects */}
      {selectedNode && (
        <div className="space-y-3 rounded-lg border border-white/[0.08] bg-[#14161F] p-2.5">
          <p className="text-[11px] font-semibold text-zinc-100 truncate">
            Element: {selectedNode.name} ({viewport})
          </p>

          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { k: 'x', label: 'X' },
                { k: 'y', label: 'Y' },
                { k: 'rotation', label: 'Rot°' },
                { k: 'width', label: 'B' },
                { k: 'height', label: 'H' },
              ] as const
            ).map((f) => (
              <div key={f.k} className="space-y-0.5">
                <span className="text-[9.5px] text-zinc-400">{f.label}</span>
                <input
                  aria-label={`Position ${f.label}`}
                  type="number"
                  value={selectedNode.frames[viewport][f.k]}
                  onChange={(e) =>
                    onMoveResize(selectedNode.id, { [f.k]: Number(e.target.value) || 0 })
                  }
                  className="w-full rounded border border-white/10 bg-[#171922] px-1.5 py-1 font-mono text-[11px] text-zinc-100 outline-none focus:border-blue-500"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-0.5">
              <span className="text-[10px] text-zinc-400">
                Deckkraft {Math.round(selectedNode.effects.opacity * 100)}%
              </span>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={selectedNode.effects.opacity}
                onChange={(e) =>
                  onChangeNodeEffects(selectedNode.id, { opacity: Number(e.target.value) })
                }
                className="studio-slider w-full"
              />
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] text-zinc-400">
                Parallax {selectedNode.effects.parallaxDepth.toFixed(1)}
              </span>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.1}
                value={selectedNode.effects.parallaxDepth}
                onChange={(e) =>
                  onChangeNodeEffects(selectedNode.id, {
                    parallaxDepth: Number(e.target.value),
                  })
                }
                className="studio-slider w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] text-zinc-400">Blend Mode</label>
              <select
                value={selectedNode.effects.blendMode}
                onChange={(e) =>
                  onChangeNodeEffects(selectedNode.id, {
                    blendMode: e.target.value as CssBlendMode,
                  })
                }
                className="w-full rounded border border-white/10 bg-[#171922] px-1.5 py-1 text-[11px] text-zinc-100"
              >
                {['normal', 'multiply', 'screen', 'overlay', 'difference', 'exclusion', 'color-dodge', 'hard-light', 'luminosity'].map(
                  (m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ),
                )}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] text-zinc-400">Maske / Clip</label>
              <select
                value={selectedNode.effects.clipShape}
                onChange={(e) =>
                  onChangeNodeEffects(selectedNode.id, {
                    clipShape: e.target.value as ClipShapePreset,
                  })
                }
                className="w-full rounded border border-white/10 bg-[#171922] px-1.5 py-1 text-[11px] text-zinc-100"
              >
                <option value="none">Keine</option>
                <option value="arch">Bogen (Arch)</option>
                <option value="chamfer">Fase (Chamfer)</option>
                <option value="diagonal">Diagonal</option>
                <option value="circle">Kreis</option>
                <option value="pill">Pill</option>
                <option value="organic-blob">Organisch</option>
                <option value="frame-cut">Rahmenschnitt</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {selectedNode.type !== 'scene3d' && (
              <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-300">
                <input
                  type="checkbox"
                  checked={selectedNode.effects.glassmorphism}
                  onChange={(e) =>
                    onChangeNodeEffects(selectedNode.id, {
                      glassmorphism: e.target.checked,
                      backdropBlur: e.target.checked ? 16 : 0,
                    })
                  }
                  className="h-3.5 w-3.5 accent-blue-500"
                />
                <span>Glassmorphism</span>
              </label>
            )}
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-300">
              <input
                type="checkbox"
                checked={selectedNode.effects.chromaticEdge}
                onChange={(e) =>
                  onChangeNodeEffects(selectedNode.id, { chromaticEdge: e.target.checked })
                }
                className="h-3.5 w-3.5 accent-blue-500"
              />
              <span>Chromatische Kante</span>
            </label>
          </div>
        </div>
      )}

      {/* Global Visual Effects Studio */}
      <div className="space-y-3 border-t border-white/[0.08] pt-3">
        <h3 className="text-xs font-semibold text-zinc-100">Globales Effects Studio</h3>

        <div className="space-y-2">
          <div className="flex justify-between text-[10.5px] text-zinc-400">
            <span>Film-Körnung (Grain)</span>
            <span className="font-mono text-zinc-200">
              {Math.round(globalEffects.grainOpacity * 100)}%
            </span>
          </div>
          <input
            aria-label="Film-Körnung"
            type="range"
            min={0}
            max={0.28}
            step={0.01}
            value={globalEffects.grainOpacity}
            onChange={(e) => onChangeGlobal({ grainOpacity: Number(e.target.value) })}
            className="studio-slider w-full"
          />

          <div className="flex justify-between text-[10.5px] text-zinc-400">
            <span>Vignette</span>
            <span className="font-mono text-zinc-200">
              {Math.round(globalEffects.vignette * 100)}%
            </span>
          </div>
          <input
            aria-label="Vignette"
            type="range"
            min={0}
            max={0.7}
            step={0.02}
            value={globalEffects.vignette}
            onChange={(e) => onChangeGlobal({ vignette: Number(e.target.value) })}
            className="studio-slider w-full"
          />

          <div className="flex justify-between text-[10.5px] text-zinc-400">
            <span>Chromatische Aberration</span>
            <span className="font-mono text-zinc-200">
              {Math.round(globalEffects.chromaticAberration * 100)}%
            </span>
          </div>
          <input
            aria-label="Chromatische Aberration"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={globalEffects.chromaticAberration}
            onChange={(e) => onChangeGlobal({ chromaticAberration: Number(e.target.value) })}
            className="studio-slider w-full"
          />
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded border border-white/10 bg-[#151720] px-2.5 py-1.5 text-[11px] text-zinc-200">
          <span>Analoger Film-Look</span>
          <input
            type="checkbox"
            checked={globalEffects.filmLook}
            onChange={(e) => onChangeGlobal({ filmLook: e.target.checked })}
            className="h-3.5 w-3.5 accent-blue-500"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label htmlFor="ef-particles" className="text-[10.5px] text-zinc-400">
              Partikel-Ebene
            </label>
            <select
              id="ef-particles"
              value={globalEffects.particles}
              onChange={(e) =>
                onChangeGlobal({
                  particles: e.target.value as GlobalVisualEffectsConfig['particles'],
                })
              }
              className="w-full rounded border border-white/10 bg-[#171922] px-2 py-1 text-[11px] text-zinc-100"
            >
              <option value="none">Aus</option>
              <option value="dust">Staub</option>
              <option value="sparks">Funken</option>
              <option value="bokeh">Bokeh</option>
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="ef-cursor" className="text-[10.5px] text-zinc-400">
              Cursor-Effekt
            </label>
            <select
              id="ef-cursor"
              value={globalEffects.cursorEffect}
              onChange={(e) =>
                onChangeGlobal({
                  cursorEffect: e.target.value as GlobalVisualEffectsConfig['cursorEffect'],
                })
              }
              className="w-full rounded border border-white/10 bg-[#171922] px-2 py-1 text-[11px] text-zinc-100"
            >
              <option value="none">Standard</option>
              <option value="spotlight">Spotlight</option>
              <option value="magnetic-ring">Magnet-Ring</option>
              <option value="chromatic-halo">Chromatic Halo</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CreativeDirectionAndComposerPanel({
  graph,
  onApplyOp,
  onApplyOps,
  onNotice,
}: {
  graph: CreativeGraphDocument;
  onApplyOp: (op: GraphOperation) => void;
  onApplyOps: (ops: GraphOperation[]) => void;
  onNotice: (msg: string) => void;
}) {
  const [composerPrompt, setComposerPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const toggleStyle = (styleId: CreativeStyleId) => {
    const exists = graph.activeStyles.includes(styleId);
    const next = exists
      ? graph.activeStyles.filter((s) => s !== styleId)
      : [...graph.activeStyles, styleId];
    const finalStyles: CreativeStyleId[] = next.length > 0 ? next : [styleId];
    onApplyOp({ op: 'apply_style_fusion', styles: finalStyles });
    onNotice(`Stil-Fusion aktiv: ${finalStyles.join(' + ')}`);
  };

  const runAiComposer = async () => {
    const prompt = composerPrompt.trim();
    if (!prompt) return;
    setLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/compose-freeform', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruction: prompt,
          creativeDirection: graph.creativeDirection,
          activeStyles: graph.activeStyles,
          nodes: graph.nodes.map((n) => ({
            id: n.id,
            name: n.name,
            type: n.type,
            zIndex: n.zIndex,
            text: n.text,
            desktopFrame: n.frames.desktop,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || 'KI-Composer nicht verfügbar.');
        return;
      }
      if (Array.isArray(data.operations) && data.operations.length > 0) {
        onApplyOps(data.operations);
        setStatusMsg(data.summary || `${data.operations.length} Graph-Operationen angewendet.`);
        onNotice('KI-Layout-Komposition angewendet');
      } else {
        setStatusMsg(data.summary || 'Keine Änderungen zurückgegeben.');
      }
    } catch {
      setStatusMsg('Netzwerkfehler beim KI Layout Composer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4" data-testid="creative-direction-panel">
      {/* Executive AI Art Director & Visual Quality Control */}
      <ArtDirectorPanel graph={graph} onNotice={onNotice} />

      {/* Direct KI Layout Composer (collapsible) */}
      <details className="rounded-lg border border-white/[0.08] bg-[#131520] p-2.5">
        <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-zinc-200">
          <span className="flex items-center gap-1.5">
            <Wand2 className="h-3.5 w-3.5 text-blue-400" />
            <span>Direkt-Composer (Einzelanweisung)</span>
          </span>
          <span className="font-mono text-[10px] text-zinc-400">Öffnen</span>
        </summary>
        <div className="mt-2.5 space-y-2">
          <textarea
            rows={3}
            aria-label="KI-Design-Anweisung für Freiform-Graph"
            placeholder="z. B. ‚Kombiniere Brutalism & Swiss Typography, verschiebe die Headline hinter das 3D-Objekt‘"
            value={composerPrompt}
            onChange={(e) => setComposerPrompt(e.target.value)}
            className="w-full resize-none rounded border border-white/10 bg-[#0D0F18] px-2 py-1.5 text-[11px] text-zinc-100 outline-none focus:border-blue-500"
          />
          <button
            type="button"
            disabled={loading || !composerPrompt.trim()}
            onClick={() => void runAiComposer()}
            className="flex w-full items-center justify-center gap-1.5 rounded bg-blue-600 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-500 disabled:opacity-40"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{loading ? 'Komponiert…' : 'KI-Komposition anwenden'}</span>
          </button>
          {statusMsg && (
            <p className="text-[10.5px] leading-relaxed text-zinc-300">{statusMsg}</p>
          )}
        </div>
      </details>

      {/* 15 Freely Combinable Creative Styles (collapsible) */}
      <details className="rounded-lg border border-white/[0.08] bg-[#131520] p-2.5">
        <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-zinc-200">
          <span>15 Stil-Systeme (Frei kombinierbar)</span>
          <span className="font-mono text-[10px] text-blue-300">
            {graph.activeStyles.length} aktiv
          </span>
        </summary>
        <div className="mt-2.5 grid grid-cols-2 gap-1.5">
          {CREATIVE_STYLE_DEFINITIONS.map((st) => {
            const active = graph.activeStyles.includes(st.id);
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => toggleStyle(st.id)}
                aria-pressed={active}
                title={st.tagline}
                className={`rounded-md border px-2 py-1.5 text-left transition-colors ${
                  active
                    ? 'border-blue-500 bg-blue-600/20 text-white'
                    : 'border-white/8 bg-[#151720] text-zinc-300 hover:border-white/20'
                }`}
              >
                <p className="text-[11px] font-semibold truncate">{st.label}</p>
                <p className="text-[9.5px] text-zinc-400 truncate">{st.displayFont}</p>
              </button>
            );
          })}
        </div>
      </details>

      {/* Creative Direction Brief (collapsible) */}
      <details className="rounded-lg border border-white/[0.08] bg-[#131520] p-2.5">
        <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-zinc-200">
          <span>Creative Direction Brief</span>
          <span className="font-mono text-[10px] text-zinc-400">Details</span>
        </summary>
        <div className="mt-2.5 space-y-2">
          {(
            [
              { key: 'industry', label: 'Branche' },
              { key: 'brandIdentity', label: 'Markenidentität' },
              { key: 'materials', label: 'Materialien & Haptik' },
              { key: 'colorHarmony', label: 'Farbharmonie' },
              { key: 'typographyDirection', label: 'Typografie-Richtung' },
              { key: 'dramaturgy', label: 'Dramaturgie & Raumwirkung' },
            ] as const
          ).map((field) => (
            <div key={field.key} className="space-y-0.5">
              <label className="text-[10px] text-zinc-400">{field.label}</label>
              <input
                type="text"
                value={graph.creativeDirection[field.key]}
                onChange={(e) =>
                  onApplyOp({
                    op: 'set_creative_direction',
                    patch: { [field.key]: e.target.value },
                  })
                }
                className="w-full rounded border border-white/10 bg-[#171922] px-2 py-1 text-[11px] text-zinc-100 outline-none focus:border-blue-500"
              />
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
