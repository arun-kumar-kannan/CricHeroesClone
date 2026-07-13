import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const sampleData = [
  { over: 1, runs: 8 }, { over: 2, runs: 15 }, { over: 3, runs: 22 },
  { over: 4, runs: 27 }, { over: 5, runs: 38 }, { over: 6, runs: 45 },
  { over: 7, runs: 51 }, { over: 8, runs: 63 }, { over: 9, runs: 71 },
  { over: 10, runs: 80 }, { over: 11, runs: 92 }, { over: 12, runs: 101 },
  { over: 13, runs: 121 },
];

export default function RunRateChart({ data = sampleData }) {
  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: -16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
          <XAxis dataKey="over" stroke="var(--ink-soft)" fontSize={12} label={{ value: 'Over', position: 'insideBottom', offset: -2, fontSize: 11 }} />
          <YAxis stroke="var(--ink-soft)" fontSize={12} />
          <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', fontFamily: 'var(--font-mono)' }} />
          <Line type="monotone" dataKey="runs" stroke="var(--accent-gold)" strokeWidth={2.5} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
