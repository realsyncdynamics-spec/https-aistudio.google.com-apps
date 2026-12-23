import { useEffect, useRef, useState } from 'react';
import {
  FolderKanban,
  Plus,
  Copy,
  Trash2,
  ClipboardList,
  Sparkles,
  Box,
  Upload,
  Sun,
  MapPin,
  Camera,
  Sliders,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  Wand2,
  Cpu,
  Layers,
  Info,
} from 'lucide-react';
import { useBuilderStore } from '../../store/useBuilderStore';
import { STARTER_TEMPLATES } from '../../templates';
import {
  AI_PROVIDER_ADAPTERS,
  CAMERA_PRESETS,
  DEFAULT_CLIENT_BRIEF,
  FEATURE_STATUS_MATRIX,
  INDUSTRY_LABELS,
  PROVENANCE_LABELS,
  REAL_WORLD_MODEL_CATALOG,
  SHOWROOM_ENVIRONMENTS,
  validate3DModelFile,
} from '../../utils/studioCore';
import { formatFileSizeLabel } from '../../utils/modelAssetLibrary';
import type {
  ApprovalStatus,
  AssetProvenance,
  CameraPresetId,
  IndustrySector,
  ShowroomEnvironment,
} from '../../types/schema';

import {
  GEMINI_SELECTABLE_MODELS,
  type AiProviderDescriptor,
  type SelectableGeminiModelId,
} from '../../utils/aiArtDirector';

interface ProviderStatusResponse {
  gemini: { configured: boolean; label: string; capabilities: string[]; defaultModel?: string };
  mesh3d: { configured: boolean; label: string; envVar: string };
  reconstruction: { configured: boolean; label: string; envVar: string };
  providers?: AiProviderDescriptor[];
  usage?: {
    totalRequests: number;
    estimatedTokens: number;
    estimatedCostEur: number;
    lastLatencyMs: number;
    lastModel: string;
    lastCheckedAt: number;
  };
}

const APPROVAL_LABELS: Record<ApprovalStatus, string> = {
  draft: 'Entwurf',
  review: 'Kunden-Review',
  approved: 'Freigegeben',
};

const REAL_WORLD_TYPES = new Set([
  'ferrari-458',
  'gt-classic-rally',
  'automotive-coupe',
  'architecture-villa',
  'artisan-table',
  'industrial-turbine',
  'luxury-chronograph',
]);

/* ────────────────────────────────────────────────────────────
 * 1. PROJECTS & MULTI-PROJECT MANAGEMENT PANEL
 * ──────────────────────────────────────────────────────────── */
export function ProjectsPanel() {
  const projects = useBuilderStore((s) => s.projects);
  const activeProjectId = useBuilderStore((s) => s.activeProjectId);
  const switchProject = useBuilderStore((s) => s.switchProject);
  const createProjectFromTemplate = useBuilderStore((s) => s.createProjectFromTemplate);
  const duplicateActiveProject = useBuilderStore((s) => s.duplicateActiveProject);
  const deleteProject = useBuilderStore((s) => s.deleteProject);

  const [newTemplateId, setNewTemplateId] = useState(
    STARTER_TEMPLATES[0]?.id ?? 'automotive-configurator',
  );
  const [newClientName, setNewClientName] = useState('');

  const handleCreate = () => {
    createProjectFromTemplate(newTemplateId, newClientName.trim() || undefined);
    setNewClientName('');
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-zinc-100">
            Projekte ({projects.length})
          </h2>
          <button
            type="button"
            onClick={duplicateActiveProject}
            title="Aktives Projekt duplizieren"
            className="flex items-center gap-1 rounded border border-white/10 bg-[#171922] px-2 py-1 text-[11px] font-medium text-zinc-200 hover:border-blue-500/50 hover:text-white whitespace-nowrap"
          >
            <Copy className="h-3 w-3" />
            <span>Duplizieren</span>
          </button>
        </div>
        <p className="text-[11px] leading-relaxed text-zinc-400">
          Kundenprojekte werden lokal im Browser (localStorage) gesichert und lassen sich als JSON oder ZIP exportieren.
        </p>
      </div>

      <div className="space-y-1.5">
        {projects.map((proj) => {
          const isActive = proj.id === activeProjectId;
          return (
            <div
              key={proj.id}
              className={`rounded-lg border p-2.5 transition-colors ${
                isActive
                  ? 'border-blue-500/60 bg-blue-500/12'
                  : 'border-white/[0.08] bg-[#151720] hover:border-white/20'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => switchProject(proj.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-xs font-semibold text-zinc-100">
                    {proj.name}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                    {INDUSTRY_LABELS[proj.industry]} · {proj.page.sections.length} Sektionen
                  </p>
                </button>
                {projects.length > 1 && (
                  <button
                    type="button"
                    onClick={() => deleteProject(proj.id)}
                    aria-label={`Projekt löschen: ${proj.name}`}
                    className="rounded p-1 text-zinc-500 hover:bg-red-500/15 hover:text-red-400 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] text-zinc-500">
                <span>
                  {APPROVAL_LABELS[proj.approvalStatus]} · {proj.tenantId}
                </span>
                <span>
                  {new Date(proj.updatedAt).toLocaleTimeString('de-DE', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="space-y-2.5 border-t border-white/[0.08] pt-4">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
          <FolderKanban className="h-3.5 w-3.5 text-blue-400" />
          <span>Neues Kundenprojekt anlegen</span>
        </h3>
        <input
          type="text"
          value={newClientName}
          onChange={(e) => setNewClientName(e.target.value)}
          placeholder="Kunden- / Projektname (optional)"
          aria-label="Neuer Projektname"
          className="w-full rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-blue-500"
        />
        <select
          aria-label="Branchenvorlage für neues Projekt"
          value={newTemplateId}
          onChange={(e) => setNewTemplateId(e.target.value)}
          className="w-full rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
        >
          {STARTER_TEMPLATES.map((tpl) => (
            <option key={tpl.id} value={tpl.id} className="bg-[#171922]">
              {tpl.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleCreate}
          className="flex w-full items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Projekt erstellen</span>
        </button>
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────
 * 2. CLIENT BRIEFING & BRANCHENANALYSE PANEL
 * ──────────────────────────────────────────────────────────── */
export function ClientBriefPanel() {
  const page = useBuilderStore((s) => s.page);
  const updateClientBrief = useBuilderStore((s) => s.updateClientBrief);
  const setMagicModalOpen = useBuilderStore((s) => s.setMagicModalOpen);

  const brief = page.brief ?? DEFAULT_CLIENT_BRIEF;

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="flex items-center gap-1.5 text-xs font-semibold text-zinc-100">
          <ClipboardList className="h-3.5 w-3.5 text-blue-400" />
          <span>Kundenbriefing & Kontext</span>
        </h2>
        <p className="text-[11px] leading-relaxed text-zinc-400">
          Strukturiert Mandant, Branche, Zielgruppe und echte Produktdaten für Designentscheidungen und Freigaben.
        </p>
      </div>

      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label htmlFor="brief-client" className="text-[11px] text-zinc-400">
              Kunde / Firma
            </label>
            <input
              id="brief-client"
              type="text"
              value={brief.clientName}
              onChange={(e) => updateClientBrief({ clientName: e.target.value })}
              className="w-full rounded-md border border-white/10 bg-[#171922] px-2 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="brief-tenant" className="text-[11px] text-zinc-400">
              Mandant-ID
            </label>
            <input
              id="brief-tenant"
              type="text"
              value={brief.tenantId}
              onChange={(e) => updateClientBrief({ tenantId: e.target.value })}
              className="w-full rounded-md border border-white/10 bg-[#171922] px-2 py-1.5 font-mono text-[11px] text-zinc-100 outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label htmlFor="brief-industry" className="text-[11px] text-zinc-400">
              Branche
            </label>
            <select
              id="brief-industry"
              value={brief.industry}
              onChange={(e) =>
                updateClientBrief({ industry: e.target.value as IndustrySector })
              }
              className="w-full rounded-md border border-white/10 bg-[#171922] px-2 py-1.5 text-[11px] text-zinc-100 outline-none focus:border-blue-500"
            >
              {(Object.keys(INDUSTRY_LABELS) as IndustrySector[]).map((key) => (
                <option key={key} value={key} className="bg-[#171922]">
                  {INDUSTRY_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="brief-status" className="text-[11px] text-zinc-400">
              Freigabestatus
            </label>
            <select
              id="brief-status"
              value={brief.approvalStatus}
              onChange={(e) =>
                updateClientBrief({
                  approvalStatus: e.target.value as ApprovalStatus,
                })
              }
              className="w-full rounded-md border border-white/10 bg-[#171922] px-2 py-1.5 text-[11px] text-zinc-100 outline-none focus:border-blue-500"
            >
              <option value="draft">Entwurf</option>
              <option value="review">Kunden-Review</option>
              <option value="approved">Freigegeben</option>
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="brief-audience" className="text-[11px] text-zinc-400">
            Zielgruppe
          </label>
          <input
            id="brief-audience"
            type="text"
            value={brief.targetAudience}
            onChange={(e) => updateClientBrief({ targetAudience: e.target.value })}
            className="w-full rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="brief-identity" className="text-[11px] text-zinc-400">
            Markenidentität & Tonalität
          </label>
          <textarea
            id="brief-identity"
            rows={2}
            value={brief.brandIdentity}
            onChange={(e) => updateClientBrief({ brandIdentity: e.target.value })}
            className="w-full resize-none rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="brief-direction" className="text-[11px] text-zinc-400">
            Creative Direction & Bildsprache
          </label>
          <textarea
            id="brief-direction"
            rows={2}
            value={brief.creativeDirection}
            onChange={(e) => updateClientBrief({ creativeDirection: e.target.value })}
            className="w-full resize-none rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="brief-moodboard" className="text-[11px] text-zinc-400">
            Referenzen & 3D-/CAD-Datenstatus
          </label>
          <textarea
            id="brief-moodboard"
            rows={2}
            value={brief.moodboardNotes}
            onChange={(e) => updateClientBrief({ moodboardNotes: e.target.value })}
            className="w-full resize-none rounded-md border border-white/10 bg-[#171922] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={() => setMagicModalOpen(true)}
        className="flex w-full items-center justify-center gap-1.5 rounded-md border border-blue-500/40 bg-blue-600/20 px-3 py-2 text-xs font-medium text-blue-200 transition-colors hover:bg-blue-600/35"
      >
        <Wand2 className="h-3.5 w-3.5" />
        <span>Magic Generate öffnen</span>
      </button>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────
 * 3. REAL-WORLD 3D MODELS, MULTI-FORMAT IMPORT & HDRI PANEL
 * ──────────────────────────────────────────────────────────── */
export function ModelImportAndLibraryPanel() {
  const page = useBuilderStore((s) => s.page);
  const selectedSectionId = useBuilderStore((s) => s.selectedSectionId);
  const applyModelToActive3DSection = useBuilderStore(
    (s) => s.applyModelToActive3DSection,
  );
  const applyCustomHdriToActive3DSection = useBuilderStore(
    (s) => s.applyCustomHdriToActive3DSection,
  );
  const modelLibrary = useBuilderStore((s) => s.modelLibrary);
  const import3DModelFile = useBuilderStore((s) => s.import3DModelFile);
  const applyStored3DModelToActiveSection = useBuilderStore(
    (s) => s.applyStored3DModelToActiveSection,
  );
  const deleteStored3DModel = useBuilderStore((s) => s.deleteStored3DModel);
  const updateSectionScene3D = useBuilderStore((s) => s.updateSectionScene3D);
  const setWorkspaceView = useBuilderStore((s) => s.setWorkspaceView);
  const showNotice = useBuilderStore((s) => s.showNotice);

  const modelInputRef = useRef<HTMLInputElement>(null);
  const hdriInputRef = useRef<HTMLInputElement>(null);

  const [importError, setImportError] = useState<string | null>(null);
  const [importWarning, setImportWarning] = useState<string | null>(null);
  const [importingModel, setImportingModel] = useState(false);
  const [uploadProvenance, setUploadProvenance] =
    useState<AssetProvenance>('oem-cad');
  const [licenseNote, setLicenseNote] = useState('');

  const active3D =
    page.sections.find((s) => s.id === selectedSectionId && s.scene3d) ??
    page.sections.find((s) => Boolean(s.scene3d));

  const realWorldModels = REAL_WORLD_MODEL_CATALOG.filter((m) =>
    REAL_WORLD_TYPES.has(m.type),
  );
  const studioModels = REAL_WORLD_MODEL_CATALOG.filter(
    (m) => !REAL_WORLD_TYPES.has(m.type),
  );

  const handleModelFile = async (file: File | undefined) => {
    if (!file) return;
    setImportError(null);
    setImportWarning(null);
    const check = validate3DModelFile(file.name, file.size);
    if (!check.valid || !check.format) {
      setImportError(check.error ?? 'Ungültiges 3D-Dateiformat.');
      return;
    }
    if (check.warning) {
      setImportWarning(check.warning);
    }
    setImportingModel(true);
    try {
      await import3DModelFile(file, {
        format: check.format,
        provenance: uploadProvenance,
        licenseNote: licenseNote.trim() || undefined,
      });
    } finally {
      setImportingModel(false);
    }
  };

  const handleHdriFile = (file: File | undefined) => {
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'hdr') {
      showNotice('Für benutzerdefiniertes HDRI-Licht bitte eine .HDR-Datei (RGBE) wählen.');
      return;
    }
    const url = URL.createObjectURL(file);
    applyCustomHdriToActive3DSection(url, file.name);
  };

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => setWorkspaceView('studio3d')}
        className="flex w-full items-center justify-between rounded-lg border border-blue-500/40 bg-blue-600/18 px-3 py-2.5 text-left transition-colors hover:bg-blue-600/28"
      >
        <div>
          <p className="text-xs font-semibold text-blue-100">3D Studio Viewport öffnen</p>
          <p className="text-[11px] text-blue-200/80">
            Gizmos, Kamera-Presets, Konfigurator & Render
          </p>
        </div>
        <ExternalLink className="h-4 w-4 shrink-0 text-blue-300" />
      </button>

      {/* Multi-Format 3D Model Import */}
      <div className="space-y-2.5 border-t border-white/[0.08] pt-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-zinc-100">
            Echtes 3D-Modell importieren
          </h2>
          <span className="font-mono text-[10px] text-zinc-400">GLB · OBJ · STL · FBX</span>
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          <label htmlFor="upload-provenance" className="text-[11px] text-zinc-400">
            Herkunft & Kennzeichnung
          </label>
          <select
            id="upload-provenance"
            value={uploadProvenance}
            onChange={(e) => setUploadProvenance(e.target.value as AssetProvenance)}
            className="w-full rounded-md border border-white/10 bg-[#171922] px-2 py-1.5 text-[11px] text-zinc-100 outline-none focus:border-blue-500"
          >
            {(Object.keys(PROVENANCE_LABELS) as AssetProvenance[]).map((key) => (
              <option key={key} value={key} className="bg-[#171922]">
                {PROVENANCE_LABELS[key].label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={licenseNote}
            onChange={(e) => setLicenseNote(e.target.value)}
            placeholder="Lizenz / Quelle (z. B. CAD-Freigabe Kunde)"
            aria-label="Lizenz- oder Quellenhinweis"
            className="w-full rounded-md border border-white/10 bg-[#171922] px-2 py-1.5 text-[11px] text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-blue-500"
          />
        </div>

        <input
          ref={modelInputRef}
          data-testid="model-library-file-input"
          type="file"
          accept=".glb,.gltf,.obj,.stl,.fbx,.usdz"
          className="hidden"
          onChange={(e) => {
            void handleModelFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          disabled={importingModel}
          onClick={() => modelInputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void handleModelFile(e.dataTransfer.files?.[0]);
          }}
          className="flex w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/20 bg-[#141620] px-3 py-4 text-center transition-colors hover:border-blue-500/60 hover:bg-[#191d2b] disabled:opacity-60"
        >
          <Upload className="h-4 w-4 text-blue-400" />
          <span className="text-xs font-medium text-zinc-200">
            {importingModel
              ? 'Speichere 3D-Modell in Bibliothek…'
              : '.GLB, .GLTF, .OBJ, .STL oder .FBX wählen'}
          </span>
          <span className="text-[10px] text-zinc-400">
            Draco unterstützt · Dauerhaft in IndexedDB gespeichert · Max. 50 MB
          </span>
        </button>

        {importError && (
          <div className="flex items-start gap-2 rounded-md border border-red-500/35 bg-red-500/10 p-2 text-[11px] text-red-200">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
            <span>{importError}</span>
          </div>
        )}
        {importWarning && (
          <div className="flex items-start gap-2 rounded-md border border-amber-500/35 bg-amber-500/10 p-2 text-[11px] text-amber-200">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>{importWarning}</span>
          </div>
        )}

        {active3D?.scene3d?.modelType === 'custom-glb' && (
          <div className="space-y-2 rounded-md border border-white/10 bg-[#151720] p-2.5 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-medium text-zinc-100">
                {active3D.scene3d.customModelName || 'Importiertes Modell'}
              </span>
              <span className="font-mono uppercase text-blue-300">
                {active3D.scene3d.customModelFormat || 'glb'}
              </span>
            </div>
            {active3D.scene3d.importedMeta && (
              <label className="flex cursor-pointer items-center justify-between text-zinc-300">
                <span>PBR-Material überschreiben</span>
                <input
                  type="checkbox"
                  checked={Boolean(active3D.scene3d.importedMeta.overrideMaterial)}
                  onChange={(e) =>
                    updateSectionScene3D(active3D.id, {
                      importedMeta: {
                        ...active3D.scene3d!.importedMeta!,
                        overrideMaterial: e.target.checked,
                      },
                    })
                  }
                  className="h-3.5 w-3.5 accent-blue-500"
                />
              </label>
            )}
          </div>
        )}
      </div>

      {/* Persistent Saved 3D Asset Library (IndexedDB) */}
      <div
        data-testid="saved-3d-asset-library"
        className="space-y-2 border-t border-white/[0.08] pt-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-zinc-100">
            3D-Asset-Bibliothek ({modelLibrary.length})
          </h2>
          <span className="font-mono text-[10px] text-emerald-400">IndexedDB</span>
        </div>
        {modelLibrary.length === 0 ? (
          <p className="rounded-md border border-white/[0.06] bg-[#13151e] p-2.5 text-[11px] leading-relaxed text-zinc-400">
            Noch keine eigenen .GLB/.GLTF-Modelle gespeichert. Hochgeladene Modelle bleiben nach Reload verfügbar und lassen sich projektübergreifend wiederverwenden.
          </p>
        ) : (
          <div className="space-y-1.5">
            {modelLibrary.map((asset) => {
              const isApplied =
                active3D?.scene3d?.modelType === 'custom-glb' &&
                active3D?.scene3d?.customModelAssetId === asset.id;
              return (
                <div
                  key={asset.id}
                  data-testid="saved-3d-asset-card"
                  className={`rounded-md border p-2.5 transition-colors ${
                    isApplied
                      ? 'border-blue-500/60 bg-blue-500/12'
                      : 'border-white/[0.08] bg-[#151720]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-zinc-100">{asset.name}</p>
                      <p className="mt-0.5 text-[10px] text-zinc-400">
                        <span className="font-mono uppercase text-blue-300">{asset.format}</span>
                        {' · '}
                        {formatFileSizeLabel(asset.fileSizeBytes)}
                        {' · '}
                        {PROVENANCE_LABELS[asset.provenance]?.badge ?? asset.provenance}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteStored3DModel(asset.id)}
                      aria-label={`3D-Asset löschen: ${asset.name}`}
                      className="rounded p-1 text-zinc-500 hover:bg-red-500/15 hover:text-red-400 shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void applyStored3DModelToActiveSection(asset.id, false)}
                      className={`flex-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                        isApplied
                          ? 'bg-blue-600 text-white'
                          : 'bg-white/10 text-zinc-200 hover:bg-white/15'
                      }`}
                    >
                      {isApplied ? 'Aktiv auf Szene' : 'Anwenden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void applyStored3DModelToActiveSection(asset.id, true)}
                      className="rounded border border-white/10 bg-[#181b26] px-2 py-1 text-[11px] text-zinc-300 hover:border-blue-500/50 hover:text-white"
                    >
                      3D Vorschau
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Real-World Industry 3D Subjects */}
      <div className="space-y-2 border-t border-white/[0.08] pt-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-zinc-100">
            Praxis-3D-Modelle (Branchen)
          </h2>
          <span className="text-[10px] text-zinc-500">Studio-Studien</span>
        </div>
        <p className="text-[11px] leading-relaxed text-zinc-400">
          Mehrteilige Studio-Modelle mit interaktiven Zuständen. Vor Go-Live durch echte Hersteller-CADs ersetzbar.
        </p>
        <div className="space-y-1.5 pt-1">
          {realWorldModels.map((model) => {
            const isSelected = active3D?.scene3d?.modelType === model.type;
            return (
              <button
                key={model.type}
                type="button"
                onClick={() => applyModelToActive3DSection(model.type)}
                className={`flex w-full items-center justify-between rounded-md border px-2.5 py-2 text-left transition-colors ${
                  isSelected
                    ? 'border-blue-500/60 bg-blue-500/15'
                    : 'border-white/[0.08] bg-[#151720] hover:border-blue-500/45 hover:bg-[#1a1d2a]'
                }`}
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate text-xs font-medium text-zinc-100">
                    {model.label}
                  </p>
                  <p className="truncate text-[11px] text-zinc-400">{model.hint}</p>
                </div>
                <Box className="h-4 w-4 shrink-0 text-blue-400" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Studio & Screen-Projection Models */}
      <div className="space-y-2 border-t border-white/[0.08] pt-4">
        <h2 className="text-xs font-semibold text-zinc-300">
          Screen-Mockups & Studio-Objekte
        </h2>
        <div className="space-y-1.5">
          {studioModels.map((model) => {
            const isSelected = active3D?.scene3d?.modelType === model.type;
            return (
              <button
                key={model.type}
                type="button"
                onClick={() => applyModelToActive3DSection(model.type)}
                className={`flex w-full items-center justify-between rounded-md border px-2.5 py-2 text-left transition-colors ${
                  isSelected
                    ? 'border-blue-500/60 bg-blue-500/15'
                    : 'border-white/[0.08] bg-[#151720] hover:border-blue-500/45 hover:bg-[#1a1d2a]'
                }`}
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate text-xs font-medium text-zinc-100">
                    {model.label}
                  </p>
                  <p className="truncate text-[11px] text-zinc-400">{model.hint}</p>
                </div>
                <Box className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom HDRI Upload */}
      <div className="space-y-2 border-t border-white/[0.08] pt-4">
        <h2 className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
          <Sun className="h-3.5 w-3.5 text-amber-400" />
          <span>Benutzerdefiniertes HDRI (.hdr)</span>
        </h2>
        <input
          ref={hdriInputRef}
          type="file"
          accept=".hdr"
          className="hidden"
          onChange={(e) => {
            handleHdriFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => hdriInputRef.current?.click()}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-white/10 bg-[#171922] px-2.5 py-2 text-xs font-medium text-zinc-200 hover:border-amber-400/50 hover:text-white"
          >
            <Upload className="h-3.5 w-3.5 text-amber-400" />
            <span>.HDR laden</span>
          </button>
          {active3D?.scene3d?.customHdriUrl && (
            <button
              type="button"
              onClick={() =>
                updateSectionScene3D(active3D.id, {
                  customHdriUrl: undefined,
                  customHdriName: undefined,
                })
              }
              className="rounded-md border border-white/10 bg-[#171922] px-2.5 py-2 text-xs text-zinc-400 hover:text-white"
            >
              Reset
            </button>
          )}
        </div>
        {active3D?.scene3d?.customHdriName && (
          <p className="truncate text-[11px] text-amber-300">
            Aktiv: {active3D.scene3d.customHdriName}
          </p>
        )}
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────
 * 4. VIRTUAL SHOWROOM, CAMERA PRESETS & 3D HOTSPOTS PANEL
 * ──────────────────────────────────────────────────────────── */
export function ShowroomPanel() {
  const page = useBuilderStore((s) => s.page);
  const selectedSectionId = useBuilderStore((s) => s.selectedSectionId);
  const updateSectionScene3D = useBuilderStore((s) => s.updateSectionScene3D);
  const addHotspot3D = useBuilderStore((s) => s.addHotspot3D);
  const updateHotspot3D = useBuilderStore((s) => s.updateHotspot3D);
  const removeHotspot3D = useBuilderStore((s) => s.removeHotspot3D);
  const setWorkspaceView = useBuilderStore((s) => s.setWorkspaceView);

  const active3D =
    page.sections.find((s) => s.id === selectedSectionId && s.scene3d) ??
    page.sections.find((s) => Boolean(s.scene3d));

  if (!active3D?.scene3d) {
    return (
      <div className="rounded-lg border border-white/10 bg-[#151720] p-3 text-xs text-zinc-400">
        Füge zuerst eine 3D-Sektion hinzu, um Showroom und Hotspots zu konfigurieren.
      </div>
    );
  }

  const scene3d = active3D.scene3d;
  const hotspots = scene3d.hotspots ?? [];
  const cameraPresetKeys = Object.keys(CAMERA_PRESETS) as CameraPresetId[];

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold text-zinc-100">
            <Layers className="h-3.5 w-3.5 text-blue-400" />
            <span>Virtueller Showroom</span>
          </h2>
          <button
            type="button"
            onClick={() => setWorkspaceView('studio3d')}
            className="text-[11px] font-medium text-blue-400 hover:text-blue-300"
          >
            Vollbild
          </button>
        </div>

        <div className="space-y-1.5">
          {SHOWROOM_ENVIRONMENTS.map((env) => {
            const active = (scene3d.showroom ?? 'none') === env.id;
            return (
              <button
                key={env.id}
                type="button"
                onClick={() =>
                  updateSectionScene3D(active3D.id, { showroom: env.id })
                }
                className={`flex w-full flex-col rounded-md border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? 'border-blue-500/60 bg-blue-500/15'
                    : 'border-white/[0.08] bg-[#151720] hover:border-white/20'
                }`}
              >
                <span className="text-xs font-medium text-zinc-100">{env.name}</span>
                <span className="text-[11px] text-zinc-400">{env.subtitle}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2.5 border-t border-white/[0.08] pt-4">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
          <Camera className="h-3.5 w-3.5 text-zinc-400" />
          <span>Kamera-Perspektiven</span>
        </h3>
        <div className="grid grid-cols-2 gap-1.5">
          {cameraPresetKeys.map((presetId) => (
            <button
              key={presetId}
              type="button"
              onClick={() =>
                updateSectionScene3D(active3D.id, { cameraPreset: presetId })
              }
              className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                (scene3d.cameraPreset ?? 'hero') === presetId
                  ? 'border-blue-500 bg-blue-600 text-white'
                  : 'border-white/10 bg-[#171922] text-zinc-300 hover:text-white'
              }`}
            >
              {CAMERA_PRESETS[presetId].label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-md border border-white/10 bg-[#151720] p-0.5">
          {(
            [
              { id: 'perspective', label: 'Perspektive' },
              { id: 'orthographic', label: 'Orthografisch' },
            ] as const
          ).map((proj) => (
            <button
              key={proj.id}
              type="button"
              onClick={() =>
                updateSectionScene3D(active3D.id, { cameraProjection: proj.id })
              }
              className={`rounded py-1 text-[11px] font-medium transition-colors ${
                (scene3d.cameraProjection ?? 'perspective') === proj.id
                  ? 'bg-white/15 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {proj.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5 border-t border-white/[0.08] pt-4">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
            <MapPin className="h-3.5 w-3.5 text-blue-400" />
            <span>3D-Hotspots ({hotspots.length})</span>
          </h3>
          <button
            type="button"
            onClick={() =>
              addHotspot3D(active3D.id, {
                label: `Detailpunkt ${hotspots.length + 1}`,
                description: 'Beschreibung für dieses Bauteil oder Produktdetail.',
                position: [0.8, 0.9, 0.4],
              })
            }
            className="flex items-center gap-1 rounded border border-white/10 bg-[#171922] px-2 py-1 text-[11px] font-medium text-zinc-200 hover:border-blue-500/50"
          >
            <Plus className="h-3 w-3" />
            <span>Hotspot</span>
          </button>
        </div>

        {hotspots.length === 0 ? (
          <p className="text-[11px] text-zinc-500">
            Noch keine 3D-Hotspots gesetzt. Füge interaktive Produkt-Annotationspunkte hinzu.
          </p>
        ) : (
          <div className="space-y-2">
            {hotspots.map((hs, idx) => (
              <div
                key={hs.id}
                className="space-y-1.5 rounded-lg border border-white/[0.08] bg-[#151720] p-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-blue-300">
                    #{idx + 1}
                  </span>
                  <button
                    type="button"
                    aria-label={`Hotspot ${idx + 1} entfernen`}
                    onClick={() => removeHotspot3D(active3D.id, hs.id)}
                    className="rounded p-1 text-zinc-500 hover:bg-red-500/15 hover:text-red-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                <input
                  type="text"
                  aria-label={`Hotspot ${idx + 1} Titel`}
                  value={hs.label}
                  onChange={(e) =>
                    updateHotspot3D(active3D.id, hs.id, { label: e.target.value })
                  }
                  className="w-full rounded border border-white/10 bg-[#171922] px-2 py-1 text-xs text-zinc-100 outline-none focus:border-blue-500"
                />
                <textarea
                  rows={2}
                  aria-label={`Hotspot ${idx + 1} Beschreibung`}
                  value={hs.description}
                  onChange={(e) =>
                    updateHotspot3D(active3D.id, hs.id, { description: e.target.value })
                  }
                  className="w-full resize-none rounded border border-white/10 bg-[#171922] px-2 py-1 text-[11px] text-zinc-200 outline-none focus:border-blue-500"
                />
                <div className="grid grid-cols-3 gap-1">
                  {(['X', 'Y', 'Z'] as const).map((axis, axisIdx) => (
                    <label key={axis} className="space-y-0.5 text-[10px] text-zinc-400">
                      <span>{axis}</span>
                      <input
                        type="number"
                        step={0.1}
                        value={hs.position[axisIdx]}
                        onChange={(e) => {
                          const nextPos: [number, number, number] = [...hs.position];
                          nextPos[axisIdx] = parseFloat(e.target.value) || 0;
                          updateHotspot3D(active3D.id, hs.id, { position: nextPos });
                        }}
                        className="w-full rounded border border-white/10 bg-[#171922] px-1.5 py-0.5 font-mono text-[11px] text-zinc-100"
                      />
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────
 * 5. AI STUDIO, CONTEXT ASSISTANT, PROVIDERS & FEATURE MATRIX
 * ──────────────────────────────────────────────────────────── */
export function AiStudioPanel() {
  const page = useBuilderStore((s) => s.page);
  const selectedSectionId = useBuilderStore((s) => s.selectedSectionId);
  const aiBudget = useBuilderStore((s) => s.aiBudget);
  const setAiMonthlyLimit = useBuilderStore((s) => s.setAiMonthlyLimit);
  const recordAiUsage = useBuilderStore((s) => s.recordAiUsage);
  const selectedGeminiModel = useBuilderStore((s) => s.selectedGeminiModel);
  const setSelectedGeminiModel = useBuilderStore((s) => s.setSelectedGeminiModel);
  const applyDesignConcept = useBuilderStore((s) => s.applyDesignConcept);
  const applyGlobalDesignPatch = useBuilderStore((s) => s.applyGlobalDesignPatch);
  const updateSectionScene3D = useBuilderStore((s) => s.updateSectionScene3D);
  const updateSectionMaterial3D = useBuilderStore((s) => s.updateSectionMaterial3D);
  const updateSectionInteractive3D = useBuilderStore((s) => s.updateSectionInteractive3D);
  const setMagicModalOpen = useBuilderStore((s) => s.setMagicModalOpen);

  const [command, setCommand] = useState('');
  const [loading, setLoading] = useState(false);
  const [replyText, setReplyText] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [providerStatus, setProviderStatus] =
    useState<ProviderStatusResponse | null>(null);
  const [testingProvider, setTestingProvider] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    latencyMs?: number;
    model?: string;
    message: string;
  } | null>(null);

  const refreshProviderStatus = () => {
    fetch('/api/providers/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setProviderStatus(data);
      })
      .catch(() => {
        setProviderStatus(null);
      });
  };

  useEffect(() => {
    refreshProviderStatus();
  }, []);

  const handleTestGeminiConnection = async () => {
    setTestingProvider(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/providers/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerId: 'gemini', model: selectedGeminiModel }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setTestResult({
          ok: false,
          latencyMs: data.latencyMs,
          message: data.error || 'Verbindungstest fehlgeschlagen.',
        });
      } else {
        setTestResult({
          ok: true,
          latencyMs: data.latencyMs,
          model: data.model,
          message: `Verbunden (${data.latencyMs} ms) · Antwort: ${data.reply}`,
        });
        if (data.usage) {
          setProviderStatus((prev) => (prev ? { ...prev, usage: data.usage } : prev));
        } else {
          refreshProviderStatus();
        }
      }
    } catch {
      setTestResult({ ok: false, message: 'Server nicht erreichbar.' });
    } finally {
      setTestingProvider(false);
    }
  };

  const QUICK_COMMANDS = [
    'Wechsle auf ein ruhiges Architektur-Design mit hellem Tageslicht-Showroom',
    'Setze die 3D-Szene in den Night-Automotive-Pavillon mit Titan-Finish',
    'Wärmere Manufaktur-Farben mit Serifenschrift und ruhiger Motion',
  ];

  const handleRunCommand = async (inputPrompt?: string) => {
    const prompt = (inputPrompt ?? command).trim();
    if (!prompt) return;
    if (aiBudget.estimatedSpentEur >= aiBudget.monthlyLimitEur) {
      setErrorText(
        `Monats-Budgetlimit erreicht (${aiBudget.estimatedSpentEur.toFixed(2)} € / ${aiBudget.monthlyLimitEur} €). Limit unten erhöhen.`,
      );
      return;
    }

    setLoading(true);
    setErrorText(null);
    setReplyText(null);

    try {
      const activeSection =
        page.sections.find((s) => s.id === selectedSectionId && s.scene3d) ??
        page.sections.find((s) => Boolean(s.scene3d));

      const res = await fetch('/api/assistant-command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruction: prompt,
          brief: page.brief,
          currentTheme: page.theme,
          activeScene3D: activeSection?.scene3d ?? null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'KI-Assistent nicht verfügbar.');
      }

      recordAiUsage(0.02);
      const p = data.patch ?? {};

      // Apply global design concept & theme patch
      if (p.designConcept) {
        applyDesignConcept(p.designConcept);
      }
      applyGlobalDesignPatch(
        {
          backgroundColor: p.backgroundColor,
          surfaceColor: p.surfaceColor,
          textColor: p.textColor,
          accentColor: p.accentColor,
          fontDisplay: p.fontDisplay,
          borderRadius: p.borderRadius,
          envPreset: p.envPreset,
          materialPreset: p.materialPreset,
        },
        'KI-Assistent: Design & 3D aktualisiert',
      );

      // Apply 3D scene & interactive patches if active 3D section exists
      if (activeSection?.scene3d) {
        const scenePatch: Partial<{
          showroom: ShowroomEnvironment;
          cameraPreset: CameraPresetId;
        }> = {};
        if (p.showroom) scenePatch.showroom = p.showroom;
        if (p.cameraPreset && p.cameraPreset in CAMERA_PRESETS) {
          scenePatch.cameraPreset = p.cameraPreset as CameraPresetId;
        }
        if (Object.keys(scenePatch).length > 0) {
          updateSectionScene3D(activeSection.id, scenePatch);
        }
        if (typeof p.paintColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(p.paintColor)) {
          updateSectionMaterial3D(activeSection.id, { color: p.paintColor });
        }
        const interactivePatch: Partial<{
          doorsOpen: boolean;
          hoodOpen: boolean;
          headlightsOn: boolean;
          explodedAmount: number;
        }> = {};
        if (typeof p.doorsOpen === 'boolean') interactivePatch.doorsOpen = p.doorsOpen;
        if (typeof p.hoodOpen === 'boolean') interactivePatch.hoodOpen = p.hoodOpen;
        if (typeof p.headlightsOn === 'boolean') interactivePatch.headlightsOn = p.headlightsOn;
        if (typeof p.explodedAmount === 'number') {
          interactivePatch.explodedAmount = Math.max(0, Math.min(1, p.explodedAmount));
        }
        if (Object.keys(interactivePatch).length > 0) {
          updateSectionInteractive3D(activeSection.id, interactivePatch);
        }
      }

      setReplyText(
        data.summary || 'Änderungen wurden auf das Projekt angewendet (Strg+Z zum Rückgängigmachen).',
      );
      setCommand('');
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Anfrage fehlgeschlagen.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Context-Aware AI Design Assistant */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold text-zinc-100">
            <Sparkles className="h-3.5 w-3.5 text-blue-400" />
            <span>KI-Design-Assistent</span>
          </h2>
          <span className="font-mono text-[10px] text-zinc-400">
            {aiBudget.requestCount} Anfragen
          </span>
        </div>

        <p className="text-[11px] leading-relaxed text-zinc-400">
          Steuert Designsystem, Showroom, Beleuchtung, Materialien und 3D-Zustände per Textbefehl. Jede Änderung ist per Strg+Z widerrufbar.
        </p>

        <textarea
          rows={3}
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          placeholder="z. B. Mache die Seite heller, nutze den Architektur-Showroom und öffne die Türen des Fahrzeugs..."
          aria-label="Anweisung an den KI-Design-Assistenten"
          className="w-full resize-none rounded-md border border-white/10 bg-[#171922] px-2.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-blue-500"
        />

        <div className="flex gap-1.5">
          <button
            type="button"
            disabled={loading || !command.trim()}
            onClick={() => handleRunCommand()}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-45"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{loading ? 'Wendet an…' : 'Anwenden'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMagicModalOpen(true)}
            className="rounded-md border border-white/12 bg-[#171922] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-blue-500/50 whitespace-nowrap"
          >
            Neue Seite
          </button>
        </div>

        <div className="space-y-1">
          {QUICK_COMMANDS.map((cmd, idx) => (
            <button
              key={idx}
              type="button"
              disabled={loading}
              onClick={() => handleRunCommand(cmd)}
              className="w-full rounded border border-white/[0.07] bg-[#151720] px-2 py-1.5 text-left text-[11px] text-zinc-300 transition-colors hover:border-blue-500/40 hover:text-white"
            >
              {cmd}
            </button>
          ))}
        </div>

        {replyText && (
          <div className="flex items-start gap-2 rounded-md border border-emerald-500/35 bg-emerald-500/10 p-2 text-[11px] text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span>{replyText}</span>
          </div>
        )}
        {errorText && (
          <div className="flex items-start gap-2 rounded-md border border-amber-500/35 bg-amber-500/10 p-2 text-[11px] text-amber-200">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>{errorText}</span>
          </div>
        )}
      </div>

      {/* Live Gemini Model Selection & Connection Test */}
      <div
        className="space-y-2.5 border-t border-white/[0.08] pt-4"
        data-testid="ai-provider-manager"
      >
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
            <Cpu className="h-3.5 w-3.5 text-blue-400" />
            <span>KI-Provider & Modellwahl</span>
          </h3>
          <span
            className={`font-mono text-[10px] ${
              providerStatus?.gemini.configured ? 'text-emerald-400' : 'text-amber-300'
            }`}
          >
            {providerStatus?.gemini.configured ? 'Live aktiv' : 'Nicht konfiguriert'}
          </span>
        </div>

        <div className="space-y-1">
          <label htmlFor="gemini-model-select" className="text-[10.5px] text-zinc-400">
            Aktives Gemini-Modell (Art Director & Vision)
          </label>
          <select
            id="gemini-model-select"
            data-testid="gemini-model-select"
            value={selectedGeminiModel}
            onChange={(e) => setSelectedGeminiModel(e.target.value as SelectableGeminiModelId)}
            className="w-full rounded-md border border-white/10 bg-[#171922] px-2 py-1.5 text-[11px] text-zinc-100 outline-none focus:border-blue-500"
          >
            {GEMINI_SELECTABLE_MODELS.map((m) => (
              <option key={m.id} value={m.id} className="bg-[#171922]">
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          data-testid="provider-test-connection-btn"
          disabled={testingProvider}
          onClick={() => void handleTestGeminiConnection()}
          className="flex w-full items-center justify-center gap-1.5 rounded-md border border-blue-500/40 bg-blue-600/20 px-3 py-1.5 text-[11px] font-semibold text-blue-100 transition-colors hover:bg-blue-600/30 disabled:opacity-45"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>{testingProvider ? 'Prüft Live-Verbindung…' : 'Live-Verbindung testen'}</span>
        </button>

        {testResult && (
          <div
            data-testid="provider-test-result"
            className={`flex items-start gap-1.5 rounded-md border p-2 text-[10.5px] ${
              testResult.ok
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                : 'border-amber-500/35 bg-amber-500/10 text-amber-200'
            }`}
          >
            {testResult.ok ? (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            )}
            <span>{testResult.message}</span>
          </div>
        )}

        {/* Server Usage & Token Telemetry */}
        {providerStatus?.usage && (
          <div className="grid grid-cols-3 gap-1.5 rounded-md border border-white/[0.07] bg-[#13151F] p-2 text-center">
            <div>
              <p className="font-mono text-[11px] font-semibold text-zinc-100">
                {providerStatus.usage.totalRequests}
              </p>
              <p className="text-[9.5px] text-zinc-400">Live-Calls</p>
            </div>
            <div>
              <p className="font-mono text-[11px] font-semibold text-zinc-100">
                {providerStatus.usage.estimatedTokens}
              </p>
              <p className="text-[9.5px] text-zinc-400">Tokens (ca.)</p>
            </div>
            <div>
              <p className="font-mono text-[11px] font-semibold text-zinc-100">
                {providerStatus.usage.lastLatencyMs > 0
                  ? `${providerStatus.usage.lastLatencyMs} ms`
                  : '—'}
              </p>
              <p className="text-[9.5px] text-zinc-400">Latenz</p>
            </div>
          </div>
        )}

        {/* Budget & Cost Governance */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-zinc-200">
              <Sliders className="h-3.5 w-3.5 text-zinc-400" />
              <span>KI-Budgetlimit (Monat)</span>
            </span>
            <span className="font-mono text-[11px] text-zinc-300">
              {aiBudget.estimatedSpentEur.toFixed(2)} € / {aiBudget.monthlyLimitEur} €
            </span>
          </div>
          <input
            type="range"
            min={5}
            max={100}
            step={5}
            aria-label="Monatliches KI-Budgetlimit in Euro"
            value={aiBudget.monthlyLimitEur}
            onChange={(e) => setAiMonthlyLimit(parseInt(e.target.value, 10))}
            className="studio-slider w-full"
          />
          <p className="text-[10px] text-zinc-500">
            API-Schlüssel werden ausschließlich serverseitig als App-Secrets verwaltet — keine Eingabe im Browser.
          </p>
        </div>

        {/* Swappable Provider Adapter Registry */}
        <div className="space-y-1.5 pt-1">
          {(providerStatus?.providers ?? []).length > 0
            ? providerStatus!.providers!.map((prov) => (
                <div
                  key={prov.id}
                  className="rounded-md border border-white/[0.08] bg-[#151720] p-2 text-[10.5px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-zinc-100 truncate">{prov.label}</span>
                    <span
                      className={`shrink-0 font-mono text-[9.5px] ${
                        prov.configured ? 'text-emerald-400' : 'text-zinc-500'
                      }`}
                    >
                      {prov.configured ? 'Verbunden' : 'Optional'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-zinc-400">{prov.note}</p>
                  <p className="mt-0.5 font-mono text-[9.5px] text-zinc-500">
                    Env: {prov.envVar}
                  </p>
                </div>
              ))
            : AI_PROVIDER_ADAPTERS.map((adapter) => (
                <div
                  key={adapter.id}
                  className="rounded-md border border-white/[0.08] bg-[#151720] p-2 text-[10.5px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-zinc-100">{adapter.name}</span>
                    <span className="shrink-0 font-mono text-[9.5px] text-zinc-400">
                      {adapter.envVar}
                    </span>
                  </div>
                  <p className="mt-0.5 text-zinc-400">{adapter.outputNature}</p>
                </div>
              ))}
        </div>
      </div>

      {/* Honest 2D vs Image-to-3D vs CAD Guidance */}
      <div className="space-y-2 border-t border-white/[0.08] pt-4">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          <span>3D-Asset-Qualität & Ehrlichkeit</span>
        </h3>
        <div className="space-y-1.5 rounded-md border border-white/[0.08] bg-[#141620] p-2.5 text-[11px] text-zinc-300">
          <p>
            <strong className="text-zinc-100">1. Hersteller-CAD / .GLB:</strong> Maßhaltig, serienreif für Konfiguratoren (direkt im Tab „3D“ importierbar).
          </p>
          <p>
            <strong className="text-zinc-100">2. Studio-Studien:</strong> Sofort lauffähige Branchen-Modelle als interaktiver Prototyp.
          </p>
          <p>
            <strong className="text-zinc-100">3. KI-3D / 3D-Scan:</strong> Nur visuelle Annäherung bzw. externer Provider — wird niemals simuliert.
          </p>
        </div>
      </div>

      {/* Feature Status Matrix */}
      <div className="space-y-2 border-t border-white/[0.08] pt-4">
        <h3 className="text-xs font-semibold text-zinc-200">
          Funktionsstatus (SYNC Studio)
        </h3>
        <div className="space-y-1">
          {FEATURE_STATUS_MATRIX.map((row) => (
            <div
              key={row.area}
              className="rounded border border-white/[0.06] bg-[#151720] px-2 py-1.5 text-[11px]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-zinc-200">{row.area}</span>
                <span
                  className={`shrink-0 font-mono text-[10px] ${
                    row.status === 'Implementiert'
                      ? 'text-emerald-400'
                      : row.status === 'Extern konfigurierbar'
                        ? 'text-amber-300'
                        : 'text-zinc-500'
                  }`}
                >
                  {row.status}
                </span>
              </div>
              <p className="mt-0.5 text-[10px] text-zinc-400">{row.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
