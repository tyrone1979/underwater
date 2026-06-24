import { useCallback } from 'react';
import Scene from '@/components/Scene';
import TopBar from '@/components/TopBar';
import TelemetryPanel from '@/components/TelemetryPanel';
import PlaybackControls from '@/components/PlaybackControls';
import Navigation from '@/components/Navigation';
import { useCSVParser } from '@/hooks/useCSVParser';
import { useSimulationEngine } from '@/hooks/useSimulationEngine';
import { Loader } from 'lucide-react';

export default function Simulation() {
  const { frames, isLoading, error } = useCSVParser();
  const {
    currentFrame,
    totalFrames,
    isPlaying,
    speed,
    sensorStates,
    currentFrameData,
    highlightedSensor,
    setHighlightedSensor,
    togglePlay,
    stop,
    seek,
    changeSpeed,
  } = useSimulationEngine(frames);

  const handleHighlightSensor = useCallback((sensor: string | null) => {
    setHighlightedSensor(sensor);
  }, [setHighlightedSensor]);

  if (isLoading) {
    return (
      <div
        className="fixed inset-0 flex flex-col items-center justify-center gap-4"
        style={{ background: '#020b14' }}
      >
        <Loader className="animate-spin" size={32} style={{ color: '#8ecdd5' }} />
        <span className="text-sm font-mono tracking-widest uppercase" style={{ color: '#b8e6f5' }}>
          Loading Sensor Data...
        </span>
        <span className="text-xs font-mono" style={{ color: 'rgba(184, 230, 245, 0.4)' }}>
          Parsing CSV frames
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
          Connection Error
        </span>
        <span className="text-xs font-mono" style={{ color: 'rgba(184, 230, 245, 0.4)' }}>
          {error}
        </span>
      </div>
    );
  }

  return (
    <div className="fixed inset-0" style={{ background: '#020b14' }}>
      {/* 3D Scene */}
      <Scene sensorStates={sensorStates} highlightedSensor={highlightedSensor} />

      {/* Navigation */}
      <Navigation />

      {/* HUD Overlay */}
      <TopBar
        isPlaying={isPlaying}
        currentTime={currentFrameData?.timestamp || ''}
        currentFrame={currentFrame}
        totalFrames={totalFrames}
      />

      <TelemetryPanel
        currentFrameData={currentFrameData}
        highlightedSensor={highlightedSensor}
        onHighlightSensor={handleHighlightSensor}
      />

      <PlaybackControls
        isPlaying={isPlaying}
        currentFrame={currentFrame}
        totalFrames={totalFrames}
        speed={speed}
        onTogglePlay={togglePlay}
        onStop={stop}
        onSeek={seek}
        onSpeedChange={changeSpeed}
      />
    </div>
  );
}
