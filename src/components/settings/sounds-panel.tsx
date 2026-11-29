import { VolumeX, Zap } from 'lucide-react';
import { CustomAudioCard } from '@/components/settings/custom-audio-card';
import { EffectsSoundCard } from '@/components/settings/effects-sound-card';
import { Button } from '@/components/ui/button';
import {
  playDrop,
  setFoleyMotionMode,
  setSoundEffectsEnabled,
} from '@/lib/audio/foley';
import { stashRepo } from '@/lib/storage/repo';
import type { StashSettings } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';

interface SoundsPanelProps {
  settings: StashSettings;
}

export function SoundsPanel({ settings }: SoundsPanelProps) {
  const isMotionOff = settings.motionMode === 'off';

  const triggerDropPreview = () => {
    if (isMotionOff) return;
    playDrop(settings.soundEffects, settings.motionMode);
  };

  const handleUnlockSounds = () => {
    setFoleyMotionMode('tactile');
    setSoundEffectsEnabled(true);
    void stashRepo.updateSettings({
      motionMode: 'tactile',
      soundEffects: true,
    });
    playDrop(true, 'tactile');
  };

  return (
    <div className="space-y-6">
      {isMotionOff && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-panel/80 px-4 py-3.5">
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-control border border-hairline bg-canvas/80 text-fg-muted">
              <VolumeX className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-fg">
                Sound effects are unavailable in Off mode
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-fg-muted">
                The default Off preset keeps Stash instant and completely
                silent. Switch Motion &amp; FX to Reduced, Tactile, or Arcade to
                enable sound packs and custom audio.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleUnlockSounds}
            className="h-8 shrink-0 gap-1.5 px-3 text-xs"
          >
            <Zap className="h-3.5 w-3.5 text-accent" />
            <span>Enable Tactile + Sounds</span>
          </Button>
        </div>
      )}

      <div
        inert={isMotionOff || undefined}
        aria-disabled={isMotionOff}
        className={cn(
          'space-y-6 transition-opacity',
          isMotionOff && 'pointer-events-none select-none opacity-45',
        )}
      >
        <EffectsSoundCard
          settings={settings}
          onTriggerTestSlam={triggerDropPreview}
        />
        <CustomAudioCard
          settings={settings}
          onTriggerTestSlam={triggerDropPreview}
        />
      </div>
    </div>
  );
}
