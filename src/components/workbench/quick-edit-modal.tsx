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
import { Input, Select, Textarea } from '@/components/ui/input';
import { MiniMarkdownToolbar } from '@/components/ui/mini-markdown-toolbar';
import {
  parseSpaceInboxValue,
  SpaceGroupedCollectionOptions,
} from '@/components/ui/space-grouped-collection-options';
import {
  buildProductMetaFromDraft,
  createProductFormDraft,
  ProductFieldsSection,
  type ProductFormDraft,
} from '@/components/workbench/product-fields-section';
import {
  CardKindToggle,
  QuickEditFlags,
} from '@/components/workbench/quick-edit-toggles';
import { getPreferredScrollBehavior } from '@/hooks/use-workbench-shortcuts';
import { playDrop, playError } from '@/lib/audio/foley';
import { stashRepo } from '@/lib/storage/repo';
import { triggerAutoTagSingleLink } from '@/lib/tagging/trigger-auto-tag';
import {
  type Collection,
  isNoteItem,
  type LinkItemKind,
  type Space,
} from '@/lib/types/stash';
import { handleMarkdownTextareaKeyDown } from '@/lib/utils/markdown-editor';
import { normalizeInputUrl, parseTagsInput } from '@/lib/utils/url';
import { useUiStore } from '@/store/ui-store';

interface QuickEditModalProps {
  collections: readonly Collection[];
  spaces: readonly Space[];
  defaultCurrency?: string;
}

export function QuickEditModal({
  collections,
  spaces,
  defaultCurrency = 'GBP',
}: QuickEditModalProps) {
  const modal = useUiStore((s) => s.linkModal);
  const closeLinkModal = useUiStore((s) => s.closeLinkModal);
  const pulseLink = useUiStore((s) => s.pulseLink);
  const settleLink = useUiStore((s) => s.settleLink);

  const [kind, setKind] = useState<LinkItemKind>('link');
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const noteTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [tagsRaw, setTagsRaw] = useState('');
  const [tagsTouched, setTagsTouched] = useState(false);
  const [collectionId, setCollectionId] = useState('');
  const [starred, setStarred] = useState(false);
  const [checked, setChecked] = useState(false);
  const [pinnedToDock, setPinnedToDock] = useState(false);
  const [productOpen, setProductOpen] = useState(false);
  const [productDraft, setProductDraft] = useState<ProductFormDraft>(() =>
    createProductFormDraft(undefined, defaultCurrency),
  );
  const [urlError, setUrlError] = useState<string | null>(null);

  const isEdit = modal?.mode === 'edit';
  const isNote = kind === 'note';

  // Initialize the form once per opened modal. Cross-tab storage updates
  // (new `collections` / settings) must never wipe what the user is typing.
  const initializedModalRef = useRef<typeof modal>(null);
  useEffect(() => {
    if (!modal) {
      initializedModalRef.current = null;
      return;
    }
    if (initializedModalRef.current === modal) return;
    initializedModalRef.current = modal;
    setUrlError(null);
    setTagsTouched(false);
    if (modal.mode === 'edit') {
      setKind(isNoteItem(modal.link) ? 'note' : 'link');
      setUrl(modal.link.url);
      setTitle(modal.link.title);
      setNote(modal.link.note);
      setTagsRaw(modal.link.tags.join(', '));
      setCollectionId(modal.link.collectionId);
      setStarred(Boolean(modal.link.starred));
      setChecked(Boolean(modal.link.checked));
      setPinnedToDock(Boolean(modal.link.pinnedToDock));
      setProductDraft(
        createProductFormDraft(modal.link.product, defaultCurrency),
      );
      setProductOpen(
        Boolean(modal.link.product) || Boolean(modal.expandProduct),
      );
    } else {
      setKind(modal.initialKind === 'note' ? 'note' : 'link');
      setUrl('');
      setTitle('');
      setNote('');
      setTagsRaw('');
      setCollectionId(modal.defaultCollectionId || collections[0]?.id || '');
      setStarred(false);
      setChecked(false);
      setPinnedToDock(false);
      setProductDraft(createProductFormDraft(undefined, defaultCurrency));
      setProductOpen(false);
    }
  }, [modal, collections, defaultCurrency]);

  const parsedTags = parseTagsInput(tagsRaw);

  const revealDuplicateCard = async (
    existingLinkId: string,
    targetCollectionId: string,
  ) => {
    await stashRepo.updateCollection(targetCollectionId, { collapsed: false });
    closeLinkModal();
    pulseLink(existingLinkId);
    playError();
    toast.info('Already in this collection');
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(
        `[data-link-id="${CSS.escape(existingLinkId)}"]`,
      );
      el?.scrollIntoView({
        behavior: getPreferredScrollBehavior(),
        block: 'center',
      });
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    let normalizedUrl = '';
    if (!isNote) {
      const parsed = normalizeInputUrl(url);
      if (!parsed) {
        setUrlError('Enter a valid http:// or https:// URL.');
        return;
      }
      normalizedUrl = parsed;
    } else if (!title.trim() && !note.trim()) {
      return;
    }
    if (!collectionId) return;

    const targetSpaceForInbox = parseSpaceInboxValue(collectionId);
    const resolvedCollectionId = targetSpaceForInbox
      ? (await stashRepo.getOrCreateSpaceInbox(targetSpaceForInbox)).id
      : collectionId;

    if (modal?.mode === 'edit') {
      const tagsChanged =
        tagsTouched ||
        parsedTags.length !== modal.link.tags.length ||
        parsedTags.some((tag, idx) => tag !== modal.link.tags[idx]);

      const nextProduct = isNote
        ? undefined
        : buildProductMetaFromDraft(productDraft);
      const result = await stashRepo.updateLink(modal.link.id, {
        collectionId: resolvedCollectionId,
        kind: isNote ? 'note' : 'link',
        url: normalizedUrl,
        title,
        note,
        tags: parsedTags,
        starred,
        checked,
        pinnedToDock: isNote ? false : pinnedToDock,
        product: nextProduct ?? null,
        ...(tagsChanged ? { tagsLocked: true } : {}),
      });

      if (!result.ok) {
        if (result.reason === 'duplicate') {
          await revealDuplicateCard(
            result.existingLink.id,
            resolvedCollectionId,
          );
          return;
        }
        toast.error(isNote ? 'Could not update note' : 'Could not update link');
        return;
      }

      toast.success(isNote ? 'Note updated' : 'Link updated');
      closeLinkModal();
      return;
    }

    const nextProduct = isNote
      ? undefined
      : buildProductMetaFromDraft(productDraft);
    const hasManualTags = parsedTags.length > 0;
    const result = await stashRepo.addLink({
      collectionId: resolvedCollectionId,
      ...(isNote ? { kind: 'note' as const } : {}),
      url: normalizedUrl,
      title,
      note,
      tags: parsedTags,
      ...(starred ? { starred: true } : {}),
      ...(checked ? { checked: true } : {}),
      ...(!isNote && pinnedToDock ? { pinnedToDock: true } : {}),
      ...(nextProduct ? { product: nextProduct } : {}),
      ...(hasManualTags ? { tagsLocked: true } : {}),
    });

    if (!result.ok) {
      if (result.reason === 'duplicate') {
        await revealDuplicateCard(result.existingLink.id, resolvedCollectionId);
      } else {
        setUrlError('Please enter a valid http:// or https:// URL.');
      }
      return;
    }

    playDrop();
    settleLink(result.link.id);
    toast.success(isNote ? 'Note added' : 'Link stashed');
    closeLinkModal();
    if (!isNote && !hasManualTags) {
      void triggerAutoTagSingleLink(result.link.id);
    }
  };

  const handleDelete = async () => {
    if (modal?.mode !== 'edit') return;
    await stashRepo.deleteLink(modal.link.id);
    toast.success(isNote ? 'Note removed' : 'Link removed');
    closeLinkModal();
  };

  const canSubmit = isNote
    ? Boolean((title.trim() || note.trim()) && collectionId)
    : Boolean(url.trim() && collectionId);

  return (
    <Dialog
      open={modal !== null}
      onOpenChange={(open) => {
        if (!open) closeLinkModal();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? isNote
                ? 'Edit Note'
                : 'Quick Edit Link'
              : isNote
                ? 'Add Note'
                : 'Add Link'}
          </DialogTitle>
          <DialogDescription>
            {isNote
              ? 'Write a standalone Markdown note card with checklists, bold, code, or links.'
              : isEdit
                ? 'Update title, note, tags, or move this link to another collection.'
                : 'Save a URL with optional context so you remember why it mattered.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
          {!isEdit && <CardKindToggle kind={kind} onChangeKind={setKind} />}

          {!isNote && (
            <div className="space-y-1.5">
              <label
                htmlFor="link-url"
                className="block text-ui font-medium text-fg"
              >
                URL
              </label>
              <Input
                id="link-url"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (urlError) setUrlError(null);
                }}
                placeholder="https://example.com/article"
                required
                autoFocus={!isEdit}
                className="tabular-nums text-ui"
              />
              {urlError && <p className="text-ui text-danger">{urlError}</p>}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="link-title"
              className="block text-ui font-medium text-fg"
            >
              Title{' '}
              <span className="font-normal text-fg-muted">
                {isNote ? '(optional)' : '(optional — defaults to domain)'}
              </span>
            </label>
            <Input
              id="link-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isNote ? 'Note heading...' : 'Readable title for this card'
              }
              autoFocus={isEdit || isNote}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="link-note"
              className="block text-ui font-medium text-fg"
            >
              {isNote ? 'Note (Markdown supported)' : 'Why I saved this'}
            </label>
            {isNote && (
              <MiniMarkdownToolbar
                textareaRef={noteTextareaRef}
                value={note}
                onChange={setNote}
              />
            )}
            <Textarea
              ref={noteTextareaRef}
              id="link-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              onKeyDown={(e) => {
                if (isNote) {
                  handleMarkdownTextareaKeyDown(e, note, setNote);
                }
              }}
              placeholder={
                isNote
                  ? '# Ideas\n- [ ] First task\n- **Bold** or `code`'
                  : 'Quick note or reminder...'
              }
              rows={isNote ? 6 : 2}
              className={isNote ? 'tabular-nums text-ui' : undefined}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="link-tags"
              className="block text-ui font-medium text-fg"
            >
              Tags{' '}
              <span className="font-normal text-fg-muted">
                (comma or space separated)
              </span>
            </label>
            <Input
              id="link-tags"
              value={tagsRaw}
              onChange={(e) => {
                setTagsRaw(e.target.value);
                setTagsTouched(true);
              }}
              placeholder="docs, hardware, reference"
              className="tabular-nums text-ui"
            />
            {parsedTags.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-0.5">
                {parsedTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-pill border border-border bg-card px-2 py-0.5 tabular-nums text-micro text-fg-muted"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="link-collection"
              className="block text-ui font-medium text-fg"
            >
              Collection
            </label>
            <Select
              id="link-collection"
              value={collectionId}
              onChange={(e) => setCollectionId(e.target.value)}
              required
            >
              <SpaceGroupedCollectionOptions
                collections={collections}
                spaces={spaces}
              />
            </Select>
          </div>

          <QuickEditFlags
            isNote={isNote}
            starred={starred}
            onChangeStarred={setStarred}
            pinnedToDock={pinnedToDock}
            onChangePinnedToDock={setPinnedToDock}
            checked={checked}
            onChangeChecked={setChecked}
          />

          {!isNote && (
            <ProductFieldsSection
              expanded={productOpen}
              onToggleExpanded={() => setProductOpen((prev) => !prev)}
              draft={productDraft}
              onChange={setProductDraft}
            />
          )}

          <DialogFooter className="justify-between">
            {isEdit ? (
              <Button
                variant="danger"
                size="sm"
                onClick={() => void handleDelete()}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={closeLinkModal}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={!canSubmit}
              >
                {isEdit ? 'Save Changes' : isNote ? 'Add Note' : 'Add Link'}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
