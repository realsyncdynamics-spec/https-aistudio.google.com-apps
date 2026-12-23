import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

const ALLOWED_GEMINI_MODELS = new Set([
  'gemini-3.5-flash-lite',
  'gemini-helium',
  'gemini-4-hydrogen',
]);

function resolveGeminiModel(requested?: unknown): string {
  if (typeof requested === 'string' && ALLOWED_GEMINI_MODELS.has(requested)) {
    return requested;
  }
  return DEFAULT_GEMINI_MODEL;
}

const serverAiMetrics = {
  totalRequests: 0,
  estimatedTokens: 0,
  estimatedCostEur: 0,
  lastLatencyMs: 0,
  lastModel: DEFAULT_GEMINI_MODEL,
  lastCheckedAt: 0,
};

async function createGeminiInteractionWithFallback(
  ai: GoogleGenAI,
  requestedModel: string,
  params: Record<string, unknown>,
): Promise<{ outputText: string; modelUsed: string }> {
  const candidates =
    requestedModel === DEFAULT_GEMINI_MODEL
      ? [DEFAULT_GEMINI_MODEL, 'gemini-helium']
      : [requestedModel, DEFAULT_GEMINI_MODEL];

  let lastErr: unknown = null;
  for (const model of candidates) {
    try {
      const interaction = (await ai.interactions.create({
        ...params,
        model,
        stream: false,
      } as Parameters<GoogleGenAI['interactions']['create']>[0])) as { output_text?: string };
      return { outputText: interaction.output_text?.trim() ?? '', modelUsed: model };
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('503') && !msg.toLowerCase().includes('high demand')) {
        throw err;
      }
    }
  }
  throw lastErr;
}

function recordServerAiCall(model: string, latencyMs: number, approxChars: number) {
  serverAiMetrics.totalRequests += 1;
  const approxTokens = Math.max(120, Math.round(approxChars / 3.8));
  serverAiMetrics.estimatedTokens += approxTokens;
  const perCallEur =
    model === 'gemini-3.5-flash-lite' ? 0.006 : model === 'gemini-helium' ? 0.01 : 0.015;
  serverAiMetrics.estimatedCostEur = Number(
    (serverAiMetrics.estimatedCostEur + perCallEur).toFixed(4),
  );
  serverAiMetrics.lastLatencyMs = Math.round(latencyMs);
  serverAiMetrics.lastModel = model;
  serverAiMetrics.lastCheckedAt = Date.now();
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const PAGE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    brandName: { type: 'string' },
    name: { type: 'string' },
    navCtaLabel: { type: 'string' },
    navLinks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          href: { type: 'string' },
        },
        required: ['label', 'href'],
      },
    },
    theme: {
      type: 'object',
      properties: {
        fontDisplay: {
          type: 'string',
          enum: ['Plus Jakarta Sans', 'Outfit', 'Playfair Display', 'Fraunces'],
        },
        backgroundColor: { type: 'string' },
        textColor: { type: 'string' },
        accentColor: { type: 'string' },
        borderRadius: { type: 'string', enum: ['sharp', 'medium', 'soft'] },
      },
      required: ['fontDisplay', 'backgroundColor', 'textColor', 'accentColor', 'borderRadius'],
    },
    sections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          type: {
            type: 'string',
            enum: ['hero3d', 'showcase3d', 'bento', 'testimonials', 'pricing', 'ctaFooter'],
          },
          label: { type: 'string' },
          content: {
            type: 'object',
            properties: {
              kicker: { type: 'string' },
              headline: { type: 'string' },
              subheadline: { type: 'string' },
              primaryCtaLabel: { type: 'string' },
              secondaryCtaLabel: { type: 'string' },
              highlights: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    label: { type: 'string' },
                    value: { type: 'string' },
                  },
                  required: ['label', 'value'],
                },
              },
              bentoItems: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    kicker: { type: 'string' },
                    title: { type: 'string' },
                    description: { type: 'string' },
                    metric: { type: 'string' },
                    span: { type: 'integer', enum: [1, 2] },
                  },
                  required: ['id', 'kicker', 'title', 'description', 'span'],
                },
              },
              testimonials: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    quote: { type: 'string' },
                    author: { type: 'string' },
                    role: { type: 'string' },
                    company: { type: 'string' },
                    outcome: { type: 'string' },
                  },
                  required: ['id', 'quote', 'author', 'role', 'company', 'outcome'],
                },
              },
              pricingTiers: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    name: { type: 'string' },
                    price: { type: 'string' },
                    period: { type: 'string' },
                    description: { type: 'string' },
                    features: { type: 'array', items: { type: 'string' } },
                    ctaLabel: { type: 'string' },
                    highlighted: { type: 'boolean' },
                  },
                  required: ['id', 'name', 'price', 'period', 'description', 'features', 'ctaLabel'],
                },
              },
              footerLinks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    label: { type: 'string' },
                    href: { type: 'string' },
                  },
                  required: ['label', 'href'],
                },
              },
              copyright: { type: 'string' },
            },
            required: ['headline', 'subheadline'],
          },
          scene3d: {
            type: 'object',
            properties: {
              enabled: { type: 'boolean' },
              modelType: {
                type: 'string',
                enum: [
                  'ferrari-458',
                  'gt-classic-rally',
                  'automotive-coupe',
                  'architecture-villa',
                  'artisan-table',
                  'industrial-turbine',
                  'luxury-chronograph',
                  'glass-torus',
                  'smartphone-mockup',
                  'laptop-mockup',
                  'floating-panel',
                  'kinetic-sculpture',
                ],
              },
              envPreset: {
                type: 'string',
                enum: ['studio', 'city', 'sunset', 'night'],
              },
              material: {
                type: 'object',
                properties: {
                  color: { type: 'string' },
                  accentColor: { type: 'string' },
                  roughness: { type: 'number' },
                  metalness: { type: 'number' },
                  transmission: { type: 'number' },
                  ior: { type: 'number' },
                },
                required: ['color', 'accentColor', 'roughness', 'metalness', 'transmission', 'ior'],
              },
            },
            required: ['enabled', 'modelType', 'envPreset', 'material'],
          },
        },
        required: ['id', 'type', 'label', 'content'],
      },
    },
  },
  required: ['brandName', 'name', 'navCtaLabel', 'navLinks', 'theme', 'sections'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/generate-page/status', (_req, res) => {
    res.json({ configured: Boolean(getGeminiClient()) });
  });

  app.get('/api/providers/status', (_req, res) => {
    const geminiConfigured = Boolean(getGeminiClient());
    const openAiCompatConfigured = Boolean(process.env.OPENAI_COMPAT_BASE_URL);
    const ollamaConfigured = Boolean(process.env.OLLAMA_BASE_URL);
    const mesh3dConfigured = Boolean(process.env.EXTERNAL_3D_PROVIDER_URL);
    const reconConfigured = Boolean(process.env.RECONSTRUCTION_WEBHOOK_URL);

    res.json({
      gemini: {
        configured: geminiConfigured,
        label: 'Google Gemini (AI Art Director, Vision & Copy)',
        capabilities: [
          'AI Art Director (3 Konzepte)',
          'Multimodale Visuelle Qualitätskontrolle',
          'KI Layout Composer',
          'Magic Generate',
        ],
        defaultModel: DEFAULT_GEMINI_MODEL,
      },
      mesh3d: {
        configured: mesh3dConfigured,
        label: 'Externer Image-to-3D / Text-to-3D Adapter',
        envVar: 'EXTERNAL_3D_PROVIDER_URL',
      },
      reconstruction: {
        configured: reconConfigured,
        label: 'Photogrammetrie / 3D-Scan Pipeline',
        envVar: 'RECONSTRUCTION_WEBHOOK_URL',
      },
      providers: [
        {
          id: 'gemini',
          label: 'Google Gemini (Interactions API)',
          category: 'llm-multimodal',
          configured: geminiConfigured,
          envVar: 'GEMINI_API_KEY',
          defaultModel: DEFAULT_GEMINI_MODEL,
          capabilities: [
            'AI Art Director',
            '3-Konzepte-Synthese',
            'Multimodale Screenshot-Kritik',
            'Freiform-Graph-Komposition',
          ],
          note: geminiConfigured
            ? 'Serverseitig über App-Secret aktiv und produktionsbereit.'
            : 'Nicht konfiguriert — kein simulierter Fallback.',
        },
        {
          id: 'openai-compatible',
          label: 'OpenAI-kompatibler Adapter (Extern)',
          category: 'llm-text',
          configured: openAiCompatConfigured,
          envVar: 'OPENAI_COMPAT_BASE_URL',
          capabilities: ['Austauschbarer Text-/JSON-Kompositions-Adapter'],
          note: openAiCompatConfigured
            ? 'Endpoint konfiguriert.'
            : 'Optionaler Adapter (nicht konfiguriert — serverseitige Env-Variable erforderlich).',
        },
        {
          id: 'ollama-local',
          label: 'Lokales Modell (Ollama / vLLM Adapter)',
          category: 'llm-text',
          configured: ollamaConfigured,
          envVar: 'OLLAMA_BASE_URL',
          capabilities: ['Datenschutzkonforme lokale Generierung'],
          note: ollamaConfigured
            ? 'Lokaler Endpoint konfiguriert.'
            : 'Optionaler lokaler Adapter (nicht konfiguriert).',
        },
        {
          id: 'mesh3d',
          label: 'Image-to-3D / Text-to-3D Pipeline',
          category: '3d-pipeline',
          configured: mesh3dConfigured,
          envVar: 'EXTERNAL_3D_PROVIDER_URL',
          capabilities: ['Externe GLB-Generierung'],
          note: mesh3dConfigured ? 'Verbunden.' : 'Nicht konfiguriert — direkte GLB/OBJ/STL-Uploads aktiv.',
        },
        {
          id: 'reconstruction',
          label: 'Photogrammetrie / 3D-Scan Webhook',
          category: '3d-pipeline',
          configured: reconConfigured,
          envVar: 'RECONSTRUCTION_WEBHOOK_URL',
          capabilities: ['Objekt-Scan zu GLB'],
          note: reconConfigured ? 'Verbunden.' : 'Nicht konfiguriert.',
        },
      ],
      usage: serverAiMetrics,
    });
  });

  app.post('/api/providers/test', async (req, res) => {
    const { providerId = 'gemini', model } = req.body ?? {};
    const startedAt = Date.now();

    if (providerId === 'gemini') {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          ok: false,
          providerId: 'gemini',
          error: 'GEMINI_API_KEY ist auf dem Server nicht konfiguriert.',
        });
        return;
      }
      const selectedModel = resolveGeminiModel(model);
      try {
        const { outputText, modelUsed } = await createGeminiInteractionWithFallback(
          ai,
          selectedModel,
          {
            store: false,
            input: 'Antworte exakt mit: SYNC_STUDIO_OK',
            generation_config: { thinking_level: 'low' },
          },
        );
        const latencyMs = Date.now() - startedAt;
        const reply = outputText || 'OK';
        recordServerAiCall(modelUsed, latencyMs, reply.length + 40);
        res.json({
          ok: true,
          providerId: 'gemini',
          model: modelUsed,
          latencyMs,
          reply,
          usage: serverAiMetrics,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Verbindungstest fehlgeschlagen.';
        res.status(502).json({
          ok: false,
          providerId: 'gemini',
          model: selectedModel,
          latencyMs: Date.now() - startedAt,
          error: message,
        });
      }
      return;
    }

    // Honest availability report for optional external/local adapters (zero simulated responses)
    const envMap: Record<string, string | undefined> = {
      'openai-compatible': process.env.OPENAI_COMPAT_BASE_URL,
      'ollama-local': process.env.OLLAMA_BASE_URL,
      mesh3d: process.env.EXTERNAL_3D_PROVIDER_URL,
      reconstruction: process.env.RECONSTRUCTION_WEBHOOK_URL,
    };
    const endpoint = envMap[String(providerId)];
    if (!endpoint) {
      res.status(503).json({
        ok: false,
        providerId,
        error: `Adapter "${providerId}" ist serverseitig nicht konfiguriert.`,
      });
      return;
    }
    res.json({
      ok: true,
      providerId,
      latencyMs: Date.now() - startedAt,
      reply: 'Adapter-Konfiguration serverseitig vorhanden.',
    });
  });

  app.post('/api/generate-page', async (req, res) => {
    const { topic, audience, brief, style } = req.body ?? {};
    const topicText = typeof topic === 'string' ? topic.trim() : '';
    const audienceText = typeof audience === 'string' ? audience.trim() : '';
    const briefText = typeof brief === 'string' ? brief.trim() : '';

    if (!(topicText && audienceText) && briefText.length < 20) {
      res.status(400).json({
        error: 'Thema und Zielgruppe oder ein ausführliches Briefing sind erforderlich.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY ist auf dem Server nicht konfiguriert. Hinterlege den Schlüssel in den App-Secrets.',
      });
      return;
    }

    try {
      const promptLines = [
        'Erstelle eine 3D-Landingpage für folgendes Projekt:',
        topicText ? `- Thema / Produkt: ${topicText}` : '',
        audienceText ? `- Zielgruppe: ${audienceText}` : '',
        `- Gewünschter Stil: ${typeof style === 'string' && style ? style : 'saas-dark-glass'}`,
        briefText ? `\nAusführliches Briefing (halte dich exakt an genannte Headlines, Module, Stimmen, Preise, 3D-Szene und Footer-Links):\n${briefText}` : '',
      ].filter(Boolean);

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        store: false,
        system_instruction:
          'Du bist ein erfahrener deutscher Creative Director und Web-Architekt. ' +
          'Erstelle eine präzise, überzeugende Landingpage als striktes JSON-Schema auf Deutsch. ' +
          'Vermeide generische KI-Floskeln (kein "revolutionär", kein "supercharge", keine "//"-Kommentarprefixe). ' +
          'Erstelle 4 bis 5 aufeinander aufbauende Sektionen passend zum Briefing: hero3d (mit abgestimmtem scene3d), ' +
          'bento (mit 3-4 konkreten Karten inkl. quantitativen Metriken) oder showcase3d, ' +
          'testimonials und/oder pricing (beide, wenn im Briefing gewünscht), sowie ctaFooter inkl. footerLinks. ' +
          'Nutze dunkle, kontrastreiche Hex-Farben (#07090F bis #14161F) und eine klare Akzentfarbe.',
        input: promptLines.join('\n'),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: PAGE_JSON_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Leere Antwort vom Gemini-Service erhalten.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({ page: parsed });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unbekannter Fehler bei der KI-Generierung.';
      res.status(500).json({ error: `Magic Generate fehlgeschlagen: ${message}` });
    }
  });

  app.post('/api/restyle-design', async (req, res) => {
    const { instruction, currentTheme } = req.body ?? {};
    const promptText = typeof instruction === 'string' ? instruction.trim() : '';
    if (!promptText) {
      res.status(400).json({ error: 'Bitte gib eine Design-Anweisung ein.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY ist auf dem Server nicht konfiguriert. Hinterlege den Schlüssel in den App-Secrets oder wähle direkt ein Design Concept.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        store: false,
        system_instruction:
          'Du bist ein Senior Creative Director für Web- & 3D-Design. ' +
          'Übersetze die Design-Anweisung des Nutzers in ein konsistentes globales Design-System als JSON. ' +
          'Achte auf WCAG-AA-Kontrast zwischen backgroundColor, surfaceColor, textColor und accentColor.',
        input: `Aktuelles Theme: ${JSON.stringify(currentTheme ?? {})}\n\nGewünschte globale Design-Änderung:\n${promptText}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              designConcept: {
                type: 'string',
                enum: ['white-premium', 'cinematic-3d', 'editorial-design', 'craft-luxury'],
              },
              backgroundColor: { type: 'string' },
              surfaceColor: { type: 'string' },
              textColor: { type: 'string' },
              accentColor: { type: 'string' },
              fontDisplay: {
                type: 'string',
                enum: ['Plus Jakarta Sans', 'Outfit', 'Playfair Display', 'Fraunces'],
              },
              borderRadius: { type: 'string', enum: ['sharp', 'medium', 'soft'] },
              layoutComposition: {
                type: 'string',
                enum: [
                  'split-balanced',
                  'cinematic-stage',
                  'editorial-asymmetric',
                  'craft-atelier',
                ],
              },
              envPreset: { type: 'string', enum: ['studio', 'city', 'sunset', 'night'] },
              materialPreset: {
                type: 'string',
                enum: ['glass', 'titanium', 'ceramic', 'chrome', 'neon'],
              },
              motionProfile: {
                type: 'string',
                enum: ['cinematic', 'crisp', 'editorial', 'minimal'],
              },
            },
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Leere Antwort vom KI-Design-Assistenten.' });
        return;
      }

      const patch = JSON.parse(rawText);
      res.json({ patch });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unbekannter Fehler bei der Design-Anpassung.';
      res.status(500).json({ error: `KI-Design-Anpassung fehlgeschlagen: ${message}` });
    }
  });

  app.post('/api/assistant-command', async (req, res) => {
    const { instruction, brief, currentTheme, activeScene3D } = req.body ?? {};
    const promptText = typeof instruction === 'string' ? instruction.trim() : '';
    if (!promptText) {
      res.status(400).json({ error: 'Bitte gib eine Anweisung für den KI-Assistenten ein.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY ist auf dem Server nicht konfiguriert. Hinterlege den Schlüssel in den App-Secrets oder nutze die direkten Studio-Werkzeuge.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        store: false,
        system_instruction:
          'Du bist der kontextbewusste KI-Design- & 3D-Assistent von SYNC Studio (by RealSync Dynamics & AI). ' +
          'Übersetze die Anweisung in gezielte JSON-Patches für globales Theme, 3D-Showroom, Beleuchtung, Material, Kamera-Preset oder Fahrzeug-/Produkt-Interaktion. ' +
          'Erfinde niemals Fakten oder Kennzahlen. Antworte präzise auf Deutsch im Feld summary.',
        input:
          `Briefing: ${JSON.stringify(brief ?? {})}\n` +
          `Aktuelles Theme: ${JSON.stringify(currentTheme ?? {})}\n` +
          `Aktive 3D-Szene: ${JSON.stringify(activeScene3D ?? {})}\n\n` +
          `Anweisung:\n${promptText}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              designConcept: {
                type: 'string',
                enum: ['white-premium', 'cinematic-3d', 'editorial-design', 'craft-luxury'],
              },
              backgroundColor: { type: 'string' },
              surfaceColor: { type: 'string' },
              textColor: { type: 'string' },
              accentColor: { type: 'string' },
              fontDisplay: {
                type: 'string',
                enum: ['Plus Jakarta Sans', 'Outfit', 'Playfair Display', 'Fraunces'],
              },
              borderRadius: { type: 'string', enum: ['sharp', 'medium', 'soft'] },
              envPreset: { type: 'string', enum: ['studio', 'city', 'sunset', 'night'] },
              showroom: {
                type: 'string',
                enum: [
                  'none',
                  'photo-studio',
                  'automotive-pavilion',
                  'furniture-atelier',
                  'industrial-hall',
                  'architecture-site',
                ],
              },
              cameraPreset: {
                type: 'string',
                enum: ['hero', 'side', 'top', 'detail', 'low-angle'],
              },
              materialPreset: {
                type: 'string',
                enum: ['glass', 'titanium', 'ceramic', 'chrome', 'neon'],
              },
              doorsOpen: { type: 'boolean' },
              hoodOpen: { type: 'boolean' },
              headlightsOn: { type: 'boolean' },
              explodedAmount: { type: 'number' },
              paintColor: { type: 'string' },
            },
            required: ['summary'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Leere Antwort vom KI-Assistenten erhalten.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      const { summary, ...patch } = parsed;
      res.json({ summary: summary || 'Design- und 3D-Anpassungen angewendet.', patch });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unbekannter Fehler im KI-Assistenten.';
      res.status(500).json({ error: `KI-Assistent fehlgeschlagen: ${message}` });
    }
  });

  app.post('/api/compose-freeform', async (req, res) => {
    const { instruction, creativeDirection, activeStyles, nodes } = req.body ?? {};
    const promptText = typeof instruction === 'string' ? instruction.trim() : '';
    if (!promptText) {
      res.status(400).json({ error: 'Bitte gib eine Design-Anweisung ein.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY ist nicht konfiguriert. Hinterlege den Schlüssel in den App-Secrets oder nutze die 15 Stil-Systeme, Color Studio und Typography Studio direkt im Editor.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        store: false,
        system_instruction:
          'Du bist der KI Layout Composer von SYNC Studio. ' +
          'Du komponierst individuelle, nicht-generische Freiform-Webseiten (kein Standard-SaaS-Template, sofern nicht explizit verlangt). ' +
          'Gib eine knappe deutsche Zusammenfassung (summary) sowie eine Liste validierter Graph-Operationen zurück: ' +
          'apply_style_fusion (15 Stil-IDs), set_global_effects, reorder_z, update_node (text, zIndex) oder optimize_responsive.',
        input:
          `Creative Direction: ${JSON.stringify(creativeDirection ?? {})}\n` +
          `Aktive Stile: ${JSON.stringify(activeStyles ?? [])}\n` +
          `Vorhandene Ebenen: ${JSON.stringify(nodes ?? [])}\n\n` +
          `Anweisung:\n${promptText}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              styles: {
                type: 'array',
                items: {
                  type: 'string',
                  enum: [
                    'editorial',
                    'cinematic',
                    'avantgarde',
                    'brutalism',
                    'organic',
                    'luxury',
                    'minimalism',
                    'maximalism',
                    'retro',
                    'futurism',
                    'industrial',
                    'liquid-design',
                    'swiss-typography',
                    'immersive-3d',
                    'experimental-web-art',
                  ],
                },
              },
              grainOpacity: { type: 'number' },
              filmLook: { type: 'boolean' },
              cursorEffect: {
                type: 'string',
                enum: ['none', 'spotlight', 'magnetic-ring', 'chromatic-halo'],
              },
              particles: {
                type: 'string',
                enum: ['none', 'dust', 'sparks', 'bokeh'],
              },
              nodeUpdates: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    nodeId: { type: 'string' },
                    text: { type: 'string' },
                    zIndex: { type: 'integer' },
                  },
                  required: ['nodeId'],
                },
              },
              optimizeResponsive: { type: 'boolean' },
            },
            required: ['summary'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Leere Antwort vom KI Layout Composer erhalten.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      const operations: unknown[] = [];

      if (Array.isArray(parsed.styles) && parsed.styles.length > 0) {
        operations.push({ op: 'apply_style_fusion', styles: parsed.styles });
      }
      const effectPatch: Record<string, unknown> = {};
      if (typeof parsed.grainOpacity === 'number') effectPatch.grainOpacity = parsed.grainOpacity;
      if (typeof parsed.filmLook === 'boolean') effectPatch.filmLook = parsed.filmLook;
      if (typeof parsed.cursorEffect === 'string') effectPatch.cursorEffect = parsed.cursorEffect;
      if (typeof parsed.particles === 'string') effectPatch.particles = parsed.particles;
      if (Object.keys(effectPatch).length > 0) {
        operations.push({ op: 'set_global_effects', patch: effectPatch });
      }
      if (Array.isArray(parsed.nodeUpdates)) {
        for (const u of parsed.nodeUpdates) {
          if (!u || typeof u.nodeId !== 'string') continue;
          const patch: Record<string, unknown> = {};
          if (typeof u.text === 'string') patch.text = u.text;
          if (typeof u.zIndex === 'number') patch.zIndex = u.zIndex;
          if (Object.keys(patch).length > 0) {
            operations.push({ op: 'update_node', nodeId: u.nodeId, patch });
          }
        }
      }
      if (parsed.optimizeResponsive) {
        operations.push({ op: 'optimize_responsive' });
      }

      res.json({
        summary: parsed.summary || 'Freiform-Komposition angewendet.',
        operations,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unbekannter Fehler im KI Layout Composer.';
      res.status(500).json({ error: `KI Layout Composer fehlgeschlagen: ${message}` });
    }
  });

  /**
   * AI Art Director: Analyzes client briefing and synthesizes 3 genuinely distinct
   * agency-grade website design concepts (palette, typography, layout archetype,
   * 3D camera/paint/lighting staging, and clutter-reduction decisions).
   */
  app.post('/api/art-director/concepts', async (req, res) => {
    const { brief, industry, toneNuance, currentBrand, currentModelType, model } = req.body ?? {};
    const briefText = typeof brief === 'string' ? brief.trim() : '';
    if (briefText.length < 8) {
      res.status(400).json({
        error: 'Bitte beschreibe Marke, Produkt oder Zielrichtung in mindestens einem Satz.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY ist auf dem Server nicht konfiguriert. Ohne konfigurierten KI-Provider werden keine Konzepte simuliert.',
      });
      return;
    }

    const selectedModel = resolveGeminiModel(model);
    const startedAt = Date.now();

    try {
      const { outputText, modelUsed } = await createGeminiInteractionWithFallback(
        ai,
        selectedModel,
        {
          store: false,
        system_instruction:
          'Du bist der Executive AI Art Director einer europäischen Top-Designagentur in SYNC Studio. ' +
          'Du beurteilst selbstständig visuelle Hierarchie, Proportionen, Produktinszenierung, Typografie, Farbdramaturgie, Kontrast, Weißraum und Markenidentität. ' +
          'Erzeuge aus dem Kundenbriefing eine fundierte Brief-Analyse, eine Creative Direction und EXAKT 3 grundlegend verschiedene, nicht-generische Website-Konzepte auf Deutsch. ' +
          'Vermeide generische SaaS-Bento-Optik, es sei denn der Kunde verlangt ausdrücklich SaaS. ' +
          'Stelle sicher, dass jedes der 3 Konzepte eine eigene Farbwelt (HEX mit WCAG-Kontrast), eigene Schriftkombination aus der Liste ' +
          '[Bodoni Moda, Cormorant Garamond, Fraunces, Playfair Display, Syne, Bricolage Grotesque, Antonio, Archivo Black, Outfit, Plus Jakarta Sans, DM Sans, JetBrains Mono, Space Mono], ' +
          'eigenes Layout-Archetyp-Prinzip und großformatige 3D-Inszenierung (cameraZoom zwischen 1.2 und 1.42) besitzt. ' +
          'Nutze präzise, werbewirksame deutsche Headlines ohne Floskeln.',
        input:
          `Kundenbriefing:\n${briefText}\n\n` +
          `Branche: ${typeof industry === 'string' ? industry : 'Individuell'}\n` +
          `Gewünschte Stil-Nuance: ${typeof toneNuance === 'string' ? toneNuance : 'exklusiv'}\n` +
          `Aktuelle Marke: ${typeof currentBrand === 'string' ? currentBrand : 'Kundenprojekt'}\n` +
          `Aktives 3D-Hauptmodell: ${typeof currentModelType === 'string' ? currentModelType : 'ferrari-458'}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              briefAnalysis: { type: 'string' },
              creativeDirection: {
                type: 'object',
                properties: {
                  brandIdentity: { type: 'string' },
                  visualReferences: { type: 'string' },
                  materials: { type: 'string' },
                  colorHarmony: { type: 'string' },
                  typographyDirection: { type: 'string' },
                  dramaturgy: { type: 'string' },
                },
                required: ['brandIdentity', 'colorHarmony', 'typographyDirection', 'dramaturgy'],
              },
              concepts: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    title: { type: 'string' },
                    tagline: { type: 'string' },
                    rationale: { type: 'string' },
                    toneNuance: {
                      type: 'string',
                      enum: [
                        'sportlich',
                        'exklusiv',
                        'elegant',
                        'experimentell',
                        'klassisch',
                        'modern',
                        'minimalistisch',
                        'ausdrucksstark',
                      ],
                    },
                    layoutArchetype: {
                      type: 'string',
                      enum: [
                        'monolith-hero',
                        'editorial-asymmetric',
                        'brutalist-grid',
                        'atelier-warm',
                        'liquid-avantgarde',
                        'aerospace-depth',
                      ],
                    },
                    activeStyles: {
                      type: 'array',
                      items: {
                        type: 'string',
                        enum: [
                          'editorial',
                          'cinematic',
                          'avantgarde',
                          'brutalism',
                          'organic',
                          'luxury',
                          'minimalism',
                          'maximalism',
                          'retro',
                          'futurism',
                          'industrial',
                          'liquid-design',
                          'swiss-typography',
                          'immersive-3d',
                          'experimental-web-art',
                        ],
                      },
                    },
                    palette: {
                      type: 'object',
                      properties: {
                        background: { type: 'string' },
                        backgroundSecondary: { type: 'string' },
                        surface: { type: 'string' },
                        text: { type: 'string' },
                        mutedText: { type: 'string' },
                        accent: { type: 'string' },
                      },
                      required: ['background', 'backgroundSecondary', 'surface', 'text', 'mutedText', 'accent'],
                    },
                    surfaceKind: {
                      type: 'string',
                      enum: ['solid', 'linear', 'radial', 'mesh', 'liquid', 'iridescent', 'shader-field'],
                    },
                    typography: {
                      type: 'object',
                      properties: {
                        displayFont: { type: 'string' },
                        bodyFont: { type: 'string' },
                        backdropText: { type: 'string' },
                        headline: { type: 'string' },
                        subheadline: { type: 'string' },
                        specsLine: { type: 'string' },
                        ctaLabel: { type: 'string' },
                        fillMode: { type: 'string', enum: ['solid', 'gradient', 'outline'] },
                        extrude3D: { type: 'boolean' },
                      },
                      required: ['displayFont', 'bodyFont', 'backdropText', 'headline', 'specsLine', 'ctaLabel', 'fillMode'],
                    },
                    staging3d: {
                      type: 'object',
                      properties: {
                        cameraPreset: { type: 'string', enum: ['hero', 'side', 'top', 'detail', 'low-angle'] },
                        cameraZoom: { type: 'number' },
                        envPreset: { type: 'string', enum: ['studio', 'city', 'sunset', 'night'] },
                        paintColor: { type: 'string' },
                        paintFinish: { type: 'string', enum: ['metallic', 'matte', 'chrome'] },
                        heroPlacement: { type: 'string', enum: ['center-dominant', 'right-stage', 'lower-plinth'] },
                      },
                      required: ['cameraPreset', 'cameraZoom', 'envPreset', 'paintColor', 'paintFinish', 'heroPlacement'],
                    },
                    effects: {
                      type: 'object',
                      properties: {
                        grainOpacity: { type: 'number' },
                        vignette: { type: 'number' },
                        filmLook: { type: 'boolean' },
                        cursorEffect: { type: 'string', enum: ['none', 'spotlight', 'magnetic-ring', 'chromatic-halo'] },
                        particles: { type: 'string', enum: ['none', 'dust', 'sparks', 'bokeh'] },
                      },
                      required: ['grainOpacity', 'vignette', 'filmLook', 'cursorEffect', 'particles'],
                    },
                    reduceClutter: { type: 'boolean' },
                  },
                  required: [
                    'id',
                    'title',
                    'tagline',
                    'rationale',
                    'toneNuance',
                    'layoutArchetype',
                    'activeStyles',
                    'palette',
                    'surfaceKind',
                    'typography',
                    'staging3d',
                    'effects',
                  ],
                },
              },
            },
            required: ['briefAnalysis', 'creativeDirection', 'concepts'],
          },
        },
      });

      const rawText = outputText;
      const latencyMs = Date.now() - startedAt;
      if (!rawText) {
        res.status(502).json({ error: 'Leere Antwort vom AI Art Director erhalten.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      recordServerAiCall(modelUsed, latencyMs, rawText.length + briefText.length);
      res.json({
        briefAnalysis: parsed.briefAnalysis,
        creativeDirection: parsed.creativeDirection,
        concepts: Array.isArray(parsed.concepts) ? parsed.concepts.slice(0, 3) : [],
        modelUsed,
        latencyMs,
        usage: serverAiMetrics,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unbekannter Fehler im AI Art Director.';
      res.status(500).json({ error: `AI Art Director fehlgeschlagen: ${message}` });
    }
  });

  /**
   * Multimodal Visual AI Quality Control:
   * Inspects the rendered website canvas (optional PNG/JPEG screenshot) + graph telemetry
   * with Gemini vision to diagnose hierarchy, 3D sizing, typography, whitespace, and contrast
   * and returns actionable refinement patches.
   */
  app.post('/api/art-director/critique', async (req, res) => {
    const { graphSummary, imageBase64, imageMimeType, model } = req.body ?? {};
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY ist auf dem Server nicht konfiguriert. Multimodale KI-Qualitätskontrolle erfordert einen aktiven Gemini-Provider.',
      });
      return;
    }

    const selectedModel = resolveGeminiModel(model);
    const startedAt = Date.now();

    try {
      const textPrompt =
        `Analysiere diese gerenderte Kundenwebsite wie ein strenger Executive Art Director einer Premium-Designagentur.\n` +
        `Prüfe: 1) Visuelle Hierarchie, 2) 3D-Hauptprodukt-Größe & Framing, 3) Typografie-Spannung & Lesbarkeit, ` +
        `4) Farbdramaturgie & Kontrast, 5) Komposition & Ausrichtung, 6) Ungenutzter Weißraum / Lücken.\n` +
        `Graph-Struktur:\n${JSON.stringify(graphSummary ?? {})}`;

      const hasValidImage =
        typeof imageBase64 === 'string' &&
        imageBase64.length > 200 &&
        (imageMimeType === 'image/png' || imageMimeType === 'image/jpeg');

      const inputPayload = hasValidImage
        ? [
            {
              type: 'image' as const,
              mime_type: imageMimeType as 'image/png' | 'image/jpeg',
              data: imageBase64,
            },
            {
              type: 'text' as const,
              text: textPrompt,
            },
          ]
        : textPrompt;

      const { outputText, modelUsed } = await createGeminiInteractionWithFallback(
        ai,
        selectedModel,
        {
          store: false,
        system_instruction:
          'Du bist ein kritischer, präziser Creative Director für digitale Luxus- und Produktkampagnen. ' +
          'Bewerte ehrlich auf Deutsch (0–100 Punkte pro Dimension), benenne echte gestalterische Schwächen ' +
          'und schlage konkrete numerische Verbesserungen im Feld suggestedPatch vor.',
        input: inputPayload,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              overallScore: { type: 'integer' },
              dimensions: {
                type: 'object',
                properties: {
                  hierarchy: { type: 'integer' },
                  staging3d: { type: 'integer' },
                  typography: { type: 'integer' },
                  colorContrast: { type: 'integer' },
                  composition: { type: 'integer' },
                  whitespace: { type: 'integer' },
                },
                required: ['hierarchy', 'staging3d', 'typography', 'colorContrast', 'composition', 'whitespace'],
              },
              summary: { type: 'string' },
              weaknesses: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    dimension: {
                      type: 'string',
                      enum: [
                        'Hierarchie',
                        '3D-Inszenierung',
                        'Typografie',
                        'Farbdramaturgie',
                        'Komposition',
                        'Weißraum',
                        'Responsive',
                      ],
                    },
                    severity: { type: 'string', enum: ['hoch', 'mittel', 'niedrig'] },
                    finding: { type: 'string' },
                    recommendation: { type: 'string' },
                  },
                  required: ['dimension', 'severity', 'finding', 'recommendation'],
                },
              },
              suggestedPatch: {
                type: 'object',
                properties: {
                  cameraZoom: { type: 'number' },
                  cameraPreset: { type: 'string', enum: ['hero', 'side', 'top', 'detail', 'low-angle'] },
                  headlineFontSize: { type: 'integer' },
                  backdropFontSize: { type: 'integer' },
                  reduceVerticalGap: { type: 'boolean' },
                  boostContrast: { type: 'boolean' },
                  simplifyDecorativeNodes: { type: 'boolean' },
                },
              },
            },
            required: ['overallScore', 'dimensions', 'summary', 'weaknesses', 'suggestedPatch'],
          },
        },
      });

      const rawText = outputText;
      const latencyMs = Date.now() - startedAt;
      if (!rawText) {
        res.status(502).json({ error: 'Leere Antwort von der visuellen KI-Prüfung erhalten.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      recordServerAiCall(modelUsed, latencyMs, rawText.length + textPrompt.length);
      res.json({
        ...parsed,
        appliedSource: 'gemini-multimodal',
        usedVisionImage: hasValidImage,
        modelUsed,
        latencyMs,
        usage: serverAiMetrics,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unbekannter Fehler in der visuellen Qualitätskontrolle.';
      res.status(500).json({ error: `Visuelle KI-Prüfung fehlgeschlagen: ${message}` });
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SYNC Studio server listening on http://localhost:${PORT}`);
  });
}

startServer();
