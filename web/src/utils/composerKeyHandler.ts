import type React from 'react';
import { Capacitor } from '@capacitor/core';
import { shouldComposerSendOnEnter } from './android17Stabilization';

export const COMPOSER_TEXTAREA_MIN_HEIGHT = 42;
export const COMPOSER_TEXTAREA_MAX_HEIGHT = 148;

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

export const handleComposerKeyDown = handleComposerTextareaKeyDown;

export function autoResizeComposerTextarea(
  el: HTMLTextAreaElement | null,
  minHeight = COMPOSER_TEXTAREA_MIN_HEIGHT,
  maxHeight = COMPOSER_TEXTAREA_MAX_HEIGHT
): number {
  if (!el) return minHeight;
  el.style.transition = 'none';
  el.style.height = `${minHeight}px`;
  const scrollH = el.scrollHeight || minHeight;
  const nextHeight = Math.min(Math.max(scrollH, minHeight), maxHeight);
  el.style.height = `${nextHeight}px`;
  return scrollH;
}

export function resetComposerTextareaHeight(
  el: HTMLTextAreaElement | null,
  minHeight = COMPOSER_TEXTAREA_MIN_HEIGHT
): void {
  if (!el) return;
  el.style.transition = 'none';
  el.style.height = `${minHeight}px`;
}
