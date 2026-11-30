import { Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input, Select } from '@/components/ui/input';
import { deleteCollectionWithUndo } from '@/components/workbench/delete-collection-toast';
import { autoAssignCollectionIconIfEmpty } from '@/lib/icons/auto-assign-icon';
import { stashRepo } from '@/lib/storage/repo';
import {
  DEFAULT_SPACE_ID,
  type Space,
  TAB_GROUP_COLOR_SWATCH,
  TAB_GROUP_COLORS,
  type TabGroupColor,
} from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';
import { useUiStore } from '@/store/ui-store';

interface CollectionModalProps {
  spaces: readonly Space[];
  activeSpaceId: string;
}

export function CollectionModal({
  spaces,
  activeSpaceId,
}: CollectionModalProps) {
  const modal = useUiStore((s) => s.collectionModal);
  const closeCollectionModal = useUiStore((s) => s.closeCollectionModal);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<TabGroupColor>('green');
  const [spaceId, setSpaceId] = useState(DEFAULT_SPACE_ID);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isEdit = modal?.mode === 'edit';

  // Initialize the form once per opened modal. Cross-tab storage updates
  // (new `spaces` / active Space) must never wipe what the user is typing.
  const initializedModalRef = useRef<typeof modal>(null);
  useEffect(() => {
    if (!modal) {
      initializedModalRef.current = null;
      return;
    }
    if (initializedModalRef.current === modal) return;
    initializedModalRef.current = modal;
    setConfirmDelete(false);
    const fallbackSpace = spaces[0]?.id ?? DEFAULT_SPACE_ID;
    if (modal.mode === 'edit') {
      setName(modal.collection.name);
      setDescription(modal.collection.description ?? '');
      setColor(modal.collection.color);
      setSpaceId(modal.collection.spaceId ?? fallbackSpace);
    } else {
      setName('');
      setDescription('');
      setColor('green');
      setSpaceId(activeSpaceId || fallbackSpace);
    }
  }, [modal, spaces, activeSpaceId]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    if (modal?.mode === 'edit') {
      await stashRepo.updateCollection(modal.collection.id, {
        name: trimmed,
        description,
        color,
        ...(spaces.length > 1 ? { spaceId } : {}),
      });
      toast.success(`Updated "${trimmed}"`);
    } else {
      const created = await stashRepo.createCollection({
        name: trimmed,
        description,
        color,
        spaceId,
      });
      useUiStore.getState().markCollectionFresh(created.id);
      toast.success(`Created "${trimmed}"`);
      void autoAssignCollectionIconIfEmpty(created.id, created.name);
    }

    closeCollectionModal();
  };

  const handleDelete = async () => {
    if (modal?.mode !== 'edit') return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    const { id, name: collectionName } = modal.collection;
    closeCollectionModal();
    await deleteCollectionWithUndo(id, collectionName);
  };

  return (
    <Dialog
      open={modal !== null}
      onOpenChange={(open) => {
        if (!open) closeCollectionModal();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit ? 'Edit Collection' : 'New Collection'}
          </DialogTitle>
          <DialogDescription>
            Group related links with a color that maps directly to Chrome Tab
            Groups.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="collection-name"
              className="block text-xs font-medium text-fg"
            >
              Name
            </label>
            <Input
              id="collection-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. 3D Printing, Electronics, Reading"
              required
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="collection-desc"
              className="block text-xs font-medium text-fg"
            >
              Description{' '}
              <span className="font-normal text-fg-muted">(optional)</span>
            </label>
            <Input
              id="collection-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short context for this group of links"
            />
          </div>

          {spaces.length > 1 && (
            <div className="space-y-1.5">
              <label
                htmlFor="collection-space"
                className="block text-xs font-medium text-fg"
              >
                Space
              </label>
              <Select
                id="collection-space"
                value={spaceId}
                onChange={(e) => setSpaceId(e.target.value)}
              >
                {spaces.map((space) => (
                  <option key={space.id} value={space.id}>
                    {space.name}
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <span className="block text-xs font-medium text-fg">
              Tab Group Color
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {TAB_GROUP_COLORS.map((swatchColor) => {
                const selected = color === swatchColor;
                return (
                  <button
                    key={swatchColor}
                    type="button"
                    aria-label={`Color ${swatchColor}`}
                    aria-pressed={selected}
                    onClick={() => setColor(swatchColor)}
                    className={cn(
                      'flex h-7 w-7 items-center justify-center rounded-full border transition-transform hover:scale-110 cursor-pointer',
                      selected
                        ? 'border-fg ring-2 ring-accent/50'
                        : 'border-border',
                    )}
                  >
                    <span
                      className="h-4 w-4 rounded-full"
                      style={{
                        backgroundColor: TAB_GROUP_COLOR_SWATCH[swatchColor],
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <DialogFooter className="justify-between">
            {isEdit ? (
              <Button
                variant="danger"
                size="sm"
                onClick={() => void handleDelete()}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {confirmDelete ? 'Confirm Delete' : 'Delete'}
              </Button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={closeCollectionModal}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={!name.trim()}
              >
                {isEdit ? 'Save Changes' : 'Create Collection'}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
