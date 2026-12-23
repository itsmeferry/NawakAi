/// <reference lib="webworker" />

export type NawakWorkerRequest =
  | {
      id: string;
      type: 'fft-bands';
      bins: number[];
    }
  | {
      id: string;
      type: 'parse-a2a-chunk';
      rawChunk: string;
    }
  | {
      id: string;
      type: 'sync-catalog';
      palettesCount: number;
      toolsCount: number;
      models: string[];
    };

export type NawakWorkerResponse =
  | {
      id: string;
      type: 'fft-bands-result';
      audioLevel: number;
      bands: [number, number, number];
    }
  | {
      id: string;
      type: 'a2a-parsed';
      texts: string[];
      agentStage: string | null;
      done: boolean;
    }
  | {
      id: string;
      type: 'catalog-synced';
      digest: string;
      syncedAt: string;
    };

self.onmessage = (event: MessageEvent<NawakWorkerRequest>) => {
  const req = event.data;

  if (req.type === 'fft-bands') {
    const bins = req.bins;
    const len = bins.length || 1;
    let sum = 0;
    let low = 0;
    let mid = 0;
    let high = 0;
    const lowEnd = Math.max(1, Math.floor(len * 0.25));
    const midEnd = Math.max(lowEnd + 1, Math.floor(len * 0.6));

    for (let i = 0; i < len; i++) {
      const val = (bins[i] ?? 0) / 255;
      sum += val;
      if (i < lowEnd) low += val;
      else if (i < midEnd) mid += val;
      else high += val;
    }

    const audioLevel = Math.min(1, (sum / len) * 2.25);
    const lowBand = Math.min(1, (low / lowEnd) * 1.85);
    const midBand = Math.min(1, (mid / Math.max(1, midEnd - lowEnd)) * 2.0);
    const highBand = Math.min(1, (high / Math.max(1, len - midEnd)) * 2.2);

    const res: NawakWorkerResponse = {
      id: req.id,
      type: 'fft-bands-result',
      audioLevel,
      bands: [lowBand, midBand, highBand],
    };
    self.postMessage(res);
    return;
  }

  if (req.type === 'parse-a2a-chunk') {
    const lines = req.rawChunk.split(/\r?\n/);
    const texts: string[] = [];
    let agentStage: string | null = null;
    let done = false;

    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (!trimmed) continue;
      if (trimmed === 'data: [DONE]' || trimmed === '[DONE]') {
        done = true;
        continue;
      }
      const payload = trimmed.startsWith('data:') ? trimmed.slice(5).trim() : trimmed;
      if (!payload) continue;
      try {
        const parsed = JSON.parse(payload) as {
          text?: string;
          delta?: string;
          stage?: string;
          done?: boolean;
          result?: { status?: { state?: string; message?: { parts?: Array<{ text?: string }> } } };
        };
        if (parsed.stage) agentStage = parsed.stage;
        if (parsed.done || parsed.result?.status?.state === 'completed') done = true;
        if (typeof parsed.delta === 'string') texts.push(parsed.delta);
        else if (typeof parsed.text === 'string') texts.push(parsed.text);
        else if (Array.isArray(parsed.result?.status?.message?.parts)) {
          for (const part of parsed.result.status.message.parts) {
            if (typeof part.text === 'string') texts.push(part.text);
          }
        }
      } catch {
        texts.push(payload);
      }
    }

    const res: NawakWorkerResponse = {
      id: req.id,
      type: 'a2a-parsed',
      texts,
      agentStage,
      done,
    };
    self.postMessage(res);
    return;
  }

  if (req.type === 'sync-catalog') {
    const raw = `${req.palettesCount}:${req.toolsCount}:${req.models.join('|')}`;
    let hash = 2166136261;
    for (let i = 0; i < raw.length; i++) {
      hash ^= raw.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const res: NawakWorkerResponse = {
      id: req.id,
      type: 'catalog-synced',
      digest: (hash >>> 0).toString(16),
      syncedAt: new Date().toISOString(),
    };
    self.postMessage(res);
  }
};
