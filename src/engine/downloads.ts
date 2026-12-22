import type { Download, DownloadEvent, Settings, Status } from '../types';

export function sortActive(items: Download[]): Download[] {
  const rank: Record<Status, number> = {
    starting: 0,
    downloading: 0,
    error: 1,
    queued: 2,
    paused: 3,
    completed: 4,
  };
  return [...items].sort((a, b) => rank[a.status] - rank[b.status] || a.pin - b.pin || b.createdAt - a.createdAt);
}

export function applyEvent(item: Download, event: DownloadEvent): Download {
  const history = item.speedHistory.slice();
  if (typeof event.sample === 'number' && (event.status === 'downloading' || event.status === undefined)) {
    history.push(Math.max(0, event.sample));
    if (history.length > 60) history.shift();
  }
  const status = event.status ?? item.status;
  return {
    ...item,
    name: event.name || item.name,
    size: event.size ?? item.size,
    downloaded: event.downloaded ?? item.downloaded,
    speed: status === 'paused' || status === 'completed' || status === 'queued' ? 0 : (event.speed ?? item.speed),
    status,
    path: event.path === undefined ? item.path : event.path,
    error: status === 'error' ? event.error || item.error || 'Download failed' : status === 'downloading' ? null : item.error,
    segments: event.segments ? event.segments.map((segment) => ({ ...segment })) : item.segments,
    speedHistory: history,
    completedAt: status === 'completed' ? item.completedAt || Date.now() : item.completedAt,
    demo: false,
  };
}

export function tick(downloads: Download[], settings: Settings, dt: number) {
  let changed = false;
  let next = downloads.map((item) => {
    if (item.status === 'downloading' || item.status === 'starting') {
      changed = true;
      return { ...item, elapsed: item.elapsed + dt };
    }
    return item;
  });

  const promoted: string[] = [];
  if (settings.autoStart) {
    let active = next.filter((item) => item.status === 'downloading' || item.status === 'starting').length;
    next = next.map((item) => {
      if (item.status === 'queued' && active < settings.maxConcurrent) {
        changed = true;
        active += 1;
        promoted.push(item.id);
        return { ...item, status: 'starting' };
      }
      return item;
    });
  }

  return { downloads: changed ? next : downloads, changed, promoted };
}
