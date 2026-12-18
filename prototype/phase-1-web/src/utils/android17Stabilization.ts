/**
 * Pure stabilization geometry & gesture helpers for NawakAi Android 17 / API 37.
 * Zero DOM/React/Capacitor imports so both runtime UI and Node unit tests can import cleanly.
 */

const EYE_BOX_WIDTH_RATIO = 0.564216;
const EYE_BOX_HEIGHT_RATIO = 0.416667;

export interface SplashLayoutInput {
  rootW: number;
  rootH: number;
  mascotW: number;
  mascotH: number;
  wordmarkW: number;
  marginLeft: number;
}

export interface SplashLayoutMetrics {
  introScale: number;
  centerShiftX: number;
}

export function computeSplashLayoutMetrics(input: SplashLayoutInput): SplashLayoutMetrics {
  const safeRootW = Math.max(240, input.rootW || 360);
  const safeRootH = Math.max(360, input.rootH || 800);
  const safeMascotW = Math.max(48, input.mascotW || 74);
  const safeMascotH = Math.max(44, input.mascotH || 70.8);
  const safeWordmarkW = Math.max(60, input.wordmarkW || 138);
  const safeMarginLeft = Math.max(4, input.marginLeft || 12);

  // Jaga lebar kotak mata <= 84% lebar viewport sehingga lirik kiri/kanan (+/-6.2%) tidak terpotong
  const maxSafeEyeScale = (safeRootW * 0.84) / (safeMascotW * EYE_BOX_WIDTH_RATIO);
  const maxSafeVertScale = (safeRootH * 0.72) / (safeMascotH * EYE_BOX_HEIGHT_RATIO);
  const desiredFillScale = Math.max(
    6.2,
    Math.min(safeRootW / (safeMascotW * 0.62), safeRootH / (safeMascotH * 0.52))
  );

  const introScale = Math.max(
    3.2,
    Math.min(desiredFillScale, maxSafeEyeScale, maxSafeVertScale)
  );
  const centerShiftX = (safeWordmarkW + safeMarginLeft) / 2;

  return {
    introScale: Number(introScale.toFixed(4)),
    centerShiftX: Number(centerShiftX.toFixed(2)),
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
  const edgeLimit = input.maxEdgePx ?? 28;
  if (!Number.isFinite(input.clientX) || input.clientX < 0) return false;
  if (input.clientX > edgeLimit) return false;
  if (input.viewportWidth > 0 && input.clientX >= input.viewportWidth - 28) return false;
  return true;
}
