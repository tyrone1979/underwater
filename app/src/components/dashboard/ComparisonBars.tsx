import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { BarChart3 } from 'lucide-react';
import type { SensorStats } from '@/hooks/useDashboardData';

interface ComparisonBarsProps {
  data: SensorStats[];
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; dataKey: string; color: string }>; label?: string }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div
      className="rounded-lg p-3"
      style={{
        background: 'rgba(2, 11, 20, 0.95)',
        border: '1px solid rgba(184, 230, 245, 0.15)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <div className="text-xs font-bold mb-2" style={{ color: '#fff' }}>
        {label}
      </div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
            <span style={{ color: 'rgba(184, 230, 245, 0.7)' }}>{entry.dataKey}</span>
          </div>
          <span className="font-mono" style={{ color: '#fff' }}>
            {typeof entry.value === 'number' ? entry.value.toFixed(1) : entry.value}°
          </span>
        </div>
      ))}
    </div>
  );
}

export default function ComparisonBars({ data }: ComparisonBarsProps) {
  const chartData = data.map((s) => ({
    sensor: s.sensor,
    'Heading Range': s.headingRange,
    'Pitch Range': s.pitchRange,
    'Roll Range': s.rollRange,
    color: s.color,
  }));

  return (
    <div
      className="rounded-lg p-4"
      style={{
        background: 'rgba(3, 15, 26, 0.8)',
        border: '1px solid rgba(184, 230, 245, 0.08)',
      }}
    >
      <div className="flex items-center gap-2 mb-4">
        <BarChart3 size={16} style={{ color: '#00cc66' }} />
        <h3 className="text-sm font-bold tracking-wider uppercase" style={{ color: '#b8e6f5' }}>
          Attitude Range Comparison
        </h3>
      </div>

      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(184, 230, 245, 0.05)" />
          <XAxis
            dataKey="sensor"
            tick={{ fill: 'rgba(184, 230, 245, 0.5)', fontSize: 9, fontFamily: 'JetBrains Mono' }}
            tickLine={false}
            axisLine={{ stroke: 'rgba(184, 230, 245, 0.1)' }}
          />
          <YAxis
            tick={{ fill: 'rgba(184, 230, 245, 0.4)', fontSize: 10, fontFamily: 'JetBrains Mono' }}
            tickLine={false}
            axisLine={{ stroke: 'rgba(184, 230, 245, 0.1)' }}
            label={{ value: 'Range (°)', angle: -90, position: 'insideLeft', style: { fill: 'rgba(184, 230, 245, 0.4)', fontSize: 10 } }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ fontSize: 10 }}
            iconSize={8}
          />
          <Bar dataKey="Heading Range" fill="#ff3333" radius={[2, 2, 0, 0]} opacity={0.85} />
          <Bar dataKey="Pitch Range" fill="#ff8800" radius={[2, 2, 0, 0]} opacity={0.85} />
          <Bar dataKey="Roll Range" fill="#3366ff" radius={[2, 2, 0, 0]} opacity={0.85} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
