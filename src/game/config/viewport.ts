import Phaser from 'phaser';

export const BASE_W = 360;
export const BASE_H = 640;

export interface SafeInsets {
  top: number;
  bottom: number;
}

/**
 * Computes a responsive logical resolution that fills 100% of the screen
 * in both portrait mobile, horizontal/rotated mobile, and full-size laptop/desktop
 * windows with zero letterbox bars.
 */
export function computeLogicalSize(
  winW = typeof window !== 'undefined' ? window.innerWidth : BASE_W,
  winH = typeof window !== 'undefined' ? window.innerHeight : BASE_H,
): { width: number; height: number } {
  if (winW <= 0 || winH <= 0) return { width: BASE_W, height: BASE_H };
  const ratio = winH / winW;
  // Landscape mobile or laptop/desktop full-screen
  if (winW > winH || ratio < 1.25) {
    const height = winH < 500 ? 440 : 540;
    const width = Math.max(480, Math.min(1280, Math.round(height * (winW / winH))));
    return { width, height };
  }
  const height = Math.max(560, Math.min(920, Math.round(BASE_W * ratio)));
  return { width: BASE_W, height };
}

export function getSafeInsets(scene: Phaser.Scene): SafeInsets {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { top: 0, bottom: 0 };
  }
  const style = getComputedStyle(document.documentElement);
  const rawTop = parseFloat(style.getPropertyValue('--sat')) || 0;
  const rawBottom = parseFloat(style.getPropertyValue('--sab')) || 0;
  const cssToGame = scene.scale.height / Math.max(1, window.innerHeight);
  return {
    top: Math.min(48, Math.round(rawTop * cssToGame)),
    bottom: Math.min(48, Math.round(rawBottom * cssToGame)),
  };
}

/**
 * Places a portrait background image using aspect-preserving cover scaling so
 * there are never top/bottom or side bars regardless of screen aspect ratio.
 */
export function placeCoverBackdrop(scene: Phaser.Scene, texKey: string): Phaser.GameObjects.Image {
  const w = scene.scale.width;
  const h = scene.scale.height;
  const img = scene.add.image(w / 2, h / 2, texKey);
  const scale = Math.max(w / img.width, h / img.height);
  img.setScale(scale);
  return img;
}
