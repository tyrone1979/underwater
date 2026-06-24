import { useState } from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';
import { Radar as RadarIcon, Info } from 'lucide-react';

interface RadarPoint {
  sensor: string;
  color: string;
  depth: number;
  stability: number;
  headingActivity: number;
  pitchActivity: number;
  rollActivity: number;
}

interface SensorRadarChartProps {
  data: RadarPoint[];
}

interface TooltipPayloadEntry {
  payload: RadarPoint;
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: TooltipPayloadEntry[] }) {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0].payload;
  return (
    <div
      className="rounded-lg p-3 min-w-[160px]"
      style={{
        background: 'rgba(2, 11, 20, 0.98)',
        border: `1px solid ${d.color}40`,
        backdropFilter: 'blur(8px)',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.6)',
      }}
    >
      <div className="flex items-center gap-2 mb-3 pb-1" style={{ borderBottom: '1px solid rgba(184, 230, 245, 0.08)' }}>
        <div className="w-3 h-3 rounded-full" style={{ background: d.color, boxShadow: `0 0 6px ${d.color}` }} />
        <span className="text-xs font-bold font-mono" style={{ color: '#fff' }}>
          {d.sensor}
        </span>
      </div>
      <div className="space-y-1.5 text-xs font-mono">
        <div className="flex justify-between gap-4">
          <span style={{ color: 'rgba(184, 230, 245, 0.4)' }}>Depth Score</span>
          <span style={{ color: '#ff3333' }}>{d.depth.toFixed(0)}%</span>
        </div>
        <div className="flex justify-between gap-4">
          <span style={{ color: 'rgba(184, 230, 245, 0.4)' }}>Stability</span>
          <span style={{ color: '#00cc66' }}>{d.stability.toFixed(0)}%</span>
        </div>
        <div className="flex justify-between gap-4">
          <span style={{ color: 'rgba(184, 230, 245, 0.4)' }}>Heading Activity</span>
          <span style={{ color: '#ff8800' }}>{d.headingActivity.toFixed(0)}%</span>
        </div>
        <div className="flex justify-between gap-4">
          <span style={{ color: 'rgba(184, 230, 245, 0.4)' }}>Pitch Activity</span>
          <span style={{ color: '#3366ff' }}>{d.pitchActivity.toFixed(0)}%</span>
        </div>
        <div className="flex justify-between gap-4">
          <span style={{ color: 'rgba(184, 230, 245, 0.4)' }}>Roll Activity</span>
          <span style={{ color: '#ff4da6' }}>{d.rollActivity.toFixed(0)}%</span>
        </div>
      </div>
    </div>
  );
}

export default function SensorRadarChart({ data }: SensorRadarChartProps) {
  const [selectedSensor, setSelectedSensor] = useState<string | null>(null);

  if (data.length === 0) return null;

  const chartData = [
    { metric: 'Depth', fullMark: 100 },
    { metric: 'Stability', fullMark: 100 },
    { metric: 'Heading', fullMark: 100 },
    { metric: 'Pitch', fullMark: 100 },
    { metric: 'Roll', fullMark: 100 },
  ].map((m) => {
    const point: Record<string, string | number> = { metric: m.metric };
    for (const sensor of data) {
      if (m.metric === 'Depth') point[sensor.sensor] = sensor.depth;
      else if (m.metric === 'Stability') point[sensor.sensor] = sensor.stability;
      else if (m.metric === 'Heading') point[sensor.sensor] = sensor.headingActivity;
      else if (m.metric === 'Pitch') point[sensor.sensor] = sensor.pitchActivity;
      else if (m.metric === 'Roll') point[sensor.sensor] = sensor.rollActivity;
    }
    return point;
  });

  const sensorsToShow = selectedSensor ? data.filter((s) => s.sensor === selectedSensor) : data;

  return (
    <div
      className="rounded-lg p-4"
      style={{
        background: 'rgba(3, 15, 26, 0.85)',
        border: '1px solid rgba(184, 230, 245, 0.08)',
      }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <RadarIcon size={16} style={{ color: '#ff8800' }} />
          <h3 className="text-sm font-bold tracking-wider uppercase" style={{ color: '#b8e6f5' }}>
            Sensor Activity Radar
          </h3>
        </div>
        <div className="flex items-center gap-1">
          <Info size={11} style={{ color: 'rgba(184, 230, 245, 0.3)' }} />
          <span className="text-xs" style={{ color: 'rgba(184, 230, 245, 0.3)' }}>
            Click sensor to isolate
          </span>
        </div>
      </div>

      {/* Sensor selector */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        <button
          onClick={() => setSelectedSensor(null)}
          className="px-2 py-0.5 rounded text-xs font-medium transition-all duration-200"
          style={{
            background: selectedSensor === null ? 'rgba(142, 205, 213, 0.12)' : 'rgba(0,0,0,0.15)',
            border: `1px solid ${selectedSensor === null ? 'rgba(142, 205, 213, 0.3)' : 'rgba(184, 230, 245, 0.06)'}`,
            color: selectedSensor === null ? '#8ecdd5' : 'rgba(184, 230, 245, 0.3)',
          }}
        >
          All
        </button>
        {data.map((sensor) => (
          <button
            key={sensor.sensor}
            onClick={() => setSelectedSensor(selectedSensor === sensor.sensor ? null : sensor.sensor)}
            className="flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium transition-all duration-200"
            style={{
              background: selectedSensor === sensor.sensor ? `${sensor.color}15` : 'rgba(0,0,0,0.15)',
              border: `1px solid ${selectedSensor === sensor.sensor ? `${sensor.color}40` : 'rgba(184, 230, 245, 0.06)'}`,
              color: selectedSensor === sensor.sensor ? sensor.color : 'rgba(184, 230, 245, 0.35)',
            }}
          >
            <div className="w-1.5 h-1.5 rounded-full" style={{ background: sensor.color }} />
            {sensor.sensor}
          </button>
        ))}
      </div>

      <ResponsiveContainer width="100%" height={340}>
        <RadarChart data={chartData} cx="50%" cy="50%" outerRadius="65%">
          <PolarGrid
            stroke="rgba(184, 230, 245, 0.1)"
            radialLines={true}
          />
          <PolarAngleAxis
            dataKey="metric"
            tick={{ fill: 'rgba(184, 230, 245, 0.7)', fontSize: 10, fontFamily: 'JetBrains Mono', fontWeight: 600 }}
          />
          <PolarRadiusAxis
            tick={{ fill: 'rgba(184, 230, 245, 0.25)', fontSize: 8 }}
            axisLine={false}
            domain={[0, 100]}
            tickCount={5}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ fontSize: 9, paddingTop: 8 }}
            iconType="circle"
            iconSize={6}
          />
          {sensorsToShow.map((sensor) => (
            <Radar
              key={sensor.sensor}
              name={sensor.sensor}
              dataKey={sensor.sensor}
              stroke={sensor.color}
              fill={sensor.color}
              fillOpacity={selectedSensor ? 0.2 : 0.06}
              strokeWidth={selectedSensor ? 2.5 : 1.5}
              dot={{ r: 2, fill: sensor.color, strokeWidth: 0 }}
            />
          ))}
        </RadarChart>
      </ResponsiveContainer>

      {/* Metric color legend */}
      <div className="flex justify-center gap-4 mt-1">
        {[
          { label: 'Depth', color: '#ff3333' },
          { label: 'Stability', color: '#00cc66' },
          { label: 'Heading', color: '#ff8800' },
          { label: 'Pitch', color: '#3366ff' },
          { label: 'Roll', color: '#ff4da6' },
        ].map((m) => (
          <div key={m.label} className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full" style={{ background: m.color }} />
            <span className="text-xs" style={{ color: 'rgba(184, 230, 245, 0.35)' }}>{m.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
