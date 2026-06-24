import { useState } from 'react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ZAxis,
  Cell,
} from 'recharts';
import { GitCompareArrows } from 'lucide-react';

interface CorrelationPoint {
  sensor: string;
  depthStability: number;
  headingVariance: number;
  pitchVariance: number;
  rollVariance: number;
  overallActivity: number;
  color: string;
}

interface CorrelationChartProps {
  data: CorrelationPoint[];
}

type XAxisMetric = 'depthStability' | 'headingVariance' | 'pitchVariance' | 'rollVariance';
type YAxisMetric = 'headingVariance' | 'pitchVariance' | 'rollVariance' | 'overallActivity';

const metricLabels: Record<string, string> = {
  depthStability: 'Depth Stability',
  headingVariance: 'Heading Variance',
  pitchVariance: 'Pitch Variance',
  rollVariance: 'Roll Variance',
  overallActivity: 'Overall Activity',
};

function CustomTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: CorrelationPoint }> }) {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0].payload;
  return (
    <div
      className="rounded-lg p-3"
      style={{
        background: 'rgba(2, 11, 20, 0.95)',
        border: '1px solid rgba(184, 230, 245, 0.15)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <div className="flex items-center gap-2 mb-2">
        <div className="w-2 h-2 rounded-full" style={{ background: d.color }} />
        <span className="text-xs font-bold" style={{ color: '#fff' }}>
          {d.sensor}
        </span>
      </div>
      <div className="space-y-1 text-xs font-mono">
        <div className="flex justify-between gap-4">
          <span style={{ color: 'rgba(184, 230, 245, 0.5)' }}>Depth Stability</span>
          <span style={{ color: '#00cc66' }}>{d.depthStability.toFixed(1)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span style={{ color: 'rgba(184, 230, 245, 0.5)' }}>H Variance</span>
          <span style={{ color: '#ff3333' }}>{d.headingVariance.toFixed(1)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span style={{ color: 'rgba(184, 230, 245, 0.5)' }}>P Variance</span>
          <span style={{ color: '#ff8800' }}>{d.pitchVariance.toFixed(1)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span style={{ color: 'rgba(184, 230, 245, 0.5)' }}>R Variance</span>
          <span style={{ color: '#3366ff' }}>{d.rollVariance.toFixed(1)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span style={{ color: 'rgba(184, 230, 245, 0.5)' }}>Activity</span>
          <span style={{ color: '#ff4da6' }}>{d.overallActivity.toFixed(1)}</span>
        </div>
      </div>
    </div>
  );
}

export default function CorrelationChart({ data }: CorrelationChartProps) {
  const [xMetric, setXMetric] = useState<XAxisMetric>('depthStability');
  const [yMetric, setYMetric] = useState<YAxisMetric>('overallActivity');

  const xOptions: XAxisMetric[] = ['depthStability', 'headingVariance', 'pitchVariance', 'rollVariance'];
  const yOptions: YAxisMetric[] = ['headingVariance', 'pitchVariance', 'rollVariance', 'overallActivity'];

  const chartData = data.map((d) => ({
    ...d,
    x: d[xMetric],
    y: d[yMetric],
    z: d.overallActivity * 0.8 + 20,
  }));

  return (
    <div
      className="rounded-lg p-4"
      style={{
        background: 'rgba(3, 15, 26, 0.8)',
        border: '1px solid rgba(184, 230, 245, 0.08)',
      }}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <GitCompareArrows size={16} style={{ color: '#3366ff' }} />
          <h3 className="text-sm font-bold tracking-wider uppercase" style={{ color: '#b8e6f5' }}>
            Sensor Correlation
          </h3>
        </div>
      </div>

      {/* Axis selectors */}
      <div className="flex items-center gap-4 mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs" style={{ color: 'rgba(184, 230, 245, 0.4)' }}>X Axis</span>
          <select
            value={xMetric}
            onChange={(e) => setXMetric(e.target.value as XAxisMetric)}
            className="text-xs rounded px-2 py-1 font-mono outline-none cursor-pointer"
            style={{
              background: 'rgba(0,0,0,0.3)',
              border: '1px solid rgba(184, 230, 245, 0.1)',
              color: '#b8e6f5',
            }}
          >
            {xOptions.map((opt) => (
              <option key={opt} value={opt}>
                {metricLabels[opt]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs" style={{ color: 'rgba(184, 230, 245, 0.4)' }}>Y Axis</span>
          <select
            value={yMetric}
            onChange={(e) => setYMetric(e.target.value as YAxisMetric)}
            className="text-xs rounded px-2 py-1 font-mono outline-none cursor-pointer"
            style={{
              background: 'rgba(0,0,0,0.3)',
              border: '1px solid rgba(184, 230, 245, 0.1)',
              color: '#b8e6f5',
            }}
          >
            {yOptions.map((opt) => (
              <option key={opt} value={opt}>
                {metricLabels[opt]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={280}>
        <ScatterChart margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(184, 230, 245, 0.05)" />
          <XAxis
            type="number"
            dataKey="x"
            name={metricLabels[xMetric]}
            tick={{ fill: 'rgba(184, 230, 245, 0.4)', fontSize: 10, fontFamily: 'JetBrains Mono' }}
            tickLine={false}
            axisLine={{ stroke: 'rgba(184, 230, 245, 0.1)' }}
            label={{ value: metricLabels[xMetric], position: 'insideBottom', offset: -2, style: { fill: 'rgba(184, 230, 245, 0.4)', fontSize: 10 } }}
          />
          <YAxis
            type="number"
            dataKey="y"
            name={metricLabels[yMetric]}
            tick={{ fill: 'rgba(184, 230, 245, 0.4)', fontSize: 10, fontFamily: 'JetBrains Mono' }}
            tickLine={false}
            axisLine={{ stroke: 'rgba(184, 230, 245, 0.1)' }}
            label={{ value: metricLabels[yMetric], angle: -90, position: 'insideLeft', style: { fill: 'rgba(184, 230, 245, 0.4)', fontSize: 10 } }}
          />
          <ZAxis type="number" dataKey="z" range={[40, 200]} />
          <Tooltip content={<CustomTooltip />} />
          <Scatter data={chartData}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} fillOpacity={0.7} stroke={entry.color} strokeWidth={1.5} />
            ))}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>

      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-3 mt-2">
        {data.map((sensor) => (
          <div key={sensor.sensor} className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full" style={{ background: sensor.color }} />
            <span className="text-xs font-mono" style={{ color: 'rgba(184, 230, 245, 0.5)' }}>
              {sensor.sensor}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
