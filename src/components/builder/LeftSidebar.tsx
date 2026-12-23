import React, { useRef } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  FolderKanban,
  ClipboardList,
  Palette,
  Layers,
  Box,
  Compass,
  Image as ImageIcon,
  Sparkles,
  GripVertical,
  Plus,
  Trash2,
  Upload,
  SlidersHorizontal,
  MonitorUp,
  LayoutGrid,
  Camera,
} from 'lucide-react';
import { useBuilderStore } from '../../store/useBuilderStore';
import type { SectionSchema, SectionType } from '../../types/schema';
import { DesignStudioPanel } from './DesignStudioPanel';
import {
  AiStudioPanel,
  ClientBriefPanel,
  ModelImportAndLibraryPanel,
  ProjectsPanel,
  ShowroomPanel,
} from './StudioPanels';
import {
  CreativeDirectionAndComposerPanel,
  FreeformLayersPanel,
} from '../freeform/EffectsAndLayersPanels';
import { DEFAULT_NODE_EFFECTS } from '../../utils/creativeGraphEngine';

const SECTION_CATALOG: { type: SectionType; label: string; hint: string }[] = [
  { type: 'hero3d', label: 'Hero 3D', hint: 'Headline + 3D-Szene' },
  { type: 'showcase3d', label: 'Scroll-3D-Showcase', hint: 'Produkt & Scroll-Fahrt' },
  { type: 'bento', label: 'Bento Grid', hint: 'Asymmetrische Features' },
  { type: 'testimonials', label: 'Testimonials', hint: 'Kundenstimmen (editierbar)' },
  { type: 'pricing', label: 'Preise', hint: 'Pakete & Leistungen' },
  { type: 'ctaFooter', label: 'CTA & Footer', hint: 'Abschluss & Links' },
];

function SortableSectionRow({
  section,
  isSelected,
  canDelete,
  onSelect,
  onDelete,
}: {
  section: SectionSchema;
  isSelected: boolean;
  canDelete: boolean;
  onSelect: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: section.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 30 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-xs transition-colors ${
        isSelected
          ? 'border-blue-500/60 bg-blue-500/15 text-white'
          : 'border-white/[0.06] bg-[#151720] text-zinc-300 hover:border-white/15 hover:text-white'
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Sektion verschieben: ${section.label}`}
        className="cursor-grab text-zinc-500 hover:text-zinc-300 active:cursor-grabbing"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onSelect}
        className="flex flex-1 items-center gap-2 truncate text-left font-medium"
      >
        <span className="truncate">{section.label}</span>
        {section.scene3d && (
          <Box className="h-3 w-3 shrink-0 text-blue-400" aria-label="Enthält 3D-Szene" />
        )}
      </button>

      {canDelete && (
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Sektion löschen: ${section.label}`}
          className="rounded p-1 text-zinc-500 opacity-0 transition-opacity hover:bg-red-500/15 hover:text-red-400 group-hover:opacity-100 focus:opacity-100"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

const NAV_RAIL_ITEMS = [
  { id: 'projects' as const, label: 'Projekte', icon: FolderKanban },
  { id: 'brief' as const, label: 'Briefing', icon: ClipboardList },
  { id: 'design' as const, label: 'Design', icon: Palette },
  { id: 'sections' as const, label: 'Website', icon: Layers },
  { id: 'models' as const, label: '3D', icon: Box },
  { id: 'showroom' as const, label: 'Showroom', icon: Compass },
  { id: 'media' as const, label: 'Medien', icon: ImageIcon },
  { id: 'ai' as const, label: 'KI', icon: Sparkles },
];

export function LeftSidebar() {
  const page = useBuilderStore((s) => s.page);
  const selectedSectionId = useBuilderStore((s) => s.selectedSectionId);
  const selectedNodeId = useBuilderStore((s) => s.selectedNodeId);
  const leftTab = useBuilderStore((s) => s.leftTab);
  const setLeftTab = useBuilderStore((s) => s.setLeftTab);
  const selectSection = useBuilderStore((s) => s.selectSection);
  const selectNode = useBuilderStore((s) => s.selectNode);
  const applyGraphOp = useBuilderStore((s) => s.applyGraphOp);
  const applyGraphOps = useBuilderStore((s) => s.applyGraphOps);
  const showNotice = useBuilderStore((s) => s.showNotice);
  const addSection = useBuilderStore((s) => s.addSection);
  const removeSection = useBuilderStore((s) => s.removeSection);
  const reorderSections = useBuilderStore((s) => s.reorderSections);
  const addMediaAsset = useBuilderStore((s) => s.addMediaAsset);
  const removeMediaAsset = useBuilderStore((s) => s.removeMediaAsset);
  const openImageEditor = useBuilderStore((s) => s.openImageEditor);
  const projectAssetTo3DScreen = useBuilderStore((s) => s.projectAssetTo3DScreen);
  const assignAssetToSelectedSection = useBuilderStore((s) => s.assignAssetToSelectedSection);
  const setWorkspaceView = useBuilderStore((s) => s.setWorkspaceView);

  const isFreeform = page.canvasMode === 'freeform' && Boolean(page.creativeGraph);

  const imgInputRef = useRef<HTMLInputElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = page.sections.findIndex((s) => s.id === active.id);
    const newIndex = page.sections.findIndex((s) => s.id === over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      reorderSections(oldIndex, newIndex);
    }
  };

  const handleImageUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          addMediaAsset(file.name.replace(/\.[^.]+$/, ''), reader.result);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  return (
    <aside
      aria-label="SYNC Studio Navigation und Bibliothek"
      data-tour-target="tour-left-sidebar"
      className="flex h-full w-[336px] shrink-0 border-r border-white/[0.08] bg-[#101116]"
    >
      {/* Left 62px Vertical Icon Rail */}
      <nav
        aria-label="Studio-Module"
        className="flex w-[62px] shrink-0 flex-col items-center gap-1 border-r border-white/[0.08] bg-[#0C0D12] py-2"
      >
        {NAV_RAIL_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = leftTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setLeftTab(id)}
              aria-pressed={active}
              title={label}
              className={`flex w-[54px] flex-col items-center justify-center gap-0.5 rounded-md py-1.5 text-[9.5px] font-medium transition-colors ${
                active
                  ? 'bg-blue-600/20 text-blue-300 ring-1 ring-inset ring-blue-500/40'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate max-w-[52px]">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Active Contextual Drawer */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-3 space-y-5">
          {leftTab === 'projects' && <ProjectsPanel />}

          {leftTab === 'brief' && <ClientBriefPanel />}

          {leftTab === 'design' &&
            (isFreeform && page.creativeGraph ? (
              <CreativeDirectionAndComposerPanel
                graph={page.creativeGraph}
                onApplyOp={applyGraphOp}
                onApplyOps={applyGraphOps}
                onNotice={showNotice}
              />
            ) : (
              <DesignStudioPanel />
            ))}

          {leftTab === 'sections' &&
            (isFreeform && page.creativeGraph ? (
              <FreeformLayersPanel
                graph={page.creativeGraph}
                selectedNodeId={selectedNodeId}
                onSelectNode={selectNode}
                onApplyOp={applyGraphOp}
              />
            ) : (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-zinc-300">
                    Seitenstruktur ({page.sections.length})
                  </h2>
                  <span className="text-[10px] text-zinc-500">Ziehen</span>
                </div>

                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={page.sections.map((s) => s.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-1.5">
                      {page.sections.map((section) => (
                        <SortableSectionRow
                          key={section.id}
                          section={section}
                          isSelected={section.id === selectedSectionId}
                          canDelete={page.sections.length > 1}
                          onSelect={() => selectSection(section.id)}
                          onDelete={() => removeSection(section.id)}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              </div>

              <div className="space-y-2 border-t border-white/[0.08] pt-4">
                <h2 className="text-xs font-semibold text-zinc-300">Sektion hinzufügen</h2>
                <div className="grid grid-cols-1 gap-1.5">
                  {SECTION_CATALOG.map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => addSection(item.type)}
                      className="flex items-center justify-between rounded-md border border-white/[0.07] bg-[#151720] px-2.5 py-2 text-left transition-colors hover:border-blue-500/45 hover:bg-[#1a1d2a]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-zinc-100">{item.label}</p>
                        <p className="text-[11px] text-zinc-400 truncate">{item.hint}</p>
                      </div>
                      <Plus className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                    </button>
                  ))}
                </div>
              </div>
            </>
          ))}

          {leftTab === 'models' && <ModelImportAndLibraryPanel />}

          {leftTab === 'showroom' && <ShowroomPanel />}

          {leftTab === 'media' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <input
                  ref={imgInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleImageUpload(e.target.files)}
                />
                <button
                  type="button"
                  onClick={() => imgInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleImageUpload(e.dataTransfer.files);
                  }}
                  className="flex w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/20 bg-[#141620] px-3 py-4 text-center transition-colors hover:border-blue-500/60 hover:bg-[#191d2b]"
                >
                  <Upload className="h-4 w-4 text-blue-400" />
                  <span className="text-xs font-medium text-zinc-200">
                    Bild hochladen (Drag & Drop)
                  </span>
                  <span className="text-[11px] text-zinc-400">PNG, JPG, WebP</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWorkspaceView('studio3d')}
                  className="flex w-full items-center justify-center gap-1.5 rounded-md border border-blue-500/35 bg-blue-600/15 px-2.5 py-1.5 text-[11px] font-medium text-blue-200 hover:bg-blue-600/25"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>3D-Szene als Studio-Bild rendern</span>
                </button>
              </div>

              <div className="space-y-2.5">
                <h2 className="text-xs font-semibold text-zinc-300">
                  Medien-Bibliothek ({page.assets.length})
                </h2>

                {page.assets.map((asset) => (
                  <div
                    key={asset.id}
                    className="overflow-hidden rounded-lg border border-white/[0.08] bg-[#151720]"
                  >
                    <div className="relative h-24 w-full bg-zinc-950">
                      <img
                        src={asset.src}
                        alt={asset.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="space-y-2 p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-medium text-zinc-100" title={asset.name}>
                          {asset.name}
                        </p>
                        <button
                          type="button"
                          onClick={() => removeMediaAsset(asset.id)}
                          aria-label={`Medium entfernen: ${asset.name}`}
                          title="Medium entfernen"
                          className="rounded p-1 text-zinc-500 transition-colors hover:bg-red-500/15 hover:text-red-400 shrink-0"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => openImageEditor(asset.id)}
                          className="flex items-center justify-center gap-1 rounded border border-white/10 bg-[#1c202c] px-2 py-1.5 text-[11px] font-medium text-zinc-200 transition-colors hover:border-white/25 hover:text-white whitespace-nowrap"
                        >
                          <SlidersHorizontal className="h-3 w-3" />
                          <span>Bearbeiten</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => projectAssetTo3DScreen(asset.id)}
                          className="flex items-center justify-center gap-1 rounded bg-blue-600/20 border border-blue-500/40 px-2 py-1.5 text-[11px] font-medium text-blue-200 transition-colors hover:bg-blue-600/35 whitespace-nowrap"
                        >
                          <MonitorUp className="h-3 w-3" />
                          <span>Auf 3D-Screen</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (isFreeform && page.creativeGraph) {
                            const maxZ = Math.max(
                              ...page.creativeGraph.nodes.map((n) => n.zIndex),
                              12,
                            );
                            const newId = `node-img-${Date.now().toString(36)}`;
                            applyGraphOp({
                              op: 'add_node',
                              node: {
                                id: newId,
                                name: asset.name,
                                type: 'image',
                                visible: true,
                                locked: false,
                                zIndex: maxZ + 2,
                                frames: {
                                  desktop: { x: 240, y: 200, width: 520, height: 340, rotation: 0 },
                                  tablet: { x: 100, y: 180, width: 420, height: 280, rotation: 0 },
                                  mobile: { x: 24, y: 180, width: 342, height: 220, rotation: 0 },
                                },
                                imageUrl: asset.src,
                                imageAlt: asset.name,
                                imageObjectFit: 'cover',
                                effects: { ...DEFAULT_NODE_EFFECTS, borderRadius: 4 },
                              },
                            });
                            selectNode(newId);
                            showNotice(`Bild „${asset.name}“ auf Freiform-Canvas gelegt`);
                          } else {
                            assignAssetToSelectedSection(asset.id);
                          }
                        }}
                        className="flex w-full items-center justify-center gap-1 rounded border border-white/[0.08] py-1 text-[11px] text-zinc-400 transition-colors hover:bg-white/5 hover:text-zinc-200"
                      >
                        <LayoutGrid className="h-3 w-3" />
                        <span>
                          {isFreeform
                            ? 'Auf Freiform-Canvas platzieren'
                            : 'In ausgewählte Sektion einsetzen'}
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {leftTab === 'ai' && <AiStudioPanel />}
        </div>
      </div>
    </aside>
  );
}
