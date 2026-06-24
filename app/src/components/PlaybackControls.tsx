import { Play, Pause, Square, ChevronRight } from 'lucide-react';

interface PlaybackControlsProps {
  isPlaying: boolean;
  currentFrame: number;
  totalFrames: number;
  speed: number;
  onTogglePlay: () => void;
  onStop: () => void;
  onSeek: (frame: number) => void;
  onSpeedChange: (speed: number) => void;
}

const SPEED_OPTIONS = [0.5, 1, 2, 4];

export default function PlaybackControls({
  isPlaying,
  currentFrame,
  totalFrames,
  speed,
  onTogglePlay,
  onStop,
  onSeek,
  onSpeedChange,
}: PlaybackControlsProps) {
  const progress = totalFrames > 0 ? (currentFrame / totalFrames) * 100 : 0;

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const pct = x / rect.width;
    const frame = Math.floor(pct * totalFrames);
    onSeek(frame);
  };

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 flex items-center gap-4 px-6 py-3"
      style={{
        background: 'rgba(2, 11, 20, 0.9)',
        backdropFilter: 'blur(12px)',
        borderTop: '1px solid rgba(184, 230, 245, 0.08)',
      }}
    >
      {/* Play/Pause/Stop buttons */}
      <div className="flex items-center gap-2">
        <button
          onClick={onTogglePlay}
          className="flex items-center justify-center w-9 h-9 rounded transition-all duration-200 hover:scale-110"
          style={{
            background: isPlaying ? 'rgba(255, 77, 166, 0.2)' : 'rgba(0, 204, 102, 0.2)',
            border: `1px solid ${isPlaying ? 'rgba(255, 77, 166, 0.4)' : 'rgba(0, 204, 102, 0.4)'}`,
          }}
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? (
            <Pause size={16} style={{ color: '#ff4da6' }} />
          ) : (
            <Play size={16} style={{ color: '#00cc66' }} />
          )}
        </button>

        <button
          onClick={onStop}
          className="flex items-center justify-center w-9 h-9 rounded transition-all duration-200 hover:scale-110"
          style={{
            background: 'rgba(255, 51, 51, 0.15)',
            border: '1px solid rgba(255, 51, 51, 0.3)',
          }}
          title="Stop"
        >
          <Square size={14} style={{ color: '#ff3333' }} />
        </button>
      </div>

      {/* Progress bar */}
      <div className="flex-1 flex flex-col gap-1">
        <div
          className="relative h-5 flex items-center cursor-pointer group"
          onClick={handleTrackClick}
        >
          {/* Track background */}
          <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.4)' }}>
            {/* Progress fill */}
            <div
              className="h-full rounded-full transition-all duration-100"
              style={{
                width: `${progress}%`,
                background: 'linear-gradient(90deg, #1a6a8a, #8ecdd5)',
                boxShadow: '0 0 6px rgba(142, 205, 213, 0.4)',
              }}
            />
          </div>

          {/* Playhead */}
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full transition-all duration-100 group-hover:scale-125"
            style={{
              left: `${progress}%`,
              transform: `translate(-50%, -50%)`,
              background: '#ffffff',
              boxShadow: '0 0 8px rgba(142, 205, 213, 0.6)',
            }}
          />

          {/* Hover preview */}
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-0.5 rounded text-xs font-mono opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
            style={{ background: 'rgba(0,0,0,0.8)', color: '#b8e6f5' }}
          >
            {String(currentFrame).padStart(4, '0')} / {String(totalFrames).padStart(4, '0')}
          </div>
        </div>
      </div>

      {/* Speed control */}
      <div className="flex items-center gap-1">
        <ChevronRight size={12} style={{ color: 'rgba(184, 230, 245, 0.4)' }} />
        <div className="flex gap-0.5">
          {SPEED_OPTIONS.map((s) => (
            <button
              key={s}
              onClick={() => onSpeedChange(s)}
              className="px-2 py-1 rounded text-xs font-mono transition-all duration-200"
              style={{
                background: speed === s ? 'rgba(142, 205, 213, 0.2)' : 'transparent',
                color: speed === s ? '#8ecdd5' : 'rgba(184, 230, 245, 0.4)',
                border: speed === s ? '1px solid rgba(142, 205, 213, 0.3)' : '1px solid transparent',
              }}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>

      {/* Frame display */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-mono" style={{ color: 'rgba(184, 230, 245, 0.5)' }}>
          {String(currentFrame).padStart(4, '0')}
        </span>
        <span style={{ color: 'rgba(184, 230, 245, 0.2)' }}>/</span>
        <span className="text-xs font-mono" style={{ color: 'rgba(184, 230, 245, 0.3)' }}>
          {String(totalFrames).padStart(4, '0')}
        </span>
      </div>
    </div>
  );
}
