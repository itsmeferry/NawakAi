// Layanan riset Hub (fase 1b): meneruskan ke orchestrator internal
// mode research (Gemini grounding -> Bing RSS -> template lokal).
// Sitasi yang dikembalikan adalah traceability: URL benar-benar dari
// hasil pencarian, bukan jaminan kebenaran isi. Hasil template lokal
// (local-safe), tanpa sitasi, atau QA blocked ditolak 502 tanpa
// charge agar aplikasi pemanggil tidak membayar jawaban generik.

import { runMultiAgentOrchestrator } from '../orchestrator.ts';
import type { HubSkill } from './registry.ts';
import { HubError, type HubResearchRequest } from './schemas.ts';

export interface HubCitation {
  title: string;
  url: string;
  domain: string;
  snippet: string;
  verified: boolean;
}

export interface HubResearchResult {
  message: string;
  citations: HubCitation[];
  routeSource: string;
  qaStatus: string;
}

export type HubResearchRunner = (params: {
  request: HubResearchRequest;
  skill: HubSkill;
  userHash: string;
}) => Promise<HubResearchResult>;

export const runHubResearch: HubResearchRunner = async ({ request, userHash }) => {
  const localeBlock = request.locale ? `\nLocale pengguna: ${request.locale}.` : '';
  let result;
  try {
    result = await runMultiAgentOrchestrator({
      userId: `hub:${userHash}`,
      prompt: `${request.query}${localeBlock}`,
      requestedMode: 'research',
      // Satu loop saja: loop QA tidak boleh mengulang riset penuh
      // dan membakar kuota penyedia berkali-kali untuk satu charge.
      options: { useMemory: false, smartAgent: false, maxAgentLoops: 1 },
    });
  } catch {
    throw new HubError(502, 'PROVIDER_UNAVAILABLE', 'Riset web sedang tidak tersedia; coba lagi nanti.');
  }
  const citations = (result.citations ?? []).map((c) => ({
    title: c.title,
    url: c.url,
    domain: c.domain,
    snippet: c.snippet,
    verified: c.verified,
  }));
  if (
    result.routeSource === 'local-safe' ||
    citations.length === 0 ||
    result.qaStatus === 'blocked' ||
    !result.output ||
    !result.output.trim()
  ) {
    throw new HubError(
      502,
      'PROVIDER_UNAVAILABLE',
      'Riset web tidak menemukan sumber yang bisa dikutip; coba lagi nanti.'
    );
  }
  // QA degraded tetap dikirim: catatan QA sudah menempel di output.
  return {
    message: result.output,
    citations,
    routeSource: result.routeSource,
    qaStatus: result.qaStatus,
  };
};
