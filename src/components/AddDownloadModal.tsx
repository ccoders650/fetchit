import { FolderOpen, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { guessName, isUrl } from '../lib/format';

export function AddDownloadModal() {
  const { addOpen, addSeed, closeAdd, library, addDownloads, pickFolder } = useApp();
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [directory, setDirectory] = useState(library.settings.directory);
  const [connections, setConnections] = useState(library.settings.connections);
  const [queue, setQueue] = useState(false);

  useEffect(() => {
    if (!addOpen) return;
    setText(addSeed);
    setName('');
    setDirectory(library.settings.directory);
    setConnections(library.settings.connections);
    setQueue(false);
  }, [addOpen, addSeed, library.settings.directory, library.settings.connections]);

  if (!addOpen) return null;
  const urls = text
    .split(/\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
  const valid = urls.filter(isUrl);
  const single = valid.length === 1 ? guessName(valid[0]) : '';

  return (
    <div className="modal-back" onMouseDown={closeAdd}>
      <form
        className="modal"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          addDownloads({
            urls: valid,
            name: name.trim() || undefined,
            directory: directory || library.settings.directory,
            connections,
            queue,
          });
        }}
      >
        <div className="modal-head">
          <div>
            <h2>New download</h2>
            <p>Paste one or more links. FetchIt splits each file across multiple connections.</p>
          </div>
          <button type="button" className="circle-btn" onClick={closeAdd} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <label>
          URL
          <textarea
            autoFocus
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="https://example.com/file.zip"
            rows={valid.length > 1 ? 4 : 2}
          />
        </label>
        {valid.length <= 1 && (
          <label>
            File name
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder={single || 'Detect from the link'} />
          </label>
        )}
        {valid.length > 1 && <p className="hint">{valid.length} links ready. Names will be detected from each URL.</p>}
        <label>
          Save to
          <div className="folder-field">
            <input value={directory} onChange={(event) => setDirectory(event.target.value)} />
            <button
              type="button"
              onClick={() => {
                void pickFolder().then((folder) => {
                  if (folder) setDirectory(folder);
                });
              }}
            >
              <FolderOpen size={16} /> Browse
            </button>
          </div>
        </label>
        <label className="slider-label">
          <span>
            Connections <strong>{connections}</strong>
          </span>
          <input
            type="range"
            min={1}
            max={16}
            value={connections}
            onChange={(event) => setConnections(Number(event.target.value))}
          />
        </label>
        <label className="check">
          <input type="checkbox" checked={queue} onChange={(event) => setQueue(event.target.checked)} />
          Add to queue instead of starting now
        </label>
        <div className="modal-actions">
          <button type="button" className="btn ghost-btn" onClick={closeAdd}>
            Cancel
          </button>
          <button type="submit" className="btn solid" disabled={!valid.length}>
            {queue ? 'Add to queue' : 'Start download'}
          </button>
        </div>
      </form>
    </div>
  );
}
