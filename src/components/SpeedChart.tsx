import { useId } from 'react';

export function SpeedChart({ samples }: { samples: number[] }) {
  const gradientId = useId().replace(/:/g, '');
  const width = 360;
  const height = 132;
  const padLeft = 28;
  const padRight = 8;
  const padTop = 12;
  const padBottom = 8;
  const points = samples.length > 1 ? samples : [0, 0];
  const peak = Math.max(20, ...points, 1);
  const axisMax = peak <= 20 ? 20 : Math.ceil(peak / 10) * 10;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const coords = points.map((value, index) => {
    const x = padLeft + (index / Math.max(points.length - 1, 1)) * innerW;
    const y = padTop + innerH - (Math.max(0, value) / axisMax) * innerH;
    return { x, y };
  });

  let line = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let index = 0; index < coords.length - 1; index += 1) {
    const p0 = coords[Math.max(0, index - 1)];
    const p1 = coords[index];
    const p2 = coords[index + 1];
    const p3 = coords[Math.min(coords.length - 1, index + 2)];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    line += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  const area = `${line} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`;
  const mid = axisMax / 2;

  return (
    <div className="chart-card">
      <div className="chart-head">
        <span>Speed (MB/s)</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="chart" role="img" aria-label="Download speed">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2FBF5E" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#2FBF5E" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <line x1={padLeft} x2={width - padRight} y1={padTop} y2={padTop} className="grid" />
        <line x1={padLeft} x2={width - padRight} y1={padTop + innerH / 2} y2={padTop + innerH / 2} className="grid" />
        <line x1={padLeft} x2={width - padRight} y1={padTop + innerH} y2={padTop + innerH} className="grid" />
        <text x="0" y={padTop + 4} className="axis">{axisMax}</text>
        <text x="0" y={padTop + innerH / 2 + 4} className="axis">{Number.isInteger(mid) ? mid : mid.toFixed(0)}</text>
        <text x="0" y={padTop + innerH + 4} className="axis">0</text>
        <path d={area} fill={`url(#${gradientId})`} />
        <path d={line} className="chart-line" />
      </svg>
    </div>
  );
}
