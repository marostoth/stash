import { Accessibility } from '@dnd-kit/dom';
import { PointerSensor } from '@dnd-kit/react';
import { DRAG_HANDLE_HINT } from '@/config/card-move';

/**
 * The pointer sensor for the New Tab workbench drag-and-drop. No keyboard
 * sensor: the keyboard moves cards with Alt+Up / Alt+Down and M (spec 003).
 */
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
];

type PluginList = readonly unknown[];

/**
 * The drag library's default plugins, with a true screen reader hint on
 * drag handles: no "press the space bar", as the grab mode is off (spec 003).
 */
export function workbenchPlugins<T extends PluginList>(defaults: T): T {
  return defaults.map((plugin) =>
    plugin === Accessibility
      ? Accessibility.configure({
          screenReaderInstructions: { draggable: DRAG_HANDLE_HINT },
        })
      : plugin,
  ) as unknown as T;
}
