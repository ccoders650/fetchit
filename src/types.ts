export type Status = 'starting' | 'downloading' | 'paused' | 'queued' | 'completed' | 'error';

export type SegmentStatus = 'idle' | 'active' | 'done' | 'error';

export interface Segment {
  index: number;
  start: number;
  end: number;
  downloaded: number;
  speed: number;
  status: SegmentStatus;
}

export interface Download {
  id: string;
  name: string;
  url: string;
  size: number;
  downloaded: number;
  speed: number;
  baseSpeed: number;
  status: Status;
  createdAt: number;
  completedAt: number | null;
  elapsed: number;
  connections: number;
  segments: Segment[];
  speedHistory: number[];
  path: string | null;
  demo: boolean;
  error: string | null;
  pin: number;
  directory: string | null;
}

export interface Settings {
  userName: string;
  initials: string;
  directory: string;
  maxConcurrent: number;
  connections: number;
  speedLimit: number;
  clipboardWatch: boolean;
  notifyComplete: boolean;
  autoStart: boolean;
}

export interface Notice {
  id: string;
  title: string;
  body: string;
  createdAt: number;
  read: boolean;
}

export interface Library {
  version: number;
  downloads: Download[];
  settings: Settings;
  notifications: Notice[];
}

export interface DownloadEvent {
  id: string;
  status?: Status;
  name?: string;
  size?: number;
  path?: string | null;
  downloaded?: number;
  speed?: number;
  segments?: Segment[];
  sample?: number;
  error?: string | null;
}

export interface StartResult {
  ok: boolean;
  already?: boolean;
  error?: string;
  name?: string;
  size?: number;
  path?: string;
  downloaded?: number;
  segments?: Segment[];
}

export type TimeRange = 'all' | 'today' | '7d' | '30d';
export type View = 'dashboard' | 'downloads' | 'completed' | 'paused' | 'settings';

export interface Toast {
  id: string;
  title: string;
  body?: string;
}

export interface ConfirmState {
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
}
