import { useMemo } from 'react';
import { SEGMENTS, SENSOR_POSITIONS } from '@/types';
import type { SensorFrame } from '@/types';

export interface DepthTrendPoint {
  timestamp: string;
  [sensorName: string]: string | number;
}

export interface AttitudePoint {
  timestamp: string;
  heading: number;
  pitch: number;
  roll: number;
  sensor: string;
}

export interface SensorStats {
  sensor: string;
  segment: string;
  color: string;
  avgDepth: number;
  minDepth: number;
  maxDepth: number;
  stdDepth: number;
  avgHeading: number;
  avgPitch: number;
  avgRoll: number;
  headingRange: number;
  pitchRange: number;
  rollRange: number;
}

export interface CorrelationPoint {
  sensor: string;
  depthStability: number;
  headingVariance: number;
  pitchVariance: number;
  rollVariance: number;
  overallActivity: number;
  color: string;
}

function getStandardDeviation(values: number[]): number {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

function normalizeAngle(angle: number): number {
  let a = ((angle % 360) + 360) % 360;
  if (a > 180) a -= 360;
  return a;
}

export function useDashboardData(frames: SensorFrame[]) {
  const depthTrendData = useMemo((): DepthTrendPoint[] => {
    return frames.map((frame) => {
      const point: DepthTrendPoint = { timestamp: frame.timestamp };
      for (const sensor of frame.sensors) {
        point[sensor.sensor] = Math.abs(sensor.depth);
      }
      return point;
    });
  }, [frames]);

  const attitudeData = useMemo((): Record<string, AttitudePoint[]> => {
    const data: Record<string, AttitudePoint[]> = {};
    for (const frame of frames) {
      for (const sensor of frame.sensors) {
        if (!data[sensor.sensor]) data[sensor.sensor] = [];
        data[sensor.sensor].push({
          timestamp: frame.timestamp,
          heading: normalizeAngle(sensor.heading),
          pitch: sensor.pitch,
          roll: sensor.roll,
          sensor: sensor.sensor,
        });
      }
    }
    return data;
  }, [frames]);

  const allSensorsAttitude = useMemo((): AttitudePoint[] => {
    const result: AttitudePoint[] = [];
    for (const frame of frames) {
      for (const sensor of frame.sensors) {
        result.push({
          timestamp: frame.timestamp,
          heading: normalizeAngle(sensor.heading),
          pitch: sensor.pitch,
          roll: sensor.roll,
          sensor: sensor.sensor,
        });
      }
    }
    return result;
  }, [frames]);

  const sensorStats = useMemo((): SensorStats[] => {
    const stats: SensorStats[] = [];
    const sensorNames = Object.keys(SENSOR_POSITIONS);

    for (const name of sensorNames) {
      const segment = SEGMENTS.find((s) => s.sensors.includes(name));
      if (!segment) continue;

      const depths: number[] = [];
      const headings: number[] = [];
      const pitches: number[] = [];
      const rolls: number[] = [];

      for (const frame of frames) {
        const sensor = frame.sensors.find((s) => s.sensor === name);
        if (sensor) {
          depths.push(Math.abs(sensor.depth));
          headings.push(normalizeAngle(sensor.heading));
          pitches.push(sensor.pitch);
          rolls.push(sensor.roll);
        }
      }

      if (depths.length === 0) continue;

      const minH = Math.min(...headings);
      const maxH = Math.max(...headings);
      const minP = Math.min(...pitches);
      const maxP = Math.max(...pitches);
      const minR = Math.min(...rolls);
      const maxR = Math.max(...rolls);

      stats.push({
        sensor: name,
        segment: segment.name,
        color: segment.color,
        avgDepth: depths.reduce((a, b) => a + b, 0) / depths.length,
        minDepth: Math.min(...depths),
        maxDepth: Math.max(...depths),
        stdDepth: getStandardDeviation(depths),
        avgHeading: headings.reduce((a, b) => a + b, 0) / headings.length,
        avgPitch: pitches.reduce((a, b) => a + b, 0) / pitches.length,
        avgRoll: rolls.reduce((a, b) => a + b, 0) / rolls.length,
        headingRange: maxH - minH,
        pitchRange: maxP - minP,
        rollRange: maxR - minR,
      });
    }
    return stats;
  }, [frames]);

  const correlationData = useMemo((): CorrelationPoint[] => {
    return sensorStats.map((s) => ({
      sensor: s.sensor,
      depthStability: Math.max(0, 100 - s.stdDepth * 10),
      headingVariance: Math.min(100, s.headingRange),
      pitchVariance: Math.min(100, s.pitchRange),
      rollVariance: Math.min(100, s.rollRange),
      overallActivity: Math.min(100, (s.headingRange + s.pitchRange + s.rollRange) / 3),
      color: s.color,
    }));
  }, [sensorStats]);

  const globalStats = useMemo(() => {
    if (sensorStats.length === 0) return null;

    const allDepths = sensorStats.map((s) => s.avgDepth);
    const allHeadings = sensorStats.map((s) => s.avgHeading);
    const allPitches = sensorStats.map((s) => s.avgPitch);
    const allRolls = sensorStats.map((s) => s.avgRoll);

    return {
      avgDepthAll: allDepths.reduce((a, b) => a + b, 0) / allDepths.length,
      maxDepthAll: Math.max(...sensorStats.map((s) => s.maxDepth)),
      minDepthAll: Math.min(...sensorStats.map((s) => s.minDepth)),
      depthStdAll: getStandardDeviation(allDepths),
      avgHeadingAll: allHeadings.reduce((a, b) => a + b, 0) / allHeadings.length,
      avgPitchAll: allPitches.reduce((a, b) => a + b, 0) / allPitches.length,
      avgRollAll: allRolls.reduce((a, b) => a + b, 0) / allRolls.length,
      totalFrames: frames.length,
      totalSensors: sensorStats.length,
    };
  }, [sensorStats, frames]);

  const radarData = useMemo(() => {
    if (sensorStats.length === 0) return [];

    const maxDepth = Math.max(...sensorStats.map((s) => s.avgDepth));
    const maxHeadingRange = Math.max(...sensorStats.map((s) => s.headingRange), 1);
    const maxPitchRange = Math.max(...sensorStats.map((s) => s.pitchRange), 1);
    const maxRollRange = Math.max(...sensorStats.map((s) => s.rollRange), 1);

    return sensorStats.map((s) => ({
      sensor: s.sensor,
      color: s.color,
      depth: (s.avgDepth / maxDepth) * 100,
      stability: Math.max(0, 100 - s.stdDepth * 10),
      headingActivity: (s.headingRange / maxHeadingRange) * 100,
      pitchActivity: (s.pitchRange / maxPitchRange) * 100,
      rollActivity: (s.rollRange / maxRollRange) * 100,
    }));
  }, [sensorStats]);

  const depthHeatmapData = useMemo(() => {
    return sensorStats.map((s) => ({
      sensor: s.sensor,
      segment: s.segment,
      color: s.color,
      avgDepth: s.avgDepth,
      minDepth: s.minDepth,
      maxDepth: s.maxDepth,
      range: s.maxDepth - s.minDepth,
    }));
  }, [sensorStats]);

  return {
    depthTrendData,
    attitudeData,
    allSensorsAttitude,
    sensorStats,
    correlationData,
    globalStats,
    radarData,
    depthHeatmapData,
  };
}
