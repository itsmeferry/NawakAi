import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Keyboard } from '@capacitor/keyboard';
import { subscribeNativeSystemEvents } from '../utils/nativeBridge';
import {
  computeEffectiveKeyboardInset,
  type KeyboardInsetCalculationInput,
} from '../utils/android17Stabilization';

export { computeEffectiveKeyboardInset, type KeyboardInsetCalculationInput };

export interface Android17SystemState {
  isNative: boolean;
  isKeyboardOpen: boolean;
  isFreeformOrDesktop: boolean;
  audioOutputDevice: 'speaker' | 'bluetooth' | 'wired' | 'unknown';
}

interface UseAndroid17Options {
  onBackNavigate?: () => boolean;
  onShortcutNewChat?: () => void;
  onShortcutToggleMode?: () => void;
  onShortcutEscape?: () => void;
}

/**
 * Menutup keyboard aktif & mengaburkan fokus input terlebih dahulu saat tombol Back ditekan.
 */
export function hideKeyboardIfOpen(): boolean {
  if (typeof document === 'undefined') return false;
  const active = document.activeElement;
  const isEditable =
    active instanceof HTMLInputElement ||
    active instanceof HTMLTextAreaElement ||
    (active instanceof HTMLElement && active.isContentEditable);

  const kbOpenAttr = document.documentElement.dataset.keyboardOpen === 'true';
  if (!isEditable && !kbOpenAttr) return false;

  if (active instanceof HTMLElement) {
    active.blur();
  }
  if (Capacitor.isNativePlatform()) {
    void Keyboard.hide().catch(() => undefined);
  }
  return true;
}

export function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.dataset.keyboardOpen === 'true';
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = (evt?: Event) => {
      if (evt instanceof CustomEvent && typeof evt.detail === 'boolean') {
        setOpen(evt.detail);
      } else {
        setOpen(document.documentElement.dataset.keyboardOpen === 'true');
      }
    };
    sync();
    window.addEventListener('nawakai:keyboardchange', sync);
    return () => window.removeEventListener('nawakai:keyboardchange', sync);
  }, []);

  return open;
}

export function useAndroid17System(options: UseAndroid17Options = {}): Android17SystemState {
  const isNative = Capacitor.isNativePlatform();
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [isFreeformOrDesktop, setIsFreeformOrDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 840 : false
  );
  const [audioOutputDevice, setAudioOutputDevice] =
    useState<Android17SystemState['audioOutputDevice']>('speaker');

  const optionsRef = useRef(options);
  optionsRef.current = options;

  // 1. Unified Edge-to-Edge Soft Keyboard (IME) + Freeform Window Listener (Zero per-frame React re-render)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let rafId: number | null = null;
    let lastAppliedKb = -1;
    let lastOpenFlag: boolean | null = null;
    let lastViewportWidth = window.innerWidth;
    let baselineLayoutHeight = window.innerHeight;
    let reportedNativeKbHeight = 0;
    let settledDesktop = window.innerWidth >= 840;

    const applyMeasurements = () => {
      rafId = null;

      const curW = window.innerWidth;
      const curH = window.innerHeight;
      const desktopNow = curW >= 840;
      if (desktopNow !== settledDesktop) {
        settledDesktop = desktopNow;
        setIsFreeformOrDesktop(desktopNow);
      }

      if (Math.abs(curW - lastViewportWidth) > 40) {
        lastViewportWidth = curW;
        baselineLayoutHeight = curH;
      }

      const vv = window.visualViewport;
      const vvHeight = vv ? vv.height : null;
      const vvTop = vv ? vv.offsetTop : 0;
      const rawVvOverlap = vv ? Math.max(0, Math.round(curH - vv.height - vv.offsetTop)) : 0;

      if (reportedNativeKbHeight === 0 && rawVvOverlap <= 20 && curH > 0) {
        if (curH > baselineLayoutHeight || !lastOpenFlag) {
          baselineLayoutHeight = curH;
        }
      }

      const effectiveKbInset = computeEffectiveKeyboardInset({
        isNative,
        reportedNativeKbHeight,
        baselineLayoutHeight,
        windowInnerHeight: curH,
        visualViewportHeight: vvHeight,
        visualViewportOffsetTop: vvTop,
      });

      const resizedDelta = Math.max(0, baselineLayoutHeight - curH);
      const anyKbVisible =
        reportedNativeKbHeight > 40 ||
        rawVvOverlap > 40 ||
        (isNative && resizedDelta > 100);

      if (effectiveKbInset !== lastAppliedKb) {
        lastAppliedKb = effectiveKbInset;
        const px = `${effectiveKbInset}px`;
        document.documentElement.style.setProperty('--kb-inset', px);
        document.documentElement.style.setProperty('--nawak-keyboard-height', px);
      }

      if (anyKbVisible !== lastOpenFlag) {
        lastOpenFlag = anyKbVisible;
        document.documentElement.dataset.keyboardOpen = anyKbVisible ? 'true' : 'false';
        window.dispatchEvent(new CustomEvent('nawakai:keyboardchange', { detail: anyKbVisible }));
        setIsKeyboardOpen(anyKbVisible);
      }
    };

    const scheduleMeasure = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(applyMeasurements);
    };

    applyMeasurements();

    const vv = window.visualViewport;
    window.addEventListener('resize', scheduleMeasure);
    vv?.addEventListener('resize', scheduleMeasure);
    vv?.addEventListener('scroll', scheduleMeasure);

    const kbHandles: Array<{ remove: () => Promise<void> }> = [];
    let kbListenersActive = true;

    if (isNative) {
      const registerKb = async () => {
        try {
          const h1 = await Keyboard.addListener('keyboardWillShow', (info) => {
            reportedNativeKbHeight = Math.max(0, Math.round(info.keyboardHeight || 0));
            scheduleMeasure();
          });
          const h2 = await Keyboard.addListener('keyboardDidShow', (info) => {
            reportedNativeKbHeight = Math.max(0, Math.round(info.keyboardHeight || 0));
            scheduleMeasure();
          });
          const h3 = await Keyboard.addListener('keyboardWillHide', () => {
            reportedNativeKbHeight = 0;
            scheduleMeasure();
          });
          const h4 = await Keyboard.addListener('keyboardDidHide', () => {
            reportedNativeKbHeight = 0;
            baselineLayoutHeight = Math.max(baselineLayoutHeight, window.innerHeight);
            scheduleMeasure();
          });
          if (kbListenersActive) {
            kbHandles.push(h1, h2, h3, h4);
          } else {
            void h1.remove();
            void h2.remove();
            void h3.remove();
            void h4.remove();
          }
        } catch {
          // Graceful fallback if Keyboard plugin is unavailable in test/web shell
        }
      };
      void registerKb();
    }

    const unsubscribeNativeInsets = subscribeNativeSystemEvents({
      onWindowInsets: (insets) => {
        if (isNative) {
          reportedNativeKbHeight = Math.max(0, Math.round(insets.imeBottom || 0));
          scheduleMeasure();
        }
      },
    });

    return () => {
      kbListenersActive = false;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      window.removeEventListener('resize', scheduleMeasure);
      vv?.removeEventListener('resize', scheduleMeasure);
      vv?.removeEventListener('scroll', scheduleMeasure);
      unsubscribeNativeInsets();
      for (const h of kbHandles) {
        void h.remove();
      }
    };
  }, [isNative]);

  // 2. Capacitor Native Hardware / Predictive Back Guarded
  useEffect(() => {
    if (!isNative) return;
    let active = true;
    let listenerHandle: { remove: () => Promise<void> } | null = null;
    void App.addListener('backButton', ({ canGoBack }) => {
      if (hideKeyboardIfOpen()) return;
      if (optionsRef.current.onBackNavigate?.()) return;
      if (canGoBack) window.history.back();
      else void App.minimizeApp();
    }).then((handle) => {
      if (active) {
        listenerHandle = handle;
      } else {
        void handle.remove();
      }
    });
    return () => {
      active = false;
      void listenerHandle?.remove();
    };
  }, [isNative]);

  // 3. Keyboard / Trackpad Shortcuts (Desktop, Tablet, Freeform)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        optionsRef.current.onShortcutNewChat?.();
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        optionsRef.current.onShortcutToggleMode?.();
      } else if (e.key === 'Escape') {
        optionsRef.current.onShortcutEscape?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // 4. Audio / Bluetooth Output Detection untuk VoiceView
  const refreshAudioRoute = useCallback(async () => {
    try {
      if (!navigator?.mediaDevices?.enumerateDevices) return;
      const devices = await navigator.mediaDevices.enumerateDevices();
      const outputs = devices.filter((d) => d.kind === 'audiooutput');
      const hasBt = outputs.some((d) => /bluetooth|airpods|buds|headset/i.test(d.label));
      const hasWired = outputs.some((d) => /wired|headphone|usb/i.test(d.label));
      setAudioOutputDevice(hasBt ? 'bluetooth' : hasWired ? 'wired' : 'speaker');
    } catch {
      setAudioOutputDevice('unknown');
    }
  }, []);

  useEffect(() => {
    void refreshAudioRoute();
    navigator?.mediaDevices?.addEventListener?.('devicechange', refreshAudioRoute);
    return () => {
      navigator?.mediaDevices?.removeEventListener?.('devicechange', refreshAudioRoute);
    };
  }, [refreshAudioRoute]);

  return { isNative, isKeyboardOpen, isFreeformOrDesktop, audioOutputDevice };
}
