import { useState, useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { Compass, ChevronDown, RotateCcw, Circle } from 'lucide-react';
import { SEGMENTS } from '@/types';
import type { AttitudePoint } from '@/hooks/useDashboardData';

interface AttitudeChartProps {
  data: AttitudePoint[];
}

type AttitudeMode = 'heading' | 'pitch' | 'roll';

interface TooltipPayloadItem {
  value: number;
  dataKey: string;
  color: string;
  payload: Record<string, unknown>;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div
      className="rounded-lg p-3 min-w-[160px]"
      style={{
        background: 'rgba(2, 11, 20, 0.98)',
        border: '1px solid rgba(142, 205, 213, 0.25)',
        backdropFilter: 'blur(8px)',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.6)',
      }}
    >
      <div
        className="text-xs font-mono mb-2 pb-1"
        style={{ color: '#8ecdd5', borderBottom: '1px solid rgba(184, 230, 245, 0.1)' }}
      >
        {label}
      </div>
      <div className="space-y-1 max-h-[200px] overflow-y-auto">
        {payload.slice(0, 8).map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <div
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ background: entry.color, boxShadow: `0 0 4px ${entry.color}60` }}
              />
              <span style={{ color: 'rgba(184, 230, 245, 0.7)' }}>{entry.dataKey}</span>
            </div>
            <span className="font-mono font-semibold" style={{ color: '#fff' }}>
              {(entry.value as number).toFixed(1)}°
            </span>
          </div>
        ))}
        {payload.length > 8 && (
          <div className="text-xs text-center pt-1" style={{ color: 'rgba(184, 230, 245, 0.3)' }}>
            +{payload.length - 8} more sensors
          </div>
        )}
      </div>
    </div>
  );
}

export default function AttitudeChart({ data }: AttitudeChartProps) {
  const [mode, setMode] = useState<AttitudeMode>('heading');
  const [visibleSensors, setVisibleSensors] = useState<Record<string, boolean>>({});

  const sensorNames = useMemo(() => [...new Set(data.map((d) => d.sensor))], [data]);

  const getSensorColor = (sensor: string) => {
    const segment = SEGMENTS.find((s) => s.sensors.includes(sensor));
    return segment?.color || '#8ecdd5';
  };

  const chartData = useMemo(() => {
    const byTime = new Map<string, Record<string, string | number>>();
    for (const point of data) {
      if (!byTime.has(point.timestamp)) {
        byTime.set(point.timestamp, { timestamp: point.timestamp });
      }
      const entry = byTime.get(point.timestamp)!;
      if (mode === 'heading') entry[point.sensor] = point.heading;
      else if (mode === 'pitch') entry[point.sensor] = point.pitch;
      else entry[point.sensor] = point.roll;
    }
    return Array.from(byTime.values());
  }, [data, mode]);

  const stats = useMemo(() => {
    const values = data
      .filter((d) => visibleSensors[d.sensor] !== false)
      .map((d) => (mode === 'heading' ? d.heading : mode === 'pitch' ? d.pitch : d.roll));
    if (values.length === 0) return { avg: 0, range: 0 };
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const min = Math.min(...values);
    const max = Math.max(...values);
    return { avg, range: max - min };
  }, [data, mode, visibleSensors]);

  const toggleSensor = (sensor: string) => {
    setVisibleSensors((prev) => ({ ...prev, [sensor]: !prev[sensor] }));
  };

  const toggleSegment = (segmentName: string) => {
    const segment = SEGMENTS.find((s) => s.name === segmentName);
    if (!segment) return;
    const allOn = segment.sensors.every((s) => visibleSensors[s] !== false);
    setVisibleSensors((prev) => {
      const next = { ...prev };
      segment.sensors.forEach((s) => (next[s] = !allOn));
      return next;
    });
  };

  const modes: { key: AttitudeMode; label: string; icon: React.ReactNode; color: string }[] = [
    { key: 'heading', label: 'Heading', icon: <Compass size={12} />, color: '#ff3333' },
    { key: 'pitch', label: 'Pitch', icon: <ChevronDown size={12} />, color: '#ff8800' },
    { key: 'roll', label: 'Roll', icon: <RotateCcw size={12} />, color: '#3366ff' },
  ];

  const currentMode = modes.find((m) => m.key === mode)!;

  return (
    <div
      className="rounded-lg p-4"
      style={{
        background: 'rgba(3, 15, 26, 0.85)',
        border: '1px solid rgba(184, 230, 245, 0.08)',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Compass size={16} style={{ color: '#ff4da6' }} />
          <h3 className="text-sm font-bold tracking-wider uppercase" style={{ color: '#b8e6f5' }}>
            Attitude Time Series
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <Circle size={8} style={{ color: currentMode.color }} />
          <span className="text-xs font-mono" style={{ color: 'rgba(184, 230, 245, 0.4)' }}>
            Range: {stats.range.toFixed(1)}°
          </span>
        </div>
      </div>

      {/* Mode selector */}
      <div className="flex gap-1 mb-3">
        {modes.map((m) => (
          <button
            key={m.key}
            onClick={() => setMode(m.key)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-all duration-200"
            style={{
              background: mode === m.key ? `${m.color}15` : 'transparent',
              border: `1px solid ${mode === m.key ? `${m.color}50` : 'rgba(184, 230, 245, 0.06)'}`,
              color: mode === m.key ? m.color : 'rgba(184, 230, 245, 0.4)',
            }}
          >
            {m.icon}
            {m.label}
          </button>
        ))}
      </div>

      {/* Segment toggles */}
      <div className="flex flex-wrap gap-2 mb-3">
        {SEGMENTS.map((segment) => {
          const allOn = segment.sensors.every((s) => visibleSensors[s] !== false);
          return (
            <button
              key={segment.name}
              onClick={() => toggleSegment(segment.name)}
              className="flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium transition-all duration-200"
              style={{
                background: allOn ? `${segment.color}12` : 'rgba(0,0,0,0.15)',
                border: `1px solid ${allOn ? `${segment.color}40` : 'rgba(184, 230, 245, 0.05)'}`,
                color: allOn ? segment.color : 'rgba(184, 230, 245, 0.25)',
              }}
            >
              <div className="w-1.5 h-1.5 rounded-full" style={{ background: allOn ? segment.color : 'rgba(184, 230, 245, 0.1)' }} />
              {segment.name}
            </button>
          );
        })}
      </div>

      {/* Sensor mini toggles */}
      <div className="flex flex-wrap gap-x-2 gap-y-0.5 mb-3">
        {sensorNames.map((sensor) => {
          const isOn = visibleSensors[sensor] !== false;
          const color = getSensorColor(sensor);
          return (
            <button
              key={sensor}
              onClick={() => toggleSensor(sensor)}
              className="flex items-center gap-1 transition-all duration-200"
              style={{ opacity: isOn ? 1 : 0.2 }}
            >
              <div className="w-1 h-3 rounded-full" style={{ background: isOn ? color : 'rgba(184,230,245,0.1)' }} />
              <span className="text-xs font-mono" style={{ color: isOn ? 'rgba(184,230,245,0.5)' : 'rgba(184,230,245,0.15)' }}>
                {sensor}
              </span>
            </button>
          );
        })}
      </div>

      {/* Chart */}
      <ResponsiveContainer width="100%" height={340}>
        <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(184, 230, 245, 0.04)" />
          <XAxis
            dataKey="timestamp"
            tick={{ fill: 'rgba(184, 230, 245, 0.3)', fontSize: 9, fontFamily: 'JetBrains Mono' }}
            tickLine={false}
            axisLine={{ stroke: 'rgba(184, 230, 245, 0.08)' }}
            interval="preserveStartEnd"
            minTickGap={30}
          />
          <YAxis
            tick={{ fill: 'rgba(184, 230, 245, 0.3)', fontSize: 9, fontFamily: 'JetBrains Mono' }}
            tickLine={false}
            axisLine={{ stroke: 'rgba(184, 230, 245, 0.08)' }}
            label={{
              value: `${mode.toUpperCase()} (°)`,
              angle: -90,
              position: 'insideLeft',
              style: { fill: 'rgba(184, 230, 245, 0.25)', fontSize: 9, fontFamily: 'JetBrains Mono' },
            }}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine
            y={stats.avg}
            stroke={currentMode.color}
            strokeDasharray="6 4"
            strokeOpacity={0.2}
            label={{
              value: `AVG ${stats.avg.toFixed(1)}°`,
              position: 'right',
              style: { fill: `${currentMode.color}80`, fontSize: 9, fontFamily: 'JetBrains Mono' },
            }}
          />
          <ReferenceLine y={0} stroke="rgba(184, 230, 245, 0.1)" strokeDasharray="3 3" />
          {sensorNames.map((sensor) =>
            visibleSensors[sensor] !== false ? (
              <Line
                key={sensor}
                type="monotone"
                dataKey={sensor}
                stroke={getSensorColor(sensor)}
                strokeWidth={1.5}
                dot={false}
                activeDot={{
                  r: 4,
                  strokeWidth: 0,
                  fill: getSensorColor(sensor),
                  style: { filter: `drop-shadow(0 0 4px ${getSensorColor(sensor)})` },
                }}
                animationDuration={300}
              />
            ) : null
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
