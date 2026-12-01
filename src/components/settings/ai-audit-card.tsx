import { Check, Copy, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  SettingsGroupHeading,
  SettingsSectionCard,
} from '@/components/settings/settings-section-card';
import { Button } from '@/components/ui/button';
import {
  type AiAuditPromptMode,
  buildAiAuditPrompt,
} from '@/lib/import-export/ai-audit-prompt';
import type { Space } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';

interface AiAuditCardProps {
  spaces: readonly Space[];
  linkCount: number;
  collectionCount: number;
}

const MODE_OPTIONS: ReadonlyArray<{ mode: AiAuditPromptMode; label: string }> =
  [
    { mode: 'audit', label: 'Full Audit & Modernize' },
    { mode: 'reorganize', label: 'Reorganize Only' },
  ];

/**
 * Settings → Backup & Import: copies a ready-made prompt for an external chat
 * AI (Gemini, Claude, ChatGPT). Stash itself runs no AI here.
 */
export function AiAuditCard({
  spaces,
  linkCount,
  collectionCount,
}: AiAuditCardProps) {
  const [promptMode, setPromptMode] = useState<AiAuditPromptMode>('audit');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    const prompt = buildAiAuditPrompt(promptMode, {
      linkCount,
      collectionCount,
      spaces,
    });
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPrompt(true);
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => {
        setCopiedPrompt(false);
        copiedTimerRef.current = null;
      }, 2200);
      toast.success(
        promptMode === 'audit'
          ? 'AI audit prompt copied to clipboard'
          : 'AI reorganize prompt copied to clipboard',
      );
    } catch {
      toast.error('Could not access clipboard.');
    }
  };

  return (
    <div className="space-y-3">
      <SettingsGroupHeading>External AI Workflow</SettingsGroupHeading>
      <SettingsSectionCard
        icon={<Sparkles className="h-4 w-4" />}
        title="AI Library Audit (optional)"
        subtitle="Use Gemini, Claude, or ChatGPT to audit dead links, modernize outdated tools, or rebalance your collections without breaking Stash's schema."
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <fieldset
            aria-label="AI audit prompt mode"
            className="inline-flex rounded-control border border-border bg-panel p-0.5"
          >
            {MODE_OPTIONS.map(({ mode, label }) => (
              <button
                key={mode}
                type="button"
                aria-pressed={promptMode === mode}
                onClick={() => setPromptMode(mode)}
                className={cn(
                  'rounded-inner px-3 py-1 text-ui font-medium transition-colors cursor-pointer',
                  promptMode === mode
                    ? 'bg-accent text-accent-fg'
                    : 'text-fg-muted hover:text-fg',
                )}
              >
                {label}
              </button>
            ))}
          </fieldset>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => void handleCopy()}
            className="gap-1.5 border-accent/45 text-accent hover:bg-accent/10"
          >
            {copiedPrompt ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedPrompt
              ? 'Copied!'
              : promptMode === 'audit'
                ? 'Copy Audit Prompt'
                : 'Copy Reorganize Prompt'}
          </Button>
        </div>

        <div className="space-y-1.5 border-t border-border/60 pt-3">
          <p className="text-meta text-fg-muted">
            1. Export JSON → 2. Copy Prompt → 3. Give both to Gemini, Claude, or
            ChatGPT → 4. Import the new file (Replace All).
          </p>
          <p className="text-ui text-fg-muted">
            Tip: Remove any private or internal URLs from your exported JSON
            before uploading it to an external LLM.
          </p>
        </div>
      </SettingsSectionCard>
    </div>
  );
}
