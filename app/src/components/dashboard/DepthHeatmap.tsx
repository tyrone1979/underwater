import { useMemo } from 'react';
import { Thermometer, ArrowDown, Waves } from 'lucide-react';
import { SEGMENTS } from '@/types';

interface HeatmapPoint {
  sensor: string;
  segment: string;
  color: string;
  avgDepth: number;
  minDepth: number;
  maxDepth: number;
  range: number;
}

interface DepthHeatmapProps {
  data: HeatmapPoint[];
}

function depthColor(depth: number, min: number, max: number): string {
  const t = max === min ? 0.5 : (depth - min) / (max - min);
  const colors = [
    [0, 204, 102],
    [0, 178, 140],
    [0, 153, 178],
    [51, 128, 220],
    [102, 100, 220],
    [153, 51, 220],
    [200, 0, 200],
  ];
  const idx = t * (colors.length - 1);
  const i0 = Math.max(0, Math.min(Math.floor(idx), colors.length - 2));
  const i1 = Math.min(i0 + 1, colors.length - 1);
  const f = idx - i0;
  const r = Math.round(colors[i0][0] + (colors[i1][0] - colors[i0][0]) * f);
  const g = Math.round(colors[i0][1] + (colors[i1][1] - colors[i0][1]) * f);
  const b = Math.round(colors[i0][2] + (colors[i1][2] - colors[i0][2]) * f);
  return `rgb(${r}, ${g}, ${b})`;
}

export default function DepthHeatmap({ data }: DepthHeatmapProps) {
  if (!data.length) return null;

  const maxDepth = useMemo(() => Math.max(...data.map((d) => d.maxDepth)), [data]);
  const minDepth = useMemo(() => Math.min(...data.map((d) => d.minDepth)), [data]);
  const segments = useMemo(() => [...new Set(data.map((d) => d.segment))], [data]);

  const heatmapCells = useMemo(() => {
    const cells: { depth: number; color: string }[] = [];
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const depth = minDepth + ((maxDepth - minDepth) * i) / steps;
      cells.push({ depth, color: depthColor(depth, minDepth, maxDepth) });
    }
    return cells;
  }, [minDepth, maxDepth]);

  return (
    <div
      className="rounded-lg p-4"
      style={{
        background: 'rgba(3, 15, 26, 0.85)',
        border: '1px solid rgba(184, 230, 245, 0.08)',
      }}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Thermometer size={16} style={{ color: '#00cc66' }} />
          <h3 className="text-sm font-bold tracking-wider uppercase" style={{ color: '#b8e6f5' }}>
            Depth Distribution Heatmap
          </h3>
        </div>
        <div className="flex items-center gap-1">
          <Waves size={12} style={{ color: 'rgba(184, 230, 245, 0.3)' }} />
          <span className="text-xs font-mono" style={{ color: 'rgba(184, 230, 245, 0.3)' }}>
            {minDepth.toFixed(1)}m - {maxDepth.toFixed(1)}m
          </span>
        </div>
      </div>

      {/* Continuous color bar */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-xs font-mono shrink-0" style={{ color: 'rgba(184, 230, 245, 0.3)' }}>
          {minDepth.toFixed(0)}m
        </span>
        <div className="flex-1 flex rounded-full overflow-hidden h-3">
          {heatmapCells.map((cell, i) => (
            <div
              key={i}
              className="flex-1 h-full"
              style={{ background: cell.color }}
              title={`${cell.depth.toFixed(1)}m`}
            />
          ))}
        </div>
        <span className="text-xs font-mono shrink-0" style={{ color: 'rgba(184, 230, 245, 0.3)' }}>
          {maxDepth.toFixed(0)}m
        </span>
      </div>

      {/* Heatmap grid */}
      <div className="space-y-3">
        {segments.map((segmentName) => {
          const segment = SEGMENTS.find((s) => s.name === segmentName);
          const sensors = data.filter((d) => d.segment === segmentName);

          return (
            <div key={segmentName}>
              {/* Segment header row */}
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: segment?.color, boxShadow: `0 0 4px ${segment?.color}` }} />
                <span className="text-xs font-bold tracking-wider" style={{ color: segment?.color }}>
                  {segmentName}
                </span>
                <div className="flex-1 h-px" style={{ background: `linear-gradient(90deg, ${segment?.color}20, transparent)` }} />
              </div>

              {/* Sensor rows */}
              <div className="space-y-2 ml-4">
                {sensors.map((sensor) => (
                  <div key={sensor.sensor} className="flex items-center gap-3">
                    <span className="text-xs font-mono w-16 shrink-0" style={{ color: 'rgba(184, 230, 245, 0.6)' }}>
                      {sensor.sensor}
                    </span>

                    {/* Depth range bar */}
                    <div className="flex-1 h-8 rounded overflow-hidden relative" style={{ background: 'rgba(0,0,0,0.35)' }}>
                      {/* Gradient filled range */}
                      <div
                        className="absolute top-0.5 bottom-0.5 rounded"
                        style={{
                          left: `${((sensor.minDepth - minDepth) / (maxDepth - minDepth)) * 100}%`,
                          width: `${Math.max(1, ((sensor.maxDepth - sensor.minDepth) / (maxDepth - minDepth)) * 100)}%`,
                          background: `linear-gradient(90deg, ${depthColor(sensor.minDepth, minDepth, maxDepth)}, ${depthColor(sensor.avgDepth, minDepth, maxDepth)}, ${depthColor(sensor.maxDepth, minDepth, maxDepth)})`,
                          opacity: 0.85,
                        }}
                      />
                      {/* Average marker */}
                      <div
                        className="absolute top-0 bottom-0 w-0.5"
                        style={{
                          left: `${((sensor.avgDepth - minDepth) / (maxDepth - minDepth)) * 100}%`,
                          background: '#ffffff',
                          boxShadow: '0 0 6px rgba(255,255,255,0.8)',
                        }}
                      />
                      {/* Min/Max labels inside bar */}
                      <span
                        className="absolute left-1 top-1/2 -translate-y-1/2 text-xs font-mono"
                        style={{ color: 'rgba(255,255,255,0.5)', fontSize: 8 }}
                      >
                        {sensor.minDepth.toFixed(1)}
                      </span>
                      <span
                        className="absolute right-1 top-1/2 -translate-y-1/2 text-xs font-mono"
                        style={{ color: 'rgba(255,255,255,0.5)', fontSize: 8 }}
                      >
                        {sensor.maxDepth.toFixed(1)}
                      </span>
                    </div>

                    {/* Values */}
                    <div className="flex items-center gap-2 shrink-0" style={{ width: 160 }}>
                      <ArrowDown size={9} style={{ color: 'rgba(184, 230, 245, 0.2)' }} />
                      <span className="text-xs font-bold font-mono" style={{ color: '#fff', minWidth: 45 }}>
                        {sensor.avgDepth.toFixed(1)}m
                      </span>
                      <span className="text-xs font-mono" style={{ color: 'rgba(184, 230, 245, 0.25)' }}>
                        ±{((sensor.maxDepth - sensor.minDepth) / 2).toFixed(1)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-between mt-4 pt-3" style={{ borderTop: '1px solid rgba(184, 230, 245, 0.06)' }}>
        <span className="text-xs" style={{ color: 'rgba(184, 230, 245, 0.25)' }}>
          <span className="inline-block w-3 h-0.5 bg-white mr-1 align-middle" /> = Average depth
        </span>
        <span className="text-xs" style={{ color: 'rgba(184, 230, 245, 0.25)' }}>
          Gradient = Min → Max range
        </span>
      </div>
    </div>
  );
}
