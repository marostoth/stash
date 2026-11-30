/**
 * Purely additive Arcade physics layer for physical card manipulation:
 * 7° 3D foil tilt, aggressive drag tilt, drop squash, neighbor desk jolt,
 * vertical container punch, and bouncy tag pops.
 */

export const FOIL_MAX_TILT_DEGREES = 7;
export const FOIL_PERSPECTIVE_PX = 800;

export const FOIL_SPRING_CONFIG = {
  stiffness: 340,
  damping: 24,
  mass: 0.5,
};

export const ARCADE_DRAG_TILT_MAX_DEGREES = 18;
export const ARCADE_DRAG_TILT_VELOCITY_SCALE = 0.018;

export const ARCADE_TILT_SPRING_CONFIG = {
  stiffness: 260,
  damping: 14,
  mass: 0.7,
};

export const ARCADE_TAG_POP_SPRING = {
  type: 'spring' as const,
  stiffness: 580,
  damping: 16,
  mass: 0.65,
};

export const ARCADE_SQUASH_KEYFRAMES = {
  scale: [1.055, 0.955, 1],
  y: [-3, 2, 0],
};

export const ARCADE_SQUASH_TRANSITION = {
  duration: 0.16,
  times: [0, 0.32, 1],
  ease: [
    [0.7, 0, 1, 1],
    [0.18, 0.89, 0.32, 1],
  ] as [
    readonly [number, number, number, number],
    readonly [number, number, number, number],
  ],
};

export const ARCADE_HEADSHAKE_KEYFRAMES = {
  x: [0, -8, 8, -5, 5, -2, 0],
};

export const ARCADE_HEADSHAKE_TRANSITION = {
  duration: 0.36,
  ease: 'easeInOut' as const,
};

export const ARCADE_CONTAINER_PUNCH_HEAVY = {
  y: [0, 5.5, -2, 0.6, 0],
  x: [0, 0.45, -0.3, 0, 0],
};

export const ARCADE_CONTAINER_PUNCH_LIGHT = {
  y: [0, 4, -1.8, 0.6, 0],
  x: [0, 0.35, -0.25, 0, 0],
};

export const ARCADE_CONTAINER_PUNCH_TRANSITION = {
  duration: 0.13,
  times: [0, 0.24, 0.58, 0.82, 1],
  ease: 'easeOut' as const,
};

export const ARCADE_NEIGHBOR_JOLT_TRANSITION = {
  duration: 0.22,
  times: [0, 0.3, 0.7, 1],
  ease: [0.22, 0.85, 0.34, 1] as const,
};

export interface FoilTiltResult {
  rotateX: number;
  rotateY: number;
  glareX: number;
  glareY: number;
}

/**
 * Converts normalized [0..1] pointer coordinates inside a card to clamped 3D
 * tilt angles (±7deg default) and glare percentage coordinates.
 */
export function computeFoilTilt(
  relX: number,
  relY: number,
  maxDegrees = FOIL_MAX_TILT_DEGREES,
): FoilTiltResult {
  const safeX = Number.isFinite(relX) ? Math.max(0, Math.min(1, relX)) : 0.5;
  const safeY = Number.isFinite(relY) ? Math.max(0, Math.min(1, relY)) : 0.5;

  const dx = (safeX - 0.5) * 2;
  const dy = (safeY - 0.5) * 2;

  const rotateY = Math.max(-maxDegrees, Math.min(maxDegrees, dx * maxDegrees));
  const rotateX = Math.max(-maxDegrees, Math.min(maxDegrees, -dy * maxDegrees));

  return {
    rotateX: Object.is(rotateX, -0) ? 0 : rotateX,
    rotateY: Object.is(rotateY, -0) ? 0 : rotateY,
    glareX: Math.round(safeX * 100),
    glareY: Math.round(safeY * 100),
  };
}

export interface Point2D {
  x: number;
  y: number;
}

export interface NeighborJoltVector {
  dx: number;
  dy: number;
  delaySec: number;
}

/**
 * Computes a radial desk-jolt impulse pushing (direction = 1) or pulling via
 * vacuum implosion (direction = -1) a sibling card relative to an origin,
 * attenuated by distance. Returns null outside the radius or at the origin.
 */
export function computeNeighborJolt(
  impact: Point2D,
  neighbor: Point2D,
  maxDisplacementPx = 9,
  radiusPx = 580,
  direction: 1 | -1 = 1,
): NeighborJoltVector | null {
  const rawDx = neighbor.x - impact.x;
  const rawDy = neighbor.y - impact.y;
  const dist = Math.hypot(rawDx, rawDy);
  if (!Number.isFinite(dist) || dist < 12 || dist > radiusPx) {
    return null;
  }
  const falloff = (1 - dist / radiusPx) ** 1.35;
  const magnitude = Math.max(1.5, maxDisplacementPx * falloff);
  const dx = Number(((rawDx / dist) * magnitude * direction).toFixed(2));
  const dy = Number(((rawDy / dist) * magnitude * direction).toFixed(2));
  const delaySec = Number(
    Math.min(0.06, 0.012 + (dist / radiusPx) * 0.048).toFixed(3),
  );
  return { dx, dy, delaySec };
}
