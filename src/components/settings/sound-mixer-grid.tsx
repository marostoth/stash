import { RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Tip } from '@/components/ui/tooltip';
import {
  SOUND_EVENT_GROUPS,
  SOUND_EVENT_META,
  type SoundEventId,
  type SoundModeScope,
} from '@/lib/audio/custom-sfx-store';
import { setSoundEventVolumes } from '@/lib/audio/foley';
import { stashRepo } from '@/lib/storage/repo';
import type { SoundEventVolumes } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';
import {
  createDebouncedWriter,
  type DebouncedWriter,
} from '@/lib/utils/coalesce';

interface SoundMixerGridProps {
  modeLabel: string;
  disabledAudio: boolean;
  eventVolumes?: SoundEventVolumes;
  onAudition: (eventId: SoundEventId) => void;
}

const MIXER_DEBOUNCE_MS = 140;

function ModeScopeTag({ scope }: { scope: SoundModeScope }) {
  if (scope === 'all') return null;
  return (
    <span
      className={cn(
        'shrink-0 rounded-pill border px-1.5 py-0.25 font-mono text-[8.5px] leading-tight',
        scope === 'arcade-only'
          ? 'border-accent/45 bg-accent/10 text-accent'
          : 'border-hairline bg-panel text-fg-muted',
      )}
    >
      {scope === 'arcade-only' ? 'Arcade only' : 'Arcade+'}
    </span>
  );
}

function normalizeVolumesForStorage(
  draft: SoundEventVolumes,
): SoundEventVolumes | undefined {
  const cleaned: SoundEventVolumes = {};
  let hasCustom = false;
  for (const slot of SOUND_EVENT_META) {
    const val = draft[slot.id];
    if (typeof val === 'number' && Number.isFinite(val)) {
      const clamped = Math.max(0, Math.min(100, Math.round(val)));
      if (clamped < 100) {
        cleaned[slot.id] = clamped;
        hasCustom = true;
      }
    }
  }
  return hasCustom ? cleaned : undefined;
}

/**
 * 3-column game-style soundboard where each of the 8 sound tiles combines a
 * 1-click audition surface, clickable % / mute toggle, and an inline accent
 * volume bar integrated along the bottom edge of the tile.
 */
export function SoundMixerGrid({
  modeLabel,
  disabledAudio,
  eventVolumes,
  onAudition,
}: SoundMixerGridProps) {
  const [draftVolumes, setDraftVolumes] = useState<SoundEventVolumes>(
    () => eventVolumes ?? {},
  );
  const lastNonZeroRef = useRef<Partial<Record<SoundEventId, number>>>({});
  const writerRef = useRef<DebouncedWriter<SoundEventVolumes> | null>(null);

  useEffect(() => {
    setDraftVolumes(eventVolumes ?? {});
  }, [eventVolumes]);

  useEffect(() => {
    const writer = createDebouncedWriter<SoundEventVolumes>((nextDraft) => {
      void stashRepo.updateSettings({
        soundEventVolumes: normalizeVolumesForStorage(nextDraft),
      });
    }, MIXER_DEBOUNCE_MS);
    writerRef.current = writer;
    return () => {
      writer.flush();
      writerRef.current = null;
    };
  }, []);

  const getSlotVolume = (id: SoundEventId): number => {
    const val = draftVolumes[id];
    return typeof val === 'number' && Number.isFinite(val)
      ? Math.max(0, Math.min(100, Math.round(val)))
      : 100;
  };

  const hasCustomLevels = SOUND_EVENT_META.some(
    (slot) => getSlotVolume(slot.id) < 100,
  );

  const commitSlotVolume = (
    id: SoundEventId,
    nextVal: number,
    immediate = false,
  ) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextVal)));
    if (clamped > 0) {
      lastNonZeroRef.current[id] = clamped;
    }
    const nextDraft: SoundEventVolumes = { ...draftVolumes };
    if (clamped >= 100) {
      delete nextDraft[id];
    } else {
      nextDraft[id] = clamped;
    }
    setDraftVolumes(nextDraft);
    setSoundEventVolumes(nextDraft);
    if (immediate) {
      void stashRepo.updateSettings({
        soundEventVolumes: normalizeVolumesForStorage(nextDraft),
      });
    } else {
      writerRef.current?.schedule(nextDraft);
    }
  };

  const handleToggleMute = (id: SoundEventId) => {
    const current = getSlotVolume(id);
    if (current > 0) {
      lastNonZeroRef.current[id] = current;
      commitSlotVolume(id, 0, true);
    } else {
      const restored = lastNonZeroRef.current[id] ?? 100;
      commitSlotVolume(id, restored, true);
      onAudition(id);
    }
  };

  const handleResetAll = () => {
    setDraftVolumes({});
    setSoundEventVolumes(undefined);
    void stashRepo.updateSettings({ soundEventVolumes: undefined });
  };

  return (
    <div className="space-y-3 border-t border-hairline pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="font-mono text-[10px] font-medium uppercase tracking-widest text-fg-muted">
            Audition &amp; Per-Sound Levels (8 Sounds)
          </div>
          {hasCustomLevels && (
            <button
              type="button"
              disabled={disabledAudio}
              onClick={handleResetAll}
              className="inline-flex h-5 items-center gap-1 rounded-pill border border-hairline bg-panel px-2 font-mono text-[9.5px] text-fg-muted transition-colors hover:border-border hover:text-fg disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px] text-fg-muted">
          <span>Previewing in {modeLabel}</span>
          <span>·</span>
          <span>Arcade+ = boosted in Arcade</span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {SOUND_EVENT_GROUPS.map((group) => {
          const items = SOUND_EVENT_META.filter(
            (item) => item.category === group.id,
          );
          return (
            <div
              key={group.id}
              className="space-y-2 rounded-control border border-hairline bg-panel/45 p-2.5"
            >
              <div className="font-mono text-[10px] font-medium uppercase tracking-wider text-fg-muted">
                {group.title}
              </div>
              <div className="flex flex-col gap-2">
                {items.map((slot) => {
                  const vol = getSlotVolume(slot.id);
                  const isMuted = vol === 0;
                  return (
                    <div
                      key={slot.id}
                      className={cn(
                        'group relative overflow-hidden rounded-control border bg-card/85 transition-colors',
                        disabledAudio
                          ? 'border-hairline/70 opacity-50'
                          : isMuted
                            ? 'border-hairline/80 bg-panel/50 hover:border-border'
                            : 'border-border/80 hover:border-border hover:bg-card',
                      )}
                    >
                      {/* Top row: click label to audition; click % to mute/unmute */}
                      <div className="flex items-center justify-between gap-1.5 px-2.5 pt-1.5 pb-1">
                        <Tip
                          label={
                            isMuted
                              ? `${slot.label} is muted — drag slider or click Off to unmute`
                              : slot.hint
                          }
                        >
                          <button
                            type="button"
                            disabled={disabledAudio}
                            onClick={() => onAudition(slot.id)}
                            className={cn(
                              'flex min-w-0 flex-1 items-center gap-1.5 text-left text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:text-accent cursor-pointer disabled:cursor-not-allowed',
                              isMuted
                                ? 'text-fg-muted line-through decoration-fg-muted/60'
                                : 'text-fg',
                            )}
                          >
                            <span className="truncate">{slot.label}</span>
                            <ModeScopeTag scope={slot.modeScope} />
                          </button>
                        </Tip>

                        <Tip
                          label={
                            isMuted
                              ? `Unmute ${slot.label}`
                              : `Mute ${slot.label}`
                          }
                        >
                          <button
                            type="button"
                            disabled={disabledAudio}
                            onClick={() => handleToggleMute(slot.id)}
                            aria-label={
                              isMuted
                                ? `Unmute ${slot.label}`
                                : `Mute ${slot.label}`
                            }
                            className={cn(
                              'inline-flex shrink-0 items-center gap-0.5 rounded px-1 py-0.5 font-mono text-[9.5px] tabular-nums transition-colors hover:bg-card-hover cursor-pointer disabled:cursor-not-allowed',
                              isMuted
                                ? 'text-fg-muted/80 hover:text-fg'
                                : vol < 100
                                  ? 'text-accent'
                                  : 'text-fg-muted hover:text-fg',
                            )}
                          >
                            {isMuted ? (
                              <VolumeX className="h-2.5 w-2.5" />
                            ) : (
                              <Volume2 className="h-2.5 w-2.5 opacity-65" />
                            )}
                            <span>{isMuted ? 'Off' : `${vol}%`}</span>
                          </button>
                        </Tip>
                      </div>

                      {/* Bottom volume slider matching master Effect volume */}
                      <div className="px-2.5 pt-0.5 pb-2">
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={vol}
                          disabled={disabledAudio}
                          aria-label={`${slot.label} volume`}
                          onChange={(e) => {
                            commitSlotVolume(slot.id, Number(e.target.value));
                          }}
                          onPointerUp={() => {
                            if (!disabledAudio && getSlotVolume(slot.id) > 0) {
                              onAudition(slot.id);
                            }
                          }}
                          onKeyUp={(e) => {
                            if (
                              !disabledAudio &&
                              getSlotVolume(slot.id) > 0 &&
                              (e.key === 'ArrowLeft' ||
                                e.key === 'ArrowRight' ||
                                e.key === 'ArrowUp' ||
                                e.key === 'ArrowDown')
                            ) {
                              onAudition(slot.id);
                            }
                          }}
                          className={cn(
                            'block h-4 w-full cursor-pointer accent-[var(--stash-accent)] disabled:cursor-not-allowed',
                            isMuted && 'opacity-60 hover:opacity-100',
                          )}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
