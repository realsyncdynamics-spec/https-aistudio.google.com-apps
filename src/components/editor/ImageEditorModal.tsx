import { useCallback, useEffect, useState } from 'react';
import Cropper, { type Area } from 'react-easy-crop';
import { X, RotateCcw, Save, MonitorUp } from 'lucide-react';
import { useBuilderStore } from '../../store/useBuilderStore';
import { DEFAULT_IMAGE_FILTERS } from '../../templates';
import type { ImageFilterConfig } from '../../types/schema';
import { buildCssFilterString } from '../../utils/schemaUtils';

const ASPECT_OPTIONS: { id: string; label: string; value: number | undefined }[] = [
  { id: 'free', label: 'Frei', value: undefined },
  { id: '16:9', label: '16:9', value: 16 / 9 },
  { id: '4:3', label: '4:3', value: 4 / 3 },
  { id: '1:1', label: '1:1', value: 1 },
  { id: '9:16', label: '9:16', value: 9 / 16 },
];

const FILTER_PRESETS: { id: string; label: string; patch: Partial<ImageFilterConfig> }[] = [
  {
    id: 'original',
    label: 'Original',
    patch: { ...DEFAULT_IMAGE_FILTERS },
  },
  {
    id: 'cyber-blue',
    label: 'Cyber Blau',
    patch: { brightness: 1.05, contrast: 1.24, saturation: 1.15, blur: 0, tintColor: '#2563EB', tintOpacity: 0.35 },
  },
  {
    id: 'warm-sunset',
    label: 'Sunset',
    patch: { brightness: 1.06, contrast: 1.15, saturation: 1.25, blur: 0, tintColor: '#F59E0B', tintOpacity: 0.3 },
  },
  {
    id: 'mono-contrast',
    label: 'Monochrom',
    patch: { brightness: 1.02, contrast: 1.35, saturation: 0, blur: 0, tintOpacity: 0 },
  },
  {
    id: 'soft-matte',
    label: 'Soft Matte',
    patch: { brightness: 1.08, contrast: 0.9, saturation: 0.85, blur: 0.5, tintColor: '#6366F1', tintOpacity: 0.15 },
  },
];

async function renderProcessedWebP(
  imageSrc: string,
  croppedAreaPixels: Area | null,
  rotation: number,
  filters: ImageFilterConfig,
): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Bild konnte nicht geladen werden.'));
    el.src = imageSrc;
  });

  // First draw rotated source onto an intermediate canvas
  const rad = (rotation * Math.PI) / 180;
  const sin = Math.abs(Math.sin(rad));
  const cos = Math.abs(Math.cos(rad));
  const rotW = Math.round(img.width * cos + img.height * sin);
  const rotH = Math.round(img.width * sin + img.height * cos);

  const rotCanvas = document.createElement('canvas');
  rotCanvas.width = rotW;
  rotCanvas.height = rotH;
  const rCtx = rotCanvas.getContext('2d');
  if (!rCtx) throw new Error('Canvas 2D Kontext nicht verfügbar.');

  rCtx.translate(rotW / 2, rotH / 2);
  rCtx.rotate(rad);
  rCtx.drawImage(img, -img.width / 2, -img.height / 2);

  // Determine crop bounds
  const cropX = croppedAreaPixels ? Math.round(croppedAreaPixels.x) : 0;
  const cropY = croppedAreaPixels ? Math.round(croppedAreaPixels.y) : 0;
  const cropW = croppedAreaPixels ? Math.max(1, Math.round(croppedAreaPixels.width)) : rotW;
  const cropH = croppedAreaPixels ? Math.max(1, Math.round(croppedAreaPixels.height)) : rotH;

  // Cap export dimension to 1600px max for optimal WebP & WebGL texture speed
  const maxDim = 1600;
  const scale = Math.min(1, maxDim / Math.max(cropW, cropH));
  const outW = Math.max(1, Math.round(cropW * scale));
  const outH = Math.max(1, Math.round(cropH * scale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) throw new Error('Ausgabe-Canvas nicht verfügbar.');

  ctx.filter = buildCssFilterString(filters);
  ctx.drawImage(rotCanvas, cropX, cropY, cropW, cropH, 0, 0, outW, outH);
  ctx.filter = 'none';

  // Apply Duotone / Color Tint overlay if opacity > 0
  if (filters.tintOpacity > 0.01) {
    ctx.save();
    ctx.globalAlpha = filters.tintOpacity;
    ctx.globalCompositeOperation = 'color';
    ctx.fillStyle = filters.tintColor;
    ctx.fillRect(0, 0, outW, outH);
    ctx.restore();
  }

  const quality = Math.max(0.5, Math.min(1, filters.webpQuality));
  const webp = outCanvas.toDataURL('image/webp', quality);
  return webp.startsWith('data:image/webp') ? webp : outCanvas.toDataURL('image/jpeg', quality);
}

export function ImageEditorModal() {
  const editingAssetId = useBuilderStore((s) => s.editingAssetId);
  const assets = useBuilderStore((s) => s.page.assets);
  const closeImageEditor = useBuilderStore((s) => s.closeImageEditor);
  const updateMediaAsset = useBuilderStore((s) => s.updateMediaAsset);
  const projectAssetTo3DScreen = useBuilderStore((s) => s.projectAssetTo3DScreen);

  const asset = assets.find((a) => a.id === editingAssetId);

  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [aspectId, setAspectId] = useState('16:9');
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [filters, setFilters] = useState<ImageFilterConfig>({ ...DEFAULT_IMAGE_FILTERS });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (asset) {
      setFilters({ ...asset.filters });
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setRotation(0);
      setError(null);
    }
  }, [asset?.id]);

  const onCropComplete = useCallback((_: Area, pixels: Area) => {
    setCroppedAreaPixels(pixels);
  }, []);

  if (!editingAssetId || !asset) return null;

  const activeAspect = ASPECT_OPTIONS.find((a) => a.id === aspectId)?.value;
  const cssFilter = buildCssFilterString(filters);

  const handleSave = async (projectTo3D: boolean) => {
    setSaving(true);
    setError(null);
    try {
      const processedUrl = await renderProcessedWebP(
        asset.originalSrc,
        croppedAreaPixels,
        rotation,
        filters,
      );
      updateMediaAsset(asset.id, processedUrl, filters);
      if (projectTo3D) {
        projectAssetTo3DScreen(asset.id);
      }
      closeImageEditor();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fehler beim Verarbeiten des Bildes.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setFilters({ ...DEFAULT_IMAGE_FILTERS });
    setZoom(1);
    setRotation(0);
    setCrop({ x: 0, y: 0 });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bild-Editor & 3D-Textur-Bridge"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="flex h-[88vh] max-h-[760px] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-white/15 bg-[#101116] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Bild-Editor & 3D-Textur-Bridge
            </h2>
            <p className="text-xs text-zinc-400">{asset.name}</p>
          </div>
          <button
            type="button"
            onClick={closeImageEditor}
            aria-label="Bild-Editor schließen"
            className="rounded-md p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Main Workspace */}
        <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
          {/* Cropper Stage */}
          <div className="relative min-h-[300px] bg-[#07080B] lg:col-span-8">
            <Cropper
              image={asset.originalSrc}
              crop={crop}
              zoom={zoom}
              rotation={rotation}
              aspect={activeAspect}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onRotationChange={setRotation}
              onCropComplete={onCropComplete}
              style={{
                mediaStyle: {
                  filter: cssFilter,
                },
              }}
            />
            {filters.tintOpacity > 0.01 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 mix-blend-color"
                style={{
                  backgroundColor: filters.tintColor,
                  opacity: filters.tintOpacity,
                }}
              />
            )}
          </div>

          {/* Filter & Crop Controls */}
          <div className="flex flex-col justify-between overflow-y-auto border-t border-white/10 bg-[#12141B] p-4 lg:col-span-4 lg:border-l lg:border-t-0">
            <div className="space-y-4">
              {/* Aspect Ratio */}
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-zinc-200">Seitenverhältnis</span>
                <div className="grid grid-cols-5 gap-1">
                  {ASPECT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAspectId(opt.id)}
                      className={`rounded border py-1.5 text-[11px] font-medium transition-colors ${
                        aspectId === opt.id
                          ? 'border-blue-500 bg-blue-600/25 text-white'
                          : 'border-white/10 bg-[#181b25] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Transform */}
              <div className="space-y-2.5 border-t border-white/10 pt-3">
                <span className="text-xs font-semibold text-zinc-200">Zuschnitt & Drehung</span>
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <label htmlFor="img-zoom" className="text-zinc-400">Zoom</label>
                    <span className="font-mono text-zinc-200 tabular-nums">{zoom.toFixed(2)}x</span>
                  </div>
                  <input
                    id="img-zoom"
                    type="range"
                    min={1}
                    max={3}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <label htmlFor="img-rot" className="text-zinc-400">Rotation</label>
                    <span className="font-mono text-zinc-200 tabular-nums">{rotation}°</span>
                  </div>
                  <input
                    id="img-rot"
                    type="range"
                    min={-180}
                    max={180}
                    step={1}
                    value={rotation}
                    onChange={(e) => setRotation(parseInt(e.target.value, 10))}
                    className="studio-slider w-full"
                  />
                </div>
              </div>

              {/* Live Canvas Filters */}
              <div className="space-y-2.5 border-t border-white/10 pt-3">
                <span className="text-xs font-semibold text-zinc-200">Echtzeit-Filter</span>

                <div className="flex flex-wrap gap-1">
                  {FILTER_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({ ...prev, ...preset.patch }))
                      }
                      className="rounded border border-white/10 bg-[#181b25] px-2 py-1 text-[10px] font-medium text-zinc-300 transition-colors hover:border-blue-500/50 hover:text-white whitespace-nowrap"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {(
                  [
                    {
                      id: 'f-bright',
                      label: 'Helligkeit',
                      key: 'brightness' as const,
                      min: 0.5,
                      max: 1.8,
                      step: 0.02,
                      fmt: (v: number) => `${Math.round(v * 100)}%`,
                    },
                    {
                      id: 'f-contrast',
                      label: 'Kontrast',
                      key: 'contrast' as const,
                      min: 0.5,
                      max: 1.8,
                      step: 0.02,
                      fmt: (v: number) => `${Math.round(v * 100)}%`,
                    },
                    {
                      id: 'f-sat',
                      label: 'Sättigung',
                      key: 'saturation' as const,
                      min: 0,
                      max: 2,
                      step: 0.02,
                      fmt: (v: number) => `${Math.round(v * 100)}%`,
                    },
                    {
                      id: 'f-blur',
                      label: 'Unschärfe (Blur)',
                      key: 'blur' as const,
                      min: 0,
                      max: 10,
                      step: 0.5,
                      fmt: (v: number) => `${v.toFixed(1)} px`,
                    },
                  ] as const
                ).map((item) => (
                  <div key={item.id} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <label htmlFor={item.id} className="text-zinc-400">
                        {item.label}
                      </label>
                      <span className="font-mono text-zinc-200 tabular-nums">
                        {item.fmt(filters[item.key])}
                      </span>
                    </div>
                    <input
                      id={item.id}
                      type="range"
                      min={item.min}
                      max={item.max}
                      step={item.step}
                      value={filters[item.key]}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          [item.key]: parseFloat(e.target.value),
                        }))
                      }
                      className="studio-slider w-full"
                    />
                  </div>
                ))}

                {/* Duotone / Color Tint */}
                <div className="space-y-2 border-t border-white/10 pt-3">
                  <div className="flex items-center justify-between">
                    <label htmlFor="f-tint-color" className="text-[11px] text-zinc-400">
                      Farb-Tint / Duotone
                    </label>
                    <input
                      id="f-tint-color"
                      type="color"
                      value={filters.tintColor}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, tintColor: e.target.value }))
                      }
                      className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <label htmlFor="f-tint-op" className="text-zinc-400">
                        Tint-Intensität
                      </label>
                      <span className="font-mono text-zinc-200 tabular-nums">
                        {Math.round(filters.tintOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      id="f-tint-op"
                      type="range"
                      min={0}
                      max={0.85}
                      step={0.05}
                      value={filters.tintOpacity}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          tintOpacity: parseFloat(e.target.value),
                        }))
                      }
                      className="studio-slider w-full"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <label htmlFor="f-webp" className="text-zinc-400">
                        WebP-Komprimierung
                      </label>
                      <span className="font-mono text-zinc-200 tabular-nums">
                        {Math.round(filters.webpQuality * 100)}%
                      </span>
                    </div>
                    <input
                      id="f-webp"
                      type="range"
                      min={0.5}
                      max={1}
                      step={0.02}
                      value={filters.webpQuality}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          webpQuality: parseFloat(e.target.value),
                        }))
                      }
                      className="studio-slider w-full"
                    />
                  </div>
                </div>
              </div>

              {error && (
                <p className="rounded-md border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs text-red-200">
                  {error}
                </p>
              )}
            </div>

            {/* Footer Buttons */}
            <div className="mt-5 space-y-2 border-t border-white/10 pt-4">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(true)}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
              >
                <MonitorUp className="h-3.5 w-3.5" />
                <span>{saving ? 'Wird exportiert...' : 'Speichern & auf 3D-Screen'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave(false)}
                  className="flex items-center justify-center gap-1.5 rounded-md border border-white/15 bg-[#1b1f2c] px-3 py-2 text-xs font-medium text-zinc-100 hover:bg-[#232838] disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Als WebP speichern</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex items-center justify-center gap-1.5 rounded-md border border-white/10 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-white/5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Zurücksetzen</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
