import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { AudioOutputDeviceInfo, DynamicSystemColors } from '../types/nawakai';

interface NawakSystemBridgePlugin {
  getDynamicColors(): Promise<DynamicSystemColors>;
  scheduleBackgroundSync(): Promise<{ scheduled: boolean; workerTag: string }>;
  setAssistantAudioMode(opts: { enabled: boolean; preferBluetooth: boolean }): Promise<{
    mode: string;
    bluetoothActive: boolean;
  }>;
  listAudioOutputs(): Promise<{ devices: AudioOutputDeviceInfo[] }>;
  setPreferredAudioDevice(opts: { deviceId: string }): Promise<{ routed: boolean }>;
  enterVoicePip(): Promise<{ supported: boolean; active: boolean }>;
  openChatBubble(opts: { title: string; preview: string }): Promise<{ opened: boolean }>;
  handoffSession(opts: {
    surface: string;
    payloadJson: string;
    title: string;
  }): Promise<{ shared: boolean; uri: string }>;
  publishLiveUpdate(opts: {
    id: number;
    title: string;
    body: string;
    progress: number;
    max: number;
    done: boolean;
  }): Promise<{ posted: boolean }>;
  invokeAppFunction(opts: {
    functionId: string;
    argsJson?: string;
  }): Promise<{ ok: boolean; result: string }>;
  downloadAndInstallApk(opts: {
    url: string;
    version: string;
    expectedBytes?: number;
  }): Promise<{ started: boolean; status: string }>;
  startSpeechDictation(opts: { lang: string }): Promise<{ started: boolean; reason?: string }>;
  stopSpeechDictation(): Promise<{ stopped: boolean }>;
  speakText(opts: { text: string; lang: string }): Promise<{ speaking: boolean }>;
  stopSpeaking(): Promise<{ stopped: boolean }>;
  requestCameraPermission(): Promise<{ granted: boolean }>;
  addListener?(
    eventName:
      | 'dynamicColorChanged'
      | 'windowInsetsChanged'
      | 'pipModeChanged'
      | 'handoffReceived'
      | 'otaDownloadProgress'
      | 'speechDictationResult'
      | 'speechDictationLevel'
      | 'speechDictationState'
      | 'ttsStateChanged',
    listenerFunc: (data: Record<string, unknown>) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

export interface OtaDownloadProgressEvent {
  status: 'idle' | 'downloading' | 'installing' | 'permission_required' | 'error';
  progress: number;
  downloadedBytes: number;
  totalBytes: number;
  message: string;
}

const NawakSystemBridge = registerPlugin<NawakSystemBridgePlugin>('NawakSystemBridge');

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export async function ensureCameraPermission(): Promise<boolean> {
  if (!isNativeApp()) {
    return true;
  }
  try {
    const res = await NawakSystemBridge.requestCameraPermission();
    return Boolean(res?.granted);
  } catch {
    return false;
  }
}

export async function fetchNativeDynamicColors(): Promise<DynamicSystemColors | null> {
  if (!isNativeApp()) return null;
  try {
    const res = await NawakSystemBridge.getDynamicColors();
    return res?.available ? res : null;
  } catch {
    return null;
  }
}

export async function triggerNativeBackgroundSync(): Promise<boolean> {
  if (!isNativeApp()) return false;
  try {
    const res = await NawakSystemBridge.scheduleBackgroundSync();
    return Boolean(res?.scheduled);
  } catch {
    return false;
  }
}

export async function configureAssistantAudioRouting(opts: {
  enabled: boolean;
  preferBluetooth: boolean;
}): Promise<{ mode: string; bluetoothActive: boolean }> {
  if (isNativeApp()) {
    try {
      return await NawakSystemBridge.setAssistantAudioMode(opts);
    } catch {
      // Fallback below
    }
  }
  return {
    mode: opts.enabled ? 'WEB_COMMUNICATION' : 'NORMAL',
    bluetoothActive: false,
  };
}

export async function queryAvailableAudioDevices(): Promise<AudioOutputDeviceInfo[]> {
  if (isNativeApp()) {
    try {
      const res = await NawakSystemBridge.listAudioOutputs();
      if (Array.isArray(res?.devices) && res.devices.length > 0) {
        return res.devices;
      }
    } catch {
      // Fallback to browser device enumeration
    }
  }

  if (typeof navigator !== 'undefined' && navigator.mediaDevices?.enumerateDevices) {
    try {
      const mediaDevices = await navigator.mediaDevices.enumerateDevices();
      const outputs = mediaDevices.filter((d) => d.kind === 'audiooutput');
      if (outputs.length > 0) {
        return outputs.map((d, idx) => {
          const lower = (d.label || '').toLowerCase();
          const type: AudioOutputDeviceInfo['type'] = lower.includes('bluetooth') ||
            lower.includes('airpods') ||
            lower.includes('buds')
            ? 'bluetooth'
            : lower.includes('headset') || lower.includes('headphone')
              ? 'wired'
              : 'speaker';
          return {
            id: d.deviceId || `web-out-${idx}`,
            label: d.label || (idx === 0 ? 'Speaker Utama Perangkat' : `Audio Output ${idx + 1}`),
            type,
            active: idx === 0,
          };
        });
      }
    } catch {
      // Permission or restricted environment
    }
  }

  return [
    {
      id: 'default-speaker',
      label: 'Speaker Utama Perangkat',
      type: 'speaker',
      active: true,
    },
  ];
}

export async function selectAudioOutputDevice(deviceId: string): Promise<boolean> {
  if (isNativeApp()) {
    try {
      const res = await NawakSystemBridge.setPreferredAudioDevice({ deviceId });
      return Boolean(res?.routed);
    } catch {
      return false;
    }
  }
  return true;
}

export async function enterInteractiveVoicePip(): Promise<{
  supported: boolean;
  active: boolean;
}> {
  if (isNativeApp()) {
    try {
      return await NawakSystemBridge.enterVoicePip();
    } catch {
      return { supported: false, active: false };
    }
  }
  // Web Document Picture-in-Picture / compact window hint
  const docPip = (window as unknown as { documentPictureInPicture?: { requestWindow?: unknown } })
    .documentPictureInPicture;
  return {
    supported: Boolean(docPip?.requestWindow),
    active: false,
  };
}

export async function openQuickChatBubble(title: string, preview: string): Promise<boolean> {
  if (isNativeApp()) {
    try {
      const res = await NawakSystemBridge.openChatBubble({ title, preview });
      return Boolean(res?.opened);
    } catch {
      return false;
    }
  }
  return false;
}

export async function handoffSessionToDevice(payload: {
  surface: 'ngobrol' | 'studio' | 'voice';
  title: string;
  data: Record<string, unknown>;
}): Promise<{ method: 'native' | 'broadcast' | 'clipboard'; ok: boolean }> {
  const serialized = JSON.stringify({
    app: 'NawakAi',
    surface: payload.surface,
    title: payload.title,
    data: payload.data,
    ts: Date.now(),
  });

  if (isNativeApp()) {
    try {
      const res = await NawakSystemBridge.handoffSession({
        surface: payload.surface,
        title: payload.title,
        payloadJson: serialized,
      });
      if (res?.shared) return { method: 'native', ok: true };
    } catch {
      // Fall back to BroadcastChannel / clipboard
    }
  }

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const channel = new BroadcastChannel('nawakai_handoff_channel');
      channel.postMessage(serialized);
      channel.close();
      return { method: 'broadcast', ok: true };
    } catch {
      // Ignore broadcast channel errors
    }
  }

  const copied = await copyTextSafely(`nawakai://handoff?surface=${payload.surface}&title=${encodeURIComponent(payload.title)}`);
  return { method: 'clipboard', ok: copied };
}

export async function publishTaskLiveUpdate(opts: {
  id: number;
  title: string;
  body: string;
  progress: number;
  max: number;
  done: boolean;
}): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await NawakSystemBridge.publishLiveUpdate(opts);
  } catch {
    // Ignore when notification permission not granted
  }
}

export async function invokeNativeAppFunction(
  functionId: string,
  args?: Record<string, unknown>
): Promise<{ ok: boolean; result: string }> {
  if (isNativeApp()) {
    try {
      return await NawakSystemBridge.invokeAppFunction({
        functionId,
        argsJson: args ? JSON.stringify(args) : undefined,
      });
    } catch {
      return { ok: false, result: 'Bridge AppFunction gagal dipanggil.' };
    }
  }
  return {
    ok: true,
    result: `Dieksekusi via Web MCP runtime (${functionId})`,
  };
}

export function subscribeNativeSystemEvents(handlers: {
  onDynamicColor?: (colors: DynamicSystemColors) => void;
  onWindowInsets?: (insets: { top: number; bottom: number; imeBottom: number }) => void;
  onOtaProgress?: (evt: OtaDownloadProgressEvent) => void;
}): () => void {
  if (!isNativeApp() || !NawakSystemBridge.addListener) return () => {};
  const removers: Array<Promise<{ remove: () => Promise<void> }>> = [];

  if (handlers.onDynamicColor) {
    removers.push(
      NawakSystemBridge.addListener('dynamicColorChanged', (data) => {
        handlers.onDynamicColor?.(data as unknown as DynamicSystemColors);
      })
    );
  }

  if (handlers.onWindowInsets) {
    removers.push(
      NawakSystemBridge.addListener('windowInsetsChanged', (data) => {
        handlers.onWindowInsets?.({
          top: Number(data.top || 0),
          bottom: Number(data.bottom || 0),
          imeBottom: Number(data.imeBottom || 0),
        });
      })
    );
  }

  if (handlers.onOtaProgress) {
    removers.push(
      NawakSystemBridge.addListener('otaDownloadProgress', (data) => {
        handlers.onOtaProgress?.({
          status: (String(data.status || 'idle') as OtaDownloadProgressEvent['status']),
          progress: Number(data.progress || 0),
          downloadedBytes: Number(data.downloadedBytes || 0),
          totalBytes: Number(data.totalBytes || 0),
          message: String(data.message || ''),
        });
      })
    );
  }

  return () => {
    for (const p of removers) {
      void p.then((h) => h.remove()).catch(() => {});
    }
  };
}

export async function syncNativeStatusBar(
  isDark: boolean,
  backgroundColor?: string
): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await StatusBar.setOverlaysWebView({ overlay: true });
  } catch {
    // Ignored on Android 15+ where edge-to-edge overlay is always active
  }
  try {
    await StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light });
  } catch {
    // Ignore status bar style failures
  }
  if (backgroundColor) {
    try {
      await StatusBar.setBackgroundColor({ color: backgroundColor });
    } catch {
      // Ignored on Android 15+ where system bars are transparent edge-to-edge
    }
  }
}

let globalHapticEnabled = false;

export function setHapticFeedbackEnabled(enabled: boolean): void {
  globalHapticEnabled = enabled;
}

export async function triggerHapticLight(disabled = false): Promise<void> {
  if (!globalHapticEnabled || disabled || !isNativeApp()) return;
  try {
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    // Ignore haptic failures on devices without vibrator
  }
}

export async function downloadAndInstallUpdateApk(opts: {
  url: string;
  version: string;
  expectedBytes?: number;
}): Promise<{ started: boolean; status: string }> {
  if (!opts.url) return { started: false, status: 'error' };
  if (isNativeApp()) {
    return await NawakSystemBridge.downloadAndInstallApk(opts);
  }
  await openExternalUrl(opts.url);
  return { started: true, status: 'external' };
}

export async function startNativeSpeechDictation(
  lang: string
): Promise<{ started: boolean; reason?: string }> {
  if (!isNativeApp()) return { started: false, reason: 'web' };
  try {
    return await NawakSystemBridge.startSpeechDictation({ lang });
  } catch {
    return { started: false, reason: 'bridge_error' };
  }
}

export async function stopNativeSpeechDictation(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await NawakSystemBridge.stopSpeechDictation();
  } catch {
    // Ignore stop error
  }
}

export function subscribeSpeechDictationEvents(handlers: {
  onResult?: (evt: { transcript: string; isFinal: boolean }) => void;
  onLevel?: (level: number) => void;
  onState?: (evt: { state: 'listening' | 'stopped' | 'error'; message?: string }) => void;
}): () => void {
  if (!isNativeApp() || !NawakSystemBridge.addListener) return () => {};
  const removers: Array<Promise<{ remove: () => Promise<void> }>> = [];

  if (handlers.onResult) {
    removers.push(
      NawakSystemBridge.addListener('speechDictationResult', (data) => {
        handlers.onResult?.({
          transcript: String(data.transcript || ''),
          isFinal: Boolean(data.isFinal),
        });
      })
    );
  }

  if (handlers.onLevel) {
    removers.push(
      NawakSystemBridge.addListener('speechDictationLevel', (data) => {
        handlers.onLevel?.(Number(data.level || 0));
      })
    );
  }

  if (handlers.onState) {
    removers.push(
      NawakSystemBridge.addListener('speechDictationState', (data) => {
        handlers.onState?.({
          state: String(data.state || 'stopped') as 'listening' | 'stopped' | 'error',
          message: data.message ? String(data.message) : undefined,
        });
      })
    );
  }

  return () => {
    for (const p of removers) {
      void p.then((h) => h.remove()).catch(() => {});
    }
  };
}

const webTtsListeners = new Set<(state: 'SPEAKING' | 'IDLE') => void>();
let webTtsFallbackTimer: number | null = null;

function notifyWebTtsState(state: 'SPEAKING' | 'IDLE') {
  for (const listener of webTtsListeners) {
    try {
      listener(state);
    } catch {
      // Ignore subscriber failure
    }
  }
}

function sanitizeTextForSpeech(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[*_`#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function subscribeTtsStateEvents(
  onState: (state: 'SPEAKING' | 'IDLE') => void
): () => void {
  webTtsListeners.add(onState);

  let nativeRemover: Promise<{ remove: () => Promise<void> }> | null = null;
  if (isNativeApp() && NawakSystemBridge.addListener) {
    nativeRemover = NawakSystemBridge.addListener('ttsStateChanged', (data) => {
      const next = String(data.state || 'IDLE').toUpperCase() === 'SPEAKING' ? 'SPEAKING' : 'IDLE';
      onState(next);
    });
  }

  return () => {
    webTtsListeners.delete(onState);
    if (nativeRemover) {
      void nativeRemover.then((h) => h.remove()).catch(() => {});
    }
  };
}

export async function speakAssistantText(
  text: string,
  lang: 'id' | 'en' | string = 'id-ID'
): Promise<{ speaking: boolean }> {
  const cleanText = sanitizeTextForSpeech(text);
  if (!cleanText) {
    notifyWebTtsState('IDLE');
    return { speaking: false };
  }

  const normalizedLang = lang === 'en' ? 'en-US' : lang === 'id' ? 'id-ID' : lang;

  if (isNativeApp()) {
    try {
      const res = await NawakSystemBridge.speakText({
        text: cleanText,
        lang: normalizedLang,
      });
      return { speaking: Boolean(res?.speaking) };
    } catch {
      notifyWebTtsState('IDLE');
      return { speaking: false };
    }
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    notifyWebTtsState('IDLE');
    return { speaking: false };
  }

  try {
    if (webTtsFallbackTimer !== null) {
      window.clearTimeout(webTtsFallbackTimer);
      webTtsFallbackTimer = null;
    }
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = normalizedLang;
    utterance.rate = 1.02;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const langPrefix = normalizedLang.slice(0, 2).toLowerCase();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase() === normalizedLang.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    let finished = false;
    const markDone = () => {
      if (finished) return;
      finished = true;
      if (webTtsFallbackTimer !== null) {
        window.clearTimeout(webTtsFallbackTimer);
        webTtsFallbackTimer = null;
      }
      notifyWebTtsState('IDLE');
    };

    utterance.onstart = () => {
      if (!finished) notifyWebTtsState('SPEAKING');
    };
    utterance.onend = markDone;
    utterance.onerror = markDone;

    // Estimated upper bound safeguard if browser stalls speechSynthesis end event
    const estMs = Math.max(2500, Math.min(24000, cleanText.length * 95 + 1800));
    webTtsFallbackTimer = window.setTimeout(markDone, estMs);

    notifyWebTtsState('SPEAKING');
    window.speechSynthesis.speak(utterance);
    return { speaking: true };
  } catch {
    notifyWebTtsState('IDLE');
    return { speaking: false };
  }
}

export async function stopAssistantSpeech(): Promise<void> {
  if (webTtsFallbackTimer !== null) {
    window.clearTimeout(webTtsFallbackTimer);
    webTtsFallbackTimer = null;
  }

  if (isNativeApp()) {
    try {
      await NawakSystemBridge.stopSpeaking();
    } catch {
      // Ignore native stop failure
    }
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser cancel failure
    }
  }

  notifyWebTtsState('IDLE');
}

export async function openExternalUrl(url: string): Promise<void> {
  if (!url) return;
  if (isNativeApp()) {
    try {
      await Browser.open({ url });
      return;
    } catch {
      // Fall through to browser navigation
    }
  }
  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export async function exitNativeApp(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await App.exitApp();
  } catch {
    // Ignore exit failures
  }
}

export async function registerNativeBackButton(
  onBack: () => boolean
): Promise<() => void> {
  if (!isNativeApp()) return () => {};
  try {
    const handle = await App.addListener('backButton', () => {
      const handled = onBack();
      if (!handled) {
        void exitNativeApp();
      }
    });
    return () => {
      void handle.remove();
    };
  } catch {
    return () => {};
  }
}

export async function copyTextSafely(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback when document lacks focus or permission
    }
  }
  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }
  return false;
}
