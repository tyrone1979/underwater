import { useEffect, useState } from 'react';
import { Radio, Clock, Activity } from 'lucide-react';

interface TopBarProps {
  isPlaying: boolean;
  currentTime: string;
  currentFrame: number;
  totalFrames: number;
}

export default function TopBar({ isPlaying, currentTime, currentFrame, totalFrames }: TopBarProps) {
  const [pulse, setPulse] = useState(true);

  useEffect(() => {
    if (!isPlaying) {
      setPulse(false);
      return;
    }
    const interval = setInterval(() => setPulse(p => !p), 800);
    return () => clearInterval(interval);
  }, [isPlaying]);

  return (
    <div
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-3"
      style={{
        background: 'rgba(2, 11, 20, 0.85)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(184, 230, 245, 0.08)',
      }}
    >
      {/* Left: Status */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div
            className="w-2.5 h-2.5 rounded-full transition-all duration-500"
            style={{
              backgroundColor: isPlaying ? '#00cc66' : '#666666',
              boxShadow: isPlaying && pulse
                ? '0 0 8px #00cc66, 0 0 16px rgba(0, 204, 102, 0.4)'
                : 'none',
              opacity: pulse || !isPlaying ? 1 : 0.5,
            }}
          />
          <span
            className="text-xs font-semibold tracking-widest uppercase"
            style={{ color: isPlaying ? '#00cc66' : '#888888' }}
          >
            {isPlaying ? 'LIVE FEED' : 'OFFLINE'}
          </span>
        </div>
        <div className="flex items-center gap-1.5" style={{ color: 'rgba(184, 230, 245, 0.5)' }}>
          <Radio size={12} />
          <span className="text-xs font-mono">WS://LOCALHOST:12345</span>
        </div>
      </div>

      {/* Center: Branding */}
      <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2">
        <Activity size={16} style={{ color: '#ff4da6' }} />
        <span
          className="text-sm font-bold tracking-widest uppercase"
          style={{
            color: '#b8e6f5',
            textShadow: '0 0 10px rgba(255, 77, 166, 0.3)',
          }}
        >
          ABYSSAL DRIFT // TELEMETRY
        </span>
      </div>

      {/* Right: Frame Counter */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5" style={{ color: 'rgba(184, 230, 245, 0.5)' }}>
          <Clock size={12} />
          <span className="text-xs font-mono">{currentTime || '--:--:--'}</span>
        </div>
        <span className="text-xs font-mono" style={{ color: '#b8e6f5' }}>
          FRAME{' '}
          <span style={{ color: '#ffffff' }}>{String(currentFrame).padStart(4, '0')}</span>
          {' / '}
          {String(totalFrames).padStart(4, '0')}
        </span>
      </div>
    </div>
  );
}
