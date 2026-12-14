import { GoogleGenAI } from '@google/genai';
import { serverConfig } from './config.ts';
import { dataStore } from './store.ts';

export interface OmniChatTurn {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface OmniChatResult {
  text: string;
  routeSource: 'omniroute' | 'gemini-fallback' | 'local-safe';
  model: string;
  latencyMs: number;
}

export async function generateChatCompletion(params: {
  userId?: string;
  jobId?: string;
  prompt: string;
  systemInstruction?: string;
  history?: OmniChatTurn[];
  comboTier?: string;
}): Promise<OmniChatResult> {
  const start = Date.now();
  const comboTier = params.comboTier || 'combo-fast';
  const temperature =
    comboTier === 'combo-builder' ? 0.35 : comboTier === 'combo-structured' ? 0.45 : 0.68;

  const messages: OmniChatTurn[] = [];
  if (params.systemInstruction?.trim()) {
    messages.push({ role: 'system', content: params.systemInstruction.trim() });
  }
  for (const h of (params.history ?? []).slice(-8)) {
    if (h.content.trim()) messages.push({ role: h.role, content: h.content.slice(0, 4000) });
  }
  messages.push({ role: 'user', content: params.prompt.slice(0, 12000) });

  // 1. Primary Execution Plane: OmniRoute (agent-itsmefsw)
  if (serverConfig.omniRouteBaseUrl) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Nawak-Agent': serverConfig.omniRouteAgentId,
      };
      if (serverConfig.omniRouteApiKey) {
        headers.Authorization = `Bearer ${serverConfig.omniRouteApiKey}`;
      }
      const res = await fetch(`${serverConfig.omniRouteBaseUrl}/chat/completions`, {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({ model: comboTier, temperature, messages }),
      });
      clearTimeout(timer);

      if (res.ok) {
        const data = (await res.json()) as {
          model?: string;
          choices?: Array<{ message?: { content?: string }; text?: string }>;
        };
        const text = (data.choices?.[0]?.message?.content ?? data.choices?.[0]?.text ?? '').trim();
        if (text) {
          const latencyMs = Date.now() - start;
          await dataStore.addAuditLog({
            user_id: params.userId ?? null,
            job_id: params.jobId ?? null,
            operation: 'chat.completion',
            route_source: 'omniroute',
            model_name: data.model || comboTier,
            latency_ms: latencyMs,
            status: 'ok',
            error_code: null,
          });
          return { text, routeSource: 'omniroute', model: data.model || comboTier, latencyMs };
        }
      }
    } catch {
      // Proceed to server-side Gemini fallback
    }
  }

  // 2. Server-Side Gemini Fallback
  const geminiKey = serverConfig.geminiApiKey;
  if (geminiKey) {
    try {
      const ai = new GoogleGenAI({
        apiKey: geminiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const contents = [
        ...(params.history ?? []).slice(-8).map((turn) => ({
          role: turn.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: turn.content.slice(0, 4000) }],
        })),
        { role: 'user', parts: [{ text: params.prompt.slice(0, 12000) }] },
      ];
      const response = await ai.models.generateContent({
        model: serverConfig.geminiFallbackModel,
        contents,
        config: {
          ...(params.systemInstruction ? { systemInstruction: params.systemInstruction } : {}),
          temperature,
        },
      });
      const text = (response.text ?? '').trim();
      if (text) {
        const latencyMs = Date.now() - start;
        await dataStore.addAuditLog({
          user_id: params.userId ?? null,
          job_id: params.jobId ?? null,
          operation: 'chat.completion',
          route_source: 'gemini-fallback',
          model_name: serverConfig.geminiFallbackModel,
          latency_ms: latencyMs,
          status: 'fallback',
          error_code: null,
        });
        return {
          text,
          routeSource: 'gemini-fallback',
          model: serverConfig.geminiFallbackModel,
          latencyMs,
        };
      }
    } catch (err) {
      await dataStore.addAuditLog({
        user_id: params.userId ?? null,
        job_id: params.jobId ?? null,
        operation: 'chat.completion',
        route_source: 'gemini-fallback',
        model_name: serverConfig.geminiFallbackModel,
        latency_ms: Date.now() - start,
        status: 'error',
        error_code: err instanceof Error ? err.name : 'UPSTREAM_ERROR',
      });
    }
  }

  // 3. Safe structured fallback when neither OmniRoute nor Gemini key is active
  const latencyMs = Date.now() - start;
  const fallbackText =
    `Saya menerima permintaan Anda: **"${params.prompt.slice(0, 160)}"**.\n\n` +
    `Saat ini layanan AI eksternal belum terhubung, jadi saya menyiapkan kerangka awal yang tetap bisa langsung Anda gunakan:\n` +
    `- **Ringkasan Inti**: Fokuskan langkah pertama pada tujuan utama dari permintaan ini.\n` +
    `- **Opsi Lanjutan**: Anda bisa langsung mengekspor hasilnya sebagai **PDF / DOCX / XLSX** atau menyimpannya ke proyek NawakStudio.\n` +
    `- **Catatan**: Hubungkan kredensial server di \`.env\` untuk respons AI penuh.`;

  return { text: fallbackText, routeSource: 'local-safe', model: 'offline-safe', latencyMs };
}
