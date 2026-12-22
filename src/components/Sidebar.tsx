import { CheckCircle2, ChevronRight, Download, Home, PauseCircle, Settings, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { View } from '../types';

const items: Array<{ id: View; label: string; icon: typeof Home; countKey?: 'downloads' | 'completed' | 'paused' }> = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'downloads', label: 'Downloads', icon: Download, countKey: 'downloads' },
  { id: 'completed', label: 'Completed', icon: CheckCircle2, countKey: 'completed' },
  { id: 'paused', label: 'Paused', icon: PauseCircle, countKey: 'paused' },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar() {
  const { library, view, setView, setProOpen, desktop } = useApp();
  const counts = {
    downloads: library.downloads.filter((item) => item.status !== 'completed').length,
    completed: library.downloads.filter((item) => item.status === 'completed').length,
    paused: library.downloads.filter((item) => item.status === 'paused').length,
  };

  return (
    <aside className="sidebar">
      <div className="lights">
        <button className="light close" aria-label="Close" onClick={() => window.fetchit?.window.close()} />
        <button className="light min" aria-label="Minimize" onClick={() => window.fetchit?.window.minimize()} />
        <button className="light max" aria-label="Maximize" onClick={() => window.fetchit?.window.maximize()} />
        {!desktop && <span className="preview-tag">Preview</span>}
      </div>
      <nav className="nav">
        {items.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button key={item.id} className={`nav-item ${active ? 'active' : ''}`} onClick={() => setView(item.id)}>
              <Icon size={18} strokeWidth={2} />
              <span>{item.label}</span>
              {item.countKey && <em className="nav-badge">{counts[item.countKey]}</em>}
            </button>
          );
        })}
      </nav>
      <button className="pro-card" onClick={() => setProOpen(true)}>
        <div>
          <div className="pro-kicker">
            <Sparkles size={14} /> Pro
          </div>
          <strong>Unlimited downloads</strong>
          <span>Higher speeds & more</span>
        </div>
        <ChevronRight size={16} />
      </button>
    </aside>
  );
}
