import Phaser from 'phaser';

export const BASE_W = 360;
export const BASE_H = 640;

export interface SafeInsets {
  top: number;
  bottom: number;
}

/**
 * Computes a responsive logical resolution keeping horizontal pixel density
 * fixed at 360px wide while adapting vertical height to match portrait mobile
 * screens (16:9, 19.5:9, 20:9, 21:9) with zero top/bottom black bars.
 */
export function computeLogicalSize(
  winW = typeof window !== 'undefined' ? window.innerWidth : BASE_W,
  winH = typeof window !== 'undefined' ? window.innerHeight : BASE_H,
): { width: number; height: number } {
  if (winW <= 0 || winH <= 0) return { width: BASE_W, height: BASE_H };
  const ratio = winH / winW;
  // On landscape / wide desktop windows, preserve a clean 9:16 portrait frame
  if (ratio < 1.35) {
    return { width: BASE_W, height: BASE_H };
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
