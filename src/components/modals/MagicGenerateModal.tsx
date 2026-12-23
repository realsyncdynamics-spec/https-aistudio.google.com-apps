import React, { useEffect, useState } from 'react';
import { X, Wand2, Loader2, AlertTriangle } from 'lucide-react';
import { useBuilderStore } from '../../store/useBuilderStore';

const STYLE_OPTIONS = [
  {
    id: 'saas-dark-glass',
    label: 'SaaS Dark Glassmorphism',
    hint: 'Tiefe dunkle Flächen, Glas-Torus 3D & präzise Metriken',
  },
  {
    id: 'product-launch-3d',
    label: '3D Hardware & Product Launch',
    hint: 'Interaktive 3D-Mockups, Metall-PBR & Scroll-Choreografie',
  },
  {
    id: 'creative-studio-kinetic',
    label: 'Creative Studio Kinetic',
    hint: 'Redaktionelle Typografie, kinetische Skulptur & Portfolio-Bento',
  },
];

const GOVERNANCE_BRIEF = `Dunkle, hochwertige 3D-Landingpage für eine B2B-SaaS-Plattform für KI-Governance und Compliance (EU AI Act, DSGVO). Zielgruppe: Geschäftsführer, Compliance-Beauftragte und CTOs im deutschen Mittelstand.

Hero: Headline "KI einsetzen. Compliance behalten." Unterzeile: "Eine Plattform für Governance, Risikoklassifizierung und automatisierte Nachweise nach EU AI Act." Buttons: "Demo anfragen" und "Produkt ansehen".
3D-Szene: schwebender optischer Glas-Torus mit Titan-Akzent, Night-Licht, dezenter Bloom-Glow in Cyan, langsame Scroll-Rotation & leichter Kamera-Zoom.
Bento Grid (4 Karten): KI-Inventar, Risikoklassifizierung, automatische Dokumentation, Audit-Trail.
Testimonials: 3 Stimmen aus Industrie, Finanz und Gesundheit.
Preise: Starter, Business, Enterprise (Enterprise "auf Anfrage").
CTA & Footer: "Jetzt Compliance-Lücken in 15 Minuten finden" mit Links zu Impressum, Datenschutz und Kontakt.`;

const EXAMPLE_BRIEFS = [
  {
    label: 'KI-Governance & Compliance',
    topic: 'B2B-SaaS-Plattform für KI-Governance und Compliance (EU AI Act, DSGVO)',
    audience: 'Geschäftsführer, Compliance-Beauftragte und CTOs im deutschen Mittelstand',
    style: 'saas-dark-glass',
    brief: GOVERNANCE_BRIEF,
  },
  {
    label: 'Drohnen-Inspektion',
    topic: 'Autonome Inspektionsdrohne für Offshore-Windparks',
    audience: 'Technische Betriebsleiter und Energieversorger',
    style: 'saas-dark-glass',
    brief: '',
  },
  {
    label: 'Spatial Audio Kopfhörer',
    topic: 'Kabelloser Studio-Kopfhörer mit 3D-Raumklang',
    audience: 'Sound-Designer, Produzenten und Audiophile',
    style: 'product-launch-3d',
    brief: '',
  },
  {
    label: 'Architektur-Studio',
    topic: 'Digitales Architektur- & Lichtdesign-Kollektiv',
    audience: 'Kulturinstitutionen und Bauherren',
    style: 'creative-studio-kinetic',
    brief: '',
  },
];

export function MagicGenerateModal() {
  const open = useBuilderStore((s) => s.magicModalOpen);
  const setMagicModalOpen = useBuilderStore((s) => s.setMagicModalOpen);
  const applyGeneratedPage = useBuilderStore((s) => s.applyGeneratedPage);

  const [topic, setTopic] = useState('');
  const [audience, setAudience] = useState('');
  const [brief, setBrief] = useState('');
  const [style, setStyle] = useState(STYLE_OPTIONS[0].id);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch('/api/generate-page/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.configured === 'boolean') {
          setApiConfigured(data.configured);
        }
      })
      .catch(() => {
        // Leave status null on transient network error
      });
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasFields = Boolean(topic.trim() && audience.trim());
    const hasBrief = brief.trim().length >= 20;
    if (!hasFields && !hasBrief) {
      setError(
        'Bitte gib Thema und Zielgruppe an oder füge eine ausführliche Seiten-Beschreibung ein.',
      );
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/generate-page', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topic.trim(),
          audience: audience.trim(),
          brief: brief.trim(),
          style,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Seite konnte nicht generiert werden.');
      }
      applyGeneratedPage(data.page);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Verbindungsfehler beim Magic-Generate-Service.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Magic Generate — Automatische 3D-Webseite"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-white/15 bg-[#101116] shadow-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <Wand2 className="h-4 w-4 text-blue-400" />
            <h2 className="text-sm font-semibold text-white">Magic Generate</h2>
          </div>
          <button
            type="button"
            onClick={() => setMagicModalOpen(false)}
            aria-label="Magic Generate schließen"
            className="rounded-md p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto p-5">
          {apiConfigured === false && (
            <div
              role="status"
              data-testid="magic-missing-api-key-notice"
              className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/12 px-3 py-2.5 text-xs text-amber-100"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div className="space-y-1">
                <p className="font-semibold text-amber-200">
                  Kein GEMINI_API_KEY in den App-Secrets hinterlegt
                </p>
                <p className="leading-relaxed text-amber-100/85">
                  Um Seiten per Magic Generate automatisch zu erstellen, hinterlege bitte deinen{' '}
                  <code className="rounded bg-black/30 px-1 py-0.5 font-mono text-[11px]">
                    GEMINI_API_KEY
                  </code>{' '}
                  in den App-Secrets. Alternativ kannst du oben links sofort eine der
                  Starter-Vorlagen (inkl. KI-Governance &amp; Compliance) verwenden.
                </p>
              </div>
            </div>
          )}

          <p className="text-xs leading-relaxed text-zinc-400">
            Beschreibe dein Projekt kurz oder füge ein vollständiges Briefing ein. Der Generator
            erstellt eine komplette Seitenstruktur samt Farbpalette, Texten, Motion-Presets und
            passender 3D-Szene.
          </p>

          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-zinc-400">Schnell-Beispiele</span>
            <div className="flex flex-wrap gap-1.5">
              {EXAMPLE_BRIEFS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setTopic(item.topic);
                    setAudience(item.audience);
                    setBrief(item.brief);
                    setStyle(item.style);
                    setError(null);
                  }}
                  className="rounded-md border border-white/10 bg-[#161822] px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition-colors hover:border-blue-500/50 hover:text-white whitespace-nowrap"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="magic-topic" className="text-xs font-medium text-zinc-200">
                Thema oder Produkt
              </label>
              <input
                id="magic-topic"
                type="text"
                placeholder="z. B. KI-Governance & EU AI Act"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-md border border-white/12 bg-[#161822] px-3 py-2 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="magic-audience" className="text-xs font-medium text-zinc-200">
                Zielgruppe
              </label>
              <input
                id="magic-audience"
                type="text"
                placeholder="z. B. Geschäftsführer & CTOs"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="w-full rounded-md border border-white/12 bg-[#161822] px-3 py-2 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="magic-brief" className="text-xs font-medium text-zinc-200">
              Ausführliches Briefing / Seiten-Beschreibung (optional)
            </label>
            <textarea
              id="magic-brief"
              rows={4}
              placeholder="Füge hier optional genaue Headlines, 3D-Szene, Bento-Karten, Testimonials, Preise und Footer-Links ein..."
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              className="w-full resize-y rounded-md border border-white/12 bg-[#161822] px-3 py-2 text-xs leading-relaxed text-white placeholder:text-zinc-500 outline-none focus:border-blue-500"
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-zinc-200">Visueller Stil</span>
            <div className="space-y-1.5">
              {STYLE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStyle(opt.id)}
                  className={`flex w-full flex-col rounded-md border px-3 py-2 text-left transition-colors ${
                    style === opt.id
                      ? 'border-blue-500 bg-blue-500/15'
                      : 'border-white/10 bg-[#151720] hover:border-white/25'
                  }`}
                >
                  <span className="text-xs font-medium text-zinc-100">{opt.label}</span>
                  <span className="text-[11px] text-zinc-400">{opt.hint}</span>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-md border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs text-red-200"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => setMagicModalOpen(false)}
              className="rounded-md border border-white/10 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-white/5"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Generiere Seite...</span>
                </>
              ) : (
                <>
                  <Wand2 className="h-3.5 w-3.5" />
                  <span>Seite generieren</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
