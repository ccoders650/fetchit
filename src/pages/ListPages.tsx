import { Trash2 } from 'lucide-react';
import { DownloadTable } from '../components/DownloadTable';
import { useApp } from '../context/AppContext';
import { sortActive } from '../engine/downloads';
import type { TimeRange } from '../types';

function matches(name: string, url: string, query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return name.toLowerCase().includes(needle) || url.toLowerCase().includes(needle);
}

function inRange(timestamp: number, range: TimeRange) {
  if (range === 'all') return true;
  const now = Date.now();
  if (range === 'today') {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return timestamp >= start.getTime();
  }
  const days = range === '7d' ? 7 : 30;
  return now - timestamp <= days * 86400000;
}

export function DownloadsPage() {
  const { library, query } = useApp();
  const items = sortActive(
    library.downloads.filter((item) => item.status !== 'completed' && matches(item.name, item.url, query)),
  );
  return (
    <div className="page">
      <h1>Downloads</h1>
      <p className="lede">Everything still moving, waiting, or paused.</p>
      <section className="panel">
        <DownloadTable items={items} variant="active" />
      </section>
    </div>
  );
}

export function PausedPage() {
  const { library, query } = useApp();
  const items = sortActive(
    library.downloads.filter((item) => item.status === 'paused' && matches(item.name, item.url, query)),
  );
  return (
    <div className="page">
      <h1>Paused</h1>
      <p className="lede">Resume a transfer whenever you want the bandwidth back.</p>
      <section className="panel">
        <DownloadTable items={items} variant="active" />
      </section>
    </div>
  );
}

export function CompletedPage() {
  const { library, query, setQuery, timeRange, setTimeRange, ask, clearCompleted } = useApp();
  const completed = library.downloads
    .filter((item) => item.status === 'completed')
    .filter((item) => matches(item.name, item.url, query))
    .filter((item) => inRange(item.completedAt || item.createdAt, timeRange))
    .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));
  const total = library.downloads.filter((item) => item.status === 'completed').length;

  return (
    <div className="page">
      <section className="panel">
        <header className="panel-head">
          <h2>Completed Transfers</h2>
          <div className="completed-tools">
            <label className="mini-search">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search completed..."
                aria-label="Search completed"
              />
            </label>
            <select value={timeRange} onChange={(event) => setTimeRange(event.target.value as TimeRange)} aria-label="Time range">
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </select>
          </div>
        </header>
        <DownloadTable items={completed} variant="completed" />
        <footer className="panel-foot">
          <span>
            {completed.length === total ? `${total} completed downloads` : `${completed.length} of ${total} completed downloads`}
          </span>
          <button
            className="linkish"
            onClick={() =>
              ask({
                title: 'Clear completed downloads?',
                body: 'They disappear from the list. Files already saved stay in the download folder.',
                confirmLabel: 'Clear all',
                danger: true,
                onConfirm: clearCompleted,
              })
            }
          >
            <Trash2 size={14} /> Clear all
          </button>
        </footer>
      </section>
    </div>
  );
}
