import { toast } from 'sonner';
import { playSessionFreeze } from '@/lib/audio/foley';
import { isTactileMotion } from '@/lib/motion/presets';
import {
  wakeUpCollectionInNewWindow,
  wakeUpCollectionInTabGroup,
} from '@/lib/tabs/tab-actions';
import type { Collection, LinkItem, MotionMode } from '@/lib/types/stash';
import { spawnBulkPulseForSelector } from '@/lib/vfx/engine';
import { useFxStore } from '@/store/fx-store';

interface WakeCollectionOptions {
  collection: Collection;
  links: readonly LinkItem[];
  soundEffects: boolean;
  motionMode: MotionMode;
  fxDeskJolt: boolean;
  fxAmbientWaves: boolean;
}

/**
 * "Wake Up": opens every link of a collection in a named Chrome Tab Group
 * (`group`) or a new window (`window`), with the ignition wave / jolt effects.
 */
export async function wakeCollection(
  mode: 'group' | 'window',
  {
    collection,
    links,
    soundEffects,
    motionMode,
    fxDeskJolt,
    fxAmbientWaves,
  }: WakeCollectionOptions,
): Promise<void> {
  if (links.length === 0) {
    toast.info('No links in this collection to open.');
    return;
  }
  const fx = useFxStore.getState();
  playSessionFreeze(soundEffects, motionMode);
  if (motionMode === 'arcade' && fxDeskJolt) {
    fx.triggerContainerShake('heavy');
  }
  if (isTactileMotion(motionMode) && fxAmbientWaves) {
    fx.triggerWakeWave(collection.id);
    if (motionMode === 'arcade')
      spawnBulkPulseForSelector(
        `[data-collection-id="${CSS.escape(collection.id)}"]`,
      );
    await new Promise((resolve) => setTimeout(resolve, 140));
  }
  const opened =
    mode === 'group'
      ? await wakeUpCollectionInTabGroup(collection, [...links])
      : await wakeUpCollectionInNewWindow([...links]);
  if (opened > 0) {
    toast.success(
      mode === 'group'
        ? `Opened ${opened} tab${opened === 1 ? '' : 's'} in "${collection.name}" group`
        : `Opened ${opened} tab${opened === 1 ? '' : 's'} in a new window`,
    );
  }
}
