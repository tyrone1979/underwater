import { Activity, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';
import Navigation from '@/components/Navigation';
import { useCSVParser } from '@/hooks/useCSVParser';
import { useDashboardData } from '@/hooks/useDashboardData';
import StatsCards from '@/components/dashboard/StatsCards';
import DepthTrendChart from '@/components/dashboard/DepthTrendChart';
import AttitudeChart from '@/components/dashboard/AttitudeChart';
import SensorRadarChart from '@/components/dashboard/SensorRadarChart';
import DepthHeatmap from '@/components/dashboard/DepthHeatmap';
import CorrelationChart from '@/components/dashboard/CorrelationChart';
import ComparisonBars from '@/components/dashboard/ComparisonBars';
import DataTable from '@/components/dashboard/DataTable';
import { Loader } from 'lucide-react';

export default function Dashboard() {
  const { frames, isLoading, error } = useCSVParser();
  const {
    depthTrendData,
    allSensorsAttitude,
    sensorStats,
    correlationData,
    globalStats,
    radarData,
    depthHeatmapData,
  } = useDashboardData(frames);

  if (isLoading) {
    return (
      <div
        className="fixed inset-0 flex flex-col items-center justify-center gap-4"
        style={{ background: '#020b14' }}
      >
        <Loader className="animate-spin" size={32} style={{ color: '#8ecdd5' }} />
        <span className="text-sm font-mono tracking-widest uppercase" style={{ color: '#b8e6f5' }}>
          Loading Data...
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="fixed inset-0 flex flex-col items-center justify-center gap-4"
        style={{ background: '#020b14' }}
      >
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center"
          style={{ background: 'rgba(255, 51, 51, 0.2)' }}
        >
          <span style={{ color: '#ff3333', fontSize: 20, fontWeight: 'bold' }}>!</span>
        </div>
        <span className="text-sm font-mono tracking-widest uppercase" style={{ color: '#ff3333' }}>
          Error
        </span>
        <span className="text-xs font-mono" style={{ color: 'rgba(184, 230, 245, 0.4)' }}>
          {error}
        </span>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 overflow-y-auto"
      style={{
        background: '#020b14',
        paddingTop: 0,
        paddingBottom: 16,
      }}
    >
      <Navigation />

      {/* Header */}
      <div
        className="sticky top-0 z-40 flex items-center justify-between px-6 py-3 mb-4"
        style={{
          background: 'rgba(2, 11, 20, 0.9)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(184, 230, 245, 0.08)',
        }}
      >
        <div className="flex items-center gap-3">
          <Link
            to="/simulation"
            className="flex items-center gap-1.5 px-2 py-1.5 rounded text-xs font-medium transition-all duration-200 hover:opacity-80"
            style={{
              background: 'rgba(142, 205, 213, 0.1)',
              border: '1px solid rgba(142, 205, 213, 0.2)',
              color: '#8ecdd5',
            }}
          >
            <ArrowLeft size={12} />
            <span className="hidden sm:inline">Back to Simulation</span>
          </Link>
          <div className="flex items-center gap-2">
            <Activity size={16} style={{ color: '#ff4da6' }} />
            <h1
              className="text-sm font-bold tracking-widest uppercase"
              style={{ color: '#b8e6f5', textShadow: '0 0 10px rgba(255, 77, 166, 0.3)' }}
            >
              Data Analysis Dashboard
            </h1>
          </div>
        </div>
        <span className="text-xs font-mono" style={{ color: 'rgba(184, 230, 245, 0.4)' }}>
          {frames.length} frames &middot; 8 sensors
        </span>
      </div>

      <div className="px-4 lg:px-6 space-y-4">
        {/* Stats Cards */}
        <StatsCards sensorStats={sensorStats} globalStats={globalStats} />

        {/* Row 1: Depth Trend */}
        <DepthTrendChart data={depthTrendData} />

        {/* Row 2: Attitude + Radar */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <AttitudeChart data={allSensorsAttitude} />
          <SensorRadarChart data={radarData} />
        </div>

        {/* Row 3: Heatmap + Correlation */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <DepthHeatmap data={depthHeatmapData} />
          <CorrelationChart data={correlationData} />
        </div>

        {/* Row 4: Comparison Bars */}
        <ComparisonBars data={sensorStats} />

        {/* Row 5: Data Table */}
        <DataTable data={sensorStats} />

        {/* Footer */}
        <div className="text-center py-4">
          <span className="text-xs font-mono" style={{ color: 'rgba(184, 230, 245, 0.2)' }}>
            ABYSSAL DRIFT // TELEMETRY // DATA ANALYSIS DASHBOARD
          </span>
        </div>
      </div>
    </div>
  );
}
