import type React from 'react';
import { Capacitor } from '@capacitor/core';
import { shouldComposerSendOnEnter } from './android17Stabilization';

export function isMobileTouchComposerEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  if (Capacitor.isNativePlatform()) return true;
  if (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) {
    return true;
  }
  return window.innerWidth < 768;
}

export function handleComposerTextareaKeyDown(
  e: React.KeyboardEvent<HTMLTextAreaElement>,
  onSend: () => void,
  enterToSend = true
): void {
  const nativeEvt = e.nativeEvent as KeyboardEvent | undefined;
  const shouldSend = shouldComposerSendOnEnter({
    key: e.key,
    keyCode: nativeEvt?.keyCode ?? e.keyCode,
    isComposing: Boolean(nativeEvt?.isComposing),
    shiftKey: e.shiftKey,
    ctrlKey: e.ctrlKey,
    metaKey: e.metaKey,
    isMobileOrTouch: isMobileTouchComposerEnvironment(),
    enterToSend,
  });

  if (shouldSend) {
    e.preventDefault();
    onSend();
  }
}
