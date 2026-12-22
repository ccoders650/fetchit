const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  Accept: '*/*',
  'Accept-Encoding': 'identity',
};

const httpsAgent = new https.Agent({ keepAlive: true, maxSockets: 64 });
const httpAgent = new http.Agent({ keepAlive: true, maxSockets: 64 });

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function decodeSafe(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function safeName(name) {
  let base = String(name || 'download').split(/[/\\]/).pop() || 'download';
  base = base.replace(/[<>:"|?*\u0000-\u001F]/g, '_').replace(/\.+$/g, '').trim();
  if (!base || base === '.') base = 'download';
  if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(base)) base = `_${base}`;
  return base.slice(0, 180);
}

function nameFromDisposition(header) {
  if (!header) return '';
  const star = /filename\*=(?:UTF-8'')?([^;]+)/i.exec(header);
  if (star) return safeName(decodeSafe(star[1].trim().replace(/^"|"$/g, '')));
  const plain = /filename="?([^";]+)"?/i.exec(header);
  if (plain) return safeName(plain[1]);
  return '';
}

function nameFromUrl(url) {
  try {
    const base = path.posix.basename(new URL(url).pathname);
    if (!base || base === '/') return '';
    return safeName(decodeSafe(base));
  } catch {
    return '';
  }
}

function uniquePath(dir, filename) {
  const ext = path.extname(filename);
  const stem = path.basename(filename, ext);
  let candidate = path.join(dir, filename);
  let index = 1;
  while (fs.existsSync(candidate)) {
    candidate = path.join(dir, `${stem} (${index})${ext}`);
    index += 1;
  }
  return candidate;
}

function splitRanges(size, connections) {
  const n = size < 1024 * 1024 ? 1 : Math.max(1, Math.min(connections || 1, 16));
  const base = Math.floor(size / n);
  const segments = [];
  for (let i = 0; i < n; i += 1) {
    const start = i * base;
    const end = i === n - 1 ? size - 1 : (i + 1) * base - 1;
    segments.push({
      index: i,
      start,
      end,
      downloaded: 0,
      speed: 0,
      status: 'idle',
    });
  }
  return segments;
}

function rawRequest(urlString, method, headers) {
  const url = new URL(urlString);
  const lib = url.protocol === 'https:' ? https : http;
  return lib.request({
    protocol: url.protocol,
    hostname: url.hostname,
    port: url.port || (url.protocol === 'https:' ? 443 : 80),
    path: `${url.pathname}${url.search}`,
    method,
    headers,
    timeout: 30000,
    agent: url.protocol === 'https:' ? httpsAgent : httpAgent,
  });
}

function requestMeta(urlString, method, headers, dropBody = false, redirects = 8) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const fail = (error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };
    const ok = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    let req;
    try {
      req = rawRequest(urlString, method, headers);
    } catch (error) {
      fail(error);
      return;
    }
    req.on('error', fail);
    req.on('timeout', () => req.destroy(new Error('Connection timed out')));
    req.on('response', (res) => {
      const code = res.statusCode || 0;
      if ([301, 302, 303, 307, 308].includes(code) && res.headers.location) {
        res.destroy();
        if (redirects <= 0) {
          fail(new Error('Too many redirects'));
          return;
        }
        const next = new URL(res.headers.location, urlString).toString();
        const nextMethod = code === 303 ? 'GET' : method;
        ok(requestMeta(next, nextMethod, headers, dropBody, redirects - 1));
        return;
      }
      const payload = { status: code, headers: res.headers, url: urlString };
      ok(payload);
      if (dropBody) res.destroy();
    });
    req.end();
  });
}

async function probe(url) {
  const got = await requestMeta(url, 'GET', { ...HEADERS, Range: 'bytes=0-0' }, true);
  if (got.status >= 400) throw new Error(`Server returned HTTP ${got.status}`);
  const fileName = nameFromDisposition(got.headers['content-disposition']) || nameFromUrl(got.url) || 'download';
  const match = /\/(\d+)\s*$/.exec(String(got.headers['content-range'] || ''));
  if (got.status === 206 && match) {
    return { url: got.url, size: parseInt(match[1], 10), range: true, fileName };
  }
  return {
    url: got.url,
    size: parseInt(got.headers['content-length'] || '0', 10) || 0,
    range: false,
    fileName,
  };
}

class Throttle {
  constructor(getLimit) {
    this.getLimit = getLimit;
    this.tokens = 0;
    this.updated = Date.now();
    this.chain = Promise.resolve();
  }

  take(bytes) {
    const run = async () => {
      for (;;) {
        const limit = this.getLimit();
        if (!limit || limit <= 0) return;
        const now = Date.now();
        const dt = (now - this.updated) / 1000;
        this.updated = now;
        this.tokens = Math.min(limit * 2, this.tokens + dt * limit);
        if (this.tokens >= bytes) {
          this.tokens -= bytes;
          return;
        }
        const waitMs = Math.min(250, ((bytes - this.tokens) / limit) * 1000);
        await sleep(Math.max(20, waitMs));
      }
    };
    const next = this.chain.then(run, run);
    this.chain = next.then(
      () => {},
      () => {},
    );
    return next;
  }
}

class Transfer {
  constructor(manager, item) {
    this.manager = manager;
    this.id = item.id;
    this.url = item.url;
    this.finalUrl = item.url;
    this.directory = item.directory;
    this.requestedName = item.name;
    this.connections = Math.max(1, Math.min(item.connections || 8, 16));
    this.path = item.path || null;
    this.name = item.name || 'download';
    this.size = item.size || 0;
    this.supportsRange = Array.isArray(item.segments) && item.segments.length > 1;
    this.segments = Array.isArray(item.segments) ? item.segments.map((segment) => ({ ...segment })) : [];
    this.paused = false;
    this.stopping = false;
    this.failed = false;
    this.failMessage = '';
    this.fd = null;
    this.reqs = new Set();
    this.writeChain = Promise.resolve();
    this.markAt = Date.now();
    this.markBytes = 0;
    this.segMark = {};
    this.speed = 0;
    this.timer = null;
  }

  totalDownloaded() {
    return this.segments.reduce((sum, segment) => sum + segment.downloaded, 0);
  }

  snapshot() {
    return this.segments.map((segment) => ({ ...segment }));
  }

  emit(extra) {
    const downloaded = this.totalDownloaded();
    this.manager.emit({
      id: this.id,
      name: this.name,
      size: this.size,
      path: this.path,
      downloaded,
      speed: this.speed,
      segments: this.snapshot(),
      sample: this.speed / (1024 * 1024),
      ...extra,
    });
  }

  async prepare() {
    if (!/^https?:\/\//i.test(this.url)) {
      throw new Error('Only HTTP and HTTPS links can be downloaded.');
    }
    const resume = Boolean(this.path && this.size && this.segments.length);
    if (!resume) {
      const info = await probe(this.url);
      this.finalUrl = info.url;
      this.size = info.size;
      this.supportsRange = Boolean(info.range && info.size);
      this.name = safeName(this.requestedName || info.fileName || 'download');
      if (this.size && info.range) this.segments = splitRanges(this.size, this.connections);
      else {
        this.segments = [
          {
            index: 0,
            start: 0,
            end: Math.max(0, this.size - 1),
            downloaded: 0,
            speed: 0,
            status: 'idle',
          },
        ];
      }
      await fs.promises.mkdir(this.directory, { recursive: true });
      this.path = uniquePath(this.directory, this.name);
      const created = await fs.promises.open(this.path, 'w');
      if (this.size) await created.truncate(this.size);
      await created.close();
    } else {
      this.segments = this.segments.map((segment) => ({ ...segment }));
    }

    this.fd = await fs.promises.open(this.path, 'r+');
    if (this.size) {
      const stat = await fs.promises.stat(this.path);
      if (stat.size < this.size) await fs.promises.truncate(this.path, this.size);
    }
    this.markBytes = this.totalDownloaded();
    this.segments.forEach((segment) => {
      this.segMark[segment.index] = segment.downloaded;
    });
  }

  enqueue(chunk, segment) {
    const run = async () => {
      if (this.paused || this.stopping) return;
      const length = this.size ? segment.end - segment.start + 1 : Infinity;
      const remain = length - segment.downloaded;
      const piece = Number.isFinite(remain) && chunk.length > remain ? chunk.subarray(0, remain) : chunk;
      if (!piece.length) return;
      await this.manager.throttle.take(piece.length);
      if (this.paused || this.stopping || !this.fd) return;
      const position = segment.start + segment.downloaded;
      await this.fd.write(piece, 0, piece.length, position);
      segment.downloaded += piece.length;
      const done = Number.isFinite(length) && segment.downloaded >= length;
      segment.status = done ? 'done' : 'active';
    };
    const next = this.writeChain.then(run, run);
    this.writeChain = next.then(
      () => {},
      () => {},
    );
    return next;
  }

  pullRange(segment) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const finish = (error) => {
        if (settled) return;
        settled = true;
        if (error && !this.paused) reject(error);
        else resolve();
      };

      const start = segment.start + segment.downloaded;
      const knownLength = this.size ? segment.end - segment.start + 1 : Infinity;
      if (segment.downloaded >= knownLength) {
        finish();
        return;
      }

      const headers = { ...HEADERS };
      if (this.supportsRange && this.size) headers.Range = `bytes=${start}-${segment.end}`;

      const open = (target, redirectsLeft) => {
        let req;
        try {
          req = rawRequest(target, 'GET', headers);
        } catch (error) {
          finish(error);
          return;
        }
        this.reqs.add(req);
        req.on('timeout', () => req.destroy(new Error('Connection timed out')));
        req.on('error', (error) => {
          this.reqs.delete(req);
          finish(this.paused ? null : error);
        });
        req.on('response', (res) => {
          const code = res.statusCode || 0;
          if ([301, 302, 303, 307, 308].includes(code) && res.headers.location) {
            res.resume();
            this.reqs.delete(req);
            if (redirectsLeft <= 0) {
              finish(new Error('Too many redirects'));
              return;
            }
            open(new URL(res.headers.location, target).toString(), redirectsLeft - 1);
            return;
          }
          if (code >= 400) {
            res.resume();
            finish(new Error(`Server returned HTTP ${code}`));
            return;
          }
          if (headers.Range && code === 200 && (start > 0 || this.segments.length > 1)) {
            res.resume();
            finish(new Error('This server does not support multi-part download.'));
            return;
          }
          res.on('data', (chunk) => {
            res.pause();
            this.enqueue(chunk, segment)
              .then(() => {
                const length = this.size ? segment.end - segment.start + 1 : Infinity;
                if (segment.downloaded >= length) {
                  req.destroy();
                  return;
                }
                if (!settled) res.resume();
              })
              .catch((error) => {
                req.destroy();
                finish(error);
              });
          });
          res.on('end', () => {
            this.reqs.delete(req);
            this.writeChain.then(
              () => finish(),
              (error) => finish(error),
            );
          });
          res.on('error', (error) => finish(this.paused ? null : error));
        });
        req.end();
      };

      open(this.finalUrl || this.url, 8);
    });
  }

  async runSegment(segment) {
    const length = this.size ? segment.end - segment.start + 1 : Infinity;
    let tries = 0;
    while (!this.paused && !this.stopping && segment.downloaded < length) {
      const before = segment.downloaded;
      try {
        await this.pullRange(segment);
        if (this.paused || this.stopping) return;
        if (!this.size) return;
        if (segment.downloaded >= length) {
          segment.status = 'done';
          segment.speed = 0;
          return;
        }
        if (segment.downloaded === before) {
          tries += 1;
          if (tries >= 3) throw new Error('The transfer stalled before it finished.');
        } else {
          tries = 0;
        }
      } catch (error) {
        if (this.paused || this.stopping) return;
        tries += 1;
        if (tries >= 3) {
          segment.status = 'error';
          this.failed = true;
          this.failMessage = error.message || 'Download failed';
          this.stopping = true;
          this.abortRequests();
          return;
        }
        await sleep(400 * tries);
      }
    }
  }

  abortRequests() {
    for (const req of this.reqs) {
      try {
        req.destroy();
      } catch {
        /* already closed */
      }
    }
  }

  sample() {
    const now = Date.now();
    const dt = (now - this.markAt) / 1000;
    const total = this.totalDownloaded();
    if (dt > 0.05) this.speed = Math.max(0, (total - this.markBytes) / dt);
    this.segments.forEach((segment) => {
      const prev = this.segMark[segment.index] || 0;
      segment.speed = dt > 0.05 ? Math.max(0, (segment.downloaded - prev) / dt) : 0;
      this.segMark[segment.index] = segment.downloaded;
      if (this.size) {
        const length = segment.end - segment.start + 1;
        if (segment.downloaded >= length) {
          segment.status = 'done';
          segment.speed = 0;
        } else if (segment.downloaded > 0) segment.status = 'active';
      }
    });
    this.markAt = now;
    this.markBytes = total;
    this.emit({ status: 'downloading' });
  }

  async run() {
    try {
      this.timer = setInterval(() => this.sample(), 400);
      await Promise.all(this.segments.map((segment) => this.runSegment(segment)));
      await this.writeChain;
      if (this.paused) {
        this.speed = 0;
        this.emit({ status: 'paused', speed: 0, sample: 0 });
        return;
      }
      if (this.failed) {
        this.speed = 0;
        this.emit({ status: 'error', speed: 0, error: this.failMessage || 'Download failed' });
        return;
      }
      if (!this.size) this.size = this.totalDownloaded();
      this.speed = 0;
      this.segments.forEach((segment) => {
        segment.status = 'done';
        segment.speed = 0;
      });
      this.emit({ status: 'completed', speed: 0, downloaded: this.size, size: this.size });
    } catch (error) {
      if (!this.paused) {
        this.emit({ status: 'error', speed: 0, error: error.message || 'Download failed' });
      }
    } finally {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
      if (this.fd) {
        await this.fd.close().catch(() => {});
        this.fd = null;
      }
    }
  }

  async pause() {
    this.paused = true;
    this.abortRequests();
    await this.writeChain.catch(() => {});
    await sleep(30);
  }
}

class DownloadManager {
  constructor(getWindow, getSpeedLimit) {
    this.getWindow = getWindow;
    this.throttle = new Throttle(getSpeedLimit);
    this.jobs = new Map();
  }

  emit(payload) {
    const win = this.getWindow();
    if (!win || win.isDestroyed()) return;
    win.webContents.send('download:event', payload);
  }

  async start(item) {
    if (this.jobs.has(item.id)) return { ok: true, already: true };
    const job = new Transfer(this, item);
    this.jobs.set(item.id, job);
    try {
      await job.prepare();
      job.run().finally(() => {
        if (this.jobs.get(item.id) === job) this.jobs.delete(item.id);
      });
      return {
        ok: true,
        name: job.name,
        size: job.size,
        path: job.path,
        downloaded: job.totalDownloaded(),
        segments: job.snapshot(),
      };
    } catch (error) {
      this.jobs.delete(item.id);
      return { ok: false, error: error.message || 'Could not start the download.' };
    }
  }

  async pause(id) {
    const job = this.jobs.get(id);
    if (!job) return { ok: true };
    await job.pause();
    return { ok: true, downloaded: job.totalDownloaded(), segments: job.snapshot(), path: job.path, size: job.size };
  }

  async remove(id, filePath, deleteFile) {
    const job = this.jobs.get(id);
    if (job) {
      await job.pause();
      this.jobs.delete(id);
    }
    if (deleteFile && filePath) {
      await fs.promises.unlink(filePath).catch(() => {});
    }
    return { ok: true };
  }

  async stopAll() {
    await Promise.all([...this.jobs.values()].map((job) => job.pause()));
  }
}

module.exports = { DownloadManager };
