import { Check, Palette, PanelRight, Settings } from 'lucide-react';
import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tip } from '@/components/ui/tooltip';
import { stashRepo } from '@/lib/storage/repo';
import { applyThemeToDocument } from '@/lib/themes/theme-engine';
import type { StashSettings, ThemeDefinition } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';
import { useOpenTabsStore } from '@/store/open-tabs-store';
import { useUiStore } from '@/store/ui-store';

interface TopBarAppActionsProps {
  allThemes: readonly ThemeDefinition[];
  activeTheme: ThemeDefinition;
  settings: StashSettings;
}

/** Theme switcher, Open Tabs toggle and Settings: one ghost button style. */
export function TopBarAppActions({
  allThemes,
  activeTheme,
  settings,
}: TopBarAppActionsProps) {
  const openTabsCount = useOpenTabsStore((s) => s.tabs.length);
  const openSettings = useUiStore((s) => s.openSettings);
  const justSelectedThemeRef = useRef<string | null>(null);
  const previewingRef = useRef(false);
  const sidebarVisible = settings.openTabsSidebarVisible;

  const previewTheme = (theme: ThemeDefinition) => {
    previewingRef.current = true;
    applyThemeToDocument(
      theme,
      document.documentElement,
      settings.backdropOverride,
      { animate: false, motionMode: settings.motionMode },
    );
  };

  const revertThemePreview = () => {
    if (!previewingRef.current) return;
    previewingRef.current = false;
    applyThemeToDocument(
      activeTheme,
      document.documentElement,
      settings.backdropOverride,
      { animate: false, motionMode: settings.motionMode },
    );
  };

  const handleSelectTheme = (theme: ThemeDefinition) => {
    justSelectedThemeRef.current = theme.id;
    previewingRef.current = false;
    applyThemeToDocument(
      theme,
      document.documentElement,
      settings.backdropOverride,
      { animate: true, motionMode: settings.motionMode },
    );
    void stashRepo.updateSettings({ activeThemeId: theme.id });
  };

  const handleToggleSidebar = () => {
    void stashRepo.updateSettings({
      openTabsSidebarVisible: !sidebarVisible,
    });
  };

  return (
    <>
      {/* Theme Quick-Switcher (with live hover/keyboard preview) */}
      <DropdownMenu
        onOpenChange={(open) => {
          if (!open) {
            if (justSelectedThemeRef.current) {
              justSelectedThemeRef.current = null;
            } else {
              revertThemePreview();
            }
          }
        }}
      >
        <DropdownMenuTrigger asChild>
          <Tip label={`Theme: ${activeTheme.name}`}>
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Switch theme (${activeTheme.name})`}
              className="gap-1.5 px-2"
            >
              <Palette className="h-4 w-4" />
              <span
                className="h-2.5 w-2.5 rounded-full border border-border"
                style={{ backgroundColor: activeTheme.colors.accent }}
              />
            </Button>
          </Tip>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          onPointerLeave={revertThemePreview}
          className="max-h-[70vh] w-56 overflow-y-auto"
        >
          <DropdownMenuLabel>Theme (hover to preview)</DropdownMenuLabel>
          {allThemes.map((theme) => {
            const isSelected = theme.id === activeTheme.id;
            return (
              <DropdownMenuItem
                key={theme.id}
                onPointerEnter={() => previewTheme(theme)}
                onFocus={() => previewTheme(theme)}
                onSelect={() => handleSelectTheme(theme)}
                className="justify-between"
              >
                <span className="flex items-center gap-2">
                  <span className="flex items-center overflow-hidden rounded-full border border-border">
                    <span
                      className="h-3 w-2"
                      style={{ backgroundColor: theme.colors.canvas }}
                    />
                    <span
                      className="h-3 w-2"
                      style={{ backgroundColor: theme.colors.accent }}
                    />
                  </span>
                  <span>{theme.name}</span>
                </span>
                {isSelected && <Check className="h-3.5 w-3.5 text-accent" />}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Open Tabs Sidebar Toggle */}
      <Tip
        label={
          sidebarVisible ? 'Hide Open Tabs sidebar' : 'Show Open Tabs sidebar'
        }
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={handleToggleSidebar}
          aria-pressed={sidebarVisible}
          aria-label={
            sidebarVisible ? 'Hide Open Tabs sidebar' : 'Show Open Tabs sidebar'
          }
          className={cn(
            'gap-1.5 px-2',
            sidebarVisible && 'bg-accent/10 text-accent hover:text-accent',
          )}
        >
          <PanelRight className="h-4 w-4" />
          <span
            className={cn(
              'tabular-nums text-meta',
              sidebarVisible && 'text-fg',
            )}
          >
            {openTabsCount}
          </span>
        </Button>
      </Tip>

      {/* Settings */}
      <Tip label="Settings & Auto-Rules">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => openSettings()}
          aria-label="Settings"
          data-tour="shortcuts-help"
        >
          <Settings className="h-4 w-4" />
        </Button>
      </Tip>
    </>
  );
}
