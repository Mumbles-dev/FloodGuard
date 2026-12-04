import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { STATUS, formatDateTime } from './StatusBadge.jsx';

export const HISTORY_HOURS = 6;

const axisStyle = { fontSize: 13, fill: '#475569' };
const formatTick = (t) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export default function WaterLevelChart({ readings, error, status, height = 260 }) {
  const end = Date.now();
  const start = end - HISTORY_HOURS * 3600000;
  const points = (readings ?? [])
    .map((r) => ({ time: new Date(r.recordedAt).getTime(), depth: r.depthCm }))
    .filter((p) => p.time >= start)
    .sort((a, b) => a.time - b.time);

  if (points.length === 0) {
    let message = `No readings in the last ${HISTORY_HOURS} hours.`;
    if (error) message = 'Could not load readings.';
    else if (!readings) message = 'Loading readings…';
    return <p className="chart-empty" style={{ height }}>{message}</p>;
  }

  const color = STATUS[status]?.color ?? '#1D4ED8';
  const fill = STATUS[status]?.bg ?? '#EFF6FF';
  const top = Math.max(60, Math.ceil(Math.max(...points.map((p) => p.depth)) / 20) * 20);
  const yTicks = [0, 1, 2, 3].map((i) => (top / 3) * i).map(Math.round);
  const xEnd = Math.max(end, points.at(-1).time);
  const xTicks = [0, 1, 2, 3].map((i) => start + ((xEnd - start) / 3) * i);

  return (
    <>
      {error && <p className="meta">Could not refresh. Readings may be out of date.</p>}
      <div role="img" aria-label={`Water depth over the last ${HISTORY_HOURS} hours. Latest reading ${points.at(-1).depth} cm.`}>
        <ResponsiveContainer width="100%" height={height}>
          <AreaChart data={points} margin={{ top: 12, right: 28, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#E2E8F0" vertical={false} />
            <XAxis dataKey="time" type="number" domain={[start, xEnd]} ticks={xTicks} tickFormatter={formatTick} tick={axisStyle} tickLine={false} />
            <YAxis width={36} domain={[0, top]} ticks={yTicks} tick={axisStyle} tickLine={false} axisLine={false} />
            <Tooltip labelFormatter={formatDateTime} formatter={(v) => [`${v} cm`, 'Depth']} />
            <Area dataKey="depth" stroke={color} strokeWidth={2.5} fill={fill} fillOpacity={1} dot={points.length === 1} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}