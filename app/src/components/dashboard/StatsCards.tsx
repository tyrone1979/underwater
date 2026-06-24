import { TrendingDown, TrendingUp, Activity, BarChart3, Clock } from 'lucide-react';
import type { SensorStats } from '@/hooks/useDashboardData';

interface StatsCardsProps {
  sensorStats: SensorStats[];
  globalStats: {
    avgDepthAll: number;
    maxDepthAll: number;
    minDepthAll: number;
    depthStdAll: number;
    avgHeadingAll: number;
    avgPitchAll: number;
    avgRollAll: number;
    totalFrames: number;
    totalSensors: number;
  } | null;
}

function Card({
  title,
  value,
  unit,
  icon,
  color,
  subtitle,
}: {
  title: string;
  value: string;
  unit: string;
  icon: React.ReactNode;
  color: string;
  subtitle?: string;
}) {
  return (
    <div
      className="relative rounded-lg p-4 overflow-hidden"
      style={{
        background: 'rgba(3, 15, 26, 0.8)',
        border: '1px solid rgba(184, 230, 245, 0.08)',
      }}
    >
      <div className="flex items-start justify-between mb-2">
        <div
          className="flex items-center justify-center w-8 h-8 rounded"
          style={{ background: `${color}15`, border: `1px solid ${color}30` }}
        >
          {icon}
        </div>
        {subtitle && (
          <span className="text-xs font-mono" style={{ color: 'rgba(184, 230, 245, 0.4)' }}>
            {subtitle}
          </span>
        )}
      </div>
      <div className="mb-1">
        <span className="text-2xl font-bold font-mono" style={{ color: '#ffffff' }}>
          {value}
        </span>
        <span className="text-xs font-mono ml-1" style={{ color: 'rgba(184, 230, 245, 0.5)' }}>
          {unit}
        </span>
      </div>
      <span className="text-xs font-medium tracking-wider uppercase" style={{ color: 'rgba(184, 230, 245, 0.5)' }}>
        {title}
      </span>
      <div
        className="absolute bottom-0 left-0 right-0 h-0.5"
        style={{ background: `linear-gradient(90deg, ${color}80, ${color})` }}
      />
    </div>
  );
}

export default function StatsCards({ sensorStats, globalStats }: StatsCardsProps) {
  if (!globalStats) return null;

  const shallowestSensor = sensorStats.reduce((a, b) => (a.avgDepth < b.avgDepth ? a : b));
  const deepestSensor = sensorStats.reduce((a, b) => (a.avgDepth > b.avgDepth ? a : b));

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
      <Card
        title="Avg Depth"
        value={globalStats.avgDepthAll.toFixed(1)}
        unit="m"
        icon={<TrendingDown size={16} style={{ color: '#8ecdd5' }} />}
        color="#8ecdd5"
        subtitle="All sensors"
      />
      <Card
        title="Max Depth"
        value={globalStats.maxDepthAll.toFixed(1)}
        unit="m"
        icon={<TrendingUp size={16} style={{ color: '#ff3333' }} />}
        color="#ff3333"
        subtitle={deepestSensor.sensor}
      />
      <Card
        title="Min Depth"
        value={globalStats.minDepthAll.toFixed(1)}
        unit="m"
        icon={<TrendingDown size={16} style={{ color: '#00cc66' }} />}
        color="#00cc66"
        subtitle={shallowestSensor.sensor}
      />
      <Card
        title="Depth Std Dev"
        value={globalStats.depthStdAll.toFixed(2)}
        unit="m"
        icon={<Activity size={16} style={{ color: '#ff8800' }} />}
        color="#ff8800"
        subtitle="Spread"
      />
      <Card
        title="Avg Heading"
        value={globalStats.avgHeadingAll.toFixed(1)}
        unit="°"
        icon={<BarChart3 size={16} style={{ color: '#ff4da6' }} />}
        color="#ff4da6"
      />
      <Card
        title="Data Frames"
        value={String(globalStats.totalFrames)}
        unit="frames"
        icon={<Clock size={16} style={{ color: '#3366ff' }} />}
        color="#3366ff"
        subtitle={`${globalStats.totalSensors} sensors`}
      />
    </div>
  );
}
