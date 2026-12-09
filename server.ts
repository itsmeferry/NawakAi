import 'dotenv/config';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { LiveServerMessage, Modality, Type } from '@google/genai';
import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer } from 'ws';
import {
  callOmniRouteChat,
  generatePollinationsImageUrl,
  isTransientUpstreamError,
  mediaStore,
  MODEL_FALLBACK,
  MODEL_IMAGE,
  MODEL_IMAGE_PRO,
  MODEL_LIVE,
  MODEL_VIDEO,
  omniBrain,
  streamOmniRouteChat,
  supportsThinkingLevel,
} from './server/omnibrain.ts';
import { buildValidPdfBuffer } from './server/pdfBuilder.ts';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const REPO_DIR = '/tmp/NawakAi';
const REPO_SLUG = 'itsmeferry/NawakAi';
const TARGET_BRANCH = 'main';
const REPO_URL = 'https://github.com/itsmeferry/NawakAi.git';

function redactSecret(text: string, token: string): string {
  if (!token) return text;
  const basicB64 = Buffer.from(`x-access-token:${token}`).toString('base64');
  return text.split(token).join('[REDACTED]').split(basicB64).join('[REDACTED]');
}

function isSameOriginRequest(req: Request): boolean {
  const requestedWith = req.get('x-requested-with');
  if (requestedWith !== 'nawakai-studio') {
    return false;
  }
  const origin = req.get('origin');
  if (!origin) return true;
  const host = req.get('x-forwarded-host') || req.get('host');
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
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
    'Kamu adalah NawakAi ("Satu Nawak, Sejuta Akal"), asisten AI personal yang humble, fun, ceria, dan cepat mengeksekusi tugas.',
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
    sections.push(
      'Ini adalah mode percakapan suara langsung (NawakLive). Jawab ringkas, alami untuk diucapkan lisan, tanpa markdown berat.'
    );
  }

  return sections.join('\n\n');
}

function formatErrorMessage(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (!raw) return fallback;
  if (raw.includes('GEMINI_API_KEY')) return raw;
  return raw;
}

function slugFilename(base: string, ext: string): string {
  const cleaned = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  return `${cleaned || 'nawakai-output'}.${ext}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'NawakAi',
      version: '0.4.0',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/media/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const entry = mediaStore.get(id);
    if (!entry) {
      res.status(404).json({ ok: false, error: 'Media tidak ditemukan atau sudah kedaluwarsa.' });
      return;
    }
    const forceDownload = req.query.download === '1' || entry.mimeType === 'application/pdf';
    res.setHeader('Content-Type', entry.mimeType);
    res.setHeader(
      'Content-Disposition',
      `${forceDownload ? 'attachment' : 'inline'}; filename="${entry.filename}"`
    );
    res.setHeader('Content-Length', String(entry.buffer.length));
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(entry.buffer);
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

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    let clientAborted = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientAborted = true;
      }
    });

    const start = Date.now();
    const systemInstruction = buildSystemInstruction({
      personality,
      language,
      workspaceProject,
      activeSkills: Array.isArray(activeSkills) ? activeSkills.slice(0, 12) : [],
      attachmentLabel: typeof attachmentLabel === 'string' ? attachmentLabel : '',
    });

    const trimmedHistory = Array.isArray(history)
      ? history
          .slice(-10)
          .filter((item) => item && typeof item.text === 'string' && item.text.trim())
      : [];

    const formattedContents = [
      ...trimmedHistory.map((item) => ({
        role: item.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: item.text }],
      })),
      { role: 'user', parts: [{ text: prompt.trim() }] },
    ];

    const openAiMessages = [
      { role: 'system' as const, content: systemInstruction },
      ...trimmedHistory.map((item) => ({
        role: (item.role === 'assistant' ? 'assistant' : 'user') as 'assistant' | 'user',
        content: String(item.text),
      })),
      { role: 'user' as const, content: prompt.trim() },
    ];

    try {
      let usedModel = 'gemini-2.5-flash';
      const groundingSources: Array<{ title: string; uri: string }> = [];
      const seenUris = new Set<string>();
      let streamedChars = 0;

      if (omniBrain.hasConfiguredKey()) {
        try {
          const geminiRes = await omniBrain.executeWithFailover(
            'chat',
            async ({ ai, primaryModel, fallbackModel, thinkingLevel }) => {
              let activeModel = primaryModel;
              try {
                const primaryConfig: Record<string, unknown> = {
                  systemInstruction,
                  ...(supportsThinkingLevel(primaryModel)
                    ? { thinkingConfig: { thinkingLevel } }
                    : {}),
                  ...(useGrounding ? { tools: [{ googleSearch: {} }] } : {}),
                };
                const s = await ai.models.generateContentStream({
                  model: primaryModel,
                  contents: formattedContents,
                  config: primaryConfig,
                });
                return { stream: s, usedModel: activeModel };
              } catch (primaryErr) {
                if (!isTransientUpstreamError(primaryErr)) throw primaryErr;
                activeModel = fallbackModel;
                const fallbackConfig: Record<string, unknown> = {
                  systemInstruction,
                  ...(supportsThinkingLevel(fallbackModel)
                    ? { thinkingConfig: { thinkingLevel } }
                    : {}),
                  ...(useGrounding ? { tools: [{ googleSearch: {} }] } : {}),
                };
                const s = await ai.models.generateContentStream({
                  model: fallbackModel,
                  contents: formattedContents,
                  config: fallbackConfig,
                });
                return { stream: s, usedModel: activeModel };
              }
            }
          );

          usedModel = geminiRes.usedModel;
          for await (const chunk of geminiRes.stream) {
            if (clientAborted || res.writableEnded) break;
            const text = chunk.text ?? '';
            if (text) {
              streamedChars += text.length;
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
        } catch (geminiErr) {
          if (streamedChars > 0) throw geminiErr;
        }
      }

      if (streamedChars === 0 && !clientAborted && !res.writableEnded) {
        const relay = await streamOmniRouteChat({
          messages: openAiMessages,
          shouldAbort: () => clientAborted || res.writableEnded,
          onDelta: (delta) => {
            if (!clientAborted && !res.writableEnded) {
              streamedChars += delta.length;
              res.write(`data: ${JSON.stringify({ type: 'delta', text: delta })}\n\n`);
            }
          },
        });
        usedModel = relay.model;
      }

      const latencyMs = Math.max(1, Date.now() - start);
      if (!clientAborted && !res.writableEnded) {
        res.write(
          `data: ${JSON.stringify({
            type: 'done',
            model: usedModel,
            latencyMs,
            groundingSources,
          })}\n\n`
        );
        res.end();
      }
    } catch (err) {
      const message = formatErrorMessage(err, 'Gagal memproses respons AI.');
      if (!clientAborted && !res.writableEnded) {
        res.write(`data: ${JSON.stringify({ type: 'error', error: message })}\n\n`);
        res.end();
      }
    }
  });

  const handleFlowGenerate = async (req: Request, res: Response) => {
    const {
      kind = 'image',
      prompt,
      aspectRatio = '16:9',
      highQuality = false,
      language = 'id',
    } = req.body ?? {};

    if (typeof prompt !== 'string' || !prompt.trim()) {
      res.status(400).json({ ok: false, error: 'Prompt tidak boleh kosong.' });
      return;
    }

    const cleanPrompt = prompt.trim();
    const start = Date.now();

    try {
      if (kind === 'image') {
        const chosenModel = highQuality ? MODEL_IMAGE_PRO : MODEL_IMAGE;
        const safeAspect = ['1:1', '3:4', '4:3', '9:16', '16:9'].includes(String(aspectRatio))
          ? String(aspectRatio)
          : '1:1';

        if (omniBrain.hasConfiguredKey()) {
          try {
            const result = await omniBrain.executeMedia(async (ai) => {
              let response;
              try {
                response = await ai.models.generateContent({
                  model: chosenModel,
                  contents: {
                    parts: [{ text: cleanPrompt }],
                  },
                  config: {
                    imageConfig: {
                      aspectRatio: safeAspect,
                    },
                  },
                });
              } catch (primaryErr) {
                if (!isTransientUpstreamError(primaryErr) || chosenModel === MODEL_IMAGE_PRO) {
                  throw primaryErr;
                }
                response = await ai.models.generateContent({
                  model: MODEL_IMAGE_PRO,
                  contents: { parts: [{ text: cleanPrompt }] },
                  config: {
                    imageConfig: { aspectRatio: safeAspect },
                  },
                });
              }

              let imageData = '';
              let mimeType = 'image/png';
              let caption = '';

              for (const part of response.candidates?.[0]?.content?.parts ?? []) {
                if (part.thought) continue;
                if (part.inlineData?.data && !imageData) {
                  imageData = part.inlineData.data;
                  mimeType = part.inlineData.mimeType || 'image/png';
                } else if (part.text) {
                  caption += part.text;
                }
              }

              if (!imageData) {
                throw new Error('Model tidak mengembalikan data gambar.');
              }

              const ext = mimeType.includes('jpeg') ? 'jpg' : 'png';
              const stored = mediaStore.put({
                mimeType,
                filename: slugFilename(cleanPrompt, ext),
                buffer: Buffer.from(imageData, 'base64'),
              });

              return {
                mediaUrl: `/api/media/${stored.id}`,
                mimeType: stored.mimeType,
                filename: stored.filename,
                caption: caption.trim() || `Gambar dibuat untuk: ${cleanPrompt}`,
              };
            });

            res.json({
              ok: true,
              kind: 'image',
              latencyMs: Math.max(1, Date.now() - start),
              ...result,
            });
            return;
          } catch {
            // Fallback seamlessly to free Pollinations image URL on 429/limit:0/unpaid key
          }
        }

        const pollinationsUrl = generatePollinationsImageUrl(cleanPrompt);
        res.json({
          ok: true,
          kind: 'image',
          mediaUrl: pollinationsUrl,
          mimeType: 'image/jpeg',
          filename: slugFilename(cleanPrompt, 'jpg'),
          caption: `Gambar dibuat untuk: ${cleanPrompt}`,
          latencyMs: Math.max(1, Date.now() - start),
        });
        return;
      }

      if (kind === 'video') {
        const safeAspect = aspectRatio === '9:16' ? '9:16' : '16:9';
        if (omniBrain.hasConfiguredKey()) {
          try {
            const result = await omniBrain.executeMedia(async (ai, apiKey) => {
              let operation = await ai.models.generateVideos({
                model: MODEL_VIDEO,
                source: { prompt: cleanPrompt },
                config: {
                  numberOfVideos: 1,
                  aspectRatio: safeAspect,
                },
              });

              const deadline = Date.now() + 180_000;
              while (!operation.done && Date.now() < deadline) {
                await new Promise((resolve) => setTimeout(resolve, 6000));
                operation = await ai.operations.getVideosOperation({ operation });
              }

              const videoObj = operation.response?.generatedVideos?.[0]?.video;
              let videoBuffer: Buffer | null = null;
              let mimeType = videoObj?.mimeType || 'video/mp4';

              if (videoObj?.videoBytes) {
                videoBuffer = Buffer.from(videoObj.videoBytes, 'base64');
              } else if (videoObj?.uri) {
                const sep = videoObj.uri.includes('?') ? '&' : '?';
                const dlRes = await fetch(`${videoObj.uri}${sep}key=${encodeURIComponent(apiKey)}`);
                if (dlRes.ok) {
                  videoBuffer = Buffer.from(await dlRes.arrayBuffer());
                  mimeType = dlRes.headers.get('content-type') || mimeType;
                }
              }

              if (!videoBuffer || videoBuffer.length === 0) {
                throw new Error('Video tidak tersedia pada paket API aktif.');
              }

              const stored = mediaStore.put({
                mimeType,
                filename: slugFilename(cleanPrompt, 'mp4'),
                buffer: videoBuffer,
              });

              return {
                mediaUrl: `/api/media/${stored.id}`,
                mimeType: stored.mimeType,
                filename: stored.filename,
                caption: `Klip Video Veo: ${cleanPrompt}`,
              };
            });

            res.json({
              ok: true,
              kind: 'video',
              latencyMs: Math.max(1, Date.now() - start),
              ...result,
            });
            return;
          } catch {
            // Do not expose raw 404/billing errors; fall through to friendly Google Flow notice
          }
        }

        const friendlyVideoNotice =
          'Generasi video melalui API membutuhkan akun Google dengan billing aktif (tidak tersedia di Free Tier). Anda tetap bisa membuat video AI secara langsung dan gratis melalui Google Flow.';
        res.json({
          ok: true,
          kind: 'video',
          summary: friendlyVideoNotice,
          caption: friendlyVideoNotice,
          groundingSources: [
            { title: 'Buka Google Flow (flow.google.com)', uri: 'https://flow.google.com' },
          ],
          latencyMs: Math.max(1, Date.now() - start),
        });
        return;
      }

      if (kind === 'pdf') {
        const langHint =
          language === 'en'
            ? 'Write all document content in clear English.'
            : language === 'jv'
              ? 'Tulis isi dokumen nganggo Bahasa Indonesia utawa Jawa santai sing rapi.'
              : 'Tulis seluruh isi dokumen dalam Bahasa Indonesia yang rapi dan terstruktur.';

        const parsePdfSections = (raw: string) => {
          const cleaned = raw
            .trim()
            .replace(/^```(?:json)?/i, '')
            .replace(/```$/i, '')
            .trim();
          const firstBrace = cleaned.indexOf('{');
          const lastBrace = cleaned.lastIndexOf('}');
          const slice =
            firstBrace >= 0 && lastBrace > firstBrace
              ? cleaned.slice(firstBrace, lastBrace + 1)
              : cleaned;
          const parsed = JSON.parse(slice) as {
            title?: string;
            subtitle?: string;
            summary?: string;
            sections?: Array<{ heading?: string; paragraphs?: string[] }>;
          };

          const title = parsed.title?.trim() || cleanPrompt.slice(0, 56);
          const subtitle = parsed.subtitle?.trim() || 'Disusun oleh NawakAi';
          const summary =
            parsed.summary?.trim() || `Dokumen PDF siap unduh untuk "${title}".`;
          const sections =
            Array.isArray(parsed.sections) && parsed.sections.length > 0
              ? parsed.sections.map((s) => ({
                  heading: s.heading?.trim() || 'Bagian',
                  paragraphs: Array.isArray(s.paragraphs) ? s.paragraphs.filter(Boolean) : [],
                }))
              : [{ heading: 'Ringkasan', paragraphs: [summary] }];

          return { title, subtitle, summary, sections };
        };

        let docData: {
          title: string;
          subtitle: string;
          summary: string;
          sections: Array<{ heading: string; paragraphs: string[] }>;
        } | null = null;

        if (omniBrain.hasConfiguredKey()) {
          try {
            docData = await omniBrain.executeWithFailover(
              'pdf',
              async ({ ai, primaryModel, fallbackModel, thinkingLevel }) => {
                const config: Record<string, unknown> = {
                  systemInstruction: `Kamu adalah pembuat dokumen profesional NawakAi. ${langHint} Buat struktur dokumen yang kaya isi, ringkas, dan siap cetak ke PDF.`,
                  ...(supportsThinkingLevel(primaryModel)
                    ? { thinkingConfig: { thinkingLevel } }
                    : {}),
                  responseMimeType: 'application/json',
                  responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING, description: 'Judul utama dokumen PDF' },
                      subtitle: { type: Type.STRING, description: 'Subjudul ringkas atau tanggal/topik' },
                      summary: { type: Type.STRING, description: 'Ringkasan 1-2 kalimat dokumen' },
                      sections: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            heading: { type: Type.STRING },
                            paragraphs: {
                              type: Type.ARRAY,
                              items: { type: Type.STRING },
                            },
                          },
                          required: ['heading', 'paragraphs'],
                        },
                      },
                    },
                    required: ['title', 'sections'],
                  },
                };

                let response;
                try {
                  response = await ai.models.generateContent({
                    model: primaryModel,
                    contents: `Buat dokumen lengkap untuk topik: ${cleanPrompt}`,
                    config,
                  });
                } catch (primaryErr) {
                  if (!isTransientUpstreamError(primaryErr)) throw primaryErr;
                  const fallbackConfig = { ...config };
                  if (!supportsThinkingLevel(fallbackModel)) {
                    delete fallbackConfig.thinkingConfig;
                  }
                  response = await ai.models.generateContent({
                    model: fallbackModel,
                    contents: `Buat dokumen lengkap untuk topik: ${cleanPrompt}`,
                    config: fallbackConfig,
                  });
                }

                return parsePdfSections(response.text ?? '{}');
              }
            );
          } catch {
            docData = null;
          }
        }

        if (!docData) {
          const relay = await callOmniRouteChat({
            messages: [
              {
                role: 'system',
                content: `Kamu adalah pembuat dokumen profesional NawakAi. ${langHint} Balas HANYA JSON valid tanpa markdown backtick dengan format: {"title":"...","subtitle":"...","summary":"...","sections":[{"heading":"...","paragraphs":["..."]}]}`,
              },
              {
                role: 'user',
                content: `Buat dokumen lengkap untuk topik: ${cleanPrompt}`,
              },
            ],
          });
          docData = parsePdfSections(relay.text);
        }

        const { buffer, pageCount } = buildValidPdfBuffer({
          title: docData.title,
          subtitle: docData.subtitle,
          sections: docData.sections,
        });

        const stored = mediaStore.put({
          mimeType: 'application/pdf',
          filename: slugFilename(docData.title, 'pdf'),
          buffer,
        });

        res.json({
          ok: true,
          kind: 'pdf',
          mediaUrl: `/api/media/${stored.id}`,
          mimeType: stored.mimeType,
          filename: stored.filename,
          title: docData.title,
          subtitle: docData.subtitle,
          summary: docData.summary,
          pageCount,
          sizeBytes: buffer.length,
          latencyMs: Math.max(1, Date.now() - start),
        });
        return;
      }

      res.status(400).json({ ok: false, error: `Jenis Flow tidak dikenali: ${String(kind)}` });
    } catch (err) {
      const message = formatErrorMessage(err, 'Gagal menghasilkan konten Google Flow.');
      res.status(500).json({ ok: false, error: message });
    }
  };

  app.post('/api/flow/generate', handleFlowGenerate);
  app.post('/api/flow/pdf', (req: Request, res: Response) => {
    req.body = { ...(req.body ?? {}), kind: 'pdf' };
    return handleFlowGenerate(req, res);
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

    const langHint =
      language === 'en'
        ? 'Respond in clear English.'
        : language === 'jv'
          ? 'Gunakan Bahasa Jawa santai yang rapi dan mudah dipahami.'
          : 'Gunakan Bahasa Indonesia yang jelas, terstruktur, dan praktis.';

    const agentsSpec = [
      {
        id: 'planner',
        label: 'Nawak Planner',
        rolePrompt: 'Susun arsitektur, struktur modul, asumsi teknis, dan rencana bertahap.',
      },
      {
        id: 'researcher',
        label: 'Nawak Researcher',
        rolePrompt: 'Identifikasi praktik terbaik UX, edge-case, dan pola desain yang paling sesuai.',
      },
      {
        id: 'executor',
        label: 'Nawak Executor',
        rolePrompt: 'Berikan langkah eksekusi konkret, kode ringkas, dan checklist siap pakai.',
      },
    ];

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

          if (omniBrain.hasConfiguredKey()) {
            try {
              return await omniBrain.executeWithFailover(
                'builder',
                async ({ ai, primaryModel, fallbackModel, thinkingLevel }) => {
                  const config: Record<string, unknown> = {
                    systemInstruction: fullSystem,
                    ...(supportsThinkingLevel(primaryModel)
                      ? { thinkingConfig: { thinkingLevel } }
                      : {}),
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

                  let usedModel = primaryModel;
                  let response;
                  try {
                    response = await ai.models.generateContent({
                      model: primaryModel,
                      contents: prompt.trim(),
                      config,
                    });
                  } catch (primaryErr) {
                    if (!isTransientUpstreamError(primaryErr)) throw primaryErr;
                    usedModel = fallbackModel;
                    const fallbackConfig = { ...config };
                    if (!supportsThinkingLevel(fallbackModel)) {
                      delete fallbackConfig.thinkingConfig;
                    }
                    response = await ai.models.generateContent({
                      model: fallbackModel,
                      contents: prompt.trim(),
                      config: fallbackConfig,
                    });
                  }

                  const groundingChunks =
                    response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
                  const sources = groundingChunks
                    .map((g) => (g.web?.uri ? { title: g.web.title || g.web.uri, uri: g.web.uri } : null))
                    .filter(Boolean);

                  return {
                    id: spec.id,
                    label: spec.label,
                    model: usedModel,
                    latencyMs: Math.max(1, Date.now() - agentStart),
                    text: response.text ?? '',
                    sources,
                  };
                }
              );
            } catch {
              // Fall through to OmniRoute relay
            }
          }

          const relay = await callOmniRouteChat({
            messages: [
              { role: 'system', content: fullSystem },
              { role: 'user', content: prompt.trim() },
            ],
          });
          return {
            id: spec.id,
            label: spec.label,
            model: relay.model,
            latencyMs: Math.max(1, Date.now() - agentStart),
            text: relay.text,
            sources: [],
          };
        })
      );

      res.json({ ok: true, agents: results });
    } catch (err) {
      const message = formatErrorMessage(err, 'Eksekusi NawakStudio gagal.');
      res.status(500).json({ ok: false, error: message });
    }
  });

  app.post('/api/studio/build', async (req: Request, res: Response) => {
    const {
      prompt,
      systemInstruction = '',
      mode = 'default',
      language = 'id',
      previousSummary = '',
    } = req.body ?? {};

    if (typeof prompt !== 'string' || !prompt.trim()) {
      res.status(400).json({ ok: false, error: 'Deskripsi proyek NawakStudio tidak boleh kosong.' });
      return;
    }

    const langHint =
      language === 'en'
        ? 'Write explanations and UI copy in English.'
        : language === 'jv'
          ? 'Tulis ringkesan nganggo Bahasa Indonesia utawa Jawa santai, kode nganggo Inggris standar.'
          : 'Tulis ringkasan dalam Bahasa Indonesia yang santai-profesional, nama file & kode standar.';

    const modeHint =
      mode === 'max'
        ? 'Mode MAX (3 Agen Paralel: Planner + Researcher + Executor): sertakan arsitektur solid, polish visual tinggi, dan fitur interaktif lengkap.'
        : mode === 'plan'
          ? 'Mode PLAN: fokus pada struktur komponen yang sangat terorganisir dan catatan arsitektur yang jelas.'
          : 'Mode DEFAULT: bangun langsung antarmuka lengkap yang responsif dan siap dijalankan.';

    const buildSys = [
      'Kamu adalah NawakStudio Builder, generator aplikasi web, UI interaktif, dan game 2D HTML5.',
      modeHint,
      langHint,
      typeof systemInstruction === 'string' && systemInstruction.trim()
        ? `Instruksi tambahan pengguna: ${systemInstruction.trim()}`
        : '',
      previousSummary ? `Konteks build sebelumnya: ${previousSummary}` : '',
      'WAJIB menghasilkan `previewHtml`: dokumen HTML5 lengkap dan mandiri (`<!doctype html><html>...`) dengan CSS inline `<style>` modern dan `<script>` interaktif agar langsung berjalan mulus di dalam iframe Preview / Android WebView tanpa library eksternal yang gagal offline.',
    ]
      .filter(Boolean)
      .join('\n\n');

    const parseStudioPayload = (rawText: string) => {
      const cleaned = rawText
        .trim()
        .replace(/^```(?:json)?/i, '')
        .replace(/```$/i, '')
        .trim();
      const firstBrace = cleaned.indexOf('{');
      const lastBrace = cleaned.lastIndexOf('}');
      const slice =
        firstBrace >= 0 && lastBrace > firstBrace
          ? cleaned.slice(firstBrace, lastBrace + 1)
          : cleaned;
      const parsed = JSON.parse(slice) as {
        appTitle?: string;
        summary?: string;
        previewHtml?: string;
        files?: Array<{ path?: string; language?: string; content?: string }>;
        agentNotes?: Array<{ id?: string; label?: string; summary?: string }>;
      };

      const files =
        Array.isArray(parsed.files) && parsed.files.length > 0
          ? parsed.files.map((f, i) => ({
              path: f.path?.trim() || `src/Module${i + 1}.tsx`,
              language: f.language?.trim() || 'html',
              content: f.content || '',
            }))
          : [
              {
                path: 'index.html',
                language: 'html',
                content: parsed.previewHtml || '<!doctype html><html><body></body></html>',
              },
            ];

      const agentNotes = Array.isArray(parsed.agentNotes)
        ? parsed.agentNotes.map((n, idx) => ({
            id: n.id || `note-${idx + 1}`,
            label: n.label || 'Nawak Builder',
            summary: n.summary || '',
          }))
        : [
            {
              id: 'planner',
              label: 'Nawak Planner',
              summary: 'Struktur komponen & tata letak responsif tersusun rapi.',
            },
            {
              id: 'executor',
              label: 'Nawak Executor',
              summary: 'Preview interaktif siap dijalankan di panel Preview.',
            },
          ];

      return {
        appTitle: parsed.appTitle?.trim() || 'NawakStudio Build',
        summary:
          parsed.summary?.trim() || 'Proyek interaktif selesai dibangun oleh NawakStudio.',
        previewHtml:
          parsed.previewHtml ||
          `<!doctype html><html><body style="font-family:sans-serif;padding:24px;background:#0f172a;color:#f8fafc"><h2>${parsed.appTitle || 'NawakStudio'}</h2><p>${parsed.summary || ''}</p></body></html>`,
        files,
        agentNotes,
      };
    };

    try {
      let buildData: ReturnType<typeof parseStudioPayload> | null = null;

      if (omniBrain.hasConfiguredKey()) {
        try {
          buildData = await omniBrain.executeWithFailover(
            'builder',
            async ({ ai, primaryModel, fallbackModel, thinkingLevel }) => {
              const config: Record<string, unknown> = {
                systemInstruction: buildSys,
                ...(supportsThinkingLevel(primaryModel)
                  ? { thinkingConfig: { thinkingLevel } }
                  : {}),
                responseMimeType: 'application/json',
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    appTitle: { type: Type.STRING, description: 'Nama aplikasi/game yang dibuat' },
                    summary: { type: Type.STRING, description: 'Ringkasan ramah tentang hasil build' },
                    previewHtml: {
                      type: Type.STRING,
                      description:
                        'Dokumen HTML5 lengkap mandiri (HTML + CSS + JS) yang langsung interaktif di Preview',
                    },
                    files: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          path: { type: Type.STRING },
                          language: { type: Type.STRING },
                          content: { type: Type.STRING },
                        },
                        required: ['path', 'language', 'content'],
                      },
                    },
                    agentNotes: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: { type: Type.STRING },
                          label: { type: Type.STRING },
                          summary: { type: Type.STRING },
                        },
                        required: ['id', 'label', 'summary'],
                      },
                    },
                  },
                  required: ['appTitle', 'summary', 'previewHtml', 'files'],
                },
              };

              let response;
              try {
                response = await ai.models.generateContent({
                  model: primaryModel,
                  contents: prompt.trim(),
                  config,
                });
              } catch (primaryErr) {
                if (!isTransientUpstreamError(primaryErr)) throw primaryErr;
                const fallbackConfig = { ...config };
                if (!supportsThinkingLevel(fallbackModel)) {
                  delete fallbackConfig.thinkingConfig;
                }
                response = await ai.models.generateContent({
                  model: fallbackModel,
                  contents: prompt.trim(),
                  config: fallbackConfig,
                });
              }

              return parseStudioPayload(response.text ?? '{}');
            }
          );
        } catch {
          buildData = null;
        }
      }

      if (!buildData) {
        const relay = await callOmniRouteChat({
          timeoutMs: 90_000,
          messages: [
            {
              role: 'system',
              content: `${buildSys}\n\nBALAS HANYA DENGAN JSON VALID tanpa markdown backtick dengan struktur:\n{"appTitle":"...","summary":"...","previewHtml":"<!doctype html>...","files":[{"path":"index.html","language":"html","content":"..."}],"agentNotes":[{"id":"planner","label":"Nawak Planner","summary":"..."}]}`,
            },
            { role: 'user', content: prompt.trim() },
          ],
        });
        buildData = parseStudioPayload(relay.text);
      }

      res.json({ ok: true, build: buildData });
    } catch (err) {
      const message = formatErrorMessage(err, 'Gagal membangun proyek di NawakStudio.');
      res.status(500).json({ ok: false, error: message });
    }
  });

  app.post('/api/live/turn', async (req: Request, res: Response) => {
    const { transcript, personality = 'humble', language = 'id', workspaceProject = '' } = req.body ?? {};
    if (typeof transcript !== 'string' || !transcript.trim()) {
      res.status(400).json({ ok: false, error: 'Transkrip suara kosong.' });
      return;
    }

    const start = Date.now();
    try {
      const liveSys = [
        buildSystemInstruction({
          personality,
          language,
          workspaceProject,
          voiceMode: true,
        }),
        `Klasifikasikan niat suara pengguna ke JSON:
- Jika pengguna meminta membuat WEBSITE, APLIKASI, KALKULATOR INTERAKTIF, DASHBOARD, atau GAME -> targetMode: "studio", actionType: "website" | "app" | "game", actionPrompt: prompt lengkap dalam bahasa jelas.
- Jika pengguna meminta membuat GAMBAR / ILUSTRASI -> targetMode: "ngobrol", actionType: "image", actionPrompt: deskripsi visual gambar.
- Jika pengguna meminta membuat VIDEO -> targetMode: "ngobrol", actionType: "video", actionPrompt: deskripsi adegan video.
- Jika pengguna meminta membuat PDF / DOKUMEN -> targetMode: "ngobrol", actionType: "pdf", actionPrompt: topik & isi dokumen PDF.
- Jika hanya mengobrol biasa / bertanya singkat -> targetMode: "none", actionType: "none", actionPrompt: "".
Pada field "reply", berikan respons suara Nawak yang singkat (1-2 kalimat ramah) agar enak dibacakan.`,
      ].join('\n\n');

      const parseLivePayload = (rawText: string) => {
        const cleaned = rawText
          .trim()
          .replace(/^```(?:json)?/i, '')
          .replace(/```$/i, '')
          .trim();
        const firstBrace = cleaned.indexOf('{');
        const lastBrace = cleaned.lastIndexOf('}');
        const slice =
          firstBrace >= 0 && lastBrace > firstBrace
            ? cleaned.slice(firstBrace, lastBrace + 1)
            : cleaned;
        try {
          const parsed = JSON.parse(slice) as {
            reply?: string;
            targetMode?: string;
            actionType?: string;
            actionPrompt?: string;
          };
          const targetMode =
            parsed.targetMode === 'ngobrol' || parsed.targetMode === 'studio'
              ? parsed.targetMode
              : 'none';
          return {
            reply: parsed.reply?.trim() || 'Siap Nawak, langsung kita eksekusi ya!',
            targetMode,
            actionType: parsed.actionType || 'none',
            actionPrompt: parsed.actionPrompt?.trim() || transcript.trim(),
          };
        } catch {
          return {
            reply: rawText.trim() || 'Siap Nawak!',
            targetMode: 'none' as const,
            actionType: 'none',
            actionPrompt: '',
          };
        }
      };

      let data: ReturnType<typeof parseLivePayload> | null = null;

      if (omniBrain.hasConfiguredKey()) {
        try {
          data = await omniBrain.executeWithFailover(
            'voice',
            async ({ ai, primaryModel, fallbackModel, thinkingLevel }) => {
              const config: Record<string, unknown> = {
                systemInstruction: liveSys,
                ...(supportsThinkingLevel(primaryModel)
                  ? { thinkingConfig: { thinkingLevel } }
                  : {}),
                responseMimeType: 'application/json',
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    reply: { type: Type.STRING },
                    targetMode: { type: Type.STRING, enum: ['none', 'ngobrol', 'studio'] },
                    actionType: {
                      type: Type.STRING,
                      enum: ['none', 'chat', 'image', 'video', 'pdf', 'website', 'app', 'game'],
                    },
                    actionPrompt: { type: Type.STRING },
                  },
                  required: ['reply', 'targetMode', 'actionType', 'actionPrompt'],
                },
              };

              let response;
              try {
                response = await ai.models.generateContent({
                  model: primaryModel,
                  contents: transcript.trim(),
                  config,
                });
              } catch (primaryErr) {
                if (!isTransientUpstreamError(primaryErr)) throw primaryErr;
                const fallbackConfig = { ...config };
                if (!supportsThinkingLevel(fallbackModel)) {
                  delete fallbackConfig.thinkingConfig;
                }
                response = await ai.models.generateContent({
                  model: fallbackModel,
                  contents: transcript.trim(),
                  config: fallbackConfig,
                });
              }

              return parseLivePayload(response.text ?? '');
            }
          );
        } catch {
          data = null;
        }
      }

      if (!data) {
        const relay = await callOmniRouteChat({
          messages: [
            {
              role: 'system',
              content: `${liveSys}\n\nBALAS HANYA JSON VALID tanpa backtick: {"reply":"...","targetMode":"none|ngobrol|studio","actionType":"none|chat|image|video|pdf|website|app|game","actionPrompt":"..."}`,
            },
            { role: 'user', content: transcript.trim() },
          ],
        });
        data = parseLivePayload(relay.text);
      }

      res.json({
        ok: true,
        reply: data.reply,
        targetMode: data.targetMode,
        actionType: data.actionType,
        actionPrompt: data.actionPrompt,
        latencyMs: Math.max(1, Date.now() - start),
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: formatErrorMessage(err, 'Gagal memproses NawakLive.'),
      });
    }
  });

  app.get('/api/github/status', async (_req: Request, res: Response) => {
    const tokenConfigured = Boolean(process.env.GITHUB_TOKEN && process.env.GITHUB_TOKEN.trim().length > 0);
    let head = '';
    try {
      if (fs.existsSync(path.join(REPO_DIR, '.git'))) {
        const { stdout } = await execFileAsync('git', ['-C', REPO_DIR, 'rev-parse', '--short', 'HEAD']);
        head = stdout.trim();
      }
    } catch {
      head = '';
    }
    res.json({
      repo: REPO_SLUG,
      branch: TARGET_BRANCH,
      tokenConfigured,
      head,
    });
  });

  app.get('/api/github/ci-latest', async (_req: Request, res: Response) => {
    const token = process.env.GITHUB_TOKEN?.trim() || '';
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'NawakAi-Studio',
    };
    if (token) headers.Authorization = `Bearer ${token}`;

    try {
      const runsRes = await fetch(`https://api.github.com/repos/${REPO_SLUG}/actions/runs?per_page=1`, { headers });
      const runsData = (await runsRes.json()) as {
        workflow_runs?: Array<{ id: number; name: string; head_sha: string; status: string; conclusion: string | null; html_url: string }>;
      };
      const latest = runsData.workflow_runs?.[0];
      if (!latest) {
        res.json({ ok: false, error: 'No workflow runs found.' });
        return;
      }
      const jobsRes = await fetch(`https://api.github.com/repos/${REPO_SLUG}/actions/runs/${latest.id}/jobs`, { headers });
      const jobsData = (await jobsRes.json()) as {
        jobs?: Array<{ id: number; conclusion: string | null; steps?: Array<{ name: string; conclusion: string | null }> }>;
      };
      const job = jobsData.jobs?.[0];
      res.json({
        ok: true,
        runId: latest.id,
        name: latest.name,
        headSha: latest.head_sha,
        status: latest.status,
        conclusion: latest.conclusion,
        htmlUrl: latest.html_url,
        steps: job?.steps ?? [],
      });
    } catch (err: unknown) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to query GitHub CI' });
    }
  });

  app.get('/api/github/latest-apk', async (_req: Request, res: Response) => {
    const token = process.env.GITHUB_TOKEN?.trim() || '';
    if (!token) {
      res.status(412).json({ ok: false, error: 'GITHUB_TOKEN is not configured on the server.' });
      return;
    }

    const tmpZip = path.join('/tmp', `nawakai-artifact-${Date.now()}.zip`);
    const tmpApk = path.join('/tmp', `nawakai-app-debug-${Date.now()}.apk`);
    try {
      const headers: Record<string, string> = {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'User-Agent': 'NawakAi-Studio',
      };
      const listRes = await fetch(
        `https://api.github.com/repos/${REPO_SLUG}/actions/artifacts?name=nawakai-android-preview-debug&per_page=1`,
        { headers }
      );
      if (!listRes.ok) {
        res.status(listRes.status).json({ ok: false, error: 'Unable to query GitHub artifacts.' });
        return;
      }
      const listData = (await listRes.json()) as {
        artifacts?: Array<{ id: number; name: string; archive_download_url: string; expired?: boolean }>;
      };
      const artifact = listData.artifacts?.[0];
      if (!artifact || artifact.expired) {
        res.status(404).json({ ok: false, error: 'No active APK artifact found on GitHub Actions.' });
        return;
      }

      const redirectRes = await fetch(artifact.archive_download_url, {
        headers,
        redirect: 'manual',
      });
      const downloadUrl = redirectRes.headers.get('location') || artifact.archive_download_url;
      const zipRes = await fetch(
        downloadUrl,
        redirectRes.headers.get('location') ? undefined : { headers }
      );
      if (!zipRes.ok) {
        res.status(502).json({ ok: false, error: 'Failed to download APK artifact archive.' });
        return;
      }

      const zipBuf = Buffer.from(await zipRes.arrayBuffer());
      fs.writeFileSync(tmpZip, zipBuf);

      await execFileAsync('python3', [
        '-c',
        'import sys, zipfile; z=zipfile.ZipFile(sys.argv[1]); open(sys.argv[2],"wb").write(z.read("app-debug.apk"))',
        tmpZip,
        tmpApk,
      ]);

      const apkBuf = fs.readFileSync(tmpApk);
      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      res.setHeader('Content-Disposition', 'attachment; filename="NawakAi-v0.4.0-debug.apk"');
      res.setHeader('Content-Length', String(apkBuf.length));
      res.send(apkBuf);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'APK download failed';
      res.status(500).json({ ok: false, error: redactSecret(msg, token) });
    } finally {
      fs.rmSync(tmpZip, { force: true });
      fs.rmSync(tmpApk, { force: true });
    }
  });

  app.post('/api/github/push', async (req: Request, res: Response) => {
    if (!isSameOriginRequest(req)) {
      res.status(403).json({ ok: false, error: 'Blocked cross-origin or unverified client request.' });
      return;
    }

    const token = process.env.GITHUB_TOKEN?.trim() || '';
    if (!token) {
      res.status(412).json({
        ok: false,
        code: 'MISSING_GITHUB_TOKEN',
        error: 'GITHUB_TOKEN is not available in the server runtime environment.',
      });
      return;
    }

    try {
      let targetDir = REPO_DIR;
      if (!fs.existsSync(path.join(targetDir, '.git'))) {
        targetDir = '/tmp/NawakAi-sync';
        fs.rmSync(targetDir, { recursive: true, force: true });
        await execFileAsync('git', ['clone', '--branch', TARGET_BRANCH, REPO_URL, targetDir]);
      }

      const authHeader = `AUTHORIZATION: basic ${Buffer.from(`x-access-token:${token}`).toString('base64')}`;
      const pushEnv = {
        ...process.env,
        GIT_TERMINAL_PROMPT: '0',
        GIT_CONFIG_COUNT: '1',
        GIT_CONFIG_KEY_0: 'http.https://github.com/.extraheader',
        GIT_CONFIG_VALUE_0: authHeader,
      };

      const rawTag = typeof req.body?.tag === 'string' ? req.body.tag.trim() : '';
      if (rawTag && !/^v\d+\.\d+\.\d+$/.test(rawTag)) {
        res.status(400).json({ ok: false, error: 'Invalid release tag format.' });
        return;
      }

      await execFileAsync('git', ['-C', targetDir, 'fetch', 'origin', TARGET_BRANCH], { env: pushEnv });
      const { stdout: pushOut, stderr: pushErr } = await execFileAsync(
        'git',
        ['-C', targetDir, 'push', 'origin', TARGET_BRANCH],
        { env: pushEnv, maxBuffer: 2 * 1024 * 1024 }
      );
      let tagOutput = '';
      if (rawTag) {
        const { stdout: tOut, stderr: tErr } = await execFileAsync(
          'git',
          ['-C', targetDir, 'push', 'origin', rawTag],
          { env: pushEnv, maxBuffer: 2 * 1024 * 1024 }
        );
        tagOutput = `\n${tOut}\n${tErr}`.trim();
      }
      const { stdout: headSha } = await execFileAsync('git', ['-C', targetDir, 'rev-parse', 'HEAD']);

      res.json({
        ok: true,
        repo: REPO_SLUG,
        branch: TARGET_BRANCH,
        tag: rawTag || undefined,
        pushedHead: headSha.trim(),
        output: redactSecret(`${pushOut}\n${pushErr}${tagOutput}`.trim(), token),
      });
    } catch (err: unknown) {
      const rawMsg =
        err && typeof err === 'object' && 'stderr' in err
          ? String((err as { stderr?: unknown; message?: unknown }).stderr || (err as { message?: unknown }).message)
          : err instanceof Error
            ? err.message
            : 'GitHub push failed.';
      res.status(500).json({
        ok: false,
        error: redactSecret(rawMsg, token),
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

    const liveAi = omniBrain.getLiveClient();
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
