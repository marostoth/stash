import { Cpu, Download, Loader2 } from 'lucide-react';
import { RulesManager } from '@/components/settings/rules-manager';
import {
  SettingsSectionCard,
  SettingsToggleRow,
} from '@/components/settings/settings-section-card';
import { Button } from '@/components/ui/button';
import type { NanoAvailabilityStatus } from '@/lib/categorizer/types';
import { startNanoModelDownload } from '@/lib/jobs/background-sweeps';
import { stashRepo } from '@/lib/storage/repo';
import type {
  CategorizationRule,
  Collection,
  StashSettings,
} from '@/lib/types/stash';
import { useBackgroundJobsStore } from '@/store/background-jobs-store';

const NANO_STATUS_LABEL: Record<NanoAvailabilityStatus, string> = {
  available: 'Ready',
  downloadable: 'Needs download',
  downloading: 'Downloading',
  unavailable: 'Not supported',
};

interface AiRulesPanelProps {
  collections: readonly Collection[];
  rules: readonly CategorizationRule[];
  settings: StashSettings;
  nanoStatus: NanoAvailabilityStatus;
  onNanoStatusChange: (status: NanoAvailabilityStatus) => void;
}

export function AiRulesPanel({
  collections,
  rules,
  settings,
  nanoStatus,
  onNanoStatusChange,
}: AiRulesPanelProps) {
  const downloadJob = useBackgroundJobsStore((s) =>
    s.jobs.find((job) => job.id === 'nano-download'),
  );
  const downloadProgress =
    downloadJob?.status === 'running'
      ? (downloadJob.progress?.current ?? 0)
      : null;

  const badgeTone =
    nanoStatus === 'available'
      ? 'accent'
      : nanoStatus === 'downloadable' || nanoStatus === 'downloading'
        ? 'warning'
        : 'neutral';

  const handleDownloadModel = async () => {
    await startNanoModelDownload((refreshed) => onNanoStatusChange(refreshed));
  };

  const handleToggleAi = (checked: boolean) => {
    void stashRepo.updateSettings({ enableOnDeviceAi: checked });
    // Turning it on is the user's click, so the model download may start here.
    if (checked && nanoStatus === 'downloadable') void handleDownloadModel();
  };

  return (
    <div className="space-y-6">
      <SettingsSectionCard
        icon={<Cpu className="h-4 w-4" />}
        title="Chrome's built-in AI (optional)"
        subtitle="Stash sorts, tags and reads prices with fast local rules. Chrome's built-in AI (Gemini Nano) can help on top, on computers strong enough to run it. It runs inside Chrome and never sends your links anywhere."
        badge={{ label: NANO_STATUS_LABEL[nanoStatus], tone: badgeTone }}
      >
        <div className="divide-y divide-border/55">
          <SettingsToggleRow
            id="settings-enable-ai"
            label="Use Chrome's built-in AI"
            hint={
              nanoStatus === 'unavailable'
                ? 'Not supported on this computer. Stash uses its local rules.'
                : 'Helps with sorting, tags, icons, price titles and Smart Reorganize. Can be slower.'
            }
            disabled={
              nanoStatus === 'unavailable' && !settings.enableOnDeviceAi
            }
            checked={settings.enableOnDeviceAi}
            onCheckedChange={handleToggleAi}
          />

          <SettingsToggleRow
            id="settings-auto-tag-on-save"
            label="Auto-tag manually added links"
            hint="Adds up to 3 tags right after you save a link. Uses local rules, or the AI when it is on."
            checked={settings.autoTagOnSave}
            onCheckedChange={(checked) =>
              void stashRepo.updateSettings({ autoTagOnSave: checked })
            }
          />
        </div>

        {nanoStatus === 'downloadable' || downloadProgress !== null ? (
          <div className="space-y-2 pt-1">
            <Button
              variant="primary"
              size="sm"
              disabled={downloadProgress !== null}
              onClick={() => void handleDownloadModel()}
            >
              {downloadProgress !== null ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              {downloadProgress !== null
                ? `Downloading model (${downloadProgress}%)...`
                : 'Download the AI model'}
            </Button>

            {downloadProgress !== null ? (
              <div className="space-y-1">
                <div className="flex items-center justify-between tabular-nums text-meta text-fg-muted">
                  <span>Downloading Chrome Gemini Nano model...</span>
                  <span>{downloadProgress}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-panel">
                  <div
                    className="h-full rounded-full bg-accent transition-[width] duration-150"
                    style={{ width: `${Math.min(100, downloadProgress)}%` }}
                  />
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </SettingsSectionCard>

      <RulesManager rules={rules} collections={collections} />
    </div>
  );
}
