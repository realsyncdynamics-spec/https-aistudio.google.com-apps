import { useState } from 'react';
import {
  Sparkles,
  Eye,
  CheckCircle2,
  AlertTriangle,
  Wand2,
  Layers,
  Gauge,
  RefreshCw,
} from 'lucide-react';
import type { CreativeGraphDocument } from '../../types/creativeGraph';
import { useBuilderStore } from '../../store/useBuilderStore';
import {
  analyzeDesignGraphQuality,
  applyArtDirectorConceptToGraph,
  applyVisualCritiqueRefinements,
  BRAND_TONE_NUANCES,
  GEMINI_SELECTABLE_MODELS,
  type ArtDirectorConceptBlueprint,
  type ArtDirectorConceptsResponse,
  type BrandToneNuance,
  type VisualCritiqueReport,
} from '../../utils/aiArtDirector';

function captureLiveSceneSnapshot(): { base64: string; mimeType: 'image/jpeg' } | null {
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.querySelector<HTMLCanvasElement>(
      '[data-testid="scene3d-viewport"] canvas',
    );
    if (!canvas || canvas.width < 16 || canvas.height < 16) return null;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
    const prefix = 'data:image/jpeg;base64,';
    if (!dataUrl.startsWith(prefix)) return null;
    const base64 = dataUrl.slice(prefix.length);
    return base64.length > 200 ? { base64, mimeType: 'image/jpeg' } : null;
  } catch {
    return null;
  }
}

function buildGraphTelemetrySummary(graph: CreativeGraphDocument) {
  return {
    artboardHeight: graph.artboardHeight,
    activeStyles: graph.activeStyles,
    creativeDirection: graph.creativeDirection,
    backgroundKind: graph.background.kind,
    backgroundColor: graph.background.stops[0]?.color?.hex ?? '#090A0E',
    visibleNodeCount: graph.nodes.filter((n) => n.visible).length,
    nodes: graph.nodes
      .filter((n) => n.visible)
      .map((n) => ({
        id: n.id,
        name: n.name,
        type: n.type,
        zIndex: n.zIndex,
        desktop: n.frames.desktop,
        mobileWidth: n.frames.mobile.width,
        fontSize: n.typography?.fontSize,
        fontFamily: n.typography?.fontFamily,
        textColor: n.typography?.color?.hex,
        textSnippet: n.text?.slice(0, 60),
        modelType: n.scene3d?.modelType,
        cameraPreset: n.scene3d?.cameraPreset,
        cameraZoom: n.scene3d?.cameraZoom,
      })),
  };
}

const ARCHETYPE_LABELS: Record<ArtDirectorConceptBlueprint['layoutArchetype'], string> = {
  'monolith-hero': 'Monolith Hero',
  'editorial-asymmetric': 'Editorial Asymmetrie',
  'brutalist-grid': 'Brutalist Raster',
  'atelier-warm': 'Manufaktur Atelier',
  'liquid-avantgarde': 'Liquid Avantgarde',
  'aerospace-depth': 'Aerospace Tiefe',
};

export function ArtDirectorPanel({
  graph,
  onNotice,
}: {
  graph: CreativeGraphDocument;
  onNotice: (msg: string) => void;
}) {
  const page = useBuilderStore((s) => s.page);
  const selectedGeminiModel = useBuilderStore((s) => s.selectedGeminiModel);
  const replaceCreativeGraph = useBuilderStore((s) => s.replaceCreativeGraph);
  const recordAiUsage = useBuilderStore((s) => s.recordAiUsage);
  const aiBudget = useBuilderStore((s) => s.aiBudget);

  const [briefInput, setBriefInput] = useState(
    () =>
      `${page.brandName} — ${graph.creativeDirection.industry || 'Premium-Marke'}. ${graph.creativeDirection.brandIdentity || ''}`.trim(),
  );
  const [toneNuance, setToneNuance] = useState<BrandToneNuance>('exklusiv');
  const [conceptsLoading, setConceptsLoading] = useState(false);
  const [conceptsResult, setConceptsResult] = useState<ArtDirectorConceptsResponse | null>(null);
  const [appliedConceptId, setAppliedConceptId] = useState<string | null>(null);

  const [critiqueLoading, setCritiqueLoading] = useState(false);
  const [critiqueReport, setCritiqueReport] = useState<VisualCritiqueReport | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currentModelMeta =
    GEMINI_SELECTABLE_MODELS.find((m) => m.id === selectedGeminiModel) ??
    GEMINI_SELECTABLE_MODELS[0];

  const primarySceneNode = graph.nodes.find((n) => n.type === 'scene3d');

  const handleSynthesizeConcepts = async () => {
    const trimmed = briefInput.trim();
    if (trimmed.length < 8) {
      setErrorMsg('Bitte beschreibe Marke, Zielgruppe oder Stilrichtung kurz im Briefing-Feld.');
      return;
    }
    if (aiBudget.estimatedSpentEur >= aiBudget.monthlyLimitEur) {
      setErrorMsg(
        `KI-Budgetlimit erreicht (${aiBudget.estimatedSpentEur.toFixed(2)} € / ${aiBudget.monthlyLimitEur} €). Limit im Tab „KI“ anpassen.`,
      );
      return;
    }

    setConceptsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/art-director/concepts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brief: trimmed,
          industry: graph.creativeDirection.industry || page.brief?.industry || 'Individuell',
          toneNuance,
          currentBrand: page.brandName,
          currentModelType: primarySceneNode?.scene3d?.modelType ?? 'ferrari-458',
          model: selectedGeminiModel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'AI Art Director nicht verfügbar.');
        return;
      }
      recordAiUsage(currentModelMeta.estCostEur);
      setConceptsResult(data as ArtDirectorConceptsResponse);
      setAppliedConceptId(null);
      onNotice(
        `AI Art Director hat ${(data.concepts ?? []).length} individuelle Konzepte entworfen`,
      );
    } catch {
      setErrorMsg('Netzwerkfehler beim AI Art Director.');
    } finally {
      setConceptsLoading(false);
    }
  };

  const handleApplyConcept = (concept: ArtDirectorConceptBlueprint) => {
    const updatedGraph = applyArtDirectorConceptToGraph(graph, concept);
    replaceCreativeGraph(updatedGraph, `Konzept „${concept.title}“ angewendet (Strg+Z aktiv)`);
    setAppliedConceptId(concept.id);
  };

  const handleLocalAudit = () => {
    setErrorMsg(null);
    const localReport = analyzeDesignGraphQuality(graph);
    setCritiqueReport(localReport);
    onNotice(`Qualitäts-Audit abgeschlossen: ${localReport.overallScore}/100`);
  };

  const handleMultimodalCritique = async () => {
    if (aiBudget.estimatedSpentEur >= aiBudget.monthlyLimitEur) {
      setErrorMsg(
        `KI-Budgetlimit erreicht (${aiBudget.estimatedSpentEur.toFixed(2)} € / ${aiBudget.monthlyLimitEur} €).`,
      );
      return;
    }
    setCritiqueLoading(true);
    setErrorMsg(null);
    try {
      const snapshot = captureLiveSceneSnapshot();
      const res = await fetch('/api/art-director/critique', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          graphSummary: buildGraphTelemetrySummary(graph),
          imageBase64: snapshot?.base64,
          imageMimeType: snapshot?.mimeType,
          model: selectedGeminiModel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Visuelle KI-Prüfung fehlgeschlagen.');
        return;
      }
      recordAiUsage(currentModelMeta.estCostEur);
      setCritiqueReport(data as VisualCritiqueReport);
      onNotice(`Visuelle KI-Prüfung: ${data.overallScore}/100 Punkte`);
    } catch {
      setErrorMsg('Netzwerkfehler bei der visuellen KI-Prüfung.');
    } finally {
      setCritiqueLoading(false);
    }
  };

  const handleApplyCritiquePatch = () => {
    if (!critiqueReport?.suggestedPatch) return;
    const refined = applyVisualCritiqueRefinements(graph, critiqueReport.suggestedPatch);
    replaceCreativeGraph(refined, 'Visuelle Optimierungen angewendet (Strg+Z aktiv)');
    // Refresh deterministic check so user immediately sees improved score
    setCritiqueReport(analyzeDesignGraphQuality(refined));
  };

  return (
    <div className="space-y-4" data-testid="ai-art-director-panel">
      {/* Executive AI Art Director */}
      <div className="space-y-2.5 rounded-lg border border-blue-500/35 bg-[#121524] p-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-blue-400" />
            <h2 className="text-xs font-semibold text-zinc-100">AI Art Director</h2>
          </div>
          <span className="font-mono text-[9.5px] text-blue-300/90 truncate max-w-[115px]">
            {selectedGeminiModel}
          </span>
        </div>

        <p className="text-[10.5px] leading-relaxed text-zinc-400">
          Entwirft aus deinem Briefing 3 eigenständige Agentur-Konzepte mit Farbwelt, Typografie, 3D-Inszenierung und Raumwirkung.
        </p>

        <textarea
          rows={3}
          aria-label="Kundenbriefing für AI Art Director"
          value={briefInput}
          onChange={(e) => setBriefInput(e.target.value)}
          placeholder="z. B. Exklusive Sportwagen-Kollektion in München, Fokus auf skulpturale Ruhe, tiefe Schatten und maximale Fahrzeugpräsenz..."
          className="w-full resize-none rounded border border-white/10 bg-[#0D0F18] px-2 py-1.5 text-[11px] text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-blue-500"
        />

        {/* 8 Stil-Nuancen */}
        <div className="space-y-1">
          <span className="text-[10px] font-medium text-zinc-400">Stil-Nuance (8 Richtungen)</span>
          <div className="grid grid-cols-2 gap-1">
            {BRAND_TONE_NUANCES.map((nuance) => {
              const active = toneNuance === nuance.id;
              return (
                <button
                  key={nuance.id}
                  type="button"
                  title={nuance.hint}
                  aria-pressed={active}
                  onClick={() => setToneNuance(nuance.id)}
                  className={`rounded border px-1.5 py-1 text-left text-[10.5px] font-medium transition-colors ${
                    active
                      ? 'border-blue-500 bg-blue-600/25 text-white'
                      : 'border-white/8 bg-[#151824] text-zinc-300 hover:border-white/20 hover:text-white'
                  }`}
                >
                  {nuance.label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          data-testid="art-director-generate-btn"
          disabled={conceptsLoading || briefInput.trim().length < 8}
          onClick={() => void handleSynthesizeConcepts()}
          className="flex w-full items-center justify-center gap-1.5 rounded-md bg-blue-600 py-2 text-[11.5px] font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-45"
        >
          <Wand2 className="h-3.5 w-3.5" />
          <span>{conceptsLoading ? 'Entwirft 3 Konzepte…' : '3 Konzepte entwerfen'}</span>
        </button>

        {errorMsg && (
          <div className="flex items-start gap-1.5 rounded border border-amber-500/35 bg-amber-500/10 p-2 text-[10.5px] text-amber-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 3 Synthesized Concept Cards */}
        {conceptsResult && (
          <div className="space-y-2 border-t border-white/10 pt-2.5" data-testid="art-director-concepts">
            <div className="flex items-center justify-between text-[10px] text-zinc-400">
              <span className="font-semibold text-zinc-200">Briefing-Analyse</span>
              <span className="font-mono text-emerald-400">{conceptsResult.latencyMs} ms</span>
            </div>
            <p className="text-[10.5px] leading-relaxed text-zinc-300">
              {conceptsResult.briefAnalysis}
            </p>

            <div className="space-y-2">
              {conceptsResult.concepts.map((concept, idx) => {
                const isApplied = appliedConceptId === concept.id;
                return (
                  <div
                    key={concept.id || idx}
                    data-testid={`art-director-concept-${idx}`}
                    className={`space-y-1.5 rounded-md border p-2 transition-colors ${
                      isApplied
                        ? 'border-emerald-500/60 bg-emerald-500/10'
                        : 'border-white/10 bg-[#0F121C]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <div className="min-w-0">
                        <p className="truncate text-[11.5px] font-semibold text-white">
                          {idx + 1}. {concept.title}
                        </p>
                        <p className="text-[10px] text-zinc-400">
                          {ARCHETYPE_LABELS[concept.layoutArchetype] ?? concept.layoutArchetype} ·{' '}
                          {concept.typography.displayFont}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5 pt-0.5">
                        {[
                          concept.palette.background,
                          concept.palette.surface,
                          concept.palette.accent,
                          concept.palette.text,
                        ].map((hex, cIdx) => (
                          <span
                            key={cIdx}
                            title={hex}
                            className="h-3 w-3 rounded-xs border border-white/20"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>

                    <p className="text-[10px] leading-snug text-zinc-300">{concept.rationale}</p>

                    <button
                      type="button"
                      onClick={() => handleApplyConcept(concept)}
                      className={`flex w-full items-center justify-center gap-1 rounded py-1 text-[10.5px] font-semibold transition-colors ${
                        isApplied
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white/10 text-zinc-100 hover:bg-blue-600 hover:text-white'
                      }`}
                    >
                      {isApplied ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Konzept aktiv</span>
                        </>
                      ) : (
                        <>
                          <Layers className="h-3 w-3" />
                          <span>Konzept anwenden</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Visual AI Quality Control */}
      <div
        className="space-y-2.5 rounded-lg border border-white/10 bg-[#141620] p-2.5"
        data-testid="visual-qc-panel"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5 text-emerald-400" />
            <h3 className="text-xs font-semibold text-zinc-100">Visuelle Qualitätskontrolle</h3>
          </div>
          {critiqueReport && (
            <span
              className={`font-mono text-xs font-bold ${
                critiqueReport.overallScore >= 85
                  ? 'text-emerald-400'
                  : critiqueReport.overallScore >= 70
                    ? 'text-amber-300'
                    : 'text-red-400'
              }`}
            >
              {critiqueReport.overallScore}/100
            </span>
          )}
        </div>

        <p className="text-[10.5px] leading-relaxed text-zinc-400">
          Prüft 3D-Größe, Hierarchie, Typografie, Kontrast, Weißraum und Mobil-Layout — per Gemini-Vision oder sofort lokal.
        </p>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            data-testid="visual-qc-gemini-btn"
            disabled={critiqueLoading}
            onClick={() => void handleMultimodalCritique()}
            className="flex items-center justify-center gap-1 rounded border border-emerald-500/40 bg-emerald-600/20 px-2 py-1.5 text-[10.5px] font-semibold text-emerald-100 hover:bg-emerald-600/30 disabled:opacity-45"
          >
            <Eye className="h-3 w-3" />
            <span>{critiqueLoading ? 'Prüft…' : 'KI-Bildprüfung'}</span>
          </button>
          <button
            type="button"
            data-testid="visual-qc-local-btn"
            onClick={handleLocalAudit}
            className="flex items-center justify-center gap-1 rounded border border-white/12 bg-[#1A1D29] px-2 py-1.5 text-[10.5px] font-medium text-zinc-200 hover:border-white/25 hover:text-white"
          >
            <Gauge className="h-3 w-3 text-blue-400" />
            <span>Schnell-Audit</span>
          </button>
        </div>

        {critiqueReport && (
          <div className="space-y-2 border-t border-white/8 pt-2" data-testid="visual-qc-report">
            <div className="flex items-center justify-between text-[10px] text-zinc-400">
              <span>
                {critiqueReport.appliedSource === 'gemini-multimodal'
                  ? `Gemini Vision (${critiqueReport.modelUsed})`
                  : 'Deterministisches Layout-Audit'}
              </span>
              {typeof critiqueReport.latencyMs === 'number' && (
                <span className="font-mono text-emerald-400">{critiqueReport.latencyMs} ms</span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5">
              {(
                [
                  ['Hierarchie', critiqueReport.dimensions.hierarchy],
                  ['3D-Bühne', critiqueReport.dimensions.staging3d],
                  ['Typografie', critiqueReport.dimensions.typography],
                  ['Kontrast', critiqueReport.dimensions.colorContrast],
                  ['Komposition', critiqueReport.dimensions.composition],
                  ['Weißraum', critiqueReport.dimensions.whitespace],
                ] as const
              ).map(([label, score]) => (
                <div key={label} className="space-y-0.5">
                  <div className="flex justify-between text-[9.5px] text-zinc-300">
                    <span>{label}</span>
                    <span className="font-mono">{score}</span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full ${
                        score >= 85
                          ? 'bg-emerald-400'
                          : score >= 70
                            ? 'bg-amber-400'
                            : 'bg-red-400'
                      }`}
                      style={{ width: `${Math.max(8, Math.min(100, score))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <p className="text-[10.5px] leading-snug text-zinc-300">{critiqueReport.summary}</p>

            {critiqueReport.weaknesses.length > 0 && (
              <div className="space-y-1">
                {critiqueReport.weaknesses.slice(0, 3).map((w, i) => (
                  <div
                    key={i}
                    className="rounded border border-white/8 bg-[#10121A] px-2 py-1.5 text-[10px]"
                  >
                    <div className="flex items-center justify-between text-zinc-200 font-medium">
                      <span>{w.dimension}</span>
                      <span
                        className={`font-mono text-[9px] uppercase ${
                          w.severity === 'hoch'
                            ? 'text-red-400'
                            : w.severity === 'mittel'
                              ? 'text-amber-300'
                              : 'text-zinc-400'
                        }`}
                      >
                        {w.severity}
                      </span>
                    </div>
                    <p className="mt-0.5 text-zinc-400">{w.finding}</p>
                    <p className="mt-0.5 text-blue-300">{w.recommendation}</p>
                  </div>
                ))}
              </div>
            )}

            {critiqueReport.suggestedPatch && (
              <button
                type="button"
                data-testid="visual-qc-apply-btn"
                onClick={handleApplyCritiquePatch}
                className="flex w-full items-center justify-center gap-1.5 rounded bg-emerald-600 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-500"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Verbesserungen automatisch anwenden</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
