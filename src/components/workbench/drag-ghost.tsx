import { GripVertical, StickyNote } from 'lucide-react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { useEffect, useRef } from 'react';
import type { DragItemData } from '@/lib/dnd/types';
import {
  ARCADE_DRAG_TILT_MAX_DEGREES,
  ARCADE_DRAG_TILT_VELOCITY_SCALE,
  ARCADE_TILT_SPRING_CONFIG,
  computeDragTilt,
  DRAG_TILT_VELOCITY_SCALE,
  isArcadeMotion,
  isTactileMotion,
  MAX_DRAG_TILT_DEGREES,
  TACTILE_SPRING,
  TILT_SPRING_CONFIG,
} from '@/lib/motion/physics';
import {
  isNoteItem,
  type MotionMode,
  TAB_GROUP_COLOR_SWATCH,
} from '@/lib/types/stash';
import { extractNotePreviewText } from '@/lib/utils/mini-markdown';
import {
  extractDomain,
  getMonogram,
  sanitizeFaviconUrl,
} from '@/lib/utils/url';
import { vfxEngine } from '@/lib/vfx/engine';

interface DragGhostProps {
  data: DragItemData;
  motionMode: MotionMode;
  dragTiltEnabled?: boolean;
}

const TRAIL_SPRING_NEAR = { stiffness: 260, damping: 22, mass: 0.65 };

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function DragGhost({
  data,
  motionMode,
  dragTiltEnabled = true,
}: DragGhostProps) {
  const arcade = isArcadeMotion(motionMode);
  const tactile = isTactileMotion(motionMode);
  const tiltActive = tactile && dragTiltEnabled;
  const ghostRef = useRef<HTMLDivElement | null>(null);

  const targetTilt = useMotionValue(0);
  const smoothTilt = useSpring(
    targetTilt,
    arcade ? ARCADE_TILT_SPRING_CONFIG : TILT_SPRING_CONFIG,
  );

  // Velocity-driven Arcade trail offsets (zero React re-renders)
  const rawLagX = useMotionValue(0);
  const rawLagY = useMotionValue(0);
  const nearX = useSpring(rawLagX, TRAIL_SPRING_NEAR);
  const nearY = useSpring(rawLagY, TRAIL_SPRING_NEAR);

  useEffect(() => {
    if (!tiltActive && !arcade) {
      targetTilt.set(0);
      rawLagX.set(0);
      rawLagY.set(0);
      return;
    }

    const maxTilt = arcade
      ? ARCADE_DRAG_TILT_MAX_DEGREES
      : MAX_DRAG_TILT_DEGREES;
    const velocityScale = arcade
      ? ARCADE_DRAG_TILT_VELOCITY_SCALE
      : DRAG_TILT_VELOCITY_SCALE;

    let lastX: number | null = null;
    let lastY: number | null = null;
    let lastTime = 0;
    let settleTimer: ReturnType<typeof setTimeout> | null = null;

    const handlePointerMove = (event: PointerEvent) => {
      const now = performance.now();
      if (lastX !== null && lastY !== null) {
        const dtSec = Math.max(0.008, (now - lastTime) / 1000);
        const velocityX = (event.clientX - lastX) / dtSec;
        const velocityY = (event.clientY - lastY) / dtSec;
        if (tiltActive) {
          targetTilt.set(computeDragTilt(velocityX, maxTilt, velocityScale));
        }
        if (arcade) {
          rawLagX.set(clamp(-velocityX * 0.016, -34, 34));
          rawLagY.set(clamp(-velocityY * 0.016, -28, 28));
          const ghostRect = ghostRef.current?.getBoundingClientRect();
          if (ghostRect && ghostRect.width > 0) {
            const moteX = ghostRect.left + Math.random() * ghostRect.width;
            vfxEngine.spawnDragMote(moteX, ghostRect.bottom - 2, now);
          } else {
            vfxEngine.spawnDragMote(event.clientX, event.clientY + 34, now);
          }
        }
      }
      lastX = event.clientX;
      lastY = event.clientY;
      lastTime = now;

      if (settleTimer) clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        targetTilt.set(0);
        rawLagX.set(0);
        rawLagY.set(0);
      }, 65);
    };

    window.addEventListener('pointermove', handlePointerMove, {
      passive: true,
    });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      if (settleTimer) clearTimeout(settleTimer);
      targetTilt.set(0);
      rawLagX.set(0);
      rawLagY.set(0);
    };
  }, [arcade, tiltActive, targetTilt, rawLagX, rawLagY]);

  const glowStyle: React.CSSProperties = {
    boxShadow: arcade
      ? '0 22px 44px -14px rgba(0, 0, 0, 0.72), 0 0 0 1px color-mix(in srgb, var(--stash-accent) 42%, transparent)'
      : tactile
        ? '0 18px 36px -12px rgba(0, 0, 0, 0.65), 0 0 0 1px color-mix(in srgb, var(--stash-text) 16%, transparent)'
        : '0 14px 28px -10px rgba(0, 0, 0, 0.45)',
  };

  if (data.kind === 'collection') {
    const colorHex = TAB_GROUP_COLOR_SWATCH[data.collection.color];
    return (
      <div className="relative">
        <motion.div
          initial={tactile ? { scale: 1 } : false}
          animate={tactile ? { scale: 0.97 } : { scale: 1 }}
          transition={TACTILE_SPRING}
          style={{
            ...glowStyle,
            rotate: tiltActive ? smoothTilt : 0,
          }}
          className="relative z-[2] flex w-72 items-center gap-2 rounded-card border border-border bg-panel px-3.5 py-2.5 will-change-transform"
        >
          <GripVertical className="h-4 w-4 text-accent" />
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: colorHex }}
          />
          <span className="truncate text-sm font-semibold text-fg">
            {data.collection.name}
          </span>
        </motion.div>
      </div>
    );
  }

  const isNote = data.kind === 'link' && isNoteItem(data.link);
  const title = isNote
    ? data.link.title.trim() || 'Note'
    : data.kind === 'link'
      ? data.link.title
      : data.tab.title;
  const url = data.kind === 'link' ? data.link.url : data.tab.url;
  const faviconUrl = isNote
    ? undefined
    : sanitizeFaviconUrl(
        data.kind === 'link' ? data.link.faviconUrl : data.tab.favIconUrl,
      );
  const tags = data.kind === 'link' ? data.link.tags.slice(0, 3) : [];
  const subtitle = isNote
    ? extractNotePreviewText(data.link.note) || 'Markdown note'
    : extractDomain(url);
  const monogram = getMonogram(title, url);

  return (
    <div ref={ghostRef} className="relative">
      {arcade && (
        <motion.div
          aria-hidden="true"
          style={{
            x: nearX,
            y: nearY,
            scale: 0.94,
            rotate: tiltActive ? smoothTilt : 0,
          }}
          className="pointer-events-none absolute inset-0 rounded-card border border-hairline bg-card/55"
        />
      )}
      <motion.div
        initial={tactile ? { scale: 1 } : false}
        animate={tactile ? { scale: 0.96 } : { scale: 1 }}
        transition={TACTILE_SPRING}
        style={{
          ...glowStyle,
          rotate: tiltActive ? smoothTilt : 0,
        }}
        className="relative z-[2] flex min-h-[88px] w-[280px] flex-col justify-between gap-2.5 overflow-hidden rounded-card border border-border bg-card p-3.5 will-change-transform"
      >
        {isNote && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-2 left-0 w-[2.5px] rounded-r-full bg-accent/80"
          />
        )}
        <div className="flex items-start gap-2.5">
          {isNote ? (
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-control border border-accent/35 bg-accent/10 text-accent">
              <StickyNote className="h-3.5 w-3.5" />
            </div>
          ) : (
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-control border border-hairline bg-panel font-mono text-xs font-semibold text-accent">
              {faviconUrl ? (
                <img
                  src={faviconUrl}
                  alt=""
                  width={16}
                  height={16}
                  draggable={false}
                  className="h-4 w-4 object-contain"
                />
              ) : (
                <span>{monogram}</span>
              )}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="line-clamp-2 text-sm font-medium leading-snug text-fg">
              {title}
            </div>
            <div
              className={
                isNote
                  ? 'mt-1 line-clamp-1 text-[11px] text-fg-muted'
                  : 'mt-1 truncate font-mono text-[11px] text-fg-muted'
              }
            >
              {subtitle}
            </div>
          </div>
        </div>
        {tags.length > 0 && (
          <div className="truncate font-mono text-[10.5px] text-fg-muted/75">
            {tags.join(' · ')}
          </div>
        )}
      </motion.div>
    </div>
  );
}
