import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { playTagPop } from '@/lib/audio/foley';
import type { MotionMode } from '@/lib/types/stash';

const COPIED_FEEDBACK_MS = 1400;

/**
 * Copies note text to the clipboard with the shared feedback: a short
 * "copied" tick on the button, a pop sound and a toast. Used by standalone
 * notes and card notes so both behave the same.
 */
export function useCopyNoteText(soundEffects: boolean, motionMode: MotionMode) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const copyText = useCallback(
    async (text: string) => {
      const value = text.trim();
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        playTagPop(soundEffects, motionMode);
        toast.success('Copied note');
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          setCopied(false);
          timerRef.current = null;
        }, COPIED_FEEDBACK_MS);
      } catch {
        toast.error('Could not copy note');
      }
    },
    [motionMode, soundEffects],
  );

  return { copied, copyText };
}
