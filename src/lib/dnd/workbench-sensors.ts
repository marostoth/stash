import { KeyboardSensor, PointerSensor } from '@dnd-kit/react';

/** Pointer + keyboard sensors shared by the New Tab workbench drag-and-drop. */
export const WORKBENCH_SENSORS = [
  PointerSensor.configure({
    activationConstraints: (event, source) => {
      const defaultFn = PointerSensor.defaults.activationConstraints;
      if (typeof defaultFn !== 'function') return defaultFn;
      // Full-card surface handles (e.g. NoteCard & its portaled NoteCardOverlay)
      // should use the same Distance(5px) / Delay(200ms) activation threshold as
      // LinkCards rather than @dnd-kit's 0px instant handle activation, so clicks
      // near action buttons or on collapsed cards never trigger accidental drags.
      if (source.handle?.hasAttribute('data-dnd-card-surface')) {
        const surfaceSource = new Proxy(source, {
          get(target, prop, receiver) {
            if (prop === 'handle') return undefined;
            return Reflect.get(target, prop, receiver);
          },
        });
        return defaultFn(event, surfaceSource);
      }
      return defaultFn(event, source);
    },
    preventActivation: (event, source) => {
      const { target } = event;
      if (!(target instanceof Element)) return false;
      if (target.closest('[data-dnd-no-drag="true"]')) return true;
      if (target.closest('input, textarea, select')) return true;
      if (source.handle?.contains(target)) return false;
      return false;
    },
  }),
  KeyboardSensor,
];
