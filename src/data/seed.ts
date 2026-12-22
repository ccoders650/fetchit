import type { Library, Settings } from '../types';

export const defaultSettings = (directory: string): Settings => ({
  userName: '',
  initials: '',
  directory,
  maxConcurrent: 4,
  connections: 8,
  speedLimit: 0,
  clipboardWatch: true,
  notifyComplete: true,
  autoStart: true,
});

export function createInitialLibrary(directory: string): Library {
  return {
    version: 1,
    downloads: [],
    settings: defaultSettings(directory),
    notifications: [],
  };
}

export function newId(): string {
  return `dl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
