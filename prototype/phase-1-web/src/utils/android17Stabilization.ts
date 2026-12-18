/**
 * Pure stabilization geometry & gesture helpers for NawakAi Android 17 / API 37.
 * Zero DOM/React/Capacitor imports so both runtime UI and Node unit tests can import cleanly.
 */

const EYE_BOX_WIDTH_RATIO = 0.564216;
const EYE_BOX_HEIGHT_RATIO = 0.416667;

export interface SplashLayoutInput {
  rootW: number;
  rootH: number;
  wordmarkW?: number;
}

export interface SplashLayoutMetrics {
  logoSize: number;
  logoHeight: number;
  fullMascotW: number;
  fullMascotH: number;
  finalScale: number;
  wordmarkGap: number;
  wordmarkFontSize: number;
  finalMascotTx: number;
  wordmarkLeftOffset: number;
}

const MASCOT_ASPECT_RATIO = 1129 / 1080;

export function computeSplashLayoutMetrics(input: SplashLayoutInput): SplashLayoutMetrics {
  const safeRootW = Math.max(240, input.rootW || 360);
  const safeRootH = Math.max(360, input.rootH || 800);

  const logoSize = Math.max(68, Math.min(92, Math.min(safeRootW * 0.195, safeRootH * 0.095)));
  const logoHeight = logoSize / MASCOT_ASPECT_RATIO;
  const wordmarkGap = logoSize * 0.165;
  const wordmarkFontSize = logoSize * 0.445;
  const safeWordmarkW = Math.max(60, input.wordmarkW || wordmarkFontSize * 4.45);

  // Render full-face mascot at crisp large pixel dimensions and scale DOWN via GPU transform
  // Keep eye patch width <= 84% viewport width and height <= 72% viewport height so outer eye corners never clip
  const maxMascotWByWidth = (safeRootW * 0.84) / EYE_BOX_WIDTH_RATIO;
  const maxMascotWByHeight = ((safeRootH * 0.72) / EYE_BOX_HEIGHT_RATIO) * MASCOT_ASPECT_RATIO;
  const desiredMascotW = Math.min(safeRootW * 1.42, safeRootH * 0.82);

  const fullMascotW = Math.max(
    logoSize * 2.4,
    Math.min(desiredMascotW, maxMascotWByWidth, maxMascotWByHeight)
  );
  const fullMascotH = fullMascotW / MASCOT_ASPECT_RATIO;
  const finalScale = logoSize / fullMascotW;

  // Center lockup [logo + gap + wordmark] horizontally around viewport 0
  const finalMascotTx = -((safeWordmarkW + wordmarkGap) / 2);
  const wordmarkLeftOffset = (logoSize + wordmarkGap - safeWordmarkW) / 2;

  return {
    logoSize: Number(logoSize.toFixed(2)),
    logoHeight: Number(logoHeight.toFixed(2)),
    fullMascotW: Number(fullMascotW.toFixed(2)),
    fullMascotH: Number(fullMascotH.toFixed(2)),
    finalScale: Number(finalScale.toFixed(5)),
    wordmarkGap: Number(wordmarkGap.toFixed(2)),
    wordmarkFontSize: Number(wordmarkFontSize.toFixed(2)),
    finalMascotTx: Number(finalMascotTx.toFixed(2)),
    wordmarkLeftOffset: Number(wordmarkLeftOffset.toFixed(2)),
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
