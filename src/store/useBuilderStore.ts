import { create } from 'zustand';
import { temporal } from 'zundo';
import type {
  AiBudgetTracker,
  AssetProvenance,
  BuilderMode,
  ClientBrief,
  DesignConceptId,
  DesignVariantSnapshot,
  GraphicsQuality,
  Hotspot3D,
  ImageFilterConfig,
  InteractiveProduct3D,
  MediaAsset,
  Model3DType,
  MotionConfig,
  PageSchema,
  PageTheme,
  Scene3DConfig,
  SectionContent,
  SectionSchema,
  SectionStyleConfig,
  SectionType,
  StudioProjectRecord,
  Supported3DFormat,
  TimelineKeyframe,
  ViewportMode,
  WorkspaceView,
} from '../types/schema';
import {
  createAutomotiveTemplate,
  createDefaultSection,
  DEFAULT_IMAGE_FILTERS,
  DEFAULT_SCENE_3D,
  STARTER_TEMPLATES,
} from '../templates';
import { duplicateSectionItem, normalizePageSchema, reorderList } from '../utils/schemaUtils';
import {
  applyDesignConceptToPage,
  applyGlobalStylePatchToPage,
  DESIGN_CONCEPTS,
  type GlobalStylePatch,
} from '../utils/designConcepts';
import {
  createProjectRecord,
  DEFAULT_CLIENT_BRIEF,
  DEFAULT_INTERACTIVE_3D,
  DEFAULT_TIMELINE_KEYFRAMES,
  duplicateProjectRecord,
} from '../utils/studioCore';
import {
  delete3DModelFromLibrary,
  get3DModelBlobUrl,
  list3DModelLibrary,
  save3DModelToLibrary,
  type Stored3DModelMeta,
} from '../utils/modelAssetLibrary';
import type { CreativeGraphDocument, GraphOperation } from '../types/creativeGraph';
import type { SelectableGeminiModelId } from '../utils/aiArtDirector';
import { applyGraphOperation, applyGraphOperations } from '../utils/creativeGraphEngine';
import { createFreeformAutohausShowcase } from '../templates/freeformShowcases';

const STORAGE_KEY = 'sync-studio-page-v5';
const PROJECTS_STORAGE_KEY = 'sync-studio-projects-v3';
const BUDGET_STORAGE_KEY = 'sync-studio-budget-v1';
const ONBOARDING_STORAGE_KEY = 'forma3d-studio-onboarding-v1';

function loadInitialOnboardingOpen(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return false;
    return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) !== 'done';
  } catch {
    return false;
  }
}

function loadSystemReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function markOnboardingSeen() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'done');
  } catch {
    // Ignore storage errors
  }
}

function loadInitialPage(): PageSchema {
  if (typeof window === 'undefined') return createFreeformAutohausShowcase();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createFreeformAutohausShowcase();
    return normalizePageSchema(JSON.parse(raw));
  } catch {
    return createFreeformAutohausShowcase();
  }
}

function loadInitialProjects(fallbackPage: PageSchema): StudioProjectRecord[] {
  if (typeof window === 'undefined') return [createProjectRecord(fallbackPage)];
  try {
    const raw = window.localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) {
      const initial = [createProjectRecord(fallbackPage)];
      window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return [createProjectRecord(fallbackPage)];
  } catch {
    return [createProjectRecord(fallbackPage)];
  }
}

function loadInitialBudget(): AiBudgetTracker {
  const fallback: AiBudgetTracker = {
    monthlyLimitEur: 25,
    estimatedSpentEur: 0,
    requestCount: 0,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(BUDGET_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AiBudgetTracker>;
    return {
      monthlyLimitEur: Number(parsed.monthlyLimitEur) || 25,
      estimatedSpentEur: Number(parsed.estimatedSpentEur) || 0,
      requestCount: Number(parsed.requestCount) || 0,
    };
  } catch {
    return fallback;
  }
}

function persistPage(page: PageSchema) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(page));
  } catch {
    // Ignore storage quota errors for large custom data URLs
  }
}

function persistProjects(projects: StudioProjectRecord[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota errors
  }
}

function persistBudget(budget: AiBudgetTracker) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(budget));
  } catch {
    // Ignore storage quota errors
  }
}

export type LeftSidebarTab =
  | 'projects'
  | 'brief'
  | 'design'
  | 'sections'
  | 'models'
  | 'showroom'
  | 'media'
  | 'ai';
export type InspectorTab = 'content' | 'motion' | 'scene3d';

interface BuilderState {
  // Tracked by Zundo temporal history:
  page: PageSchema;

  // Multi-project state (persisted locally):
  projects: StudioProjectRecord[];
  activeProjectId: string;

  // UI workspace state (excluded from undo/redo):
  selectedSectionId: string | null;
  selectedNodeId: string | null;
  builderMode: BuilderMode;
  workspaceView: WorkspaceView;
  viewport: ViewportMode;
  leftTab: LeftSidebarTab;
  inspectorTab: InspectorTab;
  motionReplayKey: number;
  scrollPreviewProgress: number; // 0..1 manual scrub or live scroll mirror
  timelineOpen: boolean;
  timelinePlaying: boolean;
  timelineSpeed: number;
  graphicsQuality: GraphicsQuality;
  reducedMotion: boolean;
  designVariants: DesignVariantSnapshot[];
  aiBudget: AiBudgetTracker;
  selectedGeminiModel: SelectableGeminiModelId;
  modelLibrary: Stored3DModelMeta[];
  modelLibraryLoaded: boolean;

  // Modals & Onboarding:
  editingAssetId: string | null;
  magicModalOpen: boolean;
  exportModalOpen: boolean;
  onboardingOpen: boolean;
  onboardingStep: number;

  // Toast feedback:
  notice: string | null;

  // Workspace actions:
  selectSection: (id: string | null, openTab?: InspectorTab) => void;
  selectNode: (id: string | null) => void;
  applyGraphOp: (op: GraphOperation) => void;
  applyGraphOps: (ops: GraphOperation[]) => void;
  replaceCreativeGraph: (graph: CreativeGraphDocument, notice?: string) => void;
  setSelectedGeminiModel: (model: SelectableGeminiModelId) => void;
  setBuilderMode: (mode: BuilderMode) => void;
  setWorkspaceView: (view: WorkspaceView) => void;
  setViewport: (viewport: ViewportMode) => void;
  setLeftTab: (tab: LeftSidebarTab) => void;
  setInspectorTab: (tab: InspectorTab) => void;
  triggerMotionReplay: () => void;
  setScrollPreviewProgress: (progress: number) => void;
  setTimelineOpen: (open: boolean) => void;
  setTimelinePlaying: (playing: boolean) => void;
  setTimelineSpeed: (speed: number) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  setReducedMotion: (reduced: boolean) => void;
  openImageEditor: (assetId: string) => void;
  closeImageEditor: () => void;
  setMagicModalOpen: (open: boolean) => void;
  setExportModalOpen: (open: boolean) => void;
  openOnboarding: (step?: number) => void;
  setOnboardingStep: (step: number) => void;
  closeOnboarding: () => void;
  showNotice: (msg: string) => void;
  clearNotice: () => void;

  // Multi-project & Client Brief actions:
  saveActiveProjectSnapshot: () => void;
  createProjectFromTemplate: (templateId: string, clientName?: string) => void;
  switchProject: (projectId: string) => void;
  duplicateActiveProject: () => void;
  deleteProject: (projectId: string) => void;
  updateClientBrief: (patch: Partial<ClientBrief>) => void;

  // Budget & Governance:
  setAiMonthlyLimit: (limitEur: number) => void;
  recordAiUsage: (estimatedCostEur: number) => void;

  // Page, Global Design System & Template mutations:
  loadTemplate: (templateId: string) => void;
  applyGeneratedPage: (page: PageSchema) => void;
  applyDesignConcept: (conceptId: DesignConceptId) => void;
  applyGlobalDesignPatch: (patch: GlobalStylePatch, noticeText?: string) => void;
  saveDesignVariant: (label?: string) => void;
  loadDesignVariant: (variantId: string) => void;
  deleteDesignVariant: (variantId: string) => void;
  updatePageMeta: (patch: Partial<Pick<PageSchema, 'brandName' | 'name' | 'navCtaLabel'>>) => void;
  updatePageTheme: (patch: Partial<PageTheme>) => void;

  // Section mutations:
  addSection: (type: SectionType) => void;
  removeSection: (id: string) => void;
  duplicateSection: (id: string) => void;
  reorderSections: (oldIndex: number, newIndex: number) => void;
  updateSectionContent: (id: string, patch: Partial<SectionContent>) => void;
  updateSectionStyle: (id: string, patch: Partial<SectionStyleConfig>) => void;
  updateSectionMotion: (id: string, patch: Partial<MotionConfig>) => void;
  updateSectionScene3D: (id: string, patch: Partial<Scene3DConfig>) => void;
  updateSectionMaterial3D: (
    id: string,
    patch: Partial<Scene3DConfig['material']>,
  ) => void;
  updateSectionInteractive3D: (
    id: string,
    patch: Partial<InteractiveProduct3D>,
  ) => void;
  updateSectionScrollChoreography: (
    id: string,
    patch: Partial<Scene3DConfig['scrollChoreography']>,
  ) => void;
  addHotspot3D: (sectionId: string, hotspot: Omit<Hotspot3D, 'id'>) => void;
  updateHotspot3D: (
    sectionId: string,
    hotspotId: string,
    patch: Partial<Hotspot3D>,
  ) => void;
  removeHotspot3D: (sectionId: string, hotspotId: string) => void;
  addTimelineKeyframe: (sectionId: string, time: number, label?: string) => void;
  updateTimelineKeyframe: (
    sectionId: string,
    keyframeId: string,
    patch: Partial<TimelineKeyframe>,
  ) => void;
  removeTimelineKeyframe: (sectionId: string, keyframeId: string) => void;
  applyModelToActive3DSection: (
    modelType: Model3DType,
    customModelUrl?: string,
    customModelName?: string,
    options?: {
      assetId?: string;
      format?: Supported3DFormat;
      fileSizeBytes?: number;
      provenance?: AssetProvenance;
      licenseNote?: string;
    },
  ) => void;
  applyCustomHdriToActive3DSection: (url: string, fileName: string) => void;
  hydrateModelLibrary: () => Promise<void>;
  import3DModelFile: (
    file: File,
    options: {
      format: Supported3DFormat;
      provenance: AssetProvenance;
      licenseNote?: string;
    },
  ) => Promise<Stored3DModelMeta | null>;
  applyStored3DModelToActiveSection: (
    assetId: string,
    openStudio?: boolean,
  ) => Promise<boolean>;
  deleteStored3DModel: (assetId: string) => Promise<void>;

  // Media & 3D-Textur-Bridge mutations:
  addMediaAsset: (
    name: string,
    src: string,
    sourceType?: MediaAsset['sourceType'],
    licenseNote?: string,
  ) => MediaAsset;
  updateMediaAsset: (
    id: string,
    src: string,
    filters: ImageFilterConfig,
  ) => void;
  removeMediaAsset: (id: string) => void;
  projectAssetTo3DScreen: (assetId: string, targetSectionId?: string) => void;
  assignAssetToSelectedSection: (assetId: string) => void;
}

const initialPage = loadInitialPage();
const initialProjects = loadInitialProjects(initialPage);
const initialActiveProject = initialProjects[0];

function syncPageToProjects(
  projects: StudioProjectRecord[],
  activeProjectId: string,
  nextPage: PageSchema,
): StudioProjectRecord[] {
  persistPage(nextPage);
  const brief = nextPage.brief ?? DEFAULT_CLIENT_BRIEF;
  const updated = projects.map((proj) =>
    proj.id === activeProjectId
      ? {
          ...proj,
          name: nextPage.name,
          clientName: brief.clientName,
          tenantId: brief.tenantId,
          industry: brief.industry,
          approvalStatus: brief.approvalStatus,
          updatedAt: Date.now(),
          page: nextPage,
        }
      : proj,
  );
  persistProjects(updated);
  return updated;
}

export const useBuilderStore = create<BuilderState>()(
  temporal(
    (set, get) => ({
      page: initialActiveProject?.page ?? initialPage,
      projects: initialProjects,
      activeProjectId: initialActiveProject?.id ?? 'proj-default',
      selectedSectionId: (initialActiveProject?.page ?? initialPage).sections[0]?.id ?? null,
      selectedNodeId:
        (initialActiveProject?.page ?? initialPage).creativeGraph?.nodes[0]?.id ?? null,
      builderMode: 'edit',
      workspaceView: 'website',
      viewport: 'desktop',
      leftTab: 'design',
      inspectorTab: 'content',
      motionReplayKey: 0,
      scrollPreviewProgress: 0,
      timelineOpen: false,
      timelinePlaying: false,
      timelineSpeed: 1,
      graphicsQuality: 'high',
      reducedMotion: loadSystemReducedMotion(),
      designVariants: [],
      aiBudget: loadInitialBudget(),
      selectedGeminiModel: 'gemini-3.5-flash-lite',
      modelLibrary: [],
      modelLibraryLoaded: false,
      editingAssetId: null,
      magicModalOpen: false,
      exportModalOpen: false,
      onboardingOpen: loadInitialOnboardingOpen(),
      onboardingStep: 0,
      notice: null,

      selectSection: (id, openTab) =>
        set((state) => ({
          selectedSectionId: id,
          inspectorTab: openTab ?? state.inspectorTab,
        })),

      selectNode: (selectedNodeId) => set({ selectedNodeId }),

      applyGraphOp: (op) =>
        set((state) => {
          if (!state.page.creativeGraph) return state;
          const nextGraph = applyGraphOperation(state.page.creativeGraph, op);
          const nextPage: PageSchema = {
            ...state.page,
            creativeGraph: nextGraph,
          };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, nextPage);
          return { page: nextPage, projects };
        }),

      applyGraphOps: (ops) =>
        set((state) => {
          if (!state.page.creativeGraph || ops.length === 0) return state;
          const nextGraph = applyGraphOperations(state.page.creativeGraph, ops);
          const nextPage: PageSchema = {
            ...state.page,
            creativeGraph: nextGraph,
          };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, nextPage);
          return { page: nextPage, projects };
        }),

      replaceCreativeGraph: (graph, notice) =>
        set((state) => {
          const nextPage: PageSchema = {
            ...state.page,
            canvasMode: 'freeform',
            creativeGraph: graph,
          };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, nextPage);
          return {
            page: nextPage,
            projects,
            selectedNodeId: graph.nodes[0]?.id ?? null,
            ...(notice ? { notice } : {}),
          };
        }),

      setSelectedGeminiModel: (selectedGeminiModel) =>
        set({
          selectedGeminiModel,
          notice: `KI-Modell gewechselt: ${selectedGeminiModel}`,
        }),

      setBuilderMode: (builderMode) =>
        set((state) => ({
          builderMode,
          workspaceView: builderMode === 'preview' ? 'website' : state.workspaceView,
        })),
      setWorkspaceView: (workspaceView) =>
        set({
          workspaceView,
          builderMode: 'edit',
        }),
      setViewport: (viewport) => set({ viewport }),
      setLeftTab: (leftTab) => set({ leftTab }),
      setInspectorTab: (inspectorTab) => set({ inspectorTab }),
      triggerMotionReplay: () =>
        set((s) => ({ motionReplayKey: s.motionReplayKey + 1 })),
      setScrollPreviewProgress: (scrollPreviewProgress) =>
        set({ scrollPreviewProgress: Math.max(0, Math.min(1, scrollPreviewProgress)) }),
      setTimelineOpen: (timelineOpen) => set({ timelineOpen }),
      setTimelinePlaying: (timelinePlaying) => set({ timelinePlaying }),
      setTimelineSpeed: (timelineSpeed) => set({ timelineSpeed }),
      setGraphicsQuality: (graphicsQuality) =>
        set({
          graphicsQuality,
          notice:
            graphicsQuality === 'static-fallback'
              ? 'Statischer Fallback (ohne WebGL-Last) aktiviert'
              : graphicsQuality === 'balanced'
                ? 'Ausgewogene Grafikqualität (Mobil-optimiert) aktiv'
                : 'Hohe Echtzeit-PBR-Qualität aktiv',
        }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),

      openImageEditor: (assetId) => set({ editingAssetId: assetId }),
      closeImageEditor: () => set({ editingAssetId: null }),
      setMagicModalOpen: (magicModalOpen) => set({ magicModalOpen }),
      setExportModalOpen: (exportModalOpen) => set({ exportModalOpen }),
      openOnboarding: (step = 0) =>
        set({
          onboardingOpen: true,
          onboardingStep: step,
          builderMode: 'edit',
          workspaceView: 'website',
          magicModalOpen: false,
          exportModalOpen: false,
          editingAssetId: null,
        }),
      setOnboardingStep: (onboardingStep) => set({ onboardingStep }),
      closeOnboarding: () => {
        markOnboardingSeen();
        set({ onboardingOpen: false });
      },
      showNotice: (notice) => set({ notice }),
      clearNotice: () => set({ notice: null }),

      saveActiveProjectSnapshot: () =>
        set((state) => {
          const projects = syncPageToProjects(
            state.projects,
            state.activeProjectId,
            state.page,
          );
          return {
            projects,
            notice: `Projekt „${state.page.name}“ gespeichert`,
          };
        }),

      createProjectFromTemplate: (templateId, clientName) =>
        set((state) => {
          const tpl =
            STARTER_TEMPLATES.find((t) => t.id === templateId) ?? STARTER_TEMPLATES[0];
          const nextPage = tpl.create();
          if (clientName && clientName.trim()) {
            nextPage.brief = {
              ...(nextPage.brief ?? DEFAULT_CLIENT_BRIEF),
              clientName: clientName.trim(),
            };
            nextPage.name = `${clientName.trim()} — ${tpl.name}`;
          }
          const rec = createProjectRecord(nextPage);
          const nextProjects = [rec, ...state.projects].slice(0, 16);
          persistPage(nextPage);
          persistProjects(nextProjects);
          return {
            page: nextPage,
            projects: nextProjects,
            activeProjectId: rec.id,
            selectedSectionId: nextPage.sections[0]?.id ?? null,
            scrollPreviewProgress: 0,
            notice: `Neues Projekt „${rec.name}“ angelegt`,
          };
        }),

      switchProject: (projectId) =>
        set((state) => {
          const found = state.projects.find((p) => p.id === projectId);
          if (!found) return state;
          const normalized = normalizePageSchema(found.page);
          persistPage(normalized);
          return {
            page: normalized,
            activeProjectId: found.id,
            selectedSectionId: normalized.sections[0]?.id ?? null,
            scrollPreviewProgress: 0,
            notice: `Projekt „${found.name}“ geöffnet`,
          };
        }),

      duplicateActiveProject: () =>
        set((state) => {
          const current = state.projects.find((p) => p.id === state.activeProjectId);
          const baseRec = current ?? createProjectRecord(state.page);
          const copy = duplicateProjectRecord({ ...baseRec, page: state.page });
          const nextProjects = [copy, ...state.projects].slice(0, 16);
          persistPage(copy.page);
          persistProjects(nextProjects);
          return {
            page: copy.page,
            projects: nextProjects,
            activeProjectId: copy.id,
            selectedSectionId: copy.page.sections[0]?.id ?? null,
            notice: `Projekt dupliziert: „${copy.name}“`,
          };
        }),

      deleteProject: (projectId) =>
        set((state) => {
          if (state.projects.length <= 1) return state;
          const remaining = state.projects.filter((p) => p.id !== projectId);
          const nextActive =
            state.activeProjectId === projectId ? remaining[0] : remaining.find((p) => p.id === state.activeProjectId) ?? remaining[0];
          persistProjects(remaining);
          persistPage(nextActive.page);
          return {
            projects: remaining,
            activeProjectId: nextActive.id,
            page: nextActive.page,
            selectedSectionId: nextActive.page.sections[0]?.id ?? null,
            notice: 'Projekt entfernt',
          };
        }),

      updateClientBrief: (patch) =>
        set((state) => {
          const nextPage: PageSchema = {
            ...state.page,
            brief: {
              ...(state.page.brief ?? DEFAULT_CLIENT_BRIEF),
              ...patch,
            },
          };
          const projects = syncPageToProjects(
            state.projects,
            state.activeProjectId,
            nextPage,
          );
          return { page: nextPage, projects };
        }),

      setAiMonthlyLimit: (monthlyLimitEur) =>
        set((state) => {
          const aiBudget = {
            ...state.aiBudget,
            monthlyLimitEur: Math.max(1, Number(monthlyLimitEur) || 25),
          };
          persistBudget(aiBudget);
          return { aiBudget };
        }),

      recordAiUsage: (estimatedCostEur) =>
        set((state) => {
          const aiBudget = {
            ...state.aiBudget,
            estimatedSpentEur: Number(
              (state.aiBudget.estimatedSpentEur + Math.max(0, estimatedCostEur)).toFixed(4),
            ),
            requestCount: state.aiBudget.requestCount + 1,
          };
          persistBudget(aiBudget);
          return { aiBudget };
        }),

      loadTemplate: (templateId) => {
        const tpl = STARTER_TEMPLATES.find((t) => t.id === templateId);
        if (!tpl) return;
        const next = tpl.create();
        set((state) => {
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return {
            page: next,
            projects,
            selectedSectionId: next.sections[0]?.id ?? null,
            selectedNodeId: next.creativeGraph?.nodes[0]?.id ?? null,
            scrollPreviewProgress: 0,
            notice: `Vorlage „${tpl.name}“ geladen`,
          };
        });
      },

      applyGeneratedPage: (rawPage) => {
        const next = normalizePageSchema(rawPage);
        set((state) => {
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return {
            page: next,
            projects,
            selectedSectionId: next.sections[0]?.id ?? null,
            magicModalOpen: false,
            scrollPreviewProgress: 0,
            notice: `Seite „${next.brandName}“ übernommen`,
          };
        });
      },

      applyDesignConcept: (conceptId) =>
        set((state) => {
          const concept = DESIGN_CONCEPTS.find((c) => c.id === conceptId);
          if (!concept) return state;
          const next = applyDesignConceptToPage(state.page, conceptId);
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return {
            page: next,
            projects,
            motionReplayKey: state.motionReplayKey + 1,
            notice: `Designkonzept „${concept.name}“ angewendet`,
          };
        }),

      applyGlobalDesignPatch: (patch, noticeText) =>
        set((state) => {
          const next = applyGlobalStylePatchToPage(state.page, patch);
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return {
            page: next,
            projects,
            ...(patch.motionProfile ? { motionReplayKey: state.motionReplayKey + 1 } : {}),
            ...(noticeText ? { notice: noticeText } : {}),
          };
        }),

      saveDesignVariant: (label) =>
        set((state) => {
          const conceptName =
            DESIGN_CONCEPTS.find((c) => c.id === state.page.theme.designConcept)?.name ??
            'Individuell';
          const indexLetter = String.fromCharCode(65 + (state.designVariants.length % 26));
          const snapshot: DesignVariantSnapshot = {
            id: `var-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            label: label?.trim() || `Variante ${indexLetter} · ${conceptName}`,
            conceptId: state.page.theme.designConcept,
            savedAt: Date.now(),
            pageSnapshot: JSON.parse(JSON.stringify(state.page)),
          };
          const nextVariants = [snapshot, ...state.designVariants].slice(0, 4);
          return {
            designVariants: nextVariants,
            notice: `„${snapshot.label}“ zum Vergleichen gesichert`,
          };
        }),

      loadDesignVariant: (variantId) =>
        set((state) => {
          const found = state.designVariants.find((v) => v.id === variantId);
          if (!found) return state;
          const restored: PageSchema = JSON.parse(JSON.stringify(found.pageSnapshot));
          const projects = syncPageToProjects(state.projects, state.activeProjectId, restored);
          return {
            page: restored,
            projects,
            selectedSectionId: restored.sections[0]?.id ?? null,
            motionReplayKey: state.motionReplayKey + 1,
            notice: `„${found.label}“ wiederhergestellt`,
          };
        }),

      deleteDesignVariant: (variantId) =>
        set((state) => ({
          designVariants: state.designVariants.filter((v) => v.id !== variantId),
        })),

      updatePageMeta: (patch) =>
        set((state) => {
          const next = { ...state.page, ...patch };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return { page: next, projects };
        }),

      updatePageTheme: (patch) =>
        set((state) => {
          const next: PageSchema = {
            ...state.page,
            theme: { ...state.page.theme, ...patch },
          };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return { page: next, projects };
        }),

      addSection: (type) =>
        set((state) => {
          const sec = createDefaultSection(
            type,
            state.page.theme.accentColor,
            state.page.theme.backgroundColor,
          );
          const next: PageSchema = {
            ...state.page,
            sections: [...state.page.sections, sec],
          };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return {
            page: next,
            projects,
            selectedSectionId: sec.id,
            inspectorTab: sec.scene3d ? 'scene3d' : 'content',
            notice: `Sektion „${sec.label}“ hinzugefügt`,
          };
        }),

      removeSection: (id) =>
        set((state) => {
          const filtered = state.page.sections.filter((s) => s.id !== id);
          if (filtered.length === 0) return state;
          const next: PageSchema = { ...state.page, sections: filtered };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          const nextSelected =
            state.selectedSectionId === id ? filtered[0].id : state.selectedSectionId;
          return { page: next, projects, selectedSectionId: nextSelected };
        }),

      duplicateSection: (id) =>
        set((state) => {
          const idx = state.page.sections.findIndex((s) => s.id === id);
          if (idx === -1) return state;
          const copy = duplicateSectionItem(state.page.sections[idx]);
          const sections = state.page.sections.slice();
          sections.splice(idx + 1, 0, copy);
          const next: PageSchema = { ...state.page, sections };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return { page: next, projects, selectedSectionId: copy.id };
        }),

      reorderSections: (oldIndex, newIndex) =>
        set((state) => {
          const sections = reorderList(state.page.sections, oldIndex, newIndex);
          const next: PageSchema = { ...state.page, sections };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return { page: next, projects };
        }),

      updateSectionContent: (id, patch) =>
        set((state) => {
          const sections = state.page.sections.map((s) =>
            s.id === id ? { ...s, content: { ...s.content, ...patch } } : s,
          );
          const next = { ...state.page, sections };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return { page: next, projects };
        }),

      updateSectionStyle: (id, patch) =>
        set((state) => {
          const sections = state.page.sections.map((s) =>
            s.id === id ? { ...s, style: { ...s.style, ...patch } } : s,
          );
          const next = { ...state.page, sections };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return { page: next, projects };
        }),

      updateSectionMotion: (id, patch) =>
        set((state) => {
          const sections = state.page.sections.map((s) =>
            s.id === id ? { ...s, motion: { ...s.motion, ...patch } } : s,
          );
          const next = { ...state.page, sections };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return { page: next, projects };
        }),

      updateSectionScene3D: (id, patch) =>
        set((state) => {
          const sections = state.page.sections.map((s) => {
            if (s.id !== id) return s;
            const current = s.scene3d ?? { ...DEFAULT_SCENE_3D };
            return { ...s, scene3d: { ...current, ...patch } };
          });
          const next = { ...state.page, sections };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return { page: next, projects };
        }),

      updateSectionMaterial3D: (id, patch) =>
        set((state) => {
          const sections = state.page.sections.map((s) => {
            if (s.id !== id) return s;
            const current = s.scene3d ?? { ...DEFAULT_SCENE_3D };
            return {
              ...s,
              scene3d: {
                ...current,
                material: { ...current.material, ...patch },
              },
            };
          });
          const next = { ...state.page, sections };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return { page: next, projects };
        }),

      updateSectionInteractive3D: (id, patch) =>
        set((state) => {
          const sections = state.page.sections.map((s) => {
            if (s.id !== id) return s;
            const current = s.scene3d ?? { ...DEFAULT_SCENE_3D };
            return {
              ...s,
              scene3d: {
                ...current,
                interactive: {
                  ...DEFAULT_INTERACTIVE_3D,
                  ...(current.interactive ?? {}),
                  ...patch,
                },
              },
            };
          });
          const next = { ...state.page, sections };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return { page: next, projects };
        }),

      updateSectionScrollChoreography: (id, patch) =>
        set((state) => {
          const sections = state.page.sections.map((s) => {
            if (s.id !== id) return s;
            const current = s.scene3d ?? { ...DEFAULT_SCENE_3D };
            return {
              ...s,
              scene3d: {
                ...current,
                scrollChoreography: { ...current.scrollChoreography, ...patch },
              },
            };
          });
          const next = { ...state.page, sections };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return { page: next, projects };
        }),

      addHotspot3D: (sectionId, hotspot) =>
        set((state) => {
          const sections = state.page.sections.map((s) => {
            if (s.id !== sectionId || !s.scene3d) return s;
            const nextSpot: Hotspot3D = {
              ...hotspot,
              id: `hs-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
            };
            return {
              ...s,
              scene3d: {
                ...s.scene3d,
                hotspots: [...(s.scene3d.hotspots ?? []), nextSpot],
              },
            };
          });
          const next = { ...state.page, sections };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return { page: next, projects, notice: `3D-Hotspot „${hotspot.label}“ hinzugefügt` };
        }),

      updateHotspot3D: (sectionId, hotspotId, patch) =>
        set((state) => {
          const sections = state.page.sections.map((s) => {
            if (s.id !== sectionId || !s.scene3d) return s;
            return {
              ...s,
              scene3d: {
                ...s.scene3d,
                hotspots: (s.scene3d.hotspots ?? []).map((h) =>
                  h.id === hotspotId ? { ...h, ...patch } : h,
                ),
              },
            };
          });
          const next = { ...state.page, sections };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return { page: next, projects };
        }),

      removeHotspot3D: (sectionId, hotspotId) =>
        set((state) => {
          const sections = state.page.sections.map((s) => {
            if (s.id !== sectionId || !s.scene3d) return s;
            return {
              ...s,
              scene3d: {
                ...s.scene3d,
                hotspots: (s.scene3d.hotspots ?? []).filter((h) => h.id !== hotspotId),
              },
            };
          });
          const next = { ...state.page, sections };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return { page: next, projects };
        }),

      addTimelineKeyframe: (sectionId, time, label) =>
        set((state) => {
          const clamped = Math.max(0, Math.min(1, Number(time.toFixed(2))));
          const sections = state.page.sections.map((s) => {
            if (s.id !== sectionId || !s.scene3d) return s;
            const existing = s.scene3d.keyframes?.length
              ? s.scene3d.keyframes
              : [...DEFAULT_TIMELINE_KEYFRAMES];
            const kf: TimelineKeyframe = {
              id: `kf-${Date.now().toString(36)}`,
              time: clamped,
              label: label || `Keyframe ${Math.round(clamped * 100)}%`,
              rotationY: Number((clamped * 2.4).toFixed(2)),
              cameraZoom: 1.12,
              explodedAmount: s.scene3d.interactive?.explodedAmount ?? 0,
              lightIntensity: 1.05,
              easing: 'easeInOutCubic',
            };
            return {
              ...s,
              scene3d: {
                ...s.scene3d,
                keyframes: [...existing, kf].sort((a, b) => a.time - b.time),
              },
            };
          });
          const next = { ...state.page, sections };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return { page: next, projects, notice: `Keyframe bei ${Math.round(clamped * 100)}% gesetzt` };
        }),

      updateTimelineKeyframe: (sectionId, keyframeId, patch) =>
        set((state) => {
          const sections = state.page.sections.map((s) => {
            if (s.id !== sectionId || !s.scene3d) return s;
            const list = s.scene3d.keyframes?.length
              ? s.scene3d.keyframes
              : [...DEFAULT_TIMELINE_KEYFRAMES];
            return {
              ...s,
              scene3d: {
                ...s.scene3d,
                keyframes: list
                  .map((k) => (k.id === keyframeId ? { ...k, ...patch } : k))
                  .sort((a, b) => a.time - b.time),
              },
            };
          });
          const next = { ...state.page, sections };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return { page: next, projects };
        }),

      removeTimelineKeyframe: (sectionId, keyframeId) =>
        set((state) => {
          const sections = state.page.sections.map((s) => {
            if (s.id !== sectionId || !s.scene3d) return s;
            const list = (s.scene3d.keyframes ?? []).filter((k) => k.id !== keyframeId);
            return {
              ...s,
              scene3d: {
                ...s.scene3d,
                keyframes: list,
              },
            };
          });
          const next = { ...state.page, sections };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return { page: next, projects };
        }),

      applyModelToActive3DSection: (modelType, customModelUrl, customModelName, options) => {
        const state = get();
        const selected = state.page.sections.find((s) => s.id === state.selectedSectionId);
        const target =
          selected && selected.scene3d
            ? selected
            : state.page.sections.find((s) => Boolean(s.scene3d));

        const provenance: AssetProvenance =
          options?.provenance ??
          (modelType === 'custom-glb' ? 'licensed-library' : 'procedural-studio');

        const importedMeta =
          modelType === 'custom-glb' && customModelName
            ? {
                format: options?.format ?? 'glb',
                fileName: customModelName,
                fileSizeBytes: options?.fileSizeBytes ?? 0,
                provenance,
                licenseNote:
                  options?.licenseNote ??
                  'Benutzer-Upload — Lizenzrechte & Urheberrecht liegen beim Projektinhaber.',
                overrideMaterial: false,
              }
            : undefined;

        if (!target) {
          const newSec = createDefaultSection(
            'showcase3d',
            state.page.theme.accentColor,
            state.page.theme.backgroundColor,
          );
          if (newSec.scene3d) {
            newSec.scene3d.modelType = modelType;
            newSec.scene3d.customModelAssetId = options?.assetId;
            newSec.scene3d.customModelUrl = customModelUrl;
            newSec.scene3d.customModelName = customModelName;
            newSec.scene3d.customModelFormat = options?.format;
            newSec.scene3d.provenance = provenance;
            newSec.scene3d.importedMeta = importedMeta;
          }
          const next = {
            ...state.page,
            sections: [...state.page.sections, newSec],
          };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          set({
            page: next,
            projects,
            selectedSectionId: newSec.id,
            inspectorTab: 'scene3d',
            notice: customModelName
              ? `3D-Modell „${customModelName}“ geladen`
              : `3D-Objekt hinzugefügt`,
          });
          return;
        }

        const sections = state.page.sections.map((s) => {
          if (s.id !== target.id || !s.scene3d) return s;
          return {
            ...s,
            scene3d: {
              ...s.scene3d,
              enabled: true,
              modelType,
              customModelAssetId:
                modelType === 'custom-glb'
                  ? options?.assetId ?? s.scene3d.customModelAssetId
                  : undefined,
              customModelUrl:
                modelType === 'custom-glb'
                  ? customModelUrl ?? s.scene3d.customModelUrl
                  : undefined,
              customModelName:
                modelType === 'custom-glb'
                  ? customModelName ?? s.scene3d.customModelName
                  : undefined,
              customModelFormat:
                modelType === 'custom-glb'
                  ? options?.format ?? s.scene3d.customModelFormat
                  : undefined,
              provenance,
              importedMeta:
                importedMeta ??
                (modelType === 'custom-glb' ? s.scene3d.importedMeta : undefined),
            },
          };
        });
        const next = { ...state.page, sections };
        const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
        set({
          page: next,
          projects,
          selectedSectionId: target.id,
          inspectorTab: 'scene3d',
          notice: customModelName
            ? `3D-Modell „${customModelName}“ importiert & gespeichert`
            : `3D-Modell in „${target.label}“ aktualisiert`,
        });
      },

      hydrateModelLibrary: async () => {
        const items = await list3DModelLibrary();
        const state = get();

        const hydratePage = async (p: PageSchema): Promise<{ page: PageSchema; changed: boolean }> => {
          let changed = false;
          const nextSections = await Promise.all(
            p.sections.map(async (s) => {
              if (s.scene3d?.modelType === 'custom-glb' && s.scene3d.customModelAssetId) {
                const resolvedUrl = await get3DModelBlobUrl(s.scene3d.customModelAssetId);
                if (resolvedUrl && resolvedUrl !== s.scene3d.customModelUrl) {
                  changed = true;
                  return {
                    ...s,
                    scene3d: {
                      ...s.scene3d,
                      customModelUrl: resolvedUrl,
                    },
                  };
                }
              }
              return s;
            }),
          );
          return changed ? { page: { ...p, sections: nextSections }, changed: true } : { page: p, changed: false };
        };

        const hydratedCurrent = await hydratePage(state.page);
        let projectsChanged = false;
        const hydratedProjects = await Promise.all(
          state.projects.map(async (proj) => {
            const res = await hydratePage(proj.page);
            if (res.changed) {
              projectsChanged = true;
              return { ...proj, page: res.page };
            }
            return proj;
          }),
        );

        set({
          modelLibrary: items,
          modelLibraryLoaded: true,
          ...(hydratedCurrent.changed ? { page: hydratedCurrent.page } : {}),
          ...(projectsChanged ? { projects: hydratedProjects } : {}),
        });
      },

      import3DModelFile: async (file, options) => {
        try {
          const { meta, blobUrl } = await save3DModelToLibrary(file, options);
          const updatedList = await list3DModelLibrary();
          set({ modelLibrary: updatedList, modelLibraryLoaded: true });
          get().applyModelToActive3DSection('custom-glb', blobUrl, meta.name, {
            assetId: meta.id,
            format: meta.format,
            fileSizeBytes: meta.fileSizeBytes,
            provenance: meta.provenance,
            licenseNote: meta.licenseNote,
          });
          return meta;
        } catch {
          get().showNotice('3D-Modell konnte nicht in der Bibliothek gespeichert werden.');
          return null;
        }
      },

      applyStored3DModelToActiveSection: async (assetId, openStudio = false) => {
        const state = get();
        const meta = state.modelLibrary.find((m) => m.id === assetId);
        const blobUrl = await get3DModelBlobUrl(assetId);
        if (!meta || !blobUrl) {
          get().showNotice('Gespeichertes 3D-Modell nicht gefunden.');
          return false;
        }
        get().applyModelToActive3DSection('custom-glb', blobUrl, meta.name, {
          assetId: meta.id,
          format: meta.format,
          fileSizeBytes: meta.fileSizeBytes,
          provenance: meta.provenance,
          licenseNote: meta.licenseNote,
        });
        if (openStudio) {
          set({ workspaceView: 'studio3d', builderMode: 'edit' });
        }
        return true;
      },

      deleteStored3DModel: async (assetId) => {
        await delete3DModelFromLibrary(assetId);
        const updatedList = await list3DModelLibrary();
        set({
          modelLibrary: updatedList,
          notice: '3D-Modell aus der Bibliothek entfernt',
        });
      },

      applyCustomHdriToActive3DSection: (url, fileName) => {
        const state = get();
        const target =
          state.page.sections.find(
            (s) => s.id === state.selectedSectionId && Boolean(s.scene3d),
          ) ?? state.page.sections.find((s) => Boolean(s.scene3d));
        if (!target || !target.scene3d) return;
        const sections = state.page.sections.map((s) =>
          s.id === target.id && s.scene3d
            ? {
                ...s,
                scene3d: {
                  ...s.scene3d,
                  customHdriUrl: url,
                  customHdriName: fileName,
                },
              }
            : s,
        );
        const next = { ...state.page, sections };
        const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
        set({
          page: next,
          projects,
          notice: `HDRI-Umgebung „${fileName}“ geladen`,
        });
      },

      addMediaAsset: (name, src, sourceType = 'upload', licenseNote) => {
        const asset: MediaAsset = {
          id: `asset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name,
          src,
          originalSrc: src,
          sourceType,
          licenseNote:
            licenseNote ??
            (sourceType === 'render-3d'
              ? 'Erzeugt im SYNC Studio 3D-Viewport'
              : 'Eigener Datei-Upload'),
          filters: { ...DEFAULT_IMAGE_FILTERS },
          createdAt: Date.now(),
        };
        set((state) => {
          const next: PageSchema = {
            ...state.page,
            assets: [asset, ...state.page.assets],
          };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return {
            page: next,
            projects,
            notice: `Medium „${name}“ gespeichert`,
          };
        });
        return asset;
      },

      updateMediaAsset: (id, src, filters) =>
        set((state) => {
          const assets = state.page.assets.map((a) =>
            a.id === id ? { ...a, src, filters: { ...filters } } : a,
          );
          const next = { ...state.page, assets };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return {
            page: next,
            projects,
            notice: 'Bildbearbeitung als WebP gespeichert',
          };
        }),

      removeMediaAsset: (id) =>
        set((state) => {
          const assets = state.page.assets.filter((a) => a.id !== id);
          const sections = state.page.sections.map((s) => {
            const nextScene3d =
              s.scene3d && s.scene3d.screenAssetId === id
                ? { ...s.scene3d, screenAssetId: undefined }
                : s.scene3d;
            const nextBento = s.content.bentoItems?.map((item) =>
              item.assetId === id ? { ...item, assetId: undefined } : item,
            );
            return {
              ...s,
              scene3d: nextScene3d,
              content: {
                ...s.content,
                assetId: s.content.assetId === id ? undefined : s.content.assetId,
                bentoItems: nextBento,
              },
            };
          });
          const next = { ...state.page, assets, sections };
          const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
          return { page: next, projects, notice: 'Medium aus Bibliothek entfernt' };
        }),

      projectAssetTo3DScreen: (assetId, targetSectionId) => {
        const state = get();
        const asset = state.page.assets.find((a) => a.id === assetId);
        if (!asset) return;

        const target =
          (targetSectionId
            ? state.page.sections.find((s) => s.id === targetSectionId)
            : state.page.sections.find(
                (s) => s.id === state.selectedSectionId && Boolean(s.scene3d),
              )) ?? state.page.sections.find((s) => Boolean(s.scene3d));

        if (!target || !target.scene3d) {
          set({ notice: 'Keine 3D-Sektion gefunden — füge zuerst eine 3D-Sektion hinzu.' });
          return;
        }

        const hasScreen =
          target.scene3d.modelType === 'smartphone-mockup' ||
          target.scene3d.modelType === 'laptop-mockup' ||
          target.scene3d.modelType === 'floating-panel';

        const sections = state.page.sections.map((s) => {
          if (s.id !== target.id || !s.scene3d) return s;
          return {
            ...s,
            scene3d: {
              ...s.scene3d,
              modelType: hasScreen ? s.scene3d.modelType : 'floating-panel',
              screenAssetId: assetId,
            },
          };
        });
        const next = { ...state.page, sections };
        const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
        set({
          page: next,
          projects,
          selectedSectionId: target.id,
          inspectorTab: 'scene3d',
          notice: `Textur „${asset.name}“ auf 3D-Screen projiziert`,
        });
      },

      assignAssetToSelectedSection: (assetId) => {
        const state = get();
        const selected = state.page.sections.find((s) => s.id === state.selectedSectionId);
        if (!selected) return;
        const asset = state.page.assets.find((a) => a.id === assetId);
        if (!asset) return;

        const sections = state.page.sections.map((s) => {
          if (s.id !== selected.id) return s;
          if (s.type === 'bento' && s.content.bentoItems && s.content.bentoItems.length > 0) {
            const updatedItems = s.content.bentoItems.map((item, idx) =>
              idx === 0 ? { ...item, assetId } : item,
            );
            return { ...s, content: { ...s.content, bentoItems: updatedItems, assetId } };
          }
          return { ...s, content: { ...s.content, assetId } };
        });
        const next = { ...state.page, sections };
        const projects = syncPageToProjects(state.projects, state.activeProjectId, next);
        set({
          page: next,
          projects,
          notice: `Bild „${asset.name}“ in „${selected.label}“ eingesetzt`,
        });
      },
    }),
    {
      partialize: (state) => ({ page: state.page }),
      limit: 40,
    },
  ),
);
