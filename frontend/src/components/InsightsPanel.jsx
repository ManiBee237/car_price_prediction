import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, ReferenceLine
} from 'recharts';

function RangeBar({ title, min, max, value, unit = '', decimals = 0 }) {
  const span = Math.max(0, (max ?? 0) - (min ?? 0));
  const data = [{ name: title, span }];
  const clamp = (v) => Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : min;
  const pos = clamp(value);

  return (
    <div className="card" style={{ padding: 14 }}>
      <div className="label" style={{ marginBottom: 6 }}>{title}</div>
      <div style={{ height: 120 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
            <XAxis dataKey="name" tick={false} axisLine={false} />
            <YAxis hide />
            <Tooltip formatter={(v) => [`${(v + min).toFixed(decimals)}${unit}`, '']} />
            <Bar dataKey="span" stackId="a" fill="#3ac8ff66" />
            <ReferenceLine
              label={{ value: `${min}${unit}`, position: 'insideLeft', fill: '#9aa4bf', offset: 10 }}
              y={0} stroke="transparent"
            />
            <ReferenceLine
              label={{ value: `${max}${unit}`, position: 'insideRight', fill: '#9aa4bf', offset: 10 }}
              y={0} stroke="transparent"
            />
            <ReferenceLine
              label={{ value: `${pos}${unit}`, position: 'insideTop', fill: '#e6e9f2', offset: 6 }}
              y={0} stroke="#6a5cff" ifOverflow="extendDomain"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="muted" style={{ marginTop: 6 }}>
        Selected: <b style={{ color: '#fff' }}>{Number(pos).toLocaleString()} {unit}</b>
        &nbsp; | &nbsp;
        Range: {min.toLocaleString()}–{max.toLocaleString()} {unit}
      </div>
    </div>
  );
}

export default function InsightsPanel({ meta, form }) {
  if (!meta) return null;

  const [yMin, yMax] = meta?.ranges?.year || [2000, 2025];
  const [eMin, eMax] = meta?.ranges?.engine_size || [0.8, 6];
  const [mMin, mMax] = meta?.ranges?.mileage || [0, 300000];

  return (
    <aside className="grid" style={{ gap: 14 }}>
      <div className="card">
        <div className="label">Quick tips</div>
        <ul className="muted" style={{ marginTop: 6, paddingLeft: 18, lineHeight: 1.5 }}>
          <li>Pick a brand first to unlock its models.</li>
          <li>Stay within the dataset ranges for best accuracy.</li>
          <li>Transmission &amp; fuel type can shift price bands.</li>
        </ul>
      </div>
      <RangeBar title="Year" min={yMin} max={yMax} value={form.year} />
      <RangeBar title="Engine" min={eMin} max={eMax} value={form.engine_size} unit="L" decimals={1} />
      <RangeBar title="Mileage" min={mMin} max={mMax} value={form.mileage} unit="km" />
    </aside>
  );
}
