import { FolderOpen } from 'lucide-react';
import { useApp } from '../context/AppContext';

const MiB = 1024 * 1024;

export function SettingsPage() {
  const { library, updateSettings, pickFolder, desktop } = useApp();
  const { settings } = library;
  const limitMb = settings.speedLimit ? String(Math.round((settings.speedLimit / MiB) * 10) / 10) : '';

  return (
    <div className="page settings-page">
      <h1>Settings</h1>
      <p className="lede">Where files land, how hard FetchIt pulls, and who the greeting is for.</p>

      <section className="panel settings-card">
        <h2>Profile</h2>
        <div className="form-grid">
          <label>
            Display name
            <input value={settings.userName} onChange={(event) => updateSettings({ userName: event.target.value })} />
          </label>
          <label>
            Initials
            <input
              value={settings.initials}
              maxLength={3}
              onChange={(event) => updateSettings({ initials: event.target.value.toUpperCase().slice(0, 3) })}
            />
          </label>
        </div>
      </section>

      <section className="panel settings-card">
        <h2>Downloads</h2>
        <label>
          Default folder
          <div className="folder-field">
            <input value={settings.directory} onChange={(event) => updateSettings({ directory: event.target.value })} />
            <button
              type="button"
              onClick={() => {
                void pickFolder().then((folder) => {
                  if (folder) updateSettings({ directory: folder });
                });
              }}
            >
              <FolderOpen size={16} /> Browse
            </button>
          </div>
        </label>
        <div className="form-grid">
          <Stepper
            label="Max active downloads"
            value={settings.maxConcurrent}
            min={1}
            max={8}
            onChange={(maxConcurrent) => updateSettings({ maxConcurrent })}
          />
          <Stepper
            label="Default connections"
            value={settings.connections}
            min={1}
            max={16}
            onChange={(connections) => updateSettings({ connections })}
          />
        </div>
        <label>
          Speed limit (MB/s)
          <input
            type="number"
            min={0}
            step={0.5}
            placeholder="Unlimited"
            value={limitMb}
            onChange={(event) => {
              const value = event.target.value;
              const amount = Number(value);
              updateSettings({ speedLimit: !value || !amount ? 0 : Math.round(amount * MiB) });
            }}
          />
        </label>
        <p className="hint">Leave the limit empty for full speed. The cap is shared by every active transfer.</p>
      </section>

      <section className="panel settings-card">
        <h2>Behavior</h2>
        <Toggle
          label="Watch the clipboard"
          body="When you copy an http link, FetchIt offers to download it."
          checked={settings.clipboardWatch}
          onChange={(clipboardWatch) => updateSettings({ clipboardWatch })}
        />
        <Toggle
          label="Notify when a download finishes"
          body="A note lands in the bell and a toast confirms the file."
          checked={settings.notifyComplete}
          onChange={(notifyComplete) => updateSettings({ notifyComplete })}
        />
        <Toggle
          label="Start queued downloads automatically"
          body="The next file begins as soon as a connection slot opens."
          checked={settings.autoStart}
          onChange={(autoStart) => updateSettings({ autoStart })}
        />
      </section>

      <section className="panel settings-card">
        <h2>Library</h2>
        <p className="hint">
          {desktop ? 'FetchIt is running as a desktop app and can save real files.' : 'This window is a preview. Open the desktop app to write files to disk.'}
        </p>
      </section>
    </div>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <label>
      {label}
      <div className="stepper">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} aria-label={`Decrease ${label}`}>
          −
        </button>
        <strong>{value}</strong>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} aria-label={`Increase ${label}`}>
          +
        </button>
      </div>
    </label>
  );
}

function Toggle({
  label,
  body,
  checked,
  onChange,
}: {
  label: string;
  body: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="toggle">
      <div>
        <strong>{label}</strong>
        <span>{body}</span>
      </div>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}
