import { CheckCircle2, ChevronRight, Database, Download, Pause } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DownloadTable } from '../components/DownloadTable';
import { sortActive } from '../engine/downloads';
import { formatSize, greeting } from '../lib/format';
import type { ReactNode } from 'react';

function matches(name: string, url: string, query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return name.toLowerCase().includes(needle) || url.toLowerCase().includes(needle);
}

export function Dashboard() {
  const { library, query, setView } = useApp();
  const active = library.downloads.filter((item) => item.status !== 'completed');
  const visible = sortActive(active.filter((item) => matches(item.name, item.url, query)));
  const completed = library.downloads.filter((item) => item.status === 'completed');
  const paused = library.downloads.filter((item) => item.status === 'paused');
  const total = completed.reduce((sum, item) => sum + item.size, 0);

  return (
    <div className="page">
      <h1>{greeting(library.settings.userName)}</h1>
      <p className="lede">Here's what's happening with your downloads today.</p>
      <div className="stats">
        <Stat tone="green" icon={<Download size={18} />} value={String(active.length)} label="Active Downloads" />
        <Stat tone="outline" icon={<CheckCircle2 size={18} />} value={String(completed.length)} label="Completed" />
        <Stat tone="amber" icon={<Pause size={18} />} value={String(paused.length)} label="Paused" />
        <Stat tone="green" icon={<Database size={18} />} value={formatSize(total)} label="Total Downloaded" />
      </div>
      <section className="panel">
        <header className="panel-head">
          <h2>Active Downloads</h2>
          <button className="linkish" onClick={() => setView('downloads')}>
            View all <ChevronRight size={14} />
          </button>
        </header>
        <DownloadTable items={visible} variant="active" />
      </section>
    </div>
  );
}

function Stat({ tone, icon, value, label }: { tone: string; icon: ReactNode; value: string; label: string }) {
  return (
    <article className="stat-card">
      <span className={`stat-orb ${tone}`}>{icon}</span>
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
      </div>
    </article>
  );
}
