import { formatTime } from '../utils/water.js';

const WIDTH = 620;
const HEIGHT = 140;
const PAD = { left: 32, right: 14, top: 12, bottom: 8 };

// Pure SVG line chart. `readings` = [{ timestamp, depthCm }]; `thresholdCm` comes from the sensor.
export default function DepthChart({ readings, thresholdCm }) {
  const innerW = WIDTH - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;

  const maxDepth = Math.max(thresholdCm || 0, ...readings.map((r) => r.depthCm));
  const yMax = Math.max(10, Math.ceil(maxDepth / 10) * 10);

  const times = readings.map((r) => new Date(r.timestamp).getTime());
  const tMin = Math.min(...times);
  const tMax = Math.max(...times);

  const x = (t) => PAD.left + (tMax === tMin ? innerW : ((t - tMin) / (tMax - tMin)) * innerW);
  const y = (v) => PAD.top + innerH - (v / yMax) * innerH;

  const points = readings.map((r, i) => [x(times[i]), y(r.depthCm)]);
  const linePath = points.map(([px, py], i) => `${i ? 'L' : 'M'}${px},${py}`).join(' ');
  const last = points[points.length - 1];
  const areaPath = `${linePath} L${last[0]},${y(0)} L${points[0][0]},${y(0)} Z`;

  const ticks = [0, 1, 2, 3].map((i) => new Date(tMin + ((tMax - tMin) * i) / 3).toISOString());

  return (
    <div>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="chart" role="img" aria-label="Water depth over time">
        {[0, yMax].map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(v)} y2={y(v)} className="chart-grid" />
            <text x={PAD.left - 6} y={y(v) + 3} textAnchor="end" className="chart-axis">{v}</text>
          </g>
        ))}

        {thresholdCm > 0 && (
          <g>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(thresholdCm)} y2={y(thresholdCm)} className="chart-threshold" />
            <text x={PAD.left - 6} y={y(thresholdCm) + 3} textAnchor="end" className="chart-axis">
              {thresholdCm}
            </text>
            <text x={PAD.left + 6} y={y(thresholdCm) - 5} className="chart-threshold-label">
              Flood threshold · {thresholdCm} cm
            </text>
          </g>
        )}

        <path d={areaPath} className="chart-area" />
        <path d={linePath} className="chart-line" />
        <circle cx={last[0]} cy={last[1]} r="4" className="chart-dot" />
      </svg>

      <div className="chart-ticks">
        {ticks.map((iso) => (
          <span key={iso}>{formatTime(iso)}</span>
        ))}
      </div>
    </div>
  );
}