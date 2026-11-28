import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { loadSave } from '../storage/saveData';
import { AudioManager } from '../game/systems/AudioManager';

export interface PlatformCallbacks {
  onPauseRequested?: () => void;
  onBackButton?: () => boolean; // return true if handled
}

let callbacks: PlatformCallbacks = {};
let initialized = false;

export function setPlatformCallbacks(next: PlatformCallbacks): void {
  callbacks = next;
}

export async function initNativePlatform(): Promise<void> {
  if (initialized) return;
  initialized = true;

  if (Capacitor.isNativePlatform()) {
    try {
      await StatusBar.setStyle({ style: Style.Dark });
      await StatusBar.hide();
    } catch {
      // Ignore on unsupported web/emulators
    }
    try {
      await App.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) {
          AudioManager.pauseForBackground();
          callbacks.onPauseRequested?.();
        } else {
          AudioManager.resumeFromBackground();
        }
      });
      await App.addListener('backButton', ({ canGoBack }) => {
        const handled = callbacks.onBackButton?.() ?? false;
        if (!handled && !canGoBack) {
          void App.exitApp();
        }
      });
    } catch {
      // Ignore if plugin unavailable
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        AudioManager.pauseForBackground();
        callbacks.onPauseRequested?.();
      } else {
        AudioManager.resumeFromBackground();
      }
    });
  }
}

export async function hideNativeSplash(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await SplashScreen.hide();
  } catch {
    // Ignore
  }
}

export function triggerHaptic(kind: 'light' | 'medium' | 'heavy' = 'light'): void {
  if (!loadSave().settings.vibration) return;
  if (Capacitor.isNativePlatform()) {
    const style =
      kind === 'heavy' ? ImpactStyle.Heavy : kind === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light;
    void Haptics.impact({ style }).catch(() => {});
    return;
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(kind === 'heavy' ? 28 : kind === 'medium' ? 16 : 9);
    }
  } catch {
    // Ignore
  }
}
