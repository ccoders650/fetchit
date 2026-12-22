import type { Download, Status } from '../types';

const GiB = 1024 ** 3;
const MiB = 1024 ** 2;
const KiB = 1024;

export function formatSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes >= GiB) return `${(bytes / GiB).toFixed(1)} GB`;
  if (bytes >= MiB) {
    const value = bytes / MiB;
    return `${value >= 10 ? Math.round(value) : value.toFixed(1)} MB`;
  }
  if (bytes >= KiB) return `${Math.max(1, Math.round(bytes / KiB))} KB`;
  return `${Math.round(bytes)} B`;
}

export function formatRate(bytesPerSec: number): string {
  if (bytesPerSec >= MiB) return `${(bytesPerSec / MiB).toFixed(1)} MB`;
  if (bytesPerSec >= KiB) {
    const value = bytesPerSec / KiB;
    return `${value >= 10 ? Math.round(value) : value.toFixed(1)} KB`;
  }
  return `${Math.round(bytesPerSec)} B`;
}

export function formatSpeed(item: Pick<Download, 'speed' | 'status'>): string {
  if (item.status !== 'downloading' && item.status !== 'starting') return '—';
  if (item.speed < 1) return '—';
  return `${formatRate(item.speed)}/s`;
}

export function progressPercent(downloaded: number, size: number): number {
  if (!size || size <= 0) return 0;
  if (downloaded >= size) return 100;
  return Math.min(99, Math.floor((downloaded / size) * 100));
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '—';
  const total = Math.max(0, Math.round(seconds));
  if (total < 60) return `${total}s`;
  const minutes = Math.floor(total / 60);
  const remain = total % 60;
  if (minutes < 60) return `${minutes}m ${remain.toString().padStart(2, '0')}s`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${(minutes % 60).toString().padStart(2, '0')}m`;
}

export function formatEta(item: Download): string {
  if (item.status !== 'downloading' || item.speed < 1024 || !item.size || item.downloaded >= item.size) return '—';
  return formatDuration((item.size - item.downloaded) / item.speed);
}

export function formatWhen(timestamp: number): string {
  const date = new Date(timestamp);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let hours = date.getHours();
  const suffix = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()} ${hours}:${minutes} ${suffix}`;
}

export function formatAgo(timestamp: number): string {
  const delta = Math.max(0, Date.now() - timestamp);
  const minutes = Math.floor(delta / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function greeting(name: string): string {
  const hour = new Date().getHours();
  const part = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  const trimmed = name.trim();
  return trimmed ? `Good ${part}, ${trimmed}` : `Good ${part}`;
}

export function fileExt(name: string): string {
  const match = /\.([a-z0-9]+)$/i.exec(name);
  return match ? match[1].toUpperCase() : 'FILE';
}

export function fileKind(name: string): string {
  return `${fileExt(name)} File`;
}

export function urlHost(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function urlPort(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.port) return parsed.port;
    return parsed.protocol === 'https:' ? '443' : '80';
  } catch {
    return '—';
  }
}

export function statusLabel(status: Status): string {
  switch (status) {
    case 'starting':
      return 'Starting';
    case 'downloading':
      return 'Downloading';
    case 'paused':
      return 'Paused';
    case 'queued':
      return 'Queued';
    case 'completed':
      return 'Completed';
    case 'error':
      return 'Failed';
    default:
      return status;
  }
}

export function isUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function guessName(url: string): string {
  try {
    const base = decodeURIComponent(new URL(url).pathname.split('/').pop() || '');
    if (base && base !== '/') return base;
  } catch {
    /* keep fallback */
  }
  return '';
}
