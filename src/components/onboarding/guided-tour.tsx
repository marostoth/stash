import { motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/button';
import {
  placeTourCard,
  sameTourBox,
  TOUR_RING_PAD,
  type TourBox,
} from '@/lib/onboarding/tour-placement';
import { TOUR_STEPS, type TourStep } from '@/lib/onboarding/tour-steps';
import type { MotionMode } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';

const CARD_MAX_WIDTH = 320;
const TOUR_EASE = [0.2, 0.7, 0.2, 1] as const;

/** First visible element marked `data-tour="<featureId>"`, or null. */
function findTourTarget(featureId: string): HTMLElement | null {
  const candidates = document.querySelectorAll<HTMLElement>(
    `[data-tour="${featureId}"]`,
  );
  for (const element of candidates) {
    const rect = element.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return element;
  }
  return null;
}

/** Steps whose target is on screen now (e.g. no Open Tabs step if it is hidden). */
function resolveAvailableSteps(): TourStep[] {
  return TOUR_STEPS.filter(
    (step) => step.centered || findTourTarget(step.featureId) !== null,
  );
}

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

interface GuidedTourProps {
  motionMode: MotionMode;
  /** `finished` is true after Done, false after Skip / Esc. */
  onClose: (finished: boolean) => void;
}

/**
 * Coach-mark tour: dims the board, rings the real control for each step and
 * explains it in a small card. Keys: → / ← move, Esc skips. Board shortcuts
 * are blocked while it is open (`data-stash-popover-open`).
 */
export function GuidedTour({ motionMode, onClose }: GuidedTourProps) {
  const steps = useMemo(() => resolveAvailableSteps(), []);
  const [index, setIndex] = useState(0);
  const [box, setBox] = useState<TourBox | null>(null);
  const [viewport, setViewport] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });
  const [cardHeight, setCardHeight] = useState(190);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const step = steps[index];
  const isLast = index === steps.length - 1;
  const cardWidth = Math.min(CARD_MAX_WIDTH, viewport.width - 24);

  const goNext = useCallback(() => {
    if (isLast) onClose(true);
    else setIndex((i) => i + 1);
  }, [isLast, onClose]);
  const goBack = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  useEffect(() => {
    if (steps.length === 0) onClose(false);
  }, [steps.length, onClose]);

  // Bring the target into view when the step changes.
  useEffect(() => {
    if (!step || step.centered) return;
    const quiet = motionMode === 'off' || prefersReducedMotion();
    findTourTarget(step.featureId)?.scrollIntoView({
      block: 'center',
      inline: 'nearest',
      behavior: quiet ? 'auto' : 'smooth',
    });
  }, [step, motionMode]);

  // Follow the target every frame (smooth scroll, resize, layout shifts).
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const target =
        step && !step.centered ? findTourTarget(step.featureId) : null;
      const rect = target?.getBoundingClientRect();
      const next = rect
        ? {
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
          }
        : null;
      setBox((prev) => (sameTourBox(prev, next) ? prev : next));
      setViewport((prev) =>
        prev.width === window.innerWidth && prev.height === window.innerHeight
          ? prev
          : { width: window.innerWidth, height: window.innerHeight },
      );
      const measured = cardRef.current?.offsetHeight;
      if (measured)
        setCardHeight((prev) => (prev === measured ? prev : measured));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [step]);

  // Keyboard: arrows move, Esc skips, Tab stays inside the card.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose(false);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        event.stopPropagation();
        goNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        event.stopPropagation();
        goBack();
      } else if (event.key === 'Tab') {
        const buttons = Array.from(
          cardRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? [],
        );
        if (buttons.length === 0) return;
        const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const nextAt = event.shiftKey
          ? (at - 1 + buttons.length) % buttons.length
          : (at + 1) % buttons.length;
        event.preventDefault();
        buttons[nextAt]?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () =>
      window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [goBack, goNext, onClose]);

  // Keyboard focus starts on Next / Done for every step.
  // biome-ignore lint/correctness/useExhaustiveDependencies: refocus on each step change
  useEffect(() => {
    cardRef.current
      ?.querySelector<HTMLButtonElement>('[data-tour-next]')
      ?.focus({ preventScroll: true });
  }, [index]);

  if (!step) return null;

  const spot = placeTourCard(
    box,
    { width: cardWidth, height: cardHeight },
    viewport,
  );

  return createPortal(
    <div data-stash-popover-open="true" className="fixed inset-0 z-[400]">
      {box ? (
        <div
          aria-hidden="true"
          className="stash-tour-spotlight pointer-events-none absolute rounded-card ring-2 ring-accent"
          style={{
            top: box.top - TOUR_RING_PAD,
            left: box.left - TOUR_RING_PAD,
            width: box.width + TOUR_RING_PAD * 2,
            height: box.height + TOUR_RING_PAD * 2,
            boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.55)',
          }}
        />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 bg-black/55" />
      )}

      <motion.div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="stash-tour-title"
        aria-describedby="stash-tour-body"
        initial={{ opacity: 0, y: 6, top: spot.top, left: spot.left }}
        animate={{ opacity: 1, y: 0, top: spot.top, left: spot.left }}
        transition={{ duration: 0.24, ease: TOUR_EASE }}
        style={{ position: 'absolute', width: cardWidth }}
        className="rounded-card border border-border bg-panel p-4 text-fg shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2 text-meta text-fg-muted">
          <span className="font-mono tabular-nums">
            {index === 0 ? 'Welcome to Stash · ' : ''}
            {index + 1} of {steps.length}
          </span>
          <button
            type="button"
            onClick={() => onClose(false)}
            className="inline-flex h-6 items-center rounded-control px-1.5 hover:bg-card hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 cursor-pointer"
          >
            Skip tour
          </button>
        </div>
        <h2 id="stash-tour-title" className="mt-2 text-title font-semibold">
          {step.title}
        </h2>
        <p
          id="stash-tour-body"
          className="mt-1.5 text-body leading-relaxed text-fg-muted"
        >
          {step.body}
        </p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1" aria-hidden="true">
            {steps.map((s, i) => (
              <span
                key={s.featureId}
                className={cn(
                  'h-1.5 rounded-full transition-[width,background-color] duration-200',
                  i === index ? 'w-4 bg-accent' : 'w-1.5 bg-border',
                )}
              />
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            {index > 0 && (
              <Button variant="ghost" size="sm" onClick={goBack}>
                Back
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              data-tour-next=""
              onClick={goNext}
            >
              {isLast ? 'Done' : 'Next'}
            </Button>
          </div>
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}
