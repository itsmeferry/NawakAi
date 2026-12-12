import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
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
    // Style.Dark = light icons for dark backgrounds; Style.Light = dark icons for light backgrounds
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

export async function triggerHapticLight(disabled = false): Promise<void> {
  if (disabled || !isNativeApp()) return;
  try {
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    // Ignore haptic failures on devices without vibrator
  }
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

