/**
 * Pure stabilization geometry & gesture helpers for NawakAi Android 17 / API 37.
 * Zero DOM/React/Capacitor imports so both runtime UI and Node unit tests can import cleanly.
 */

export interface SplashCssVarsInput {
  slotWidth: number;
  hdWidth: number;
  wordmarkWidth: number;
  marginLeft: number;
}

export interface SplashCssVarsResult {
  endScale: string;
  centerDx: string;
}

export function computeSplashCssVars(input: SplashCssVarsInput): SplashCssVarsResult {
  const finalW = input.slotWidth > 0 ? input.slotWidth : 74;
  const hdW = input.hdWidth > 0 ? input.hdWidth : 1061;
  const wmW = input.wordmarkWidth > 0 ? input.wordmarkWidth : 138;
  const gap = Number.isFinite(input.marginLeft) && input.marginLeft >= 0 ? input.marginLeft : 12;

  const endScale = finalW / hdW;
  const centerDx = (wmW + gap) / 2;

  return {
    endScale: endScale.toFixed(4),
    centerDx: `${centerDx.toFixed(2)}px`,
  };
}

export interface KeyboardInsetCalculationInput {
  isNative: boolean;
  reportedNativeKbHeight: number;
  baselineLayoutHeight: number;
  windowInnerHeight: number;
  visualViewportHeight: number | null;
  visualViewportOffsetTop: number;
}

export function computeEffectiveKeyboardInset(input: KeyboardInsetCalculationInput): number {
  const safeInner = Math.max(0, Math.round(input.windowInnerHeight || 0));
  const safeBaseline = Math.max(safeInner, Math.round(input.baselineLayoutHeight || safeInner));
  const vvHeight =
    typeof input.visualViewportHeight === 'number' && Number.isFinite(input.visualViewportHeight)
      ? input.visualViewportHeight
      : safeInner;
  const vvTop = Number.isFinite(input.visualViewportOffsetTop) ? input.visualViewportOffsetTop : 0;

  if (input.isNative) {
    const resizedDelta = Math.max(0, safeBaseline - safeInner);
    const vvOverlap = Math.max(0, Math.round(safeInner - vvHeight - vvTop));
    const nativeReported = Math.max(0, Math.round(input.reportedNativeKbHeight || 0));
    const totalKeyboardExtent = Math.max(nativeReported, resizedDelta + vvOverlap);
    const residual = Math.max(0, totalKeyboardExtent - resizedDelta);
    return residual > 16 ? Math.min(residual, Math.round(safeBaseline * 0.6)) : 0;
  }

  const rawVvOverlap = Math.max(0, Math.round(safeInner - vvHeight - vvTop));
  const maxFallbackKb = Math.round(safeInner * 0.55);
  const clamped = Math.min(rawVvOverlap, maxFallbackKb);
  return clamped > 40 ? clamped : 0;
}

export interface DrawerSwipeCheckInput {
  clientX: number;
  viewportWidth: number;
  maxEdgePx?: number;
  inIgnoredTarget?: boolean;
}

export function shouldHandleDrawerOpenSwipe(input: DrawerSwipeCheckInput): boolean {
  if (input.inIgnoredTarget) return false;
  if (!Number.isFinite(input.clientX) || input.clientX < 0) return false;
  if (input.viewportWidth > 0 && input.clientX >= input.viewportWidth - 28) return false;
  if (typeof input.maxEdgePx === 'number' && Number.isFinite(input.maxEdgePx)) {
    return input.clientX <= input.maxEdgePx;
  }
  return true;
}

export interface ComposerKeyDownEvalInput {
  key: string;
  keyCode?: number;
  isComposing?: boolean;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  isMobileOrTouch: boolean;
  enterToSend?: boolean;
}

/**
 * Determines whether a `<textarea>` Enter keydown should submit the composer.
 * - Never submits during IME composition (`isComposing` or `keyCode === 229`).
 * - On mobile / touch / native Capacitor devices, regular Enter ALWAYS inserts `\n`.
 * - `Ctrl+Enter` / `Cmd+Enter` submits on physical/external keyboards across all devices.
 * - On non-touch desktop, submits on `Enter` without `Shift` when `enterToSend` is enabled.
 */
export function shouldComposerSendOnEnter(input: ComposerKeyDownEvalInput): boolean {
  if (input.isComposing || input.keyCode === 229) return false;
  if (input.key !== 'Enter') return false;
  if (input.ctrlKey || input.metaKey) return true;
  if (input.isMobileOrTouch) return false;
  return input.enterToSend !== false && !input.shiftKey;
}

