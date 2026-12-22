import { MoreVertical, Pause, Play } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatEta, formatSize, formatSpeed, formatWhen, progressPercent } from '../lib/format';
import type { Download } from '../types';
import { FileTypeIcon } from './FileTypeIcon';
import { StatusPill } from './StatusPill';

export function DownloadTable({
  items,
  variant,
}: {
  items: Download[];
  variant: 'active' | 'completed';
}) {
  const { openDetail, pauseToggle, openMenu } = useApp();

  if (!items.length) {
    return (
      <div className="empty">
        <strong>{variant === 'completed' ? 'No completed transfers' : 'Nothing in this list'}</strong>
        <p>Try another filter, or add a new download with the plus button.</p>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Size</th>
            {variant === 'active' ? (
              <>
                <th>Downloaded</th>
                <th>Speed</th>
                <th>ETA</th>
              </>
            ) : (
              <th>Date</th>
            )}
            <th>Status</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const percent = progressPercent(item.downloaded, item.size);
            const running = item.status === 'downloading' || item.status === 'starting';
            return (
              <tr key={item.id} onClick={() => openDetail(item.id)}>
                <td>
                  <button
                    className="name-cell"
                    title={item.name}
                    onClick={(event) => {
                      event.stopPropagation();
                      openDetail(item.id);
                    }}
                  >
                    <FileTypeIcon name={item.name} />
                    <span>{item.name}</span>
                  </button>
                </td>
                <td className="muted">{item.size ? formatSize(item.size) : '—'}</td>
                {variant === 'active' ? (
                  <>
                    <td>
                      <div className="meter">
                        <span>
                          {formatSize(item.downloaded)}
                          {item.size ? ` (${percent}%)` : ''}
                        </span>
                        <i className={item.size ? '' : 'indeterminate'}>
                          <b style={{ width: item.size ? `${percent}%` : '40%' }} />
                        </i>
                      </div>
                    </td>
                    <td>{formatSpeed(item)}</td>
                    <td>{formatEta(item)}</td>
                  </>
                ) : (
                  <td className="muted">{item.completedAt ? formatWhen(item.completedAt) : '—'}</td>
                )}
                <td>
                  <StatusPill status={item.status} />
                </td>
                <td>
                  <div className="row-actions">
                    {variant === 'active' && (
                      <button
                        className={`ghost ${running ? '' : 'play'}`}
                        aria-label={running ? 'Pause' : 'Resume'}
                        onClick={(event) => {
                          event.stopPropagation();
                          pauseToggle(item.id);
                        }}
                      >
                        {running ? <Pause size={16} /> : <Play size={15} fill="currentColor" />}
                      </button>
                    )}
                    <button
                      className="ghost"
                      aria-label="More"
                      onClick={(event) => {
                        event.stopPropagation();
                        const rect = event.currentTarget.getBoundingClientRect();
                        openMenu(item.id, rect.right - 206, rect.bottom + 6);
                      }}
                    >
                      <MoreVertical size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
