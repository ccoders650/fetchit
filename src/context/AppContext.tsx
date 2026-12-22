import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createInitialLibrary, defaultSettings, newId } from '../data/seed';
import { applyEvent, tick } from '../engine/downloads';
import { guessName, isUrl } from '../lib/format';
import type { ConfirmState, Download, DownloadEvent, Library, Settings, Status, TimeRange, Toast, View } from '../types';

interface AddOptions {
  urls: string[];
  name?: string;
  directory: string;
  connections: number;
  queue: boolean;
}

interface MenuState {
  id: string;
  x: number;
  y: number;
}

interface AppValue {
  loaded: boolean;
  desktop: boolean;
  maximized: boolean;
  library: Library;
  view: View;
  selectedId: string | null;
  selected: Download | null;
  query: string;
  timeRange: TimeRange;
  addOpen: boolean;
  addSeed: string;
  proOpen: boolean;
  toasts: Toast[];
  clipboardUrl: string | null;
  menu: MenuState | null;
  notifOpen: boolean;
  profileOpen: boolean;
  confirm: ConfirmState | null;
  setView: (view: View) => void;
  setQuery: (value: string) => void;
  setTimeRange: (value: TimeRange) => void;
  openAdd: (url?: string) => void;
  closeAdd: () => void;
  setProOpen: (open: boolean) => void;
  setNotifOpen: (open: boolean) => void;
  setProfileOpen: (open: boolean) => void;
  openDetail: (id: string) => void;
  closeDetail: () => void;
  openMenu: (id: string, x: number, y: number) => void;
  closeMenu: () => void;
  closeConfirm: () => void;
  ask: (state: ConfirmState) => void;
  dismissClipboard: () => void;
  acceptClipboard: () => void;
  markAllRead: () => void;
  pauseToggle: (id: string) => void;
  removeDownload: (id: string, deleteFile?: boolean) => void;
  addDownloads: (options: AddOptions) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  updateDownload: (id: string, patch: Partial<Download>) => void;
  clearCompleted: () => void;
  pickFolder: () => Promise<string | null>;
  openFile: (item: Download) => void;
  showFile: (item: Download) => void;
  copyUrl: (url: string) => void;
  pushToast: (title: string, body?: string) => void;
}

const AppContext = createContext<AppValue | null>(null);

function countActive(downloads: Download[]) {
  return downloads.filter((item) => item.status === 'downloading' || item.status === 'starting').length;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const desktop = typeof window !== 'undefined' && !!window.fetchit;
  const [library, setLibrary] = useState<Library>(() => createInitialLibrary('Downloads'));
  const [loaded, setLoaded] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [view, setViewState] = useState<View>('dashboard');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [timeRange, setTimeRange] = useState<TimeRange>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [addSeed, setAddSeed] = useState('');
  const [proOpen, setProOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [clipboardUrl, setClipboardUrl] = useState<string | null>(null);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [notifOpen, setNotifOpenState] = useState(false);
  const [profileOpen, setProfileOpenState] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);

  const libraryRef = useRef(library);
  const booted = useRef(false);
  const running = useRef(new Set<string>());
  const dismissed = useRef(new Set<string>());
  const saveTimer = useRef<number | null>(null);
  const handlers = useRef({
    onTick: () => {},
    onEvent: (_event: DownloadEvent) => {},
    startReal: (_id: string) => {},
  });

  const commit = (next: Library) => {
    libraryRef.current = next;
    setLibrary(next);
    if (!booted.current || !window.fetchit) return;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      void window.fetchit?.save(libraryRef.current);
    }, 700);
  };

  const pushToast = (title: string, body?: string) => {
    const id = newId();
    setToasts((prev) => [...prev, { id, title, body }].slice(-4));
    window.setTimeout(() => setToasts((prev) => prev.filter((toast) => toast.id !== id)), 3800);
  };

  const patchDownload = (id: string, partial: Partial<Download>) => {
    const current = libraryRef.current;
    commit({
      ...current,
      downloads: current.downloads.map((item) => (item.id === id ? { ...item, ...partial } : item)),
    });
  };

  const rememberNotice = (title: string, body: string) => {
    if (!libraryRef.current.settings.notifyComplete) {
      pushToast(title, body);
      return;
    }
    const notice = { id: newId(), title, body, createdAt: Date.now(), read: false };
    commit({
      ...libraryRef.current,
      notifications: [notice, ...libraryRef.current.notifications].slice(0, 40),
    });
    pushToast(title, body);
  };

  const startReal = async (id: string) => {
    if (!window.fetchit || running.current.has(id)) return;
    const item = libraryRef.current.downloads.find((entry) => entry.id === id);
    if (!item || item.demo) return;
    running.current.add(id);
    const directory = item.directory || libraryRef.current.settings.directory;
    const result = await window.fetchit.start({ ...item, directory });
    const current = libraryRef.current.downloads.find((entry) => entry.id === id);
    if (!current) {
      running.current.delete(id);
      return;
    }
    if (!result.ok) {
      running.current.delete(id);
      patchDownload(id, { status: 'error', error: result.error || 'Could not start the download.', speed: 0 });
      pushToast('Download failed', result.error || item.name);
      return;
    }
    if (current.status === 'paused' || current.status === 'queued') {
      await window.fetchit.pause(id);
      running.current.delete(id);
      patchDownload(id, {
        name: result.name || current.name,
        size: result.size ?? current.size,
        path: result.path ?? current.path,
        downloaded: result.downloaded ?? current.downloaded,
        segments: result.segments ?? current.segments,
        speed: 0,
      });
      return;
    }
    patchDownload(id, {
      status: 'downloading',
      name: result.name || current.name,
      size: result.size ?? current.size,
      path: result.path ?? current.path,
      downloaded: result.downloaded ?? current.downloaded,
      segments: result.segments ?? current.segments,
      error: null,
      demo: false,
    });
  };

  const onTick = () => {
    if (!booted.current) return;
    const current = libraryRef.current;
    const result = tick(current.downloads, current.settings, 0.5);
    if (!result.changed) return;
    commit({ ...current, downloads: result.downloads });
    result.promoted.forEach((id) => {
      void handlers.current.startReal(id);
    });
  };

  const onEvent = (event: DownloadEvent) => {
    const current = libraryRef.current;
    const item = current.downloads.find((entry) => entry.id === event.id);
    if (!item) return;
    const nextItem = applyEvent(item, event);
    commit({
      ...current,
      downloads: current.downloads.map((entry) => (entry.id === event.id ? nextItem : entry)),
    });
    if (event.status === 'completed' || event.status === 'error' || event.status === 'paused') {
      running.current.delete(event.id);
    }
    if (event.status === 'completed' && item.status !== 'completed') rememberNotice('Download complete', nextItem.name);
    if (event.status === 'error') pushToast('Download failed', event.error || nextItem.name);
  };

  handlers.current = { onTick, onEvent, startReal };

  useEffect(() => {
    let cancel = false;
    const boot = async () => {
      let initial = createInitialLibrary('Downloads');
      if (window.fetchit) {
        try {
          const loadedLibrary = await window.fetchit.load();
          if (cancel) return;
          const saved = loadedLibrary.data;
          if (saved && saved.version === 1 && Array.isArray(saved.downloads)) {
            const savedSettings = { ...saved.settings };
            const seededProfile = savedSettings.userName === 'Victor' && savedSettings.initials === 'VM';
            if (seededProfile) {
              savedSettings.userName = '';
              savedSettings.initials = '';
            }
            const downloads = saved.downloads.filter((item) => !item.demo);
            initial = {
              ...saved,
              downloads,
              settings: {
                ...defaultSettings(loadedLibrary.downloadsPath),
                ...savedSettings,
                directory: savedSettings.directory || loadedLibrary.downloadsPath,
              },
              notifications: saved.notifications || [],
            };
            if (seededProfile || downloads.length !== saved.downloads.length) {
              await window.fetchit.save(initial);
            }
          } else {
            initial = createInitialLibrary(loadedLibrary.downloadsPath);
            await window.fetchit.save(initial);
          }
        } catch (error) {
          console.error(error);
        }
      }
      if (cancel) return;
      libraryRef.current = initial;
      setLibrary(initial);
      booted.current = true;
      setLoaded(true);
      initial.downloads.forEach((item) => {
        if (!item.demo && (item.status === 'downloading' || item.status === 'starting')) {
          void handlers.current.startReal(item.id);
        }
      });
    };
    void boot();

    const timer = window.setInterval(() => handlers.current.onTick(), 500);
    const offDownload = window.fetchit?.onDownload((event) => handlers.current.onEvent(event));
    const offClipboard = window.fetchit?.onClipboard((url) => {
      if (dismissed.current.has(url)) return;
      setClipboardUrl(url);
    });
    const offWindow = window.fetchit?.window.onState(setMaximized);
    const flush = () => {
      if (booted.current) window.fetchit?.saveSync(libraryRef.current);
    };
    window.addEventListener('beforeunload', flush);

    return () => {
      cancel = true;
      window.clearInterval(timer);
      offDownload?.();
      offClipboard?.();
      offWindow?.();
      window.removeEventListener('beforeunload', flush);
    };
  }, []);

  const setView = (next: View) => {
    setSelectedId(null);
    setViewState(next);
    setMenu(null);
    setNotifOpenState(false);
    setProfileOpenState(false);
  };

  const value = useMemo<AppValue>(() => {
    const selected = library.downloads.find((item) => item.id === selectedId) ?? null;
    return {
      loaded,
      desktop,
      maximized,
      library,
      view,
      selectedId,
      selected,
      query,
      timeRange,
      addOpen,
      addSeed,
      proOpen,
      toasts,
      clipboardUrl,
      menu,
      notifOpen,
      profileOpen,
      confirm,
      setView,
      setQuery,
      setTimeRange,
      openAdd: (url = '') => {
        setAddSeed(url);
        setAddOpen(true);
        setClipboardUrl(null);
        setMenu(null);
      },
      closeAdd: () => setAddOpen(false),
      setProOpen,
      setNotifOpen: (open) => {
        setNotifOpenState(open);
        if (open) {
          setProfileOpenState(false);
          setMenu(null);
          commit({
            ...libraryRef.current,
            notifications: libraryRef.current.notifications.map((notice) => ({ ...notice, read: true })),
          });
        }
      },
      setProfileOpen: (open) => {
        setProfileOpenState(open);
        if (open) {
          setNotifOpenState(false);
          setMenu(null);
        }
      },
      openDetail: (id) => {
        setSelectedId(id);
        setMenu(null);
      },
      closeDetail: () => setSelectedId(null),
      openMenu: (id, x, y) => {
        setNotifOpenState(false);
        setProfileOpenState(false);
        setMenu({
          id,
          x: Math.min(x, window.innerWidth - 230),
          y: Math.min(y, window.innerHeight - 300),
        });
      },
      closeMenu: () => setMenu(null),
      closeConfirm: () => setConfirm(null),
      ask: (state) => setConfirm(state),
      dismissClipboard: () => {
        if (clipboardUrl) dismissed.current.add(clipboardUrl);
        setClipboardUrl(null);
      },
      acceptClipboard: () => {
        if (!clipboardUrl) return;
        const url = clipboardUrl;
        dismissed.current.add(url);
        setClipboardUrl(null);
        setAddSeed(url);
        setAddOpen(true);
      },
      markAllRead: () => {
        commit({
          ...libraryRef.current,
          notifications: libraryRef.current.notifications.map((notice) => ({ ...notice, read: true })),
        });
      },
      pauseToggle: (id) => {
        const item = libraryRef.current.downloads.find((entry) => entry.id === id);
        if (!item || item.status === 'completed') return;
        if (item.status === 'downloading' || item.status === 'starting') {
          patchDownload(id, { status: 'paused', speed: 0 });
          if (!item.demo && window.fetchit) {
            running.current.delete(id);
            void window.fetchit.pause(id).then((result) => {
              if (!libraryRef.current.downloads.some((entry) => entry.id === id)) return;
              patchDownload(id, {
                status: 'paused',
                speed: 0,
                downloaded: result.downloaded ?? item.downloaded,
                segments: result.segments ?? item.segments,
                path: result.path ?? item.path,
                size: result.size || item.size,
              });
            });
          }
          return;
        }
        const room = countActive(libraryRef.current.downloads) < libraryRef.current.settings.maxConcurrent;
        if (!room) {
          patchDownload(id, { status: 'queued', speed: 0, error: null });
          return;
        }
        if (!window.fetchit) {
          pushToast('Desktop app required', 'Downloads run in the FetchIt desktop window.');
          return;
        }
        patchDownload(id, { status: 'starting', speed: 0, error: null });
        void startReal(id);
      },
      removeDownload: (id, deleteFile = false) => {
        const item = libraryRef.current.downloads.find((entry) => entry.id === id);
        if (!item) return;
        const wipe = Boolean(item.path && (deleteFile || item.status !== 'completed'));
        if (!item.demo && window.fetchit) {
          running.current.delete(id);
          void window.fetchit.remove({ id, filePath: item.path, deleteFile: wipe });
        }
        commit({
          ...libraryRef.current,
          downloads: libraryRef.current.downloads.filter((entry) => entry.id !== id),
        });
        setSelectedId((current) => (current === id ? null : current));
        setMenu(null);
      },
      addDownloads: ({ urls, name, directory, connections, queue }) => {
        if (!window.fetchit) {
          pushToast('Desktop app required', 'Open FetchIt with npm run dev to download files.');
          return;
        }
        const current = libraryRef.current;
        let active = countActive(current.downloads);
        const created: Download[] = urls.filter(isUrl).map((url) => {
          const canStart = !queue && active < current.settings.maxConcurrent;
          if (canStart) active += 1;
          const status: Status = canStart ? 'starting' : 'queued';
          return {
            id: newId(),
            name: (urls.length === 1 && name?.trim()) || guessName(url) || 'download',
            url,
            size: 0,
            downloaded: 0,
            speed: 0,
            baseSpeed: 0,
            status,
            createdAt: Date.now(),
            completedAt: null,
            elapsed: 0,
            connections,
            segments: [],
            speedHistory: [],
            path: null,
            demo: false,
            error: null,
            pin: 0,
            directory,
          };
        });
        if (!created.length) {
          pushToast('Add a valid link', 'Use an http or https URL.');
          return;
        }
        commit({ ...current, downloads: [...created, ...current.downloads] });
        created.forEach((item) => {
          if (item.status === 'starting') void startReal(item.id);
        });
        setAddOpen(false);
        setQuery('');
        setViewState('downloads');
        setSelectedId(null);
        pushToast(created.length > 1 ? `${created.length} downloads added` : 'Download added', created[0].name);
      },
      updateSettings: (partial) => {
        commit({ ...libraryRef.current, settings: { ...libraryRef.current.settings, ...partial } });
      },
      updateDownload: (id, partial) => {
        const item = libraryRef.current.downloads.find((entry) => entry.id === id);
        if (!item) return;
        patchDownload(id, partial);
      },
      clearCompleted: () => {
        commit({
          ...libraryRef.current,
          downloads: libraryRef.current.downloads.filter((item) => item.status !== 'completed'),
        });
        setSelectedId((current) => {
          const still = libraryRef.current.downloads.some((item) => item.id === current);
          return still ? current : null;
        });
      },
      pickFolder: async () => {
        if (!window.fetchit) {
          pushToast('Desktop app required', 'Choose a folder from the FetchIt window.');
          return null;
        }
        return window.fetchit.pickFolder();
      },
      openFile: (item) => {
        if (!item.path || !window.fetchit) {
          pushToast('Not on disk', 'This download has no saved file yet.');
          return;
        }
        if (item.status !== 'completed') {
          pushToast('Still downloading', 'The file can be opened when the transfer finishes.');
          return;
        }
        void window.fetchit.openPath(item.path).then((result) => {
          if (!result.ok) pushToast('Could not open file', result.error || undefined);
        });
      },
      showFile: (item) => {
        if (!item.path || !window.fetchit) {
          pushToast('Not on disk', 'This download has no saved file yet.');
          return;
        }
        void window.fetchit.showItem(item.path);
      },
      copyUrl: (url) => {
        window.fetchit?.ignoreClipboard();
        void navigator.clipboard.writeText(url).then(() => pushToast('Link copied'));
      },
      pushToast,
    };
    // The context value closes over the latest handlers. Recreating it each render keeps actions current.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    addOpen,
    addSeed,
    clipboardUrl,
    confirm,
    desktop,
    library,
    loaded,
    maximized,
    menu,
    notifOpen,
    proOpen,
    profileOpen,
    query,
    selectedId,
    timeRange,
    toasts,
    view,
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
