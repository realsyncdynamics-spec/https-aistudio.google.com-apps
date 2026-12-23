import { useMemo, useState } from 'react';
import { Plus, Trash2, Sparkles } from 'lucide-react';
import type {
  ColorSpaceMode,
  ColorSurfaceConfig,
  ColorSurfaceKind,
  ColorValue,
  GradientStop,
} from '../../types/creativeGraph';
import {
  buildColorSurfaceCss,
  createColorValue,
  formatCssColor,
  generateHarmonyPalette,
  hexToRgb,
  hslToRgb,
  hsvToRgb,
  oklchToRgb,
  rgbToDisplayP3,
  rgbToHex,
  rgbToHsl,
  rgbToHsv,
  rgbToOklch,
  supportsDisplayP3,
} from '../../utils/colorEngine';

interface ColorStudioPanelProps {
  title: string;
  surface: ColorSurfaceConfig;
  palette: ColorValue[];
  onChangeSurface: (surface: ColorSurfaceConfig) => void;
  onChangePalette?: (palette: ColorValue[]) => void;
}

const SURFACE_KINDS: { id: ColorSurfaceKind; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'linear', label: 'Linear' },
  { id: 'radial', label: 'Radial' },
  { id: 'conic', label: 'Konisch' },
  { id: 'mesh', label: 'Mesh' },
  { id: 'liquid', label: 'Liquid' },
  { id: 'iridescent', label: 'Irisierend' },
  { id: 'shader-field', label: 'Shader' },
];

const COLOR_SPACES: { id: ColorSpaceMode; label: string }[] = [
  { id: 'hex', label: 'HEX' },
  { id: 'rgba', label: 'RGBA' },
  { id: 'hsl', label: 'HSL' },
  { id: 'hsv', label: 'HSV' },
  { id: 'oklch', label: 'OKLCH' },
  { id: 'display-p3', label: 'P3' },
];

export function ColorStudioPanel({
  title,
  surface,
  palette,
  onChangeSurface,
  onChangePalette,
}: ColorStudioPanelProps) {
  const [activeStopIdx, setActiveStopIdx] = useState(0);
  const p3Supported = useMemo(() => supportsDisplayP3(), []);

  const safeIdx = Math.min(activeStopIdx, Math.max(0, surface.stops.length - 1));
  const activeStop: GradientStop =
    surface.stops[safeIdx] ?? {
      id: 'stop-fallback',
      color: createColorValue('#3B82F6'),
      position: 0,
      x: 50,
      y: 50,
    };

  const previewCss = useMemo(() => buildColorSurfaceCss(surface), [surface]);
  const rgb = hexToRgb(activeStop.color.hex);
  const hsl = rgbToHsl(rgb);
  const hsv = rgbToHsv(rgb);
  const oklch = activeStop.color.oklch ?? rgbToOklch(rgb);
  const p3 = activeStop.color.displayP3 ?? rgbToDisplayP3(rgb);

  const updateStop = (idx: number, patch: Partial<GradientStop>) => {
    const nextStops = surface.stops.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChangeSurface({ ...surface, stops: nextStops });
  };

  const updateStopColor = (nextColor: ColorValue) => {
    updateStop(safeIdx, { color: nextColor });
  };

  const addStop = () => {
    const last = surface.stops[surface.stops.length - 1];
    const newStop: GradientStop = {
      id: `stop-${Date.now().toString(36)}`,
      color: createColorValue('#38BDF8', 0.9, activeStop.color.space),
      position: last ? Math.min(100, Math.round((last.position + 100) / 2)) : 50,
      x: 68,
      y: 34,
    };
    const nextStops = [...surface.stops, newStop];
    onChangeSurface({
      ...surface,
      kind: surface.kind === 'solid' ? 'linear' : surface.kind,
      stops: nextStops,
    });
    setActiveStopIdx(nextStops.length - 1);
  };

  const removeStop = (idx: number) => {
    if (surface.stops.length <= 1) return;
    const nextStops = surface.stops.filter((_, i) => i !== idx);
    onChangeSurface({ ...surface, stops: nextStops });
    setActiveStopIdx(Math.max(0, idx - 1));
  };

  return (
    <div className="space-y-3.5" data-testid="color-studio-panel">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-zinc-100">{title}</h3>
        <span className="font-mono text-[10px] text-zinc-400">
          {p3Supported ? 'Display-P3 bereit' : 'sRGB / OKLCH'}
        </span>
      </div>

      {/* Live Surface Preview Swatch */}
      <div
        className={`h-12 w-full rounded-lg border border-white/15 shadow-inner ${previewCss.className}`}
        style={{ background: previewCss.background }}
      />

      {/* Surface Type Selector */}
      <div className="grid grid-cols-4 gap-1">
        {SURFACE_KINDS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              const stops =
                item.id !== 'solid' && surface.stops.length < 2
                  ? [
                      ...surface.stops,
                      {
                        id: `stop-auto-${Date.now().toString(36)}`,
                        color: createColorValue('#EC4899', 0.85, 'oklch'),
                        position: 100,
                        x: 76,
                        y: 28,
                      },
                    ]
                  : surface.stops;
              onChangeSurface({ ...surface, kind: item.id, stops });
            }}
            aria-pressed={surface.kind === item.id}
            className={`rounded border px-1.5 py-1 text-[10.5px] font-medium transition-colors ${
              surface.kind === item.id
                ? 'border-blue-500 bg-blue-600/25 text-white'
                : 'border-white/10 bg-[#151720] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Angle & Animated Gradient Controls */}
      {surface.kind !== 'solid' && (
        <div className="grid grid-cols-2 gap-2 items-center">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] text-zinc-400">
              <label htmlFor="cs-angle">Winkel</label>
              <span className="font-mono text-zinc-200">{Math.round(surface.angle)}°</span>
            </div>
            <input
              id="cs-angle"
              type="range"
              min={0}
              max={360}
              step={1}
              value={surface.angle}
              onChange={(e) => onChangeSurface({ ...surface, angle: Number(e.target.value) })}
              className="studio-slider w-full"
            />
          </div>
          <label className="flex cursor-pointer items-center justify-between rounded border border-white/10 bg-[#151720] px-2 py-1.5 text-[11px] text-zinc-200">
            <span>Animiert</span>
            <input
              type="checkbox"
              checked={surface.animated}
              onChange={(e) => onChangeSurface({ ...surface, animated: e.target.checked })}
              className="h-3.5 w-3.5 accent-blue-500"
            />
          </label>
        </div>
      )}

      {/* Unlimited Color Stops List */}
      <div className="space-y-1.5 border-t border-white/[0.08] pt-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-zinc-300">
            Farbstopps ({surface.stops.length})
          </span>
          <button
            type="button"
            onClick={addStop}
            className="flex items-center gap-1 rounded border border-white/12 bg-[#171922] px-2 py-0.5 text-[10px] font-medium text-zinc-200 hover:border-blue-500/50"
          >
            <Plus className="h-3 w-3" />
            <span>Stopp</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {surface.stops.map((stop, idx) => (
            <div
              key={stop.id}
              className={`flex items-center gap-1 rounded border px-1.5 py-1 ${
                idx === safeIdx
                  ? 'border-blue-500 bg-blue-500/15'
                  : 'border-white/10 bg-[#151720]'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveStopIdx(idx)}
                aria-label={`Farbstopp ${idx + 1} auswählen`}
                className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-200"
              >
                <span
                  className="h-3.5 w-3.5 rounded-sm border border-white/25"
                  style={{ background: formatCssColor(stop.color) }}
                />
                <span>{stop.position}%</span>
              </button>
              {surface.stops.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeStop(idx)}
                  aria-label={`Farbstopp ${idx + 1} entfernen`}
                  className="text-zinc-500 hover:text-red-400"
                >
                  <Trash2 className="h-2.5 w-2.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Active Stop Color Space Mode */}
      <div className="space-y-2.5 rounded-lg border border-white/[0.08] bg-[#14161F] p-2.5">
        <div className="grid grid-cols-6 gap-1">
          {COLOR_SPACES.map((sp) => (
            <button
              key={sp.id}
              type="button"
              onClick={() => updateStopColor({ ...activeStop.color, space: sp.id })}
              aria-pressed={activeStop.color.space === sp.id}
              className={`rounded py-1 text-[9.5px] font-mono font-medium transition-colors ${
                activeStop.color.space === sp.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-[#1A1D28] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {sp.label}
            </button>
          ))}
        </div>

        {/* Native Picker + Canonical HEX + CSS Output */}
        <div className="flex items-center gap-2">
          <input
            aria-label="Farbauswahl"
            type="color"
            value={activeStop.color.hex}
            onChange={(e) =>
              updateStopColor(
                createColorValue(e.target.value, activeStop.color.alpha, activeStop.color.space),
              )
            }
            className="h-7 w-9 shrink-0 cursor-pointer rounded border border-white/15 bg-transparent"
          />
          <input
            aria-label="HEX Farbwert"
            type="text"
            value={activeStop.color.hex}
            onChange={(e) => {
              const val = e.target.value;
              if (/^#?[0-9a-fA-F]{6}$/.test(val.trim())) {
                updateStopColor(
                  createColorValue(val, activeStop.color.alpha, activeStop.color.space),
                );
              }
            }}
            className="w-20 rounded border border-white/10 bg-[#171922] px-2 py-1 font-mono text-[11px] text-zinc-100 outline-none focus:border-blue-500"
          />
          <span
            className="min-w-0 flex-1 truncate font-mono text-[9.5px] text-zinc-400"
            title={formatCssColor(activeStop.color)}
          >
            {formatCssColor(activeStop.color)}
          </span>
        </div>

        {/* Space-Specific Precision Sliders */}
        {activeStop.color.space === 'oklch' && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] text-zinc-400">
              <span>OKLCH Lightness (L)</span>
              <span className="font-mono text-zinc-200">{(oklch.l * 100).toFixed(0)}%</span>
            </div>
            <input
              aria-label="OKLCH Lightness"
              type="range"
              min={0.05}
              max={0.98}
              step={0.01}
              value={oklch.l}
              onChange={(e) => {
                const nextOk = { ...oklch, l: Number(e.target.value) };
                const nextRgb = oklchToRgb(nextOk);
                updateStopColor({
                  ...activeStop.color,
                  hex: rgbToHex(nextRgb),
                  oklch: nextOk,
                  displayP3: rgbToDisplayP3(nextRgb),
                });
              }}
              className="studio-slider w-full"
            />
            <div className="flex items-center justify-between text-[10px] text-zinc-400">
              <span>OKLCH Chroma (C)</span>
              <span className="font-mono text-zinc-200">{oklch.c.toFixed(3)}</span>
            </div>
            <input
              aria-label="OKLCH Chroma"
              type="range"
              min={0}
              max={0.34}
              step={0.005}
              value={oklch.c}
              onChange={(e) => {
                const nextOk = { ...oklch, c: Number(e.target.value) };
                const nextRgb = oklchToRgb(nextOk);
                updateStopColor({
                  ...activeStop.color,
                  hex: rgbToHex(nextRgb),
                  oklch: nextOk,
                  displayP3: rgbToDisplayP3(nextRgb),
                });
              }}
              className="studio-slider w-full"
            />
            <div className="flex items-center justify-between text-[10px] text-zinc-400">
              <span>OKLCH Hue (H)</span>
              <span className="font-mono text-zinc-200">{Math.round(oklch.h)}°</span>
            </div>
            <input
              aria-label="OKLCH Hue"
              type="range"
              min={0}
              max={360}
              step={1}
              value={oklch.h}
              onChange={(e) => {
                const nextOk = { ...oklch, h: Number(e.target.value) };
                const nextRgb = oklchToRgb(nextOk);
                updateStopColor({
                  ...activeStop.color,
                  hex: rgbToHex(nextRgb),
                  oklch: nextOk,
                  displayP3: rgbToDisplayP3(nextRgb),
                });
              }}
              className="studio-slider w-full"
            />
          </div>
        )}

        {activeStop.color.space === 'hsl' && (
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { label: 'H', value: hsl.h, max: 360, key: 'h' },
                { label: 'S%', value: hsl.s, max: 100, key: 's' },
                { label: 'L%', value: hsl.l, max: 100, key: 'l' },
              ] as const
            ).map((ch) => (
              <div key={ch.key} className="space-y-0.5">
                <span className="text-[10px] text-zinc-400">
                  {ch.label}: {ch.value}
                </span>
                <input
                  type="range"
                  min={0}
                  max={ch.max}
                  value={ch.value}
                  onChange={(e) => {
                    const nextHsl = { ...hsl, [ch.key]: Number(e.target.value) };
                    updateStopColor(
                      createColorValue(rgbToHex(hslToRgb(nextHsl)), activeStop.color.alpha, 'hsl'),
                    );
                  }}
                  className="studio-slider w-full"
                />
              </div>
            ))}
          </div>
        )}

        {activeStop.color.space === 'hsv' && (
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { label: 'H', value: hsv.h, max: 360, key: 'h' },
                { label: 'S%', value: hsv.s, max: 100, key: 's' },
                { label: 'V%', value: hsv.v, max: 100, key: 'v' },
              ] as const
            ).map((ch) => (
              <div key={ch.key} className="space-y-0.5">
                <span className="text-[10px] text-zinc-400">
                  {ch.label}: {ch.value}
                </span>
                <input
                  type="range"
                  min={0}
                  max={ch.max}
                  value={ch.value}
                  onChange={(e) => {
                    const nextHsv = { ...hsv, [ch.key]: Number(e.target.value) };
                    updateStopColor(
                      createColorValue(rgbToHex(hsvToRgb(nextHsv)), activeStop.color.alpha, 'hsv'),
                    );
                  }}
                  className="studio-slider w-full"
                />
              </div>
            ))}
          </div>
        )}

        {activeStop.color.space === 'display-p3' && (
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { label: 'R', value: p3.r, key: 'r' },
                { label: 'G', value: p3.g, key: 'g' },
                { label: 'B', value: p3.b, key: 'b' },
              ] as const
            ).map((ch) => (
              <div key={ch.key} className="space-y-0.5">
                <span className="font-mono text-[10px] text-zinc-400">
                  P3 {ch.label}: {ch.value.toFixed(2)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={ch.value}
                  onChange={(e) => {
                    const nextP3 = { ...p3, [ch.key]: Number(e.target.value) };
                    updateStopColor({
                      ...activeStop.color,
                      space: 'display-p3',
                      displayP3: nextP3,
                      hex: rgbToHex({
                        r: Math.round(nextP3.r * 255),
                        g: Math.round(nextP3.g * 255),
                        b: Math.round(nextP3.b * 255),
                      }),
                    });
                  }}
                  className="studio-slider w-full"
                />
              </div>
            ))}
          </div>
        )}

        {/* Alpha & Stop Position */}
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-0.5">
            <div className="flex justify-between text-[10px] text-zinc-400">
              <span>Transparenz</span>
              <span className="font-mono text-zinc-200">
                {Math.round((activeStop.color.alpha ?? 1) * 100)}%
              </span>
            </div>
            <input
              aria-label="Alpha Transparenz"
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={activeStop.color.alpha ?? 1}
              onChange={(e) =>
                updateStopColor({ ...activeStop.color, alpha: Number(e.target.value) })
              }
              className="studio-slider w-full"
            />
          </div>
          {surface.kind !== 'solid' && (
            <div className="space-y-0.5">
              <div className="flex justify-between text-[10px] text-zinc-400">
                <span>Position</span>
                <span className="font-mono text-zinc-200">{activeStop.position}%</span>
              </div>
              <input
                aria-label="Stopp-Position"
                type="range"
                min={0}
                max={100}
                step={1}
                value={activeStop.position}
                onChange={(e) => updateStop(safeIdx, { position: Number(e.target.value) })}
                className="studio-slider w-full"
              />
            </div>
          )}
        </div>
      </div>

      {/* Project Palette & OKLCH Harmony Generator */}
      <div className="space-y-2 border-t border-white/[0.08] pt-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-zinc-300">Projekt-Palette</span>
          {onChangePalette && (
            <button
              type="button"
              onClick={() =>
                onChangePalette(generateHarmonyPalette(activeStop.color.hex, 'complementary'))
              }
              className="flex items-center gap-1 rounded border border-white/10 bg-[#171922] px-1.5 py-0.5 text-[10px] text-zinc-300 hover:border-blue-500/50 hover:text-white"
            >
              <Sparkles className="h-2.5 w-2.5 text-blue-400" />
              <span>OKLCH-Harmonie</span>
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {palette.map((c, idx) => (
            <button
              key={`${c.hex}-${idx}`}
              type="button"
              title={`Palette anwenden: ${c.hex}`}
              onClick={() =>
                updateStopColor(createColorValue(c.hex, activeStop.color.alpha, c.space))
              }
              className="h-6 w-6 rounded border border-white/20 transition-transform hover:scale-110"
              style={{ background: formatCssColor(c) }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
