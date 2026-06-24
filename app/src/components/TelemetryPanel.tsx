import { useMemo } from 'react';
import { Thermometer, Navigation, RotateCcw, ArrowDown } from 'lucide-react';
import { SEGMENTS } from '@/types';
import type { SensorFrame } from '@/types';

interface TelemetryPanelProps {
  currentFrameData: SensorFrame | null;
  highlightedSensor: string | null;
  onHighlightSensor: (sensor: string | null) => void;
}

function formatAngle(angle: number): string {
  return angle.toFixed(1).padStart(7, ' ');
}

function formatDepth(depth: number): string {
  return depth.toFixed(1);
}

export default function TelemetryPanel({
  currentFrameData,
  highlightedSensor,
  onHighlightSensor,
}: TelemetryPanelProps) {
  const sensorDataMap = useMemo(() => {
    if (!currentFrameData) return new Map();
    const map = new Map();
    for (const s of currentFrameData.sensors) {
      map.set(s.sensor, s);
    }
    return map;
  }, [currentFrameData]);

  return (
    <div
      className="fixed top-14 right-0 bottom-16 z-40 overflow-y-auto"
      style={{
        width: 280,
        background: 'rgba(3, 15, 26, 0.75)',
        backdropFilter: 'blur(12px)',
        borderLeft: '1px solid rgba(184, 230, 245, 0.08)',
      }}
    >
      {/* Depth scale indicator */}
      <div className="px-4 py-3" style={{ borderBottom: '1px solid rgba(184, 230, 245, 0.06)' }}>
        <div className="flex items-center gap-2 mb-2">
          <ArrowDown size={12} style={{ color: 'rgba(184, 230, 245, 0.5)' }} />
          <span className="text-xs font-semibold tracking-widest uppercase" style={{ color: 'rgba(184, 230, 245, 0.5)' }}>
            Depth Scale
          </span>
        </div>
        <div className="relative h-48 rounded overflow-hidden" style={{ background: 'rgba(0,0,0,0.3)' }}>
          {[0, 20, 40, 60, 80, 100].map(d => (
            <div
              key={d}
              className="absolute left-0 right-0 flex items-center"
              style={{ top: `${(d / 100) * 100}%`, borderTop: '1px dashed rgba(184, 230, 245, 0.1)' }}
            >
              <span className="text-xs font-mono ml-1" style={{ color: 'rgba(184, 230, 245, 0.4)', fontSize: 10 }}>
                -{d}m
              </span>
            </div>
          ))}
          {/* Sensor depth indicators */}
          {currentFrameData?.sensors.map((s) => {
            const segment = SEGMENTS.find(seg => seg.sensors.includes(s.sensor));
            const top = (Math.abs(s.depth) / 100) * 100;
            const isHighlighted = highlightedSensor === s.sensor;
            return (
              <div
                key={`depth-${s.sensor}`}
                className="absolute transition-all duration-300"
                style={{
                  top: `${top}%`,
                  left: '35%',
                  right: 4,
                  height: 3,
                  background: segment?.color || '#fff',
                  opacity: highlightedSensor && !isHighlighted ? 0.3 : 0.8,
                  boxShadow: isHighlighted ? `0 0 8px ${segment?.color}` : 'none',
                  borderRadius: 2,
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Segments */}
      {SEGMENTS.map((segment) => (
        <div
          key={segment.name}
          style={{ borderBottom: '1px solid rgba(184, 230, 245, 0.06)' }}
        >
          {/* Segment Header */}
          <div
            className="flex items-center gap-2 px-4 py-2"
            style={{ background: `${segment.color}15` }}
          >
            <div
              className="w-2 h-2 rounded-full"
              style={{ background: segment.color, boxShadow: `0 0 6px ${segment.color}` }}
            />
            <span
              className="text-sm font-bold tracking-wider uppercase"
              style={{ color: segment.color }}
            >
              {segment.name}
            </span>
            <span className="text-xs font-mono ml-auto" style={{ color: 'rgba(184, 230, 245, 0.3)' }}>
              {segment.sensors.length} SENSORS
            </span>
          </div>

          {/* Sensor Cards */}
          {segment.sensors.map((sensorName) => {
            const data = sensorDataMap.get(sensorName);
            if (!data) return null;

            const isHighlighted = highlightedSensor === sensorName;

            return (
              <div
                key={sensorName}
                className="mx-2 mb-1.5 rounded transition-all duration-200 cursor-pointer"
                style={{
                  background: isHighlighted ? `${segment.color}20` : 'rgba(0,0,0,0.2)',
                  border: `1px solid ${isHighlighted ? segment.color : 'rgba(184, 230, 245, 0.04)'}`,
                  padding: '8px 10px',
                }}
                onMouseEnter={() => onHighlightSensor(sensorName)}
                onMouseLeave={() => onHighlightSensor(null)}
              >
                {/* Sensor Name & Depth */}
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className="text-xs font-bold tracking-wider"
                    style={{ color: segment.color }}
                  >
                    {sensorName}
                  </span>
                  <div className="flex items-center gap-1">
                    <Thermometer size={10} style={{ color: 'rgba(184, 230, 245, 0.4)' }} />
                    <span className="text-xs font-mono" style={{ color: '#b8e6f5' }}>
                      {formatDepth(data.depth)}m
                    </span>
                  </div>
                </div>

                {/* Depth bar */}
                <div className="w-full h-1 rounded-full overflow-hidden mb-2" style={{ background: 'rgba(0,0,0,0.3)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${(Math.abs(data.depth) / 100) * 100}%`,
                      background: `linear-gradient(90deg, ${segment.color}80, ${segment.color})`,
                      boxShadow: `0 0 4px ${segment.color}`,
                    }}
                  />
                </div>

                {/* Attitude data grid */}
                <div className="grid grid-cols-3 gap-1">
                  <div className="flex items-center gap-1">
                    <Navigation size={9} style={{ color: 'rgba(184, 230, 245, 0.3)' }} />
                    <div>
                      <div className="text-xs" style={{ color: 'rgba(184, 230, 245, 0.35)', fontSize: 8, lineHeight: 1 }}>H</div>
                      <div className="text-xs font-mono" style={{ color: '#ffffff', fontSize: 10 }}>
                        {formatAngle(data.heading)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <ArrowDown size={9} style={{ color: 'rgba(184, 230, 245, 0.3)' }} />
                    <div>
                      <div className="text-xs" style={{ color: 'rgba(184, 230, 245, 0.35)', fontSize: 8, lineHeight: 1 }}>P</div>
                      <div className="text-xs font-mono" style={{ color: '#ffffff', fontSize: 10 }}>
                        {formatAngle(data.pitch)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <RotateCcw size={9} style={{ color: 'rgba(184, 230, 245, 0.3)' }} />
                    <div>
                      <div className="text-xs" style={{ color: 'rgba(184, 230, 245, 0.35)', fontSize: 8, lineHeight: 1 }}>R</div>
                      <div className="text-xs font-mono" style={{ color: '#ffffff', fontSize: 10 }}>
                        {formatAngle(data.roll)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
