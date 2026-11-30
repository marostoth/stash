import { useEffect, useRef, useState } from 'react';

const STAMP_FEEDBACK_MS = 1050;

/** Brief "vault stamp" flag after a successful Quick Stash save. */
export function useStampFeedback() {
  const [justStamped, setJustStamped] = useState(false);
  const stampTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (stampTimerRef.current) clearTimeout(stampTimerRef.current);
    };
  }, []);

  const triggerStampFeedback = () => {
    if (stampTimerRef.current) clearTimeout(stampTimerRef.current);
    setJustStamped(true);
    stampTimerRef.current = setTimeout(() => {
      setJustStamped(false);
      stampTimerRef.current = null;
    }, STAMP_FEEDBACK_MS);
  };

  return { justStamped, triggerStampFeedback };
}
