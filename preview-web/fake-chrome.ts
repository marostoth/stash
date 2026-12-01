/**
 * Fake Chrome extension APIs for the web preview.
 *
 * WXT picks `globalThis.browser` when its module first loads, so this file
 * must be imported before anything else in `main.tsx`. Storage, runtime.id
 * and getURL come from WXT's in-memory fake browser. Tabs, tab groups,
 * commands, permissions and the rest are small stand-ins defined here.
 * Nothing leaves the page: no network calls, no real tabs.
 */
import { fakeBrowser } from 'wxt/testing/fake-browser';
import packageJson from '../package.json';
import { DEMO_OPEN_TABS } from './demo-library';

type Listener = (...args: unknown[]) => void;

function createEvent() {
  const listeners = new Set<Listener>();
  return {
    addListener: (fn: Listener) => listeners.add(fn),
    removeListener: (fn: Listener) => listeners.delete(fn),
    hasListener: (fn: Listener) => listeners.has(fn),
    hasListeners: () => listeners.size > 0,
    emit: (...args: unknown[]) => {
      for (const fn of listeners) fn(...args);
    },
  };
}

interface PreviewTab {
  id: number;
  index: number;
  windowId: number;
  title: string;
  url: string;
  pinned: boolean;
  active: boolean;
  highlighted: boolean;
  incognito: boolean;
  discarded: boolean;
  autoDiscardable: boolean;
  groupId: number;
  status: 'complete';
}

const WINDOW_ID = 1;
let nextTabId = 1;
let nextGroupId = 1;

function makeTab(title: string, url: string, pinned = false): PreviewTab {
  const id = nextTabId++;
  return {
    id,
    index: 0,
    windowId: WINDOW_ID,
    title,
    url,
    pinned,
    active: false,
    highlighted: false,
    incognito: false,
    discarded: false,
    autoDiscardable: true,
    groupId: -1,
    status: 'complete',
  };
}

let tabs: PreviewTab[] = DEMO_OPEN_TABS.map((tab) =>
  makeTab(tab.title, tab.url, tab.pinned),
);
/** The Stash New Tab page itself (first demo tab). */
const CURRENT_TAB_ID = tabs[0]?.id ?? 1;

function reindex(): void {
  tabs = tabs.map((tab, index) => ({ ...tab, index }));
}

function setActive(tabId: number): void {
  tabs = tabs.map((tab) => ({
    ...tab,
    active: tab.id === tabId,
    highlighted: tab.id === tabId,
  }));
}

reindex();
// Side Panel preview (?panel): the active tab is a normal web page, as when
// the user opens the panel while reading a site.
const panelMode = new URLSearchParams(globalThis.location?.search ?? '').has(
  'panel',
);
setActive(panelMode ? (tabs[1]?.id ?? CURRENT_TAB_ID) : CURRENT_TAB_ID);

const tabEvents = {
  onCreated: createEvent(),
  onUpdated: createEvent(),
  onRemoved: createEvent(),
  onActivated: createEvent(),
  onMoved: createEvent(),
  onAttached: createEvent(),
  onDetached: createEvent(),
};

const copy = (tab: PreviewTab): PreviewTab => ({ ...tab });

const fakeTabs = {
  ...tabEvents,
  query: async (filter: { active?: boolean; pinned?: boolean } = {}) =>
    tabs
      .filter(
        (t) =>
          (filter.active === undefined || t.active === filter.active) &&
          (filter.pinned === undefined || t.pinned === filter.pinned),
      )
      .map(copy),
  get: async (tabId: number) => {
    const tab = tabs.find((t) => t.id === tabId);
    if (!tab) throw new Error(`No tab with id: ${tabId}.`);
    return copy(tab);
  },
  getCurrent: async () => {
    const tab = tabs.find((t) => t.id === CURRENT_TAB_ID);
    return tab ? copy(tab) : undefined;
  },
  create: async (props: { url?: string; active?: boolean } = {}) => {
    const url = props.url ?? 'chrome://newtab/';
    const tab = makeTab(url.replace(/^https?:\/\/(www\.)?/, ''), url);
    tabs = [...tabs, tab];
    reindex();
    if (props.active) setActive(tab.id);
    tabEvents.onCreated.emit(copy(tab));
    return copy(tab);
  },
  update: async (tabId: number, props: { active?: boolean } = {}) => {
    if (props.active) {
      setActive(tabId);
      tabEvents.onActivated.emit({ tabId, windowId: WINDOW_ID });
    }
    const tab = tabs.find((t) => t.id === tabId);
    if (tab) tabEvents.onUpdated.emit(tabId, props, copy(tab));
    return tab ? copy(tab) : undefined;
  },
  remove: async (ids: number | number[]) => {
    const removing = new Set(Array.isArray(ids) ? ids : [ids]);
    tabs = tabs.filter((t) => !removing.has(t.id));
    reindex();
    for (const tabId of removing) {
      tabEvents.onRemoved.emit(tabId, {
        windowId: WINDOW_ID,
        isWindowClosing: false,
      });
    }
  },
  group: async (options: { tabIds: number | number[] }) => {
    const groupId = nextGroupId++;
    const ids = new Set(
      Array.isArray(options.tabIds) ? options.tabIds : [options.tabIds],
    );
    tabs = tabs.map((t) => (ids.has(t.id) ? { ...t, groupId } : t));
    return groupId;
  },
  captureVisibleTab: async () => {
    throw new Error('Screenshots are not available in the web preview.');
  },
};

const noop = async () => undefined;

/** Overrides merged on top of WXT's fake browser. */
const overrides: Record<string, Record<string, unknown>> = {
  tabs: fakeTabs,
  tabGroups: { update: noop },
  windows: {
    create: async () => ({ id: WINDOW_ID + 1 }),
    onFocusChanged: createEvent(),
  },
  runtime: {
    getManifest: () => ({
      manifest_version: 3,
      name: 'Stash',
      version: packageJson.version,
    }),
    // No background worker here: OG previews stay as cached (none).
    sendMessage: noop,
    // Health scan falls back to its in-page path when this is missing.
    connect: undefined,
  },
  commands: {
    getAll: async () => [
      {
        name: 'open-stash-sidepanel',
        description: 'Open Stash Side Panel',
        shortcut: 'Alt+Shift+S',
      },
      {
        name: 'quick-stash-active-tab',
        description: 'Quick-stash active tab',
        shortcut: 'Alt+Shift+D',
      },
    ],
  },
  permissions: {
    contains: async () => false,
    request: async () => false,
  },
  bookmarks: {
    getTree: async () => [{ id: '0', title: '', children: [] }],
  },
};

const root = fakeBrowser as unknown as Record<string, Record<string, unknown>>;
for (const [namespace, members] of Object.entries(overrides)) {
  root[namespace] = Object.assign(root[namespace] ?? {}, members);
}

const target = globalThis as unknown as Record<string, unknown>;
target.browser = fakeBrowser;
target.chrome = fakeBrowser;
