import type { McpToolDefinition, OmniRouteEngineState } from '../types/nawakai';
import type { NawakWorkerRequest, NawakWorkerResponse } from '../workers/nawakWorker';
import { idbGet, idbSet } from './idbStore';

export const OMNIROUTE_AGENT_ID = 'agent-itsmefsw' as const;
export const OMNIROUTE_MODELS = [
  'omniroute/agent-itsmefsw-auto',
  'gemini-2.5-flash',
  'gemini-2.5-pro',
  'local-deterministic-v1',
];

export const MCP_TOOLS_CATALOG: McpToolDefinition[] = [
  {
    id: 'mcp-01-intent-router',
    name: 'route_intent_surface',
    category: 'omniroute',
    description: 'Mengarahkan prompt otomatis antara NawakNgobrol, NawakStudio, atau NawakVoice.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.RouteIntent',
    enabled: true,
  },
  {
    id: 'mcp-02-a2a-stream',
    name: 'stream_agent_response',
    category: 'omniroute',
    description: 'Menjalankan parsing respons streaming real-time melalui Web Worker.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.StreamOmniRoute',
    enabled: true,
  },
  {
    id: 'mcp-03-create-chat',
    name: 'create_ngobrol_thread',
    category: 'workspace',
    description: 'Membuat percakapan baru beserta prefill prompt dan mode alat.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.CreateChat',
    enabled: true,
  },
  {
    id: 'mcp-04-pin-chat',
    name: 'toggle_pin_conversation',
    category: 'workspace',
    description: 'Menyematkan atau melepas sematan percakapan prioritas di drawer.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.PinConversation',
    enabled: true,
  },
  {
    id: 'mcp-05-search-history',
    name: 'search_conversation_history',
    category: 'workspace',
    description: 'Mencari riwayat obrolan dan potongan isi di penyimpanan IndexedDB.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.SearchHistory',
    enabled: true,
  },
  {
    id: 'mcp-06-studio-scaffold',
    name: 'scaffold_studio_project',
    category: 'workspace',
    description: 'Membuat project Kotlin Compose Android, Web App, atau Game di NawakStudio.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.CreateStudioProject',
    enabled: true,
  },
  {
    id: 'mcp-07-studio-file-write',
    name: 'upsert_studio_file',
    category: 'files',
    description: 'Menulis atau memperbarui file kode di editor lokal NawakStudio.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.WriteStudioFile',
    enabled: true,
  },
  {
    id: 'mcp-08-studio-build',
    name: 'verify_studio_workspace',
    category: 'workspace',
    description: 'Menjalankan verifikasi struktur dan pratinjau komponen di workspace.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.VerifyStudioProject',
    enabled: true,
  },
  {
    id: 'mcp-09-library-save',
    name: 'save_library_artifact',
    category: 'files',
    description: 'Menyimpan artifact dokumen, kode, atau brief ke Pustaka lokal.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.SaveArtifact',
    enabled: true,
  },
  {
    id: 'mcp-10-export-workspace',
    name: 'export_workspace_bundle',
    category: 'files',
    description: 'Mengekspor seluruh percakapan, tugas, dan project menjadi JSON portabel.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.ExportWorkspace',
    enabled: true,
  },
  {
    id: 'mcp-11-task-create',
    name: 'dispatch_shared_task',
    category: 'omniroute',
    description: 'Membuat tugas lintas permukaan dengan gerbang persetujuan eksplisit.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.DispatchTask',
    enabled: true,
  },
  {
    id: 'mcp-12-task-approve',
    name: 'approve_pending_task',
    category: 'omniroute',
    description: 'Menyetujui atau membatalkan tugas yang menunggu konfirmasi pengguna.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.ApproveTask',
    enabled: true,
  },
  {
    id: 'mcp-13-live-update-notify',
    name: 'publish_live_update',
    category: 'system',
    description: 'Mengirim notifikasi Live Update Android 17 ProgressStyle untuk proses panjang.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.PublishLiveUpdate',
    enabled: true,
  },
  {
    id: 'mcp-14-monet-sync',
    name: 'sync_material_you_monet',
    category: 'system',
    description: 'Membaca palet dinamis wallpaper Android 17 dan menyuntikkan token warna.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.GetDynamicColors',
    enabled: true,
  },
  {
    id: 'mcp-15-switch-palette',
    name: 'select_theme_palette',
    category: 'system',
    description: 'Mengganti di antara 13 palet resmi NawakAi dan mode Light/Dark/System.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.SetPaletteTheme',
    enabled: true,
  },
  {
    id: 'mcp-16-switch-icon',
    name: 'select_launcher_icon',
    category: 'system',
    description: 'Memilih salah satu dari 34 gaya ikon peluncur adaptif 600DPI.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.SetLauncherIcon',
    enabled: true,
  },
  {
    id: 'mcp-17-voice-orb-fft',
    name: 'process_voice_fft_bands',
    category: 'voice',
    description: 'Menghitung 3-band FFT Pastel Plasma secara paralel via Web Worker.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.AnalyzeVoiceFft',
    enabled: true,
  },
  {
    id: 'mcp-18-audio-mode',
    name: 'configure_assistant_audio',
    category: 'voice',
    description: 'Mengatur MODE_IN_COMMUNICATION & fokus audio asisten Android.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.SetAssistantAudioMode',
    enabled: true,
  },
  {
    id: 'mcp-19-bluetooth-route',
    name: 'route_bluetooth_headset',
    category: 'voice',
    description: 'Mendeteksi serta mengalihkan audio NawakVoice ke headset Bluetooth SCO/BLE.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.RouteBluetoothAudio',
    enabled: true,
  },
  {
    id: 'mcp-20-tts-speak',
    name: 'read_aloud_response',
    category: 'voice',
    description: 'Membacakan respons teks dengan tempo bicara yang dapat disesuaikan.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.SpeakResponse',
    enabled: true,
  },
  {
    id: 'mcp-21-pip-mode',
    name: 'enter_voice_pip_window',
    category: 'system',
    description: 'Mengaktifkan jendela Picture-in-Picture / Desktop interactive window.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.EnterPipWindow',
    enabled: true,
  },
  {
    id: 'mcp-22-bubble-chat',
    name: 'open_floating_bubble',
    category: 'system',
    description: 'Membuka gelembung obrolan cepat App Bubble / Bubble Bar Android 17.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.OpenChatBubble',
    enabled: true,
  },
  {
    id: 'mcp-23-handoff-session',
    name: 'handoff_continue_on',
    category: 'system',
    description: 'Menyinkronkan sesi Obrolan atau Studio ke layar/perangkat lain (Continue On).',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.HandoffSession',
    enabled: true,
  },
  {
    id: 'mcp-24-ota-check',
    name: 'check_ota_release',
    category: 'omniroute',
    description: 'Memeriksa rilis GitHub & pembaruan Service Worker secara senyap di latar belakang.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.CheckOtaRelease',
    enabled: true,
  },
  {
    id: 'mcp-25-workmanager-sync',
    name: 'trigger_background_engine_sync',
    category: 'omniroute',
    description: 'Menyinkronkan smart routing, katalog aksi, & 13 palet via WorkManager.',
    androidAppFunction: 'com.nawakai.fsw.appfunctions.SyncEngineBackground',
    enabled: true,
  },
];

let sharedWorker: Worker | null = null;
const pendingCalls = new Map<string, (res: NawakWorkerResponse) => void>();

function getWorker(): Worker | null {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') return null;
  if (sharedWorker) return sharedWorker;
  try {
    sharedWorker = new Worker(new URL('../workers/nawakWorker.ts', import.meta.url), {
      type: 'module',
    });
    sharedWorker.onmessage = (event: MessageEvent<NawakWorkerResponse>) => {
      const cb = pendingCalls.get(event.data.id);
      if (cb) {
        pendingCalls.delete(event.data.id);
        cb(event.data);
      }
    };
    sharedWorker.onerror = () => {
      sharedWorker = null;
    };
    return sharedWorker;
  } catch {
    return null;
  }
}

function callWorker<T extends NawakWorkerResponse>(
  payload: NawakWorkerRequest,
  fallback: () => T
): Promise<T> {
  const worker = getWorker();
  if (!worker) return Promise.resolve(fallback());
  return new Promise<T>((resolve) => {
    const tid = window.setTimeout(() => {
      pendingCalls.delete(payload.id);
      resolve(fallback());
    }, 350);
    pendingCalls.set(payload.id, (res) => {
      window.clearTimeout(tid);
      resolve(res as T);
    });
    worker.postMessage(payload);
  });
}

export async function analyzeAudioBinsOffThread(bins: Uint8Array): Promise<{
  audioLevel: number;
  bands: [number, number, number];
}> {
  const id = `fft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const arr = Array.from(bins);
  const res = await callWorker(
    { id, type: 'fft-bands', bins: arr },
    () => {
      const len = arr.length || 1;
      let sum = 0;
      for (let i = 0; i < len; i++) sum += arr[i] / 255;
      const lvl = Math.min(1, (sum / len) * 2.2);
      return {
        id,
        type: 'fft-bands-result',
        audioLevel: lvl,
        bands: [lvl, Math.min(1, lvl * 1.05), Math.min(1, lvl * 0.9)],
      };
    }
  );
  if (res.type === 'fft-bands-result') {
    return { audioLevel: res.audioLevel, bands: res.bands };
  }
  return { audioLevel: 0, bands: [0, 0, 0] };
}

export async function parseA2AChunkOffThread(rawChunk: string): Promise<{
  texts: string[];
  agentStage: string | null;
  done: boolean;
}> {
  const id = `a2a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const res = await callWorker(
    { id, type: 'parse-a2a-chunk', rawChunk },
    () => ({
      id,
      type: 'a2a-parsed',
      texts: [rawChunk],
      agentStage: null,
      done: true,
    })
  );
  if (res.type === 'a2a-parsed') {
    return { texts: res.texts, agentStage: res.agentStage, done: res.done };
  }
  return { texts: [rawChunk], agentStage: null, done: true };
}

export const OMNIROUTE_CACHE_KEY = 'omniroute_engine_state_v1';
export const MCP_CATALOG_CACHE_KEY = 'mcp_tools_catalog_v1';

export function getDefaultOmniRouteState(): OmniRouteEngineState {
  return {
    agentId: OMNIROUTE_AGENT_ID,
    endpoint: '/a2a',
    activeModel: OMNIROUTE_MODELS[0],
    availableModels: OMNIROUTE_MODELS,
    mcpToolsCount: MCP_TOOLS_CATALOG.length,
    paletteCount: 13,
    lastBackgroundSync: new Date().toISOString(),
    syncSource: 'local-cache',
  };
}

export async function syncOmniRouteCatalogInBackground(
  syncSource: OmniRouteEngineState['syncSource'] = 'worker-idle'
): Promise<OmniRouteEngineState> {
  const id = `sync-${Date.now()}`;
  const workerRes = await callWorker(
    {
      id,
      type: 'sync-catalog',
      palettesCount: 13,
      toolsCount: MCP_TOOLS_CATALOG.length,
      models: OMNIROUTE_MODELS,
    },
    () => ({
      id,
      type: 'catalog-synced',
      digest: 'local',
      syncedAt: new Date().toISOString(),
    })
  );

  const syncedAt =
    workerRes.type === 'catalog-synced' ? workerRes.syncedAt : new Date().toISOString();

  const nextState: OmniRouteEngineState = {
    agentId: OMNIROUTE_AGENT_ID,
    endpoint: '/a2a',
    activeModel: OMNIROUTE_MODELS[0],
    availableModels: OMNIROUTE_MODELS,
    mcpToolsCount: MCP_TOOLS_CATALOG.length,
    paletteCount: 13,
    lastBackgroundSync: syncedAt,
    syncSource,
  };

  await Promise.all([
    idbSet(OMNIROUTE_CACHE_KEY, nextState),
    idbSet(MCP_CATALOG_CACHE_KEY, MCP_TOOLS_CATALOG),
  ]);

  return nextState;
}

export async function loadCachedOmniRouteState(): Promise<OmniRouteEngineState> {
  const cached = await idbGet<OmniRouteEngineState>(OMNIROUTE_CACHE_KEY);
  return cached ?? getDefaultOmniRouteState();
}
