import { useEffect } from 'react';
import { AddDownloadModal } from './components/AddDownloadModal';
import { DownloadDetail } from './components/DownloadDetail';
import { Logo } from './components/Logo';
import { Overlays } from './components/Overlays';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { useApp } from './context/AppContext';
import { CompletedPage, DownloadsPage, PausedPage } from './pages/ListPages';
import { Dashboard } from './pages/Dashboard';
import { SettingsPage } from './pages/SettingsPage';

function Shell() {
  const { loaded, view, selected, openAdd, closeAdd, closeDetail, addOpen, maximized } = useApp();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const meta = event.ctrlKey || event.metaKey;
      if (meta && event.key.toLowerCase() === 'n') {
        event.preventDefault();
        openAdd();
      }
      if (event.key === 'Escape') {
        if (addOpen) closeAdd();
        else if (selected) closeDetail();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [addOpen, closeAdd, closeDetail, openAdd, selected]);

  if (!loaded) {
    return (
      <div className={`app splash ${maximized ? 'maximized' : ''}`}>
        <Logo size={56} />
        <strong>FetchIt</strong>
      </div>
    );
  }

  return (
    <div className={`app ${maximized ? 'maximized' : ''}`}>
      <Sidebar />
      <div className="workspace">
        <TopBar />
        <main className="content">
          {selected ? (
            <DownloadDetail />
          ) : view === 'dashboard' ? (
            <Dashboard />
          ) : view === 'downloads' ? (
            <DownloadsPage />
          ) : view === 'completed' ? (
            <CompletedPage />
          ) : view === 'paused' ? (
            <PausedPage />
          ) : (
            <SettingsPage />
          )}
          <footer className="app-footer">Copyright (C) 2026 - CCODERSTEAM</footer>
        </main>
        <Overlays />
        <AddDownloadModal />
      </div>
    </div>
  );
}

export function App() {
  return <Shell />;
}
