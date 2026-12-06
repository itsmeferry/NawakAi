import 'dotenv/config';
import dns from 'node:dns/promises';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  ThinkingLevel,
  Type,
} from '@google/genai';
import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_TEXT = 'gemini-4-hydrogen';
const MODEL_LIVE = 'gemini-4-live';

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getLiveGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

type CircuitState = 'CLOSED' | 'HALF_OPEN' | 'OPEN';

interface TelemetryEvent {
  id: string;
  endpoint: string;
  model: string;
  latencyMs: number;
  ok: boolean;
  timestamp: string;
}

const omniTelemetry = {
  totalRequests: 0,
  successCount: 0,
  errorCount: 0,
  consecutiveErrors: 0,
  circuitState: 'CLOSED' as CircuitState,
  activeRouteIndex: 0,
  routeSlots: ['Primary · Gemini Hydrogen', 'Fast Lane · Thinking LOW', 'Deep Lane · Thinking HIGH'],
  latencies: [] as number[],
  recentEvents: [] as TelemetryEvent[],
};

function recordTelemetry(endpoint: string, model: string, latencyMs: number, ok: boolean) {
  omniTelemetry.totalRequests += 1;
  if (ok) {
    omniTelemetry.successCount += 1;
    omniTelemetry.consecutiveErrors = 0;
    omniTelemetry.circuitState = 'CLOSED';
  } else {
    omniTelemetry.errorCount += 1;
    omniTelemetry.consecutiveErrors += 1;
    omniTelemetry.circuitState = omniTelemetry.consecutiveErrors >= 3 ? 'OPEN' : 'HALF_OPEN';
  }
  omniTelemetry.latencies.push(latencyMs);
  if (omniTelemetry.latencies.length > 30) {
    omniTelemetry.latencies.shift();
  }
  omniTelemetry.recentEvents.unshift({
    id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    endpoint,
    model,
    latencyMs,
    ok,
    timestamp: new Date().toISOString(),
  });
  if (omniTelemetry.recentEvents.length > 12) {
    omniTelemetry.recentEvents.pop();
  }
}

function buildSystemInstruction(params: {
  personality?: string;
  language?: string;
  workspaceProject?: string;
  activeSkills?: string[];
  attachmentLabel?: string;
  voiceMode?: boolean;
}) {
  const personalityMap: Record<string, string> = {
    humble: 'Humble & Ramah: hangat, sopan, membumi, suportif, dan langsung membantu dengan struktur rapi.',
    ceria: 'Ceria & Funny: enerjik, santai, akrab layaknya teman dekat (Nawak), sesekali selipkan humor ringan tanpa mengurangi ketepatan teknis.',
    studio: 'Mode Serius Studio: padat, presisi, teknis, fokus pada arsitektur sistem, trade-off, dan eksekusi terukur.',
  };

  const languageMap: Record<string, string> = {
    id: 'Gunakan Bahasa Indonesia yang natural, bersih, dan enak dibaca.',
    en: 'Respond in clear, natural English.',
    jv: 'Gunakan Bahasa Jawa ngoko/krama santai yang hangat dan mudah dipahami (bisa campur istilah teknis secukupnya).',
  };

  const persona = personalityMap[params.personality ?? 'humble'] ?? personalityMap.humble;
  const lang = languageMap[params.language ?? 'id'] ?? languageMap.id;

  const sections = [
    'Kamu adalah NawakAi ("Satu Nawak, Sejuta Akal"), asisten AI personal yang cerdas, ringkas, dan dapat diandalkan.',
    `Kepribadian aktif: ${persona}`,
    `Preferensi bahasa: ${lang}`,
  ];

  if (params.workspaceProject) {
    sections.push(`Konteks Workspace aktif: ${params.workspaceProject}`);
  }
  if (Array.isArray(params.activeSkills) && params.activeSkills.length > 0) {
    sections.push(`Skills aktif yang wajib diikuti:\n- ${params.activeSkills.join('\n- ')}`);
  }
  if (params.attachmentLabel) {
    sections.push(`Lampiran konteks yang disertakan pengguna: ${params.attachmentLabel}`);
  }
  if (params.voiceMode) {
    sections.push('Ini adalah mode percakapan suara langsung (NawakLive). Jawab dengan kalimat lisan yang ringkas, jelas, dan alami tanpa markdown berat.');
  }

  return sections.join('\n\n');
}

function isPrivateIpAddress(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (normalized.startsWith('fe80:')) return true;
    if (normalized.startsWith('::ffff:')) {
      return isPrivateIpAddress(normalized.replace('::ffff:', ''));
    }
    return false;
  }
  return true;
}

async function validatePublicHttpsUrl(rawUrl: string): Promise<{ valid: boolean; parsed?: URL; reason?: string }> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, reason: 'Format URL tidak valid.' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Hanya URL HTTPS publik yang diizinkan untuk probe gateway.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    return { valid: false, reason: 'Host lokal atau internal tidak diizinkan.' };
  }

  if (net.isIP(host)) {
    if (isPrivateIpAddress(host)) {
      return { valid: false, reason: 'Alamat IP privat atau loopback diblokir.' };
    }
    return { valid: true, parsed };
  }

  try {
    const lookup = await dns.lookup(host, { all: true });
    if (lookup.length === 0 || lookup.some((entry) => isPrivateIpAddress(entry.address))) {
      return { valid: false, reason: 'Domain mengarah ke alamat jaringan privat.' };
    }
  } catch {
    return { valid: false, reason: 'Hostname tidak dapat diresolusi.' };
  }

  return { valid: true, parsed };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const avgLatencyMs =
      omniTelemetry.latencies.length > 0
        ? Math.round(omniTelemetry.latencies.reduce((a, b) => a + b, 0) / omniTelemetry.latencies.length)
        : 0;
    res.json({
      ok: true,
      service: 'NawakAi',
      version: '0.2.2',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      circuitState: omniTelemetry.circuitState,
      avgLatencyMs,
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/chat/stream', async (req: Request, res: Response) => {
    const {
      prompt,
      personality = 'humble',
      language = 'id',
      workspaceProject = '',
      history = [],
      activeSkills = [],
      attachmentLabel = '',
      useGrounding = false,
    } = req.body ?? {};

    if (typeof prompt !== 'string' || !prompt.trim()) {
      res.status(400).json({ ok: false, error: 'Prompt tidak boleh kosong.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY belum dikonfigurasi di server. Atur di panel Settings > Secrets.',
      });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    let clientAborted = false;
    req.on('close', () => {
      clientAborted = true;
    });

    const start = Date.now();
    const systemInstruction = buildSystemInstruction({
      personality,
      language,
      workspaceProject,
      activeSkills: Array.isArray(activeSkills) ? activeSkills.slice(0, 12) : [],
      attachmentLabel: typeof attachmentLabel === 'string' ? attachmentLabel : '',
    });

    const formattedContents = [
      ...(Array.isArray(history)
        ? history
            .slice(-10)
            .filter((item) => item && typeof item.text === 'string' && item.text.trim())
            .map((item) => ({
              role: item.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: item.text }],
            }))
        : []),
      { role: 'user', parts: [{ text: prompt.trim() }] },
    ];

    try {
      const stream = await ai.models.generateContentStream({
        model: MODEL_TEXT,
        contents: formattedContents,
        config: {
          systemInstruction,
          ...(useGrounding ? { tools: [{ googleSearch: {} }] } : {}),
        },
      });

      const groundingSources: Array<{ title: string; uri: string }> = [];
      const seenUris = new Set<string>();

      for await (const chunk of stream) {
        if (clientAborted || res.writableEnded) break;
        const text = chunk.text ?? '';
        if (text) {
          res.write(`data: ${JSON.stringify({ type: 'delta', text })}\n\n`);
        }
        const chunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (Array.isArray(chunks)) {
          for (const g of chunks) {
            const uri = g.web?.uri;
            if (uri && !seenUris.has(uri)) {
              seenUris.add(uri);
              groundingSources.push({
                title: g.web?.title || uri,
                uri,
              });
            }
          }
        }
      }

      const latencyMs = Math.max(1, Date.now() - start);
      recordTelemetry('/api/chat/stream', MODEL_TEXT, latencyMs, true);
      if (!clientAborted && !res.writableEnded) {
        res.write(
          `data: ${JSON.stringify({
            type: 'done',
            model: MODEL_TEXT,
            latencyMs,
            groundingSources,
          })}\n\n`
        );
        res.end();
      }
    } catch (err) {
      const latencyMs = Math.max(1, Date.now() - start);
      recordTelemetry('/api/chat/stream', MODEL_TEXT, latencyMs, false);
      const message = err instanceof Error ? err.message : 'Gagal memproses respons Gemini.';
      if (!clientAborted && !res.writableEnded) {
        res.write(`data: ${JSON.stringify({ type: 'error', error: message })}\n\n`);
        res.end();
      }
    }
  });

  app.post('/api/studio/run', async (req: Request, res: Response) => {
    const {
      prompt,
      systemInstruction = '',
      useJsonSchema = false,
      useGrounding = false,
      language = 'id',
    } = req.body ?? {};

    if (typeof prompt !== 'string' || !prompt.trim()) {
      res.status(400).json({ ok: false, error: 'Prompt NawakStudio tidak boleh kosong.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY belum dikonfigurasi di server. Atur di panel Settings > Secrets.',
      });
      return;
    }

    const langHint =
      language === 'en'
        ? 'Respond in English.'
        : language === 'jv'
          ? 'Respond in polite, clear Javanese.'
          : 'Jawab dalam Bahasa Indonesia yang terstruktur.';

    const agentsSpec = [
      {
        id: 'agent-analyst',
        label: 'Nawak Deep Analyst',
        rolePrompt:
          'Fokus pada analisis mendalam, arsitektur, risiko, serta validasi teknis yang terukur.',
        thinkingLevel: ThinkingLevel.HIGH,
      },
      {
        id: 'agent-executor',
        label: 'Nawak Fast Executor',
        rolePrompt:
          'Fokus pada langkah eksekusi paling praktis, checklist prioritas, dan hasil cepat.',
        thinkingLevel: ThinkingLevel.LOW,
      },
      {
        id: 'agent-strategist',
        label: 'Nawak Creative Strategist',
        rolePrompt:
          'Fokus pada sudut pandang kreatif, diferensiasi pengalaman pengguna, dan komunikasi yang memikat.',
        thinkingLevel: ThinkingLevel.MEDIUM,
      },
    ];

    const startAll = Date.now();
    try {
      const results = await Promise.all(
        agentsSpec.map(async (spec) => {
          const agentStart = Date.now();
          const fullSystem = [
            `Peran agen: ${spec.label}. ${spec.rolePrompt}`,
            langHint,
            typeof systemInstruction === 'string' && systemInstruction.trim()
              ? `Instruksi tambahan pengguna: ${systemInstruction.trim()}`
              : '',
          ]
            .filter(Boolean)
            .join('\n\n');

          const config: Record<string, unknown> = {
            systemInstruction: fullSystem,
            thinkingConfig: { thinkingLevel: spec.thinkingLevel },
          };

          if (useJsonSchema) {
            config.responseMimeType = 'application/json';
            config.responseSchema = {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING, description: 'Ringkasan utama jawaban agen' },
                keyPoints: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Daftar poin utama yang dapat dieksekusi',
                },
                confidenceNote: { type: Type.STRING, description: 'Catatan risiko atau asumsi' },
              },
              required: ['summary', 'keyPoints'],
            };
          } else if (useGrounding) {
            config.tools = [{ googleSearch: {} }];
          }

          const response = await ai.models.generateContent({
            model: MODEL_TEXT,
            contents: prompt.trim(),
            config,
          });

          const latencyMs = Math.max(1, Date.now() - agentStart);
          const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
          const sources = groundingChunks
            .map((g) => (g.web?.uri ? { title: g.web.title || g.web.uri, uri: g.web.uri } : null))
            .filter(Boolean);

          return {
            id: spec.id,
            label: spec.label,
            model: `${MODEL_TEXT} (${spec.thinkingLevel})`,
            latencyMs,
            text: response.text ?? '',
            sources,
          };
        })
      );

      recordTelemetry('/api/studio/run', MODEL_TEXT, Math.max(1, Date.now() - startAll), true);
      res.json({ ok: true, agents: results });
    } catch (err) {
      recordTelemetry('/api/studio/run', MODEL_TEXT, Math.max(1, Date.now() - startAll), false);
      const message = err instanceof Error ? err.message : 'Eksekusi paralel NawakStudio gagal.';
      res.status(500).json({ ok: false, error: message });
    }
  });

  app.post('/api/live/turn', async (req: Request, res: Response) => {
    const { transcript, personality = 'humble', language = 'id', workspaceProject = '' } = req.body ?? {};
    if (typeof transcript !== 'string' || !transcript.trim()) {
      res.status(400).json({ ok: false, error: 'Transkrip suara kosong.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY belum dikonfigurasi di server.',
      });
      return;
    }

    const start = Date.now();
    try {
      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: transcript.trim(),
        config: {
          systemInstruction: buildSystemInstruction({
            personality,
            language,
            workspaceProject,
            voiceMode: true,
          }),
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      const latencyMs = Math.max(1, Date.now() - start);
      recordTelemetry('/api/live/turn', MODEL_TEXT, latencyMs, true);
      res.json({
        ok: true,
        reply: response.text ?? '',
        model: MODEL_TEXT,
        latencyMs,
      });
    } catch (err) {
      const latencyMs = Math.max(1, Date.now() - start);
      recordTelemetry('/api/live/turn', MODEL_TEXT, latencyMs, false);
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal memproses NawakLive.',
      });
    }
  });

  app.get('/api/omnibrain/status', (_req: Request, res: Response) => {
    const avgLatencyMs =
      omniTelemetry.latencies.length > 0
        ? Math.round(omniTelemetry.latencies.reduce((a, b) => a + b, 0) / omniTelemetry.latencies.length)
        : 142;
    const successRate =
      omniTelemetry.totalRequests > 0
        ? Number(((omniTelemetry.successCount / omniTelemetry.totalRequests) * 100).toFixed(1))
        : 100;

    const healthScore = omniTelemetry.circuitState === 'CLOSED' ? 0.98 : omniTelemetry.circuitState === 'HALF_OPEN' ? 0.65 : 0.25;
    const latencyNorm = Math.max(0.4, Math.min(1, 1 - avgLatencyMs / 4000));
    const comboScore = Number(
      (0.25 * healthScore + 0.2 * 0.95 + 0.2 * 0.9 + 0.15 * latencyNorm + 0.1 * 0.96 + 0.1 * (successRate / 100)).toFixed(3)
    );

    res.json({
      ok: true,
      gateway: 'agent-itsmefsw / OmniBrain Bridge',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      circuitState: omniTelemetry.circuitState,
      activeRoute: omniTelemetry.routeSlots[omniTelemetry.activeRouteIndex],
      totalRequests: omniTelemetry.totalRequests,
      successCount: omniTelemetry.successCount,
      errorCount: omniTelemetry.errorCount,
      successRate,
      avgLatencyMs,
      comboScore,
      mcpToolsCount: 25,
      recentEvents: omniTelemetry.recentEvents,
    });
  });

  app.post('/api/omnibrain/reset-circuit', (_req: Request, res: Response) => {
    omniTelemetry.consecutiveErrors = 0;
    omniTelemetry.circuitState = 'CLOSED';
    omniTelemetry.activeRouteIndex =
      (omniTelemetry.activeRouteIndex + 1) % omniTelemetry.routeSlots.length;
    res.json({
      ok: true,
      circuitState: omniTelemetry.circuitState,
      activeRoute: omniTelemetry.routeSlots[omniTelemetry.activeRouteIndex],
    });
  });

  app.post('/api/omnibrain/probe', async (req: Request, res: Response) => {
    const { url } = req.body ?? {};
    if (typeof url !== 'string' || !url.trim()) {
      res.status(400).json({ ok: false, error: 'URL gateway wajib diisi.' });
      return;
    }

    const validation = await validatePublicHttpsUrl(url);
    if (!validation.valid || !validation.parsed) {
      res.status(400).json({ ok: false, error: validation.reason ?? 'URL tidak valid.' });
      return;
    }

    const targetUrl = new URL('/api/health', validation.parsed.origin);
    const start = Date.now();
    try {
      const upstream = await fetch(targetUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(5000),
      });
      await upstream.body?.cancel().catch(() => undefined);
      const latencyMs = Math.max(1, Date.now() - start);
      res.json({
        ok: upstream.ok,
        status: upstream.status,
        latencyMs,
        message: upstream.ok
          ? `Terhubung ke ${targetUrl.hostname} (HTTP ${upstream.status}) · ${latencyMs}ms`
          : `Gateway merespons HTTP ${upstream.status} · ${latencyMs}ms`,
      });
    } catch (err) {
      const latencyMs = Math.max(1, Date.now() - start);
      res.status(502).json({
        ok: false,
        latencyMs,
        error: err instanceof Error ? err.message : 'Gagal menjangkau gateway eksternal.',
      });
    }
  });

  const server = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server },
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server },
      },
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

  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const pathname = (request.url || '').split('?')[0];
    if (pathname === '/api/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', async (clientWs) => {
    const safeSend = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === clientWs.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const liveAi = getLiveGeminiClient();
    if (!liveAi) {
      safeSend({
        type: 'error',
        error: 'GEMINI_API_KEY belum dikonfigurasi di server.',
      });
      clientWs.close();
      return;
    }

    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    try {
      session = await liveAi.live.connect({
        model: MODEL_LIVE,
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
          systemInstruction:
            'Kamu adalah NawakLive, mode suara NawakAi. Jawab ramah, ringkas, dan natural dalam Bahasa Indonesia.',
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              safeSend({ type: 'inputTranscript', text: content.inputTranscription.text });
            }
            if (content?.outputTranscription?.text) {
              safeSend({ type: 'outputTranscript', text: content.outputTranscription.text });
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                safeSend({ type: 'audio', audio: part.inlineData.data });
              }
            }
            if (content?.interrupted) {
              safeSend({ type: 'interrupted' });
            }
            if (content?.turnComplete) {
              safeSend({ type: 'turnComplete' });
            }
          },
          onerror: (err) => {
            safeSend({ type: 'error', error: err.message || 'Live API error' });
          },
        },
      });
      safeSend({ type: 'ready' });
    } catch (err) {
      safeSend({
        type: 'error',
        error: err instanceof Error ? err.message : 'Gagal membuka sesi Gemini Live.',
      });
      clientWs.close();
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session) return;
      try {
        const msg = JSON.parse(raw.toString());
        if (typeof msg.audio === 'string' && msg.audio) {
          session.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (typeof msg.text === 'string' && msg.text.trim()) {
          session.sendRealtimeInput({ text: msg.text.trim() });
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    clientWs.on('close', () => {
      try {
        session?.close();
      } catch {
        // Ignore cleanup errors
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`NawakAi server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NawakAi server:', err);
  process.exit(1);
});
