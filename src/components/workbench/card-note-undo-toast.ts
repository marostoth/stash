import { toast } from 'sonner';
import { playDelete } from '@/lib/audio/foley';
import { stashRepo } from '@/lib/storage/repo';
import type { LinkItem } from '@/lib/types/stash';

/**
 * Clears a link's attached `cardNote` (keeping the link) and shows a 5-second
 * Undo toast that restores the previous note text.
 */
export function clearAttachedCardNoteWithUndo(
  link: LinkItem,
  soundEffects: boolean,
): void {
  const previousNote = link.cardNote ?? '';
  if (!previousNote.trim()) return;
  playDelete(soundEffects);
  void stashRepo.updateLink(link.id, { cardNote: '' });

  let undone = false;
  toast(`Cleared note on "${link.title}"`, {
    duration: 5000,
    className: 'stash-undo-toast',
    action: {
      label: 'Undo',
      onClick: () => {
        if (undone) return;
        undone = true;
        void stashRepo.updateLink(link.id, { cardNote: previousNote });
      },
    },
  });
}
