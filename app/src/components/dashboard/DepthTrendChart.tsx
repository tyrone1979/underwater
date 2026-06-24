import { useState, useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Brush,
  ReferenceLine,
} from 'recharts';
import { TrendingDown, Layers, Eye, EyeOff } from 'lucide-react';
import { SEGMENTS } from '@/types';
import type { DepthTrendPoint } from '@/hooks/useDashboardData';

interface DepthTrendChartProps {
  data: DepthTrendPoint[];
}

interface TooltipPayloadItem {
  value: number;
  dataKey: string;
  color: string;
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
  const sorted = [...payload].sort((a, b) => (b.value as number) - (a.value as number));
  return (
    <div
      className="rounded-lg p-3 min-w-[180px]"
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
        {sorted.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <div
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ background: entry.color, boxShadow: `0 0 4px ${entry.color}60` }}
              />
              <span style={{ color: 'rgba(184, 230, 245, 0.7)' }}>{entry.dataKey}</span>
            </div>
            <span className="font-mono font-semibold" style={{ color: '#fff' }}>
              {(entry.value as number).toFixed(2)}m
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DepthTrendChart({ data }: DepthTrendChartProps) {
  const [visibleSensors, setVisibleSensors] = useState<Record<string, boolean>>({});
  const [showArea, setShowArea] = useState(true);

  const sensorNames = useMemo(() => SEGMENTS.flatMap((s) => s.sensors), []);

  const stats = useMemo(() => {
    const allValues: number[] = [];
    data.forEach((frame) => {
      sensorNames.forEach((name) => {
        if (frame[name] !== undefined) allValues.push(frame[name] as number);
      });
    });
    if (allValues.length === 0) return { avg: 40, min: 30, max: 55 };
    return {
      avg: allValues.reduce((a, b) => a + b, 0) / allValues.length,
      min: Math.min(...allValues),
      max: Math.max(...allValues),
    };
  }, [data, sensorNames]);

  const toggleSensor = (sensor: string) => {
    setVisibleSensors((prev) => ({
      ...prev,
      [sensor]: !prev[sensor],
    }));
  };

  const toggleSegment = (segmentName: string) => {
    const segment = SEGMENTS.find((s) => s.name === segmentName);
    if (!segment) return;
    const allVisible = segment.sensors.every((s) => visibleSensors[s] !== false);
    setVisibleSensors((prev) => {
      const next = { ...prev };
      for (const sensor of segment.sensors) {
        next[sensor] = !allVisible;
      }
      return next;
    });
  };

  const getSensorColor = (sensor: string) => {
    const segment = SEGMENTS.find((s) => s.sensors.includes(sensor));
    return segment?.color || '#8ecdd5';
  };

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
          <TrendingDown size={16} style={{ color: '#8ecdd5' }} />
          <h3 className="text-sm font-bold tracking-wider uppercase" style={{ color: '#b8e6f5' }}>
            Depth Trend Analysis
          </h3>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowArea(!showArea)}
            className="flex items-center gap-1 px-2 py-1 rounded text-xs transition-all duration-200"
            style={{
              background: showArea ? 'rgba(142, 205, 213, 0.1)' : 'transparent',
              border: `1px solid ${showArea ? 'rgba(142, 205, 213, 0.25)' : 'rgba(184, 230, 245, 0.08)'}`,
              color: showArea ? '#8ecdd5' : 'rgba(184, 230, 245, 0.4)',
            }}
          >
            {showArea ? <Eye size={10} /> : <EyeOff size={10} />}
            Area
          </button>
          <div className="flex items-center gap-1">
            <Layers size={12} style={{ color: 'rgba(184, 230, 245, 0.4)' }} />
            <span className="text-xs font-mono" style={{ color: 'rgba(184, 230, 245, 0.4)' }}>
              {data.length} pts
            </span>
          </div>
        </div>
      </div>

      {/* Segment toggles */}
      <div className="flex flex-wrap gap-2 mb-3">
        {SEGMENTS.map((segment) => {
          const allVisible = segment.sensors.every((s) => visibleSensors[s] !== false);
          return (
            <button
              key={segment.name}
              onClick={() => toggleSegment(segment.name)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-all duration-200"
              style={{
                background: allVisible ? `${segment.color}18` : 'rgba(0,0,0,0.2)',
                border: `1px solid ${allVisible ? `${segment.color}50` : 'rgba(184, 230, 245, 0.06)'}`,
                color: allVisible ? segment.color : 'rgba(184, 230, 245, 0.3)',
                opacity: allVisible ? 1 : 0.5,
              }}
            >
              <div
                className="w-1.5 h-1.5 rounded-full"
                style={{ background: allVisible ? segment.color : 'rgba(184, 230, 245, 0.15)' }}
              />
              {segment.name}
            </button>
          );
        })}
      </div>

      {/* Individual sensor toggles */}
      <div className="flex flex-wrap gap-x-3 gap-y-1 mb-3">
        {sensorNames.map((sensor) => {
          const isVisible = visibleSensors[sensor] !== false;
          const color = getSensorColor(sensor);
          return (
            <button
              key={sensor}
              onClick={() => toggleSensor(sensor)}
              className="flex items-center gap-1 transition-opacity duration-200"
              style={{ opacity: isVisible ? 1 : 0.25 }}
            >
              <div
                className="w-1.5 h-1.5 rounded-full"
                style={{ background: isVisible ? color : 'rgba(184, 230, 245, 0.15)' }}
              />
              <span className="text-xs font-mono" style={{ color: isVisible ? 'rgba(184, 230, 245, 0.6)' : 'rgba(184, 230, 245, 0.2)' }}>
                {sensor}
              </span>
            </button>
          );
        })}
      </div>

      {/* Chart */}
      <ResponsiveContainer width="100%" height={360}>
        <AreaChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
          <defs>
            {sensorNames.map((sensor) => {
              const color = getSensorColor(sensor);
              return (
                <linearGradient key={`grad-${sensor}`} id={`grad-${sensor}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={color} stopOpacity={0.02} />
                </linearGradient>
              );
            })}
          </defs>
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
            domain={['dataMin - 2', 'dataMax + 2']}
            label={{
              value: 'DEPTH (m)',
              angle: -90,
              position: 'insideLeft',
              style: { fill: 'rgba(184, 230, 245, 0.25)', fontSize: 9, fontFamily: 'JetBrains Mono' },
            }}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine
            y={stats.avg}
            stroke="rgba(184, 230, 245, 0.15)"
            strokeDasharray="6 4"
            label={{
              value: `AVG ${stats.avg.toFixed(1)}m`,
              position: 'right',
              style: { fill: 'rgba(184, 230, 245, 0.3)', fontSize: 9, fontFamily: 'JetBrains Mono' },
            }}
          />
          <ReferenceLine
            y={stats.max}
            stroke="rgba(255, 51, 51, 0.2)"
            strokeDasharray="4 4"
            label={{
              value: `MAX ${stats.max.toFixed(1)}m`,
              position: 'right',
              style: { fill: 'rgba(255, 51, 51, 0.4)', fontSize: 9, fontFamily: 'JetBrains Mono' },
            }}
          />
          <ReferenceLine
            y={stats.min}
            stroke="rgba(0, 204, 102, 0.2)"
            strokeDasharray="4 4"
            label={{
              value: `MIN ${stats.min.toFixed(1)}m`,
              position: 'right',
              style: { fill: 'rgba(0, 204, 102, 0.4)', fontSize: 9, fontFamily: 'JetBrains Mono' },
            }}
          />
          {sensorNames.map((sensor) =>
            visibleSensors[sensor] !== false ? (
              <Area
                key={sensor}
                type="monotone"
                dataKey={sensor}
                stroke={getSensorColor(sensor)}
                strokeWidth={1.5}
                fill={showArea ? `url(#grad-${sensor})` : 'transparent'}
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
          <Brush
            dataKey="timestamp"
            height={24}
            stroke="#8ecdd540"
            fill="rgba(3, 15, 26, 0.6)"
            tickFormatter={() => ''}
            travellerWidth={8}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
