import { statusLabel } from '../lib/format';
import type { Status } from '../types';

export function StatusPill({ status }: { status: Status }) {
  return <span className={`pill pill-${status}`}>{statusLabel(status)}</span>;
}
