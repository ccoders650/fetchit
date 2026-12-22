/// <reference types="vite/client" />

import type { Download, DownloadEvent, Library, StartResult } from './types';

export interface FetchItApi {
  load: () => Promise<{ data: Library | null; downloadsPath: string }>;
  save: (data: Library) => Promise<boolean>;
  saveSync: (data: Library) => boolean;
  start: (item: Download) => Promise<StartResult>;
  pause: (id: string) => Promise<{
    ok: boolean;
    downloaded?: number;
    segments?: Download['segments'];
    path?: string | null;
    size?: number;
  }>;
  remove: (payload: { id: string; filePath: string | null; deleteFile: boolean }) => Promise<{ ok: boolean }>;
  pickFolder: () => Promise<string | null>;
  openPath: (target: string) => Promise<{ ok: boolean; error: string | null }>;
  showItem: (target: string) => Promise<{ ok: boolean }>;
  ignoreClipboard: () => void;
  onDownload: (callback: (event: DownloadEvent) => void) => () => void;
  onClipboard: (callback: (url: string) => void) => () => void;
  window: {
    minimize: () => void;
    maximize: () => void;
    close: () => void;
    onState: (callback: (maximized: boolean) => void) => () => void;
  };
}

declare global {
  interface Window {
    fetchit?: FetchItApi;
  }
}

export {};
