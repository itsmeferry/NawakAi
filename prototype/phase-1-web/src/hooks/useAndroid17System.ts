import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';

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

  // 1. IME Keyboard Inset & Freeform Window Listener
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateViewport = () => {
      const vv = window.visualViewport;
      if (vv) {
        const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        const normalizedKb = kb > 80 ? Math.round(kb) : 0;
        setKeyboardHeight(normalizedKb);
        document.documentElement.style.setProperty('--nawak-keyboard-height', `${normalizedKb}px`);
      }
      setIsFreeformOrDesktop(window.innerWidth >= 840);
    };
    updateViewport();
    window.visualViewport?.addEventListener('resize', updateViewport);
    window.visualViewport?.addEventListener('scroll', updateViewport);
    window.addEventListener('resize', updateViewport);
    return () => {
      window.visualViewport?.removeEventListener('resize', updateViewport);
      window.visualViewport?.removeEventListener('scroll', updateViewport);
      window.removeEventListener('resize', updateViewport);
    };
  }, []);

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
