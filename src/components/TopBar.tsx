import { Bell, Plus, Search, Settings, User } from 'lucide-react';
import { Logo } from './Logo';
import { useApp } from '../context/AppContext';

export function TopBar() {
  const { library, query, setQuery, openAdd, setView, notifOpen, setNotifOpen, profileOpen, setProfileOpen } = useApp();
  const unread = library.notifications.some((notice) => !notice.read);

  return (
    <header className="topbar">
      <button className="brand" onClick={() => setView('dashboard')}>
        <Logo size={30} />
        <span className="wordmark">
          FetchIt
          <em>2.0</em>
        </span>
      </button>
      <label className="search">
        <Search size={16} />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search downloads..."
          aria-label="Search downloads"
        />
        <button type="button" className="search-add" onClick={() => openAdd()} aria-label="New download" title="New download (Ctrl+N)">
          <Plus size={16} />
        </button>
      </label>
      <div className="top-actions">
        <button
          className={`icon-btn ${unread ? 'has-dot' : ''}`}
          aria-label="Notifications"
          onClick={() => setNotifOpen(!notifOpen)}
        >
          <Bell size={18} />
        </button>
        <button className="icon-btn" aria-label="Settings" onClick={() => setView('settings')}>
          <Settings size={18} />
        </button>
        <button className="avatar" onClick={() => setProfileOpen(!profileOpen)} aria-label="Account">
          {library.settings.initials || <User size={17} />}
        </button>
      </div>
    </header>
  );
}
