import { Clock3, FolderOpen, Gauge, Link2, Pause, Play, Timer, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useApp } from '../context/AppContext';
import { fileKind, formatDuration, formatEta, formatRate, formatSize, formatWhen, progressPercent, urlHost, urlPort } from '../lib/format';
import { FileTypeIcon } from './FileTypeIcon';
import { SpeedChart } from './SpeedChart';

type Tab = 'general' | 'files' | 'peers' | 'settings';

export function DownloadDetail() {
  const { selected, closeDetail, pauseToggle, openFile, showFile, updateDownload } = useApp();
  const [tab, setTab] = useState<Tab>('general');
  if (!selected) return null;

  const percent = progressPercent(selected.downloaded, selected.size);
  const running = selected.status === 'downloading' || selected.status === 'starting';
  const activeConnections = selected.segments.filter((segment) => segment.status === 'active').length;

  return (
    <section className="detail">
      <div className="detail-top">
        <FileTypeIcon name={selected.name} size={52} />
        <div className="detail-id">
          <h2>{selected.name}</h2>
          <p>
            {selected.size ? formatSize(selected.size) : 'Size pending'} · {fileKind(selected.name)}
          </p>
        </div>
        <div className="detail-actions">
          {selected.status !== 'completed' && (
            <button className="circle-btn" aria-label={running ? 'Pause' : 'Resume'} onClick={() => pauseToggle(selected.id)}>
              {running ? <Pause size={16} /> : <Play size={16} fill="currentColor" />}
            </button>
          )}
          <button className="circle-btn" aria-label="Close details" onClick={closeDetail}>
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="detail-progress">
        <div className="detail-progress-copy">
          <strong>
            {formatSize(selected.downloaded)}
            {selected.size ? ` of ${formatSize(selected.size)} (${percent}%)` : ''}
          </strong>
          <span>
            {selected.status === 'completed' ? 'Finished' : selected.speed > 0 ? `${formatRate(selected.speed)}/s` : '—'}
            {selected.status === 'downloading' && <em>ETA {formatEta(selected)}</em>}
          </span>
        </div>
        <i className={selected.size ? 'bar' : 'bar indeterminate'}>
          <b style={{ width: selected.size ? `${percent}%` : '42%' }} />
        </i>
      </div>

      {selected.error && <p className="error-line">{selected.error}</p>}

      <div className="tabs">
        {(['general', 'files', 'peers', 'settings'] as Tab[]).map((item) => (
          <button key={item} className={tab === item ? 'active' : ''} onClick={() => setTab(item)}>
            {item[0].toUpperCase() + item.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'general' && (
        <div className="detail-grid">
          <div className="stat-list">
            <Stat icon={<Gauge size={16} />} label="Download Speed" value={selected.speed > 0 ? `${formatRate(selected.speed)}/s` : '—'} />
            <Stat
              icon={<FolderOpen size={16} />}
              label="Downloaded"
              value={selected.size ? `${formatSize(selected.downloaded)} / ${formatSize(selected.size)}` : formatSize(selected.downloaded)}
            />
            <Stat icon={<Clock3 size={16} />} label="Elapsed Time" value={formatDuration(selected.elapsed)} />
            <Stat icon={<Timer size={16} />} label="Remaining Time" value={formatEta(selected)} />
            <Stat icon={<Link2 size={16} />} label="Source" value={selected.url} />
          </div>
          <div>
            <SpeedChart samples={selected.speedHistory} />
            <div className="mini-stats">
              <div>
                <span>Connection</span>
                <strong>{activeConnections || (running ? selected.connections : 0)}</strong>
              </div>
              <div>
                <span>Segments</span>
                <strong>{selected.connections}</strong>
              </div>
              <div>
                <span>Port</span>
                <strong>{urlPort(selected.url)}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'files' && (
        <div className="segment-list">
          {selected.segments.length === 0 && <p className="empty-mini">Segments appear once the transfer starts.</p>}
          {selected.segments.map((segment) => {
            const length = Math.max(1, segment.end - segment.start + 1);
            const width = Math.min(100, Math.round((segment.downloaded / length) * 100));
            return (
              <div key={segment.index} className="segment">
                <div>
                  <strong>Segment {segment.index + 1}</strong>
                  <span>
                    {formatSize(segment.start)} – {formatSize(segment.end + 1)}
                  </span>
                </div>
                <i>
                  <b style={{ width: `${width}%` }} />
                </i>
                <em>{width}%</em>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'peers' && (
        <div className="segment-list">
          {selected.segments.length === 0 && <p className="empty-mini">Connections appear once the transfer starts.</p>}
          {selected.segments.map((segment) => (
            <div key={segment.index} className="peer">
              <span className={`dot ${segment.status}`} />
              <div>
                <strong>
                  {urlHost(selected.url)}:{urlPort(selected.url)}
                </strong>
                <span>Segment {segment.index + 1}</span>
              </div>
              <em>{segment.speed > 0 ? `${formatRate(segment.speed)}/s` : segment.status}</em>
              <b>{formatSize(segment.downloaded)}</b>
            </div>
          ))}
        </div>
      )}

      {tab === 'settings' && (
        <div className="file-settings">
          <label>
            Connections
            <input
              type="number"
              min={1}
              max={16}
              value={selected.connections}
              disabled={selected.status === 'downloading' || selected.status === 'starting' || selected.status === 'completed'}
              onChange={(event) => {
                const connections = Math.max(1, Math.min(16, Number(event.target.value) || 1));
                updateDownload(selected.id, { connections });
              }}
            />
          </label>
          <Info label="Save to" value={selected.path || selected.directory || 'Choose a folder when adding'} />
          <Info label="Added" value={formatWhen(selected.createdAt)} />
          <Info label="Host" value={urlHost(selected.url)} />
          {selected.path && (
            <div className="file-actions">
              <button onClick={() => showFile(selected)}>Show in folder</button>
              <button onClick={() => openFile(selected)} disabled={selected.status !== 'completed'}>
                Open file
              </button>
            </div>
          )}
          <p className="hint quiet">Global speed limit and the download folder live in Settings.</p>
        </div>
      )}
    </section>
  );
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="stat-row">
      <span className="stat-glyph">{icon}</span>
      <div>
        <small>{label}</small>
        <strong title={value}>{value}</strong>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="info-row">
      <span>{label}</span>
      <strong title={value}>{value}</strong>
    </div>
  );
}
