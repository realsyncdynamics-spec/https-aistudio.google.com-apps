import { useRef } from 'react';
import { Upload } from 'lucide-react';
import type {
  CustomFontAsset,
  KineticTextAnimation,
  TextFillMode,
  TextPathPreset,
  TypographyStyleConfig,
  WritingDirection,
} from '../../types/creativeGraph';
import { createColorValue } from '../../utils/colorEngine';
import { registerCustomFontFace, STUDIO_FONT_CATALOG } from '../../utils/typographyEngine';

interface TypographyStudioPanelProps {
  typography: TypographyStyleConfig;
  customFonts: CustomFontAsset[];
  availableImages: { label: string; url: string }[];
  onChange: (patch: Partial<TypographyStyleConfig>) => void;
  onAddCustomFont: (font: CustomFontAsset) => void;
}

export function TypographyStudioPanel({
  typography,
  customFonts,
  availableImages,
  onChange,
  onAddCustomFont,
}: TypographyStudioPanelProps) {
  const fontInputRef = useRef<HTMLInputElement>(null);

  const handleFontUpload = (files: FileList | null) => {
    if (!files || !files[0]) return;
    const file = files[0];
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'woff2' && ext !== 'ttf' && ext !== 'otf') return;

    const familyName = file.name
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9\s-]/g, '')
      .trim() || 'CustomStudioFont';

    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const asset: CustomFontAsset = {
        id: `font-${Date.now().toString(36)}`,
        family: familyName,
        format: ext,
        dataUrl: reader.result,
        createdAt: Date.now(),
      };
      await registerCustomFontFace(asset);
      onAddCustomFont(asset);
      onChange({ fontFamily: familyName });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-3.5" data-testid="typography-studio-panel">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-zinc-100">Typography Studio</h3>
        <div>
          <input
            ref={fontInputRef}
            type="file"
            accept=".woff2,.ttf,.otf"
            className="hidden"
            onChange={(e) => handleFontUpload(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fontInputRef.current?.click()}
            className="flex items-center gap-1 rounded border border-white/15 bg-[#171922] px-2 py-0.5 text-[10px] font-medium text-zinc-200 hover:border-blue-500/50"
          >
            <Upload className="h-3 w-3 text-blue-400" />
            <span>Font (.woff2/.ttf)</span>
          </button>
        </div>
      </div>

      {/* Font Family Selector */}
      <div className="space-y-1">
        <label htmlFor="ts-family" className="text-[11px] text-zinc-400">
          Schriftart
        </label>
        <select
          id="ts-family"
          value={typography.fontFamily}
          onChange={(e) => onChange({ fontFamily: e.target.value })}
          className="w-full rounded-md border border-white/10 bg-[#171922] px-2 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
        >
          {customFonts.length > 0 && (
            <optgroup label="Eigene hochgeladene Fonts">
              {customFonts.map((f) => (
                <option key={f.id} value={f.family}>
                  {f.family} ({f.format.toUpperCase()})
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="Editorial & Display Katalog">
            {STUDIO_FONT_CATALOG.map((f) => (
              <option key={f.family} value={f.family}>
                {f.label}
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      {/* Size & Variable Weight */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="space-y-1">
          <div className="flex justify-between text-[10.5px] text-zinc-400">
            <label htmlFor="ts-size">Größe</label>
            <span className="font-mono text-zinc-200">{typography.fontSize}px</span>
          </div>
          <input
            id="ts-size"
            type="range"
            min={11}
            max={260}
            step={1}
            value={typography.fontSize}
            onChange={(e) => onChange({ fontSize: Number(e.target.value) })}
            className="studio-slider w-full"
          />
        </div>
        <div className="space-y-1">
          <div className="flex justify-between text-[10.5px] text-zinc-400">
            <label htmlFor="ts-weight">Gewicht</label>
            <span className="font-mono text-zinc-200">{typography.fontWeight}</span>
          </div>
          <input
            id="ts-weight"
            type="range"
            min={100}
            max={900}
            step={50}
            value={typography.fontWeight}
            onChange={(e) => onChange({ fontWeight: Number(e.target.value) })}
            className="studio-slider w-full"
          />
        </div>
      </div>

      {/* Line Height, Letter Spacing, Word Spacing */}
      <div className="grid grid-cols-3 gap-2">
        <div className="space-y-1">
          <span className="block text-[10px] text-zinc-400">
            Zeile {typography.lineHeight.toFixed(2)}
          </span>
          <input
            aria-label="Zeilenhöhe"
            type="range"
            min={0.8}
            max={2.2}
            step={0.02}
            value={typography.lineHeight}
            onChange={(e) => onChange({ lineHeight: Number(e.target.value) })}
            className="studio-slider w-full"
          />
        </div>
        <div className="space-y-1">
          <span className="block text-[10px] text-zinc-400">
            Laufw. {typography.letterSpacing.toFixed(2)}
          </span>
          <input
            aria-label="Zeichenabstand"
            type="range"
            min={-0.08}
            max={0.45}
            step={0.01}
            value={typography.letterSpacing}
            onChange={(e) => onChange({ letterSpacing: Number(e.target.value) })}
            className="studio-slider w-full"
          />
        </div>
        <div className="space-y-1">
          <span className="block text-[10px] text-zinc-400">
            Wort {typography.wordSpacing.toFixed(2)}
          </span>
          <input
            aria-label="Wortabstand"
            type="range"
            min={-0.05}
            max={0.5}
            step={0.01}
            value={typography.wordSpacing}
            onChange={(e) => onChange({ wordSpacing: Number(e.target.value) })}
            className="studio-slider w-full"
          />
        </div>
      </div>

      {/* Writing Direction & Alignment */}
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label htmlFor="ts-writing" className="text-[10.5px] text-zinc-400">
            Schreibrichtung
          </label>
          <select
            id="ts-writing"
            value={typography.writingMode}
            onChange={(e) => onChange({ writingMode: e.target.value as WritingDirection })}
            className="w-full rounded border border-white/10 bg-[#171922] px-2 py-1 text-[11px] text-zinc-100 outline-none"
          >
            <option value="horizontal-tb">Horizontal</option>
            <option value="vertical-rl">Vertikal (Rechts → Links)</option>
            <option value="vertical-lr">Vertikal (Links → Rechts)</option>
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="ts-align" className="text-[10.5px] text-zinc-400">
            Ausrichtung
          </label>
          <select
            id="ts-align"
            value={typography.textAlign}
            onChange={(e) =>
              onChange({ textAlign: e.target.value as 'left' | 'center' | 'right' })
            }
            className="w-full rounded border border-white/10 bg-[#171922] px-2 py-1 text-[11px] text-zinc-100 outline-none"
          >
            <option value="left">Links</option>
            <option value="center">Zentriert</option>
            <option value="right">Rechts</option>
          </select>
        </div>
      </div>

      {/* Text Fill Mode: Solid / Gradient / Outline / Transparent / Image-Mask */}
      <div className="space-y-1.5 border-t border-white/[0.08] pt-3">
        <span className="text-[11px] font-medium text-zinc-300">Typo-Füllung & Stil</span>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'solid', label: 'Solid' },
              { id: 'gradient', label: 'Verlauf' },
              { id: 'outline', label: 'Outline' },
              { id: 'transparent', label: 'Transparent' },
              { id: 'image-mask', label: 'Bild-Maske' },
            ] as { id: TextFillMode; label: string }[]
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => {
                const patch: Partial<TypographyStyleConfig> = { fillMode: mode.id };
                if (mode.id === 'gradient' && !typography.gradientSurface) {
                  patch.gradientSurface = {
                    kind: 'linear',
                    angle: 112,
                    animated: true,
                    stops: [
                      { id: 'tg1', color: createColorValue('#FFFFFF'), position: 0 },
                      { id: 'tg2', color: createColorValue('#EC4899', 1, 'display-p3'), position: 52 },
                      { id: 'tg3', color: createColorValue('#38BDF8', 1, 'display-p3'), position: 100 },
                    ],
                  };
                }
                if (mode.id === 'image-mask' && !typography.maskImageUrl && availableImages[0]) {
                  patch.maskImageUrl = availableImages[0].url;
                }
                if ((mode.id === 'outline' || mode.id === 'transparent') && !typography.strokeWidth) {
                  patch.strokeWidth = 1.6;
                  patch.strokeColor = typography.color;
                }
                onChange(patch);
              }}
              aria-pressed={typography.fillMode === mode.id}
              className={`rounded border px-1.5 py-1 text-[10.5px] font-medium ${
                typography.fillMode === mode.id
                  ? 'border-blue-500 bg-blue-600/25 text-white'
                  : 'border-white/10 bg-[#151720] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        {/* Text Color Picker */}
        <div className="flex items-center gap-2 pt-1">
          <input
            aria-label="Textfarbe"
            type="color"
            value={typography.color.hex}
            onChange={(e) =>
              onChange({
                color: createColorValue(
                  e.target.value,
                  typography.color.alpha,
                  typography.color.space,
                ),
              })
            }
            className="h-6 w-8 cursor-pointer rounded border border-white/15 bg-transparent"
          />
          <span className="font-mono text-[11px] text-zinc-300">{typography.color.hex}</span>
          <label className="ml-auto flex cursor-pointer items-center gap-1 text-[11px] text-zinc-300">
            <input
              type="checkbox"
              checked={typography.fontStyle === 'italic'}
              onChange={(e) =>
                onChange({ fontStyle: e.target.checked ? 'italic' : 'normal' })
              }
              className="h-3.5 w-3.5 accent-blue-500"
            />
            <span>Kursiv</span>
          </label>
        </div>

        {typography.fillMode === 'image-mask' && availableImages.length > 0 && (
          <select
            aria-label="Text-Maskenbild"
            value={typography.maskImageUrl ?? ''}
            onChange={(e) => onChange({ maskImageUrl: e.target.value })}
            className="w-full rounded border border-white/10 bg-[#171922] px-2 py-1 text-[11px] text-zinc-100"
          >
            {availableImages.map((img) => (
              <option key={img.url} value={img.url}>
                {img.label}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* 3D Extruded Typography */}
      <div className="space-y-2 border-t border-white/[0.08] pt-3">
        <label className="flex cursor-pointer items-center justify-between text-[11px] font-medium text-zinc-200">
          <span>3D-Extrusion (Tiefe)</span>
          <input
            type="checkbox"
            checked={Boolean(typography.extrude3D?.enabled)}
            onChange={(e) =>
              onChange({
                extrude3D: {
                  enabled: e.target.checked,
                  depth: typography.extrude3D?.depth ?? 7,
                  angleDeg: typography.extrude3D?.angleDeg ?? 135,
                  color: typography.extrude3D?.color ?? '#1E3A8A',
                },
              })
            }
            className="h-3.5 w-3.5 accent-blue-500"
          />
        </label>
        {typography.extrude3D?.enabled && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-[10px] text-zinc-400">
                Tiefe {typography.extrude3D.depth}px
              </span>
              <input
                type="range"
                min={2}
                max={16}
                value={typography.extrude3D.depth}
                onChange={(e) =>
                  onChange({
                    extrude3D: {
                      ...typography.extrude3D!,
                      depth: Number(e.target.value),
                    },
                  })
                }
                className="studio-slider w-full"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <input
                aria-label="Extrusionsfarbe"
                type="color"
                value={typography.extrude3D.color}
                onChange={(e) =>
                  onChange({
                    extrude3D: {
                      ...typography.extrude3D!,
                      color: e.target.value,
                    },
                  })
                }
                className="h-6 w-8 rounded border border-white/15 bg-transparent"
              />
              <span className="font-mono text-[10px] text-zinc-300">
                {typography.extrude3D.color}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Path Curve & Kinetic Animation */}
      <div className="grid grid-cols-2 gap-2 border-t border-white/[0.08] pt-3">
        <div className="space-y-1">
          <label htmlFor="ts-path" className="text-[10.5px] text-zinc-400">
            Pfad-Form
          </label>
          <select
            id="ts-path"
            value={typography.pathPreset}
            onChange={(e) => onChange({ pathPreset: e.target.value as TextPathPreset })}
            className="w-full rounded border border-white/10 bg-[#171922] px-2 py-1 text-[11px] text-zinc-100"
          >
            <option value="none">Gerade</option>
            <option value="arc-up">Bogen oben</option>
            <option value="arc-down">Bogen unten</option>
            <option value="wave">Welle</option>
            <option value="circle">Kreis-Siegel</option>
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="ts-kinetic" className="text-[10.5px] text-zinc-400">
            Kinetik
          </label>
          <select
            id="ts-kinetic"
            value={typography.kineticAnimation}
            onChange={(e) =>
              onChange({ kineticAnimation: e.target.value as KineticTextAnimation })
            }
            className="w-full rounded border border-white/10 bg-[#171922] px-2 py-1 text-[11px] text-zinc-100"
          >
            <option value="none">Statisch</option>
            <option value="float">Schwebend</option>
            <option value="shimmer">Verlauf-Shimmer</option>
            <option value="tracking">Tracking-Puls</option>
          </select>
        </div>
      </div>
    </div>
  );
}
