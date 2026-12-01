import { HeartPulse, Sparkles, Tag, Wand2 } from 'lucide-react';
import { useMemo } from 'react';
import { DuplicateFinderCard } from '@/components/settings/duplicate-finder-card';
import {
  SettingsGroupHeading,
  SettingsSectionCard,
} from '@/components/settings/settings-section-card';
import { TrashCard } from '@/components/settings/trash-card';
import { InlineProgressPill } from '@/components/ui/ai-activity-panel';
import { Button } from '@/components/ui/button';
import { Tip } from '@/components/ui/tooltip';
import { useAutoTagSweep } from '@/hooks/use-auto-tag-sweep';
import type { NanoAvailabilityStatus } from '@/lib/categorizer/types';
import { startAutoIconSweep } from '@/lib/jobs/background-sweeps';
import { filterEligibleLinks } from '@/lib/tagging/auto-tagger';
import type { Collection, LinkItem, Space } from '@/lib/types/stash';
import { useBackgroundJobsStore } from '@/store/background-jobs-store';

interface LibraryToolsPanelProps {
  spaces: readonly Space[];
  collections: readonly Collection[];
  links: readonly LinkItem[];
  nanoStatus: NanoAvailabilityStatus;
  /** The user's "Use Chrome's built-in AI" switch. */
  aiEnabled: boolean;
  onOpenHealthCheck: () => void;
  onOpenReorganize: () => void;
}

export function LibraryToolsPanel({
  spaces,
  collections,
  links,
  nanoStatus,
  aiEnabled,
  onOpenHealthCheck,
  onOpenReorganize,
}: LibraryToolsPanelProps) {
  const autoTagAll = useAutoTagSweep();
  const autoIconJob = useBackgroundJobsStore((s) =>
    s.jobs.find((job) => job.id === 'auto-icon'),
  );
  const cancelJob = useBackgroundJobsStore((s) => s.cancelJob);

  const missingIconCount = useMemo(
    () => collections.filter((c) => !c.icon).length,
    [collections],
  );
  const untaggedCount = useMemo(
    () => filterEligibleLinks(links).length,
    [links],
  );

  const iconifying = autoIconJob?.status === 'running';
  const nanoReady = aiEnabled && nanoStatus === 'available';
  const engineHint = nanoReady
    ? "with Chrome's built-in AI"
    : 'with local rules (no AI needed)';

  return (
    <div className="space-y-7">
      {/* Group 1: Diagnostics & Cleanup */}
      <div className="space-y-3">
        <SettingsGroupHeading>Diagnostics &amp; Cleanup</SettingsGroupHeading>

        <SettingsSectionCard
          icon={<HeartPulse className="h-4 w-4" />}
          title="Library Health Check"
          subtitle="Detect dead links, parked domains, root redirects, duplicates, and dev clutter with safe bulk Undo."
          badge={{ label: `${links.length} links`, tone: 'neutral' }}
        >
          <div>
            <Button
              variant="secondary"
              size="sm"
              onClick={onOpenHealthCheck}
              className="gap-1.5"
            >
              <HeartPulse className="h-3.5 w-3.5 text-accent" />
              Run Health Check ({links.length})
            </Button>
          </div>
        </SettingsSectionCard>

        <DuplicateFinderCard
          spaces={spaces}
          collections={collections}
          links={links}
        />
      </div>

      {/* Group 2: On-Device AI Maintenance */}
      <div className="space-y-3">
        <SettingsGroupHeading>Smart Tools</SettingsGroupHeading>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {/* Smart Reorganize (AI) */}
          <SettingsSectionCard
            icon={<Sparkles className="h-4 w-4" />}
            title="Smart Reorganize"
            subtitle="Chrome's built-in AI proposes new categories in 2 passes, with a check step and full Undo."
            badge={{
              label: nanoReady
                ? 'AI Ready'
                : aiEnabled
                  ? 'AI not ready'
                  : 'AI off',
              tone: nanoReady ? 'accent' : 'neutral',
            }}
            className="flex flex-col justify-between sm:col-span-2"
          >
            <div>
              <Tip
                label={
                  nanoReady
                    ? "Restructure collections with Chrome's built-in AI"
                    : aiEnabled
                      ? "Chrome's built-in AI is not ready (see AI & Rules)"
                      : "Turn on Chrome's built-in AI in AI & Rules"
                }
              >
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!nanoReady || links.length === 0}
                  onClick={onOpenReorganize}
                  className="gap-1.5"
                >
                  <Sparkles className="h-3.5 w-3.5 text-accent" />
                  Smart Reorganize
                </Button>
              </Tip>
            </div>
          </SettingsSectionCard>

          {/* Auto-Icon Collections */}
          <SettingsSectionCard
            icon={<Wand2 className="h-4 w-4" />}
            title="Auto-Icon Collections"
            subtitle="Assign matching icons from Stash's catalog to collections currently missing an icon."
            badge={{
              label: `${missingIconCount} missing`,
              tone: missingIconCount > 0 ? 'accent' : 'neutral',
            }}
            className="flex flex-col justify-between"
          >
            <div>
              {iconifying ? (
                <InlineProgressPill
                  label={`Icons ${autoIconJob.progress?.current ?? 0} / ${autoIconJob.progress?.total ?? missingIconCount}...`}
                  current={autoIconJob.progress?.current ?? 0}
                  total={autoIconJob.progress?.total ?? missingIconCount}
                  onCancel={() => cancelJob('auto-icon')}
                  className="h-8 px-2.5 text-ui"
                />
              ) : (
                <Tip
                  label={
                    missingIconCount === 0
                      ? 'Every collection already has an icon'
                      : `Assign matching icons ${engineHint}`
                  }
                >
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={missingIconCount === 0}
                    onClick={() => void startAutoIconSweep(collections, links)}
                    className="gap-1.5"
                  >
                    <Wand2 className="h-3.5 w-3.5 text-accent" />
                    Auto-Icon ({missingIconCount})
                  </Button>
                </Tip>
              )}
            </div>
          </SettingsSectionCard>

          {/* Auto-Tag All Untagged */}
          <SettingsSectionCard
            icon={<Tag className="h-4 w-4" />}
            title="Auto-Tag All Untagged"
            subtitle="Adds up to 3 tags to untagged, unlocked links. Uses local rules, or Chrome's built-in AI when it is on."
            badge={{
              label: `${untaggedCount} untagged`,
              tone: untaggedCount > 0 ? 'accent' : 'neutral',
            }}
            className="flex flex-col justify-between"
          >
            <div>
              {autoTagAll.running ? (
                <InlineProgressPill
                  label={`Tagging ${autoTagAll.progress?.current ?? 1} / ${autoTagAll.progress?.total ?? untaggedCount}...`}
                  current={autoTagAll.progress?.current ?? 1}
                  total={autoTagAll.progress?.total ?? untaggedCount}
                  onCancel={autoTagAll.cancel}
                  className="h-8 px-2.5 text-ui"
                />
              ) : (
                <Tip
                  label={
                    untaggedCount === 0
                      ? 'No untagged, unlocked links remaining'
                      : `Auto-tag all untagged links ${engineHint}`
                  }
                >
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={untaggedCount === 0}
                    onClick={() => void autoTagAll.start()}
                    className="gap-1.5"
                  >
                    <Tag className="h-3.5 w-3.5 text-accent" />
                    Auto-Tag All ({untaggedCount})
                  </Button>
                </Tip>
              )}
            </div>
          </SettingsSectionCard>
        </div>

        <p className="px-0.5 text-ui text-fg-muted">
          Running sweeps continue in the bottom-right activity tray if you close
          Settings.
          {nanoReady
            ? " Auto-Icon and Auto-Tag use Chrome's built-in AI."
            : ' Auto-Icon and Auto-Tag use local rules. Smart Reorganize needs the AI.'}
        </p>
      </div>

      {/* Group 3: Recovery */}
      <div className="space-y-3">
        <SettingsGroupHeading>Recovery</SettingsGroupHeading>
        <TrashCard />
      </div>
    </div>
  );
}
