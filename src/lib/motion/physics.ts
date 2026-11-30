export * from '@/lib/motion/presets';

export const MAX_DRAG_TILT_DEGREES = 12;
export const DRAG_TILT_VELOCITY_SCALE = 0.012;
export const DRAG_TILT_DEADZONE_DEGREES = 0.2;

/**
 * Maps horizontal pointer velocity (px/s) to a clamped card tilt angle in
 * degrees (default -12deg .. +12deg, or ±18deg in Arcade mode), with a tiny
 * deadzone around zero so stationary cards settle cleanly to 0deg.
 */
export function computeDragTilt(
  velocityPxPerSec: number,
  maxDegrees = MAX_DRAG_TILT_DEGREES,
  scale = DRAG_TILT_VELOCITY_SCALE,
): number {
  if (!Number.isFinite(velocityPxPerSec)) return 0;
  const raw = velocityPxPerSec * scale;
  if (Math.abs(raw) < DRAG_TILT_DEADZONE_DEGREES) return 0;
  return Math.max(-maxDegrees, Math.min(maxDegrees, raw));
}
