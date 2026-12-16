import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { subscribeNativeSystemEvents } from '../utils/nativeBridge';

export interface Android17SystemState {
  isNative: boolean;
  keyboardHeight: number;
  isFreeformOrDesktop: boolean;
  audioOutputDevice: 'speaker' | 'bluetooth' | 'wired' | 'unknown';
}

interface UseAndroid17Options {
  onBackNavigate?: () => boolean;
  onShortcutNewChat?: () => void;
  onShortcutToggleMode?: () => void;
  onShortcutEscape?: () => void;
}

interface CapacitorKeyboardPlugin {
  addListener(
    eventName: 'keyboardWillShow' | 'keyboardDidShow' | 'keyboardWillHide' | 'keyboardDidHide',
    listenerFunc: (info?: { keyboardHeight?: number }) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

function readCssPxVar(name: string): number {
  if (typeof window === 'undefined') return 0;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const parsed = parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function useAndroid17System(options: UseAndroid17Options = {}): Android17SystemState {
  const isNative = Capacitor.isNativePlatform();
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [isFreeformOrDesktop, setIsFreeformOrDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 840 : false
  );
  const [audioOutputDevice, setAudioOutputDevice] =
    useState<Android17SystemState['audioOutputDevice']>('speaker');

  const optionsRef = useRef(options);
  optionsRef.current = options;

  // 1. Unified Edge-to-Edge Soft Keyboard (IME) + Freeform Window Listener
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let baselineInnerHeight = window.innerHeight;
    let lastInnerWidth = window.innerWidth;
    let nativeNavBottom = readCssPxVar('--native-nav-bottom');
    const initialIme = readCssPxVar('--native-ime-bottom');
    let nativeImeTotal = initialIme > 0 ? initialIme + nativeNavBottom : 0;
    let capKeyboardHeight = 0;
    const delayedTimers: number[] = [];

    const measureAndApply = () => {
      setIsFreeformOrDesktop(window.innerWidth >= 840);

      const vv = window.visualViewport;
      const vvOverlap = vv
        ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))
        : 0;
      const nativeTotalKb = Math.max(nativeImeTotal, capKeyboardHeight);

      if (Math.abs(window.innerWidth - lastInnerWidth) > 20) {
        lastInnerWidth = window.innerWidth;
        baselineInnerHeight = window.innerHeight;
      } else if (vvOverlap <= 20 && nativeTotalKb <= 20) {
        baselineInnerHeight = window.innerHeight;
      }

      const windowShrink = Math.max(0, Math.round(baselineInnerHeight - window.innerHeight));
      const compensatedNativeKb = Math.max(0, Math.round(nativeTotalKb - windowShrink));

      const effectiveKbHeight =
        vvOverlap > 40
          ? vvOverlap
          : compensatedNativeKb > 40
            ? compensatedNativeKb
            : 0;

      document.documentElement.style.setProperty(
        '--nawak-keyboard-height',
        `${effectiveKbHeight}px`
      );
      setKeyboardHeight((prev) => (prev === effectiveKbHeight ? prev : effectiveKbHeight));
    };

    const scheduleDelayedMeasurements = () => {
      measureAndApply();
      delayedTimers.push(window.setTimeout(measureAndApply, 80));
      delayedTimers.push(window.setTimeout(measureAndApply, 250));
    };

    measureAndApply();

    const vv = window.visualViewport;
    window.addEventListener('resize', measureAndApply);
    vv?.addEventListener('resize', measureAndApply);
    vv?.addEventListener('scroll', measureAndApply);

    // Source 2: Android WindowInsetsCompat.Type.ime() bridge (MainActivity.kt)
    const unsubscribeNativeInsets = subscribeNativeSystemEvents({
      onWindowInsets: (insets) => {
        nativeNavBottom = Math.max(0, Number(insets.bottom || 0));
        const imeGap = Math.max(0, Number(insets.imeBottom || 0));
        nativeImeTotal = imeGap > 0 ? imeGap + nativeNavBottom : 0;
        measureAndApply();
      },
    });

    // Source 3: Optional Capacitor Keyboard plugin (guarded, never imported statically)
    let active = true;
    const capHandles: Array<Promise<{ remove: () => Promise<void> }>> = [];
    if (isNative && Capacitor.isPluginAvailable('Keyboard')) {
      try {
        const keyboardPlugin = registerPlugin<CapacitorKeyboardPlugin>('Keyboard');
        const onShow = (info?: { keyboardHeight?: number }) => {
          if (!active) return;
          capKeyboardHeight = Math.max(0, Math.round(Number(info?.keyboardHeight || 0)));
          measureAndApply();
        };
        const onHide = () => {
          if (!active) return;
          capKeyboardHeight = 0;
          measureAndApply();
        };
        capHandles.push(keyboardPlugin.addListener('keyboardWillShow', onShow));
        capHandles.push(keyboardPlugin.addListener('keyboardDidShow', onShow));
        capHandles.push(keyboardPlugin.addListener('keyboardWillHide', onHide));
        capHandles.push(keyboardPlugin.addListener('keyboardDidHide', onHide));
      } catch {
        // Ignore if native Keyboard plugin is unavailable
      }
    }

    // Source 4: Composer focusin/focusout fallback re-measurement
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT') &&
        target.closest('.nawak-composer-capsule')
      ) {
        scheduleDelayedMeasurements();
      }
    };
    const onFocusOut = (e: FocusEvent) => {
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT') &&
        target.closest('.nawak-composer-capsule')
      ) {
        scheduleDelayedMeasurements();
      }
    };
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);

    return () => {
      active = false;
      for (const tid of delayedTimers) {
        window.clearTimeout(tid);
      }
      window.removeEventListener('resize', measureAndApply);
      vv?.removeEventListener('resize', measureAndApply);
      vv?.removeEventListener('scroll', measureAndApply);
      unsubscribeNativeInsets();
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      for (const h of capHandles) {
        void h.then((handle) => handle.remove()).catch(() => {});
      }
    };
  }, [isNative]);

  // 2. Capacitor Native Hardware / Predictive Back Guarded
  useEffect(() => {
    if (!isNative) return;
    let active = true;
    let listenerHandle: { remove: () => Promise<void> } | null = null;
    void App.addListener('backButton', ({ canGoBack }) => {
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

  return { isNative, keyboardHeight, isFreeformOrDesktop, audioOutputDevice };
}
