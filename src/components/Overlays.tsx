import { Check, Copy, FolderOpen, Pause, Play, Sparkles, Trash2, User, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatAgo } from '../lib/format';

export function Overlays() {
  const app = useApp();
  const menuItem = app.library.downloads.find((item) => item.id === app.menu?.id) ?? null;
  const unread = app.library.notifications.filter((notice) => !notice.read).length;

  return (
    <>
      {app.menu && menuItem && (
        <>
          <button className="scrim" aria-label="Close menu" onClick={app.closeMenu} />
          <div className="menu" style={{ top: app.menu.y, left: app.menu.x }}>
            {menuItem.status !== 'completed' && (
              <button
                onClick={() => {
                  app.pauseToggle(menuItem.id);
                  app.closeMenu();
                }}
              >
                {menuItem.status === 'downloading' || menuItem.status === 'starting' ? <Pause size={15} /> : <Play size={15} />}
                {menuItem.status === 'downloading' || menuItem.status === 'starting' ? 'Pause' : menuItem.status === 'error' ? 'Retry' : 'Resume'}
              </button>
            )}
            <button
              onClick={() => {
                app.openFile(menuItem);
                app.closeMenu();
              }}
            >
              <FolderOpen size={15} /> Open file
            </button>
            <button
              onClick={() => {
                app.showFile(menuItem);
                app.closeMenu();
              }}
            >
              <FolderOpen size={15} /> Show in folder
            </button>
            <button
              onClick={() => {
                app.copyUrl(menuItem.url);
                app.closeMenu();
              }}
            >
              <Copy size={15} /> Copy link
            </button>
            <button
              onClick={() => {
                app.openDetail(menuItem.id);
                app.closeMenu();
              }}
            >
              <Check size={15} /> Properties
            </button>
            {menuItem.path && (
              <button
                className="danger"
                onClick={() => {
                  const id = menuItem.id;
                  app.closeMenu();
                  app.ask({
                    title: 'Delete file?',
                    body: `${menuItem.name} will be removed from FetchIt and deleted from disk.`,
                    confirmLabel: 'Delete file',
                    danger: true,
                    onConfirm: () => app.removeDownload(id, true),
                  });
                }}
              >
                <Trash2 size={15} /> Delete file
              </button>
            )}
            <button
              className="danger"
              onClick={() => {
                const id = menuItem.id;
                app.closeMenu();
                app.ask({
                  title: 'Remove download?',
                  body:
                    menuItem.status === 'completed'
                      ? 'This removes it from the list. The file stays in the download folder.'
                      : 'This stops the transfer and removes it from the list.',
                  confirmLabel: 'Remove',
                  danger: true,
                  onConfirm: () => app.removeDownload(id, false),
                });
              }}
            >
              <X size={15} /> Remove
            </button>
          </div>
        </>
      )}

      {app.notifOpen && (
        <>
          <button className="scrim" aria-label="Close notifications" onClick={() => app.setNotifOpen(false)} />
          <div className="popover notif-pop">
            <header>
              <strong>Notifications</strong>
              {unread > 0 && <button onClick={app.markAllRead}>Mark read</button>}
            </header>
            <div className="popover-body">
              {app.library.notifications.length === 0 && <p className="empty-mini">You're all caught up.</p>}
              {app.library.notifications.map((notice) => (
                <article key={notice.id}>
                  <strong>{notice.title}</strong>
                  <span>{notice.body}</span>
                  <em>{formatAgo(notice.createdAt)}</em>
                </article>
              ))}
            </div>
          </div>
        </>
      )}

      {app.profileOpen && (
        <>
          <button className="scrim" aria-label="Close account menu" onClick={() => app.setProfileOpen(false)} />
          <div className="popover profile-pop">
            <div className="profile-row">
              <span className="avatar lg">{app.library.settings.initials || <User size={19} />}</span>
              <div>
                <strong>{app.library.settings.userName || 'Your profile'}</strong>
                <span>FetchIt 2.0</span>
              </div>
            </div>
            <button
              onClick={() => {
                app.setProfileOpen(false);
                app.setView('settings');
              }}
            >
              Profile & settings
            </button>
          </div>
        </>
      )}

      {app.clipboardUrl && (
        <div className="clip-banner">
          <div>
            <strong>Link copied</strong>
            <span>{app.clipboardUrl}</span>
          </div>
          <button className="btn solid" onClick={app.acceptClipboard}>
            Download
          </button>
          <button className="btn ghost-btn" onClick={app.dismissClipboard}>
            Dismiss
          </button>
        </div>
      )}

      <div className="toasts">
        {app.toasts.map((toast) => (
          <div key={toast.id} className="toast">
            <strong>{toast.title}</strong>
            {toast.body && <span>{toast.body}</span>}
          </div>
        ))}
      </div>

      {app.confirm && (
        <div className="modal-back" onMouseDown={app.closeConfirm}>
          <div className="modal confirm" onMouseDown={(event) => event.stopPropagation()}>
            <h2>{app.confirm.title}</h2>
            <p>{app.confirm.body}</p>
            <div className="modal-actions">
              <button className="btn ghost-btn" onClick={app.closeConfirm}>
                Cancel
              </button>
              <button
                className={`btn ${app.confirm.danger ? 'danger-btn' : 'solid'}`}
                onClick={() => {
                  app.confirm?.onConfirm();
                  app.closeConfirm();
                }}
              >
                {app.confirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {app.proOpen && (
        <div className="modal-back" onMouseDown={() => app.setProOpen(false)}>
          <div className="modal pro-modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="pro-hero">
              <Sparkles size={18} />
              <span>Pro</span>
            </div>
            <h2>Unlimited downloads</h2>
            <p>Higher speeds and the tools a download manager is supposed to have — already in this build.</p>
            <ul>
              <li>Up to 16 connections per file</li>
              <li>Queue, pause, and resume</li>
              <li>Clipboard capture for copied links</li>
              <li>A global speed limit when you need the network quiet</li>
            </ul>
            <button className="btn solid wide" onClick={() => app.setProOpen(false)}>
              Continue
            </button>
          </div>
        </div>
      )}
    </>
  );
}
