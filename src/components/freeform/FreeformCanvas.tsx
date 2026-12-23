import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCw, Trash2, Copy, ArrowUp, ArrowDown } from 'lucide-react';
import type {
  CreativeGraphDocument,
  DesignNode,
  GraphOperation,
  NodeFrame,
} from '../../types/creativeGraph';
import type { GraphicsQuality, ViewportMode } from '../../types/schema';
import { buildColorSurfaceCss, formatCssColor } from '../../utils/colorEngine';
import {
  buildTextPathGeometry,
  buildTypographyCss,
  registerCustomFontFace,
} from '../../utils/typographyEngine';
import { getClipPathCss } from '../../utils/creativeGraphEngine';
import { Scene3DViewport } from '../canvas3d/Scene3DViewport';

interface FreeformCanvasProps {
  graph: CreativeGraphDocument;
  viewport: ViewportMode;
  isEditMode: boolean;
  selectedNodeId: string | null;
  scrollProgress: number;
  graphicsQuality: GraphicsQuality;
  reducedMotion: boolean;
  onSelectNode: (id: string | null) => void;
  onApplyOp: (op: GraphOperation) => void;
  onScrollProgressChange: (p: number) => void;
}

const ARTBOARD_WIDTH: Record<ViewportMode, number> = {
  desktop: 1440,
  tablet: 768,
  mobile: 390,
};

type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

const PARTICLE_SEEDS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: ((i * 37 + 9) % 94) + 3,
  top: ((i * 53 + 11) % 92) + 4,
  size: 2 + (i % 5) * 2.2,
  opacity: 0.16 + (i % 4) * 0.08,
}));

export function FreeformCanvas({
  graph,
  viewport,
  isEditMode,
  selectedNodeId,
  scrollProgress,
  graphicsQuality,
  reducedMotion,
  onSelectNode,
  onApplyOp,
  onScrollProgressChange,
}: FreeformCanvasProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const stageOuterRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(1120);
  const [editingTextNodeId, setEditingTextNodeId] = useState<string | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  // Register any uploaded custom fonts in document.fonts
  useEffect(() => {
    graph.customFonts.forEach((f) => {
      void registerCustomFontFace(f);
    });
  }, [graph.customFonts]);

  // Measure available canvas width to scale the 1440px desktop artboard seamlessly
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const update = () => {
      const pad = isEditMode ? 32 : 0;
      setContainerWidth(Math.max(320, el.clientWidth - pad));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isEditMode, viewport]);

  const artboardW = ARTBOARD_WIDTH[viewport];
  const artboardH = graph.artboardHeight[viewport];
  const scale = useMemo(() => {
    if (viewport === 'mobile') {
      return Math.min(1, containerWidth / 390);
    }
    return Math.min(1, containerWidth / artboardW);
  }, [artboardW, containerWidth, viewport]);

  const bgSurface = useMemo(() => buildColorSurfaceCss(graph.background), [graph.background]);

  const sortedNodes = useMemo(
    () => graph.nodes.slice().sort((a, b) => a.zIndex - b.zIndex),
    [graph.nodes],
  );

  // Execute DOM-to-3D or Scroll interaction defined on a freeform button/node
  const triggerNodeInteraction = (node: DesignNode) => {
    const act = node.interaction;
    if (!act || act.type === 'none') return;

    if (act.type === 'scroll-to') {
      scrollerRef.current?.scrollTo({
        top: Math.max(0, act.targetY * scale),
        behavior: 'smooth',
      });
      return;
    }

    const target = graph.nodes.find((n) => n.id === act.targetNodeId);
    if (!target?.scene3d) return;

    if (act.type === 'set-3d-paint') {
      onApplyOp({
        op: 'update_node',
        nodeId: target.id,
        patch: {
          scene3d: {
            ...target.scene3d,
            material: {
              ...target.scene3d.material,
              color: act.color,
              roughness: act.finish === 'matte' ? 0.45 : act.finish === 'chrome' ? 0.08 : 0.16,
              metalness: act.finish === 'matte' ? 0.32 : act.finish === 'chrome' ? 1.0 : 0.85,
            },
            interactive: target.scene3d.interactive
              ? {
                  ...target.scene3d.interactive,
                  paintFinish: act.finish ?? target.scene3d.interactive.paintFinish,
                }
              : undefined,
          },
        },
      });
    } else if (act.type === 'set-3d-camera') {
      onApplyOp({
        op: 'update_node',
        nodeId: target.id,
        patch: {
          scene3d: {
            ...target.scene3d,
            cameraPreset: act.preset,
          },
        },
      });
    } else if (act.type === 'toggle-3d-explode') {
      onApplyOp({
        op: 'update_node',
        nodeId: target.id,
        patch: {
          scene3d: {
            ...target.scene3d,
            interactive: {
              doorsOpen: false,
              hoodOpen: false,
              headlightsOn: true,
              wheelFinish: 'silver',
              interiorColor: '#1E293B',
              woodFinish: 'walnut',
              ...(target.scene3d.interactive ?? {}),
              explodedAmount: act.amount,
            },
          },
        },
      });
    } else if (act.type === 'toggle-3d-doors') {
      const current = Boolean(target.scene3d.interactive?.doorsOpen);
      onApplyOp({
        op: 'update_node',
        nodeId: target.id,
        patch: {
          scene3d: {
            ...target.scene3d,
            interactive: {
              hoodOpen: false,
              headlightsOn: true,
              explodedAmount: 0,
              wheelFinish: 'anthracite',
              interiorColor: '#1C1917',
              woodFinish: 'walnut',
              ...(target.scene3d.interactive ?? {}),
              doorsOpen: !current,
            },
          },
        },
      });
    }
  };

  // Pointer drag for moving nodes freely in artboard coordinates
  const startDragMove = (e: React.PointerEvent, node: DesignNode) => {
    if (!isEditMode || node.locked || editingTextNodeId === node.id) return;
    if (node.type === 'scene3d' && (e.target as HTMLElement).tagName === 'CANVAS') {
      // Allow orbiting 3D scene directly; drag via selection header handle
      onSelectNode(node.id);
      return;
    }
    e.stopPropagation();
    onSelectNode(node.id);
    const startX = e.clientX;
    const startY = e.clientY;
    const orig: NodeFrame = { ...node.frames[viewport] };

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / scale;
      const dy = (ev.clientY - startY) / scale;
      const snap = ev.shiftKey ? 1 : 4;
      onApplyOp({
        op: 'move_resize_node',
        nodeId: node.id,
        viewport,
        frame: {
          x: Math.round((orig.x + dx) / snap) * snap,
          y: Math.round((orig.y + dy) / snap) * snap,
        },
      });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Pointer drag for 8-point resize handles
  const startResize = (e: React.PointerEvent, node: DesignNode, handle: ResizeHandle) => {
    if (!isEditMode || node.locked) return;
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const orig = { ...node.frames[viewport] };

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / scale;
      const dy = (ev.clientY - startY) / scale;
      let { x, y, width, height } = orig;

      if (handle.includes('e')) width = Math.max(48, orig.width + dx);
      if (handle.includes('s')) height = Math.max(32, orig.height + dy);
      if (handle.includes('w')) {
        const nextW = Math.max(48, orig.width - dx);
        x = orig.x + (orig.width - nextW);
        width = nextW;
      }
      if (handle.includes('n')) {
        const nextH = Math.max(32, orig.height - dy);
        y = orig.y + (orig.height - nextH);
        height = nextH;
      }

      onApplyOp({
        op: 'move_resize_node',
        nodeId: node.id,
        viewport,
        frame: { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) },
      });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Pointer drag for rotation handle
  const startRotate = (e: React.PointerEvent, node: DesignNode) => {
    if (!isEditMode || node.locked) return;
    e.stopPropagation();
    e.preventDefault();
    const rect = stageOuterRef.current?.getBoundingClientRect();
    if (!rect) return;
    const frame = node.frames[viewport];
    const centerX = rect.left + (frame.x + frame.width / 2) * scale;
    const centerY = rect.top + (frame.y + frame.height / 2) * scale;

    const onMove = (ev: PointerEvent) => {
      const deg = (Math.atan2(ev.clientY - centerY, ev.clientX - centerX) * 180) / Math.PI + 90;
      const snapped = ev.shiftKey ? Math.round(deg) : Math.round(deg / 2) * 2;
      onApplyOp({
        op: 'move_resize_node',
        nodeId: node.id,
        viewport,
        frame: { rotation: snapped },
      });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
    onScrollProgressChange(Number((el.scrollTop / maxScroll).toFixed(3)));
  };

  const handleCursorMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (graph.globalEffects.cursorEffect === 'none') return;
    const rect = e.currentTarget.getBoundingClientRect();
    setCursorPos({
      x: (e.clientX - rect.left) / scale,
      y: (e.clientY - rect.top) / scale,
      active: true,
    });
  };

  const fontScaleForViewport = viewport === 'mobile' ? 0.56 : viewport === 'tablet' ? 0.72 : 1;

  return (
    <main
      aria-label="Freiform Creative Canvas"
      className="relative flex flex-1 flex-col overflow-hidden bg-[#07080B]"
    >
      {/* SVG Definitions for Grain & Optional Liquid Distortion */}
      <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
        <defs>
          <filter id="sync-grain-filter">
            <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch" />
          </filter>
          {graph.globalEffects.liquidDistortion > 0.01 && (
            <filter id="sync-liquid-filter">
              <feTurbulence
                type="turbulence"
                baseFrequency="0.012"
                numOctaves="2"
                result="turb"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="turb"
                scale={Math.round(graph.globalEffects.liquidDistortion * 22)}
              />
            </filter>
          )}
        </defs>
      </svg>

      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        data-testid="live-canvas-scroller"
        className={`flex-1 overflow-y-auto overflow-x-hidden ${isEditMode ? 'p-3 lg:p-4' : 'p-0'}`}
        style={
          isEditMode
            ? {
                backgroundImage: 'radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }
            : undefined
        }
      >
        {/* Scaled Wrapper ensuring zero horizontal overflow at any viewport */}
        <div
          className="mx-auto relative"
          style={{
            width: `${Math.round(artboardW * scale)}px`,
            height: `${Math.round(artboardH * scale)}px`,
          }}
        >
          <div
            ref={stageOuterRef}
            data-testid="live-canvas-frame"
            data-canvas-mode="freeform"
            data-viewport={viewport}
            data-mode={isEditMode ? 'edit' : 'preview'}
            data-styles={graph.activeStyles.join(',')}
            onClick={() => {
              if (isEditMode) {
                onSelectNode(null);
                setEditingTextNodeId(null);
              }
            }}
            onMouseMove={handleCursorMove}
            onMouseLeave={() => setCursorPos((prev) => ({ ...prev, active: false }))}
            className={`relative origin-top-left overflow-hidden ${bgSurface.className} ${
              isEditMode ? 'rounded-lg border border-white/15 shadow-2xl' : ''
            }`}
            style={{
              width: `${artboardW}px`,
              height: `${artboardH}px`,
              transform: `scale(${scale})`,
              background: bgSurface.background,
              filter: graph.globalEffects.filmLook
                ? 'contrast(1.04) saturate(0.95) sepia(0.06)'
                : undefined,
            }}
          >
            {/* Particle Ambient Layer */}
            {graph.globalEffects.particles !== 'none' && !reducedMotion && (
              <div className="pointer-events-none absolute inset-0 z-[4] overflow-hidden" aria-hidden="true">
                {PARTICLE_SEEDS.map((p) => {
                  const isBokeh = graph.globalEffects.particles === 'bokeh';
                  const isSparks = graph.globalEffects.particles === 'sparks';
                  return (
                    <span
                      key={p.id}
                      className="absolute rounded-full sync-kinetic-float"
                      style={{
                        left: `${p.left}%`,
                        top: `${p.top}%`,
                        width: `${isBokeh ? p.size * 6 : isSparks ? p.size * 0.9 : p.size}px`,
                        height: `${isBokeh ? p.size * 6 : isSparks ? p.size * 0.9 : p.size}px`,
                        opacity: isBokeh ? p.opacity * 0.55 : p.opacity,
                        background: isSparks
                          ? '#38BDF8'
                          : isBokeh
                            ? 'radial-gradient(circle, rgba(255,255,255,0.58) 0%, rgba(255,255,255,0.14) 45%, transparent 72%)'
                            : '#FFFFFF',
                      }}
                    />
                  );
                })}
              </div>
            )}

            {/* Freeform Design & 3D Nodes */}
            {sortedNodes.map((node) => {
              if (!node.visible) return null;
              const frame = node.frames[viewport];
              const isSelected = isEditMode && selectedNodeId === node.id;
              const parallaxOffset =
                !reducedMotion && node.effects.parallaxDepth !== 0
                  ? (scrollProgress - 0.5) * node.effects.parallaxDepth * 90
                  : 0;

              const clipPath = getClipPathCss(node.effects.clipShape);
              const surfaceCss = node.surface ? buildColorSurfaceCss(node.surface) : null;
              const typoRendered = node.typography
                ? buildTypographyCss(node.typography, fontScaleForViewport)
                : null;

              const hoverClass =
                node.effects.hoverMorph === 'lift'
                  ? 'transition-transform duration-300 hover:-translate-y-1'
                  : node.effects.hoverMorph === 'skew'
                    ? 'transition-transform duration-300 hover:-skew-x-2'
                    : node.effects.hoverMorph === 'scale-glow'
                      ? 'transition-transform duration-500 hover:scale-[1.02]'
                      : '';

              const nodeWrapperStyle: React.CSSProperties = {
                position: 'absolute',
                left: `${frame.x}px`,
                top: `${frame.y + parallaxOffset}px`,
                width: `${frame.width}px`,
                height: `${frame.height}px`,
                zIndex: node.zIndex,
                opacity: node.effects.opacity,
                mixBlendMode: node.effects.blendMode,
                transform: frame.rotation ? `rotate(${frame.rotation}deg)` : undefined,
                filter:
                  node.effects.blur > 0
                    ? `blur(${node.effects.blur}px)`
                    : node.effects.chromaticEdge
                      ? 'drop-shadow(-2px 0 0 rgba(255,0,90,0.45)) drop-shadow(2px 0 0 rgba(0,210,255,0.45))'
                      : undefined,
                boxShadow:
                  node.effects.glowIntensity > 0.01
                    ? `0 0 ${Math.round(node.effects.glowIntensity * 48)}px ${node.effects.glowColor || 'rgba(56,189,248,0.45)'}`
                    : undefined,
              };

              const innerSurfaceStyle: React.CSSProperties = {
                width: '100%',
                height: '100%',
                clipPath,
                borderRadius: node.effects.borderRadius ? `${node.effects.borderRadius}px` : undefined,
                border:
                  node.effects.borderWidth > 0
                    ? `${node.effects.borderWidth}px solid ${node.effects.borderColor || 'rgba(255,255,255,0.2)'}`
                    : undefined,
                // Never apply backdrop-filter to WebGL scene nodes
                backdropFilter:
                  node.type !== 'scene3d' && (node.effects.glassmorphism || node.effects.backdropBlur > 0)
                    ? `blur(${Math.max(8, node.effects.backdropBlur)}px)`
                    : undefined,
                background:
                  node.type === 'shape' || node.type === 'button'
                    ? surfaceCss?.background
                    : undefined,
              };

              return (
                <div
                  key={node.id}
                  data-testid={`freeform-node-${node.id}`}
                  data-node-type={node.type}
                  data-z-index={node.zIndex}
                  style={nodeWrapperStyle}
                  onPointerDown={(e) => startDragMove(e, node)}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isEditMode) {
                      onSelectNode(node.id);
                    }
                  }}
                  className={`group select-none ${isEditMode && !node.locked ? 'cursor-move' : ''} ${
                    isSelected ? 'ring-2 ring-blue-500 ring-offset-1 ring-offset-transparent' : ''
                  }`}
                >
                  {/* Node Payload Renderer */}
                  {node.type === 'text' && typoRendered && (
                    <div
                      style={innerSurfaceStyle}
                      onDoubleClick={(e) => {
                        if (!isEditMode || node.locked) return;
                        e.stopPropagation();
                        setEditingTextNodeId(node.id);
                      }}
                      className={`h-full w-full ${hoverClass}`}
                    >
                      {editingTextNodeId === node.id ? (
                        <textarea
                          autoFocus
                          aria-label={`Text bearbeiten: ${node.name}`}
                          value={node.text ?? ''}
                          onBlur={() => setEditingTextNodeId(null)}
                          onChange={(e) =>
                            onApplyOp({
                              op: 'update_node',
                              nodeId: node.id,
                              patch: { text: e.target.value },
                            })
                          }
                          style={{
                            ...typoRendered.style,
                            color: formatCssColor(node.typography!.color),
                            WebkitTextFillColor: formatCssColor(node.typography!.color),
                          }}
                          className="h-full w-full resize-none bg-black/30 p-1 outline-none ring-1 ring-blue-400"
                        />
                      ) : (
                        <div
                          style={typoRendered.style}
                          className={`whitespace-pre-wrap break-words ${typoRendered.className}`}
                        >
                          {node.text}
                        </div>
                      )}
                    </div>
                  )}

                  {node.type === 'path-text' && node.typography && (
                    <div style={innerSurfaceStyle} className={`h-full w-full ${hoverClass}`}>
                      <svg
                        viewBox={`0 0 ${frame.width} ${frame.height}`}
                        className="h-full w-full overflow-visible"
                        role="img"
                        aria-label={node.text || node.name}
                      >
                        <defs>
                          <path
                            id={`path-${node.id}`}
                            d={buildTextPathGeometry(
                              node.typography.pathPreset === 'none'
                                ? 'wave'
                                : node.typography.pathPreset,
                              frame.width,
                              frame.height,
                            )}
                          />
                        </defs>
                        <text
                          fill={formatCssColor(node.typography.color)}
                          style={{
                            fontFamily: `'${node.typography.fontFamily}', system-ui, sans-serif`,
                            fontSize: `${Math.max(11, Math.round(node.typography.fontSize * fontScaleForViewport))}px`,
                            fontWeight: node.typography.fontWeight,
                            letterSpacing: `${node.typography.letterSpacing}em`,
                            textTransform: node.typography.textTransform,
                          }}
                        >
                          <textPath href={`#path-${node.id}`} startOffset="2%">
                            {node.text}
                          </textPath>
                        </text>
                      </svg>
                    </div>
                  )}

                  {node.type === 'image' && (
                    <div
                      style={innerSurfaceStyle}
                      className={`h-full w-full overflow-hidden ${hoverClass}`}
                    >
                      {node.imageUrl && (
                        <img
                          src={node.imageUrl}
                          alt={node.imageAlt || node.name}
                          referrerPolicy="no-referrer"
                          draggable={false}
                          style={{
                            objectFit: node.imageObjectFit ?? 'cover',
                            filter: node.imageFilter,
                          }}
                          className="h-full w-full"
                        />
                      )}
                    </div>
                  )}

                  {node.type === 'shape' && (
                    <div
                      style={innerSurfaceStyle}
                      className={`h-full w-full ${surfaceCss?.className ?? ''} ${hoverClass}`}
                    />
                  )}

                  {node.type === 'button' && typoRendered && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerNodeInteraction(node);
                        if (isEditMode) onSelectNode(node.id);
                      }}
                      style={{
                        ...innerSurfaceStyle,
                        ...typoRendered.style,
                      }}
                      className={`flex h-full w-full items-center justify-center px-4 cursor-pointer ${
                        surfaceCss?.className ?? ''
                      } ${hoverClass}`}
                    >
                      <span className="truncate">{node.text}</span>
                    </button>
                  )}

                  {node.type === 'scene3d' && node.scene3d && (
                    <div style={innerSurfaceStyle} className="h-full w-full">
                      <Scene3DViewport
                        config={node.scene3d}
                        scrollProgress={scrollProgress}
                        isPreviewMode={!isEditMode}
                        graphicsQuality={graphicsQuality}
                        reducedMotion={reducedMotion}
                        transparentBackground={node.sceneTransparent !== false}
                        className="h-full w-full"
                      />
                    </div>
                  )}

                  {/* Edit Mode Selection Chrome, Drag Pill & 8 Resize Handles + Rotate Handle */}
                  {isSelected && (
                    <>
                      <div
                        className="absolute -top-8 left-0 z-50 flex items-center gap-1 rounded bg-blue-600 px-2 py-1 text-[10px] font-semibold text-white shadow-lg"
                        onPointerDown={(e) => startDragMove(e, node)}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="max-w-[140px] truncate">{node.name}</span>
                        <span className="opacity-70 font-mono">z{node.zIndex}</span>
                        <button
                          type="button"
                          aria-label="Ebene nach vorn"
                          onClick={(e) => {
                            e.stopPropagation();
                            onApplyOp({ op: 'reorder_z', nodeId: node.id, direction: 'forward' });
                          }}
                          className="rounded p-0.5 hover:bg-white/20"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          aria-label="Ebene nach hinten"
                          onClick={(e) => {
                            e.stopPropagation();
                            onApplyOp({ op: 'reorder_z', nodeId: node.id, direction: 'backward' });
                          }}
                          className="rounded p-0.5 hover:bg-white/20"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          aria-label="Element duplizieren"
                          onClick={(e) => {
                            e.stopPropagation();
                            onApplyOp({ op: 'duplicate_node', nodeId: node.id });
                          }}
                          className="rounded p-0.5 hover:bg-white/20"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          aria-label="Element löschen"
                          onClick={(e) => {
                            e.stopPropagation();
                            onApplyOp({ op: 'delete_node', nodeId: node.id });
                            onSelectNode(null);
                          }}
                          className="rounded p-0.5 hover:bg-red-500"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>

                      {!node.locked && (
                        <>
                          {/* Rotation Handle */}
                          <button
                            type="button"
                            aria-label="Element rotieren"
                            onPointerDown={(e) => startRotate(e, node)}
                            className="absolute -bottom-8 left-1/2 z-50 flex h-5 w-5 -translate-x-1/2 cursor-grab items-center justify-center rounded-full border border-blue-400 bg-[#101116] text-blue-300 shadow hover:bg-blue-600 hover:text-white"
                          >
                            <RotateCw className="h-3 w-3" />
                          </button>

                          {/* 8 Resize Handles */}
                          {(
                            [
                              { id: 'nw', cls: '-top-1.5 -left-1.5 cursor-nwse-resize' },
                              { id: 'n', cls: '-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                              { id: 'ne', cls: '-top-1.5 -right-1.5 cursor-nesw-resize' },
                              { id: 'e', cls: 'top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize' },
                              { id: 'se', cls: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
                              { id: 's', cls: '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                              { id: 'sw', cls: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
                              { id: 'w', cls: 'top-1/2 -left-1.5 -translate-y-1/2 cursor-ew-resize' },
                            ] as { id: ResizeHandle; cls: string }[]
                          ).map((h) => (
                            <span
                              key={h.id}
                              onPointerDown={(e) => startResize(e, node, h.id)}
                              className={`absolute z-50 h-3 w-3 rounded-full border-2 border-blue-500 bg-white ${h.cls}`}
                            />
                          ))}
                        </>
                      )}
                    </>
                  )}
                </div>
              );
            })}

            {/* Subtle Organic Grain Overlay (GPU-friendly tiled noise texture) */}
            {graph.globalEffects.grainOpacity > 0.005 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[80]"
                style={{
                  opacity: Math.min(0.45, graph.globalEffects.grainOpacity * 1.6),
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.65'/%3E%3C/svg%3E")`,
                  backgroundRepeat: 'repeat',
                  backgroundSize: '160px 160px',
                  mixBlendMode: 'overlay',
                }}
              />
            )}

            {/* Subtle Vignette Overlay */}
            {graph.globalEffects.vignette > 0.01 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[82]"
                style={{
                  background: `radial-gradient(ellipse at center, transparent 52%, rgba(0,0,0,${graph.globalEffects.vignette.toFixed(2)}) 100%)`,
                }}
              />
            )}

            {/* Chromatic Aberration Edge Frame */}
            {graph.globalEffects.chromaticAberration > 0.02 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[84]"
                style={{
                  boxShadow: `inset ${Math.round(graph.globalEffects.chromaticAberration * 6)}px 0 18px rgba(236,72,153,${(graph.globalEffects.chromaticAberration * 0.25).toFixed(2)}), inset -${Math.round(graph.globalEffects.chromaticAberration * 6)}px 0 18px rgba(56,189,248,${(graph.globalEffects.chromaticAberration * 0.25).toFixed(2)})`,
                }}
              />
            )}

            {/* Interactive Cursor Effect Layer */}
            {cursorPos.active && graph.globalEffects.cursorEffect !== 'none' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute z-[88] -translate-x-1/2 -translate-y-1/2 rounded-full transition-opacity duration-200"
                style={
                  graph.globalEffects.cursorEffect === 'spotlight'
                    ? {
                        left: `${cursorPos.x}px`,
                        top: `${cursorPos.y}px`,
                        width: '340px',
                        height: '340px',
                        background:
                          'radial-gradient(circle, rgba(255,255,255,0.11) 0%, transparent 70%)',
                      }
                    : graph.globalEffects.cursorEffect === 'magnetic-ring'
                      ? {
                          left: `${cursorPos.x}px`,
                          top: `${cursorPos.y}px`,
                          width: '56px',
                          height: '56px',
                          border: '1.5px solid rgba(212,176,122,0.85)',
                        }
                      : {
                          left: `${cursorPos.x}px`,
                          top: `${cursorPos.y}px`,
                          width: '280px',
                          height: '280px',
                          background:
                            'radial-gradient(circle, rgba(236,72,153,0.22) 0%, rgba(56,189,248,0.16) 45%, transparent 72%)',
                          filter: 'blur(12px)',
                        }
                }
              />
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
