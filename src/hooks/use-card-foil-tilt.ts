import { useMotionTemplate, useMotionValue, useSpring } from 'motion/react';
import type * as React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { playHoverRiffle } from '@/lib/audio/foley';
import {
  computeFoilTilt,
  FOIL_MAX_TILT_DEGREES,
  FOIL_SPRING_CONFIG,
} from '@/lib/motion/presets';

const TACTILE_MICRO_TILT_DEGREES = 2.4;
const SETTLE_EPSILON_DEG = 0.02;

/**
 * 3D micro-tilt + cursor-following specular sheen MotionValues with zero React
 * re-renders during pointer movement. Caches the card DOMRect on `pointerenter`
 * and drops the 3D transform layer (`isTilting = false`) once settled at `0°`
 * so idle text always renders at native pixel sharpness.
 */
export function useCardFoilTilt(
  enabled: boolean,
  arcade: boolean,
  isDragging: boolean,
  settleOnIdleMs?: number,
) {
  const rectRef = useRef<DOMRect | null>(null);
  const hoveringRef = useRef(false);
  const idleSettlingRef = useRef(false);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTiltingRef = useRef(false);
  const [isTilting, setIsTilting] = useState(false);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glareOpacity = useMotionValue(0);

  const rotateX = useSpring(rawRotateX, FOIL_SPRING_CONFIG);
  const rotateY = useSpring(rawRotateY, FOIL_SPRING_CONFIG);
  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, color-mix(in srgb, ${
    arcade ? 'var(--stash-accent)' : 'var(--stash-text)'
  } ${arcade ? '22%' : '11%'}, transparent) 0%, color-mix(in srgb, ${
    arcade ? 'var(--stash-accent)' : 'var(--stash-text)'
  } ${arcade ? '7%' : '4%'}, transparent) 38%, transparent 68%)`;

  const clearIdleTimer = useCallback(() => {
    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  }, []);

  const deactivateTilt = useCallback(() => {
    rotateX.jump(0);
    rotateY.jump(0);
    if (isTiltingRef.current) {
      isTiltingRef.current = false;
      setIsTilting(false);
    }
  }, [rotateX, rotateY]);

  const checkSettled = useCallback(() => {
    if (hoveringRef.current && !idleSettlingRef.current) return;
    if (rawRotateX.get() !== 0 || rawRotateY.get() !== 0) return;
    if (
      Math.abs(rotateX.get()) < SETTLE_EPSILON_DEG &&
      Math.abs(rotateY.get()) < SETTLE_EPSILON_DEG
    ) {
      deactivateTilt();
    }
  }, [deactivateTilt, rawRotateX, rawRotateY, rotateX, rotateY]);

  useEffect(() => {
    const offX = rotateX.on('change', checkSettled);
    const offY = rotateY.on('change', checkSettled);
    return () => {
      offX();
      offY();
    };
  }, [checkSettled, rotateX, rotateY]);

  useEffect(() => {
    if (!enabled || isDragging) {
      clearIdleTimer();
      rectRef.current = null;
      hoveringRef.current = false;
      idleSettlingRef.current = false;
      rawRotateX.jump(0);
      rawRotateY.jump(0);
      glareOpacity.set(0);
      deactivateTilt();
    }
  }, [
    clearIdleTimer,
    deactivateTilt,
    enabled,
    glareOpacity,
    isDragging,
    rawRotateX,
    rawRotateY,
  ]);

  useEffect(() => clearIdleTimer, [clearIdleTimer]);

  const handlePointerEnter = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!enabled || isDragging) return;
    hoveringRef.current = true;
    idleSettlingRef.current = false;
    rectRef.current = event.currentTarget.getBoundingClientRect();
    glareOpacity.set(1);
    if (arcade) {
      playHoverRiffle();
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!enabled || isDragging) return;
    hoveringRef.current = true;
    idleSettlingRef.current = false;
    const rect = rectRef.current ?? event.currentTarget.getBoundingClientRect();
    rectRef.current = rect;
    if (rect.width <= 0 || rect.height <= 0) return;
    const relX = (event.clientX - rect.left) / rect.width;
    const relY = (event.clientY - rect.top) / rect.height;
    const maxDeg = arcade ? FOIL_MAX_TILT_DEGREES : TACTILE_MICRO_TILT_DEGREES;
    const tilt = computeFoilTilt(relX, relY, maxDeg);
    if (!isTiltingRef.current) {
      isTiltingRef.current = true;
      setIsTilting(true);
    }
    rawRotateX.set(tilt.rotateX);
    rawRotateY.set(tilt.rotateY);
    glareX.set(tilt.glareX);
    glareY.set(tilt.glareY);
    glareOpacity.set(1);

    if (settleOnIdleMs && settleOnIdleMs > 0) {
      clearIdleTimer();
      idleTimerRef.current = setTimeout(() => {
        idleTimerRef.current = null;
        idleSettlingRef.current = true;
        rawRotateX.set(0);
        rawRotateY.set(0);
        glareOpacity.set(0);
        checkSettled();
      }, settleOnIdleMs);
    }
  };

  const handlePointerLeave = () => {
    clearIdleTimer();
    rectRef.current = null;
    hoveringRef.current = false;
    idleSettlingRef.current = false;
    if (!enabled) return;
    rawRotateX.set(0);
    rawRotateY.set(0);
    glareOpacity.set(0);
    checkSettled();
  };

  return {
    isTilting,
    rotateX,
    rotateY,
    glareOpacity,
    glareBackground,
    handlePointerEnter,
    handlePointerMove,
    handlePointerLeave,
  };
}
