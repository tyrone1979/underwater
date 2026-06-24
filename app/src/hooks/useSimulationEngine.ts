import { useState, useCallback, useRef, useEffect } from 'react';
import { createNoise3D } from 'simplex-noise';
import { SENSOR_POSITIONS, PHYSICS } from '@/types';
import type { SensorFrame, SensorState } from '@/types';

const noise3D = createNoise3D();

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function createInitialState(): Record<string, SensorState> {
  const state: Record<string, SensorState> = {};
  for (const [sensor, pos] of Object.entries(SENSOR_POSITIONS)) {
    state[sensor] = {
      position: { x: pos.x, y: pos.baseDepth, z: pos.z },
      velocity: { x: 0, y: 0, z: 0 },
      rotation: { heading: 0, pitch: 0, roll: 0 },
      targetPosition: { x: pos.x, y: pos.baseDepth, z: pos.z },
      targetRotation: { heading: 0, pitch: 0, roll: 0 },
      depthRatio: Math.abs(pos.baseDepth) / 100,
      anchorPosition: { x: pos.x, y: -5, z: pos.z },
      ropePoints: [
        { x: pos.x, y: -5, z: pos.z },
        { x: pos.x, y: pos.baseDepth / 2, z: pos.z },
        { x: pos.x, y: pos.baseDepth, z: pos.z },
      ],
    };
  }
  return state;
}

export function useSimulationEngine(frames: SensorFrame[]) {
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [sensorStates, setSensorStates] = useState<Record<string, SensorState>>(createInitialState);
  const [highlightedSensor, setHighlightedSensor] = useState<string | null>(null);
  const animationRef = useRef<number>(0);
  const lastUpdateRef = useRef<number>(0);
  const frameRef = useRef(0);
  const isPlayingRef = useRef(true);
  const speedRef = useRef(1);

  useEffect(() => {
    frameRef.current = currentFrame;
  }, [currentFrame]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  const updateSensorStates = useCallback((frameIndex: number) => {
    if (frameIndex >= frames.length) return;
    const frame = frames[frameIndex];

    setSensorStates(prev => {
      const next = { ...prev };
      for (const sensorData of frame.sensors) {
        const pos = SENSOR_POSITIONS[sensorData.sensor];
        if (!pos || !prev[sensorData.sensor]) continue;

        const state = { ...prev[sensorData.sensor] };
        const headingRad = (sensorData.heading * Math.PI) / 180;
        const pitchRad = (sensorData.pitch * Math.PI) / 180;

        const driftX = Math.sin(headingRad) * Math.cos(pitchRad) * PHYSICS.DRIFT_SCALE * 0.3;
        const driftZ = Math.cos(headingRad) * Math.cos(pitchRad) * PHYSICS.DRIFT_SCALE * 0.3;

        state.targetPosition = {
          x: pos.x + driftX,
          y: sensorData.depth,
          z: pos.z + driftZ,
        };
        state.targetRotation = {
          heading: sensorData.heading,
          pitch: sensorData.pitch,
          roll: sensorData.roll,
        };
        state.depthRatio = Math.abs(sensorData.depth) / 100;

        next[sensorData.sensor] = state;
      }
      return next;
    });
  }, [frames]);

  useEffect(() => {
    if (frames.length > 0) {
      updateSensorStates(0);
    }
  }, [frames, updateSensorStates]);

  const physicsLoop = useCallback((timestamp: number) => {
    const dt = lastUpdateRef.current ? timestamp - lastUpdateRef.current : 16;
    lastUpdateRef.current = timestamp;

    if (isPlayingRef.current && frames.length > 0) {
      const interval = PHYSICS.SEND_INTERVAL / speedRef.current;
      if (timestamp % Math.max(interval, 1) < dt + 1) {
        const next = frameRef.current + 1;
        if (next < frames.length) {
          frameRef.current = next;
          setCurrentFrame(next);
          updateSensorStates(next);
        } else {
          isPlayingRef.current = false;
          setIsPlaying(false);
        }
      }
    }

    setSensorStates(prev => {
      const next = { ...prev };
      const time = timestamp * 0.001;

      for (const [sensorName, state] of Object.entries(prev)) {
        const s = { ...state };

        const nx = noise3D(time * 0.3, 0, parseInt(sensorName.slice(1)) * 0.5) * PHYSICS.NOISE_SCALE;
        const ny = noise3D(0, time * 0.2, parseInt(sensorName.slice(1)) * 0.5) * PHYSICS.NOISE_SCALE * 0.5;
        const nz = noise3D(time * 0.3, time * 0.2, parseInt(sensorName.slice(1)) * 0.5) * PHYSICS.NOISE_SCALE;

        s.velocity.x += (s.targetPosition.x - s.position.x) * PHYSICS.SPRING_K + nx;
        s.velocity.y += (s.targetPosition.y - s.position.y) * PHYSICS.SPRING_K + ny + PHYSICS.BUOYANCY;
        s.velocity.z += (s.targetPosition.z - s.position.z) * PHYSICS.SPRING_K + nz;

        s.velocity.x *= PHYSICS.DAMPING;
        s.velocity.y *= PHYSICS.DAMPING;
        s.velocity.z *= PHYSICS.DAMPING;

        s.position.x += s.velocity.x * 0.1;
        s.position.y += s.velocity.y * 0.1;
        s.position.z += s.velocity.z * 0.1;

        s.rotation.heading = lerp(s.rotation.heading, s.targetRotation.heading, PHYSICS.LERP_FACTOR);
        s.rotation.pitch = lerp(s.rotation.pitch, s.targetRotation.pitch, PHYSICS.LERP_FACTOR);
        s.rotation.roll = lerp(s.rotation.roll, s.targetRotation.roll, PHYSICS.LERP_FACTOR);

        const midX = (s.anchorPosition.x + s.position.x) / 2 + nx * 2;
        const midY = (s.anchorPosition.y + s.position.y) / 2 + ny * 2;
        const midZ = (s.anchorPosition.z + s.position.z) / 2 + nz * 2;

        s.ropePoints = [
          { ...s.anchorPosition },
          { x: midX, y: midY, z: midZ },
          { ...s.position },
        ];

        next[sensorName] = s;
      }
      return next;
    });

    animationRef.current = requestAnimationFrame(physicsLoop);
  }, [frames, updateSensorStates]);

  useEffect(() => {
    if (frames.length > 0) {
      animationRef.current = requestAnimationFrame(physicsLoop);
    }
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [frames, physicsLoop]);

  const togglePlay = useCallback(() => {
    setIsPlaying(prev => {
      const next = !prev;
      isPlayingRef.current = next;
      return next;
    });
  }, []);

  const stop = useCallback(() => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    frameRef.current = 0;
    setCurrentFrame(0);
    updateSensorStates(0);
  }, [updateSensorStates]);

  const seek = useCallback((frame: number) => {
    const clamped = Math.max(0, Math.min(frame, frames.length - 1));
    frameRef.current = clamped;
    setCurrentFrame(clamped);
    updateSensorStates(clamped);
  }, [frames.length, updateSensorStates]);

  const changeSpeed = useCallback((s: number) => {
    speedRef.current = s;
    setSpeed(s);
  }, []);

  const currentFrameData = frames[currentFrame] || null;

  return {
    currentFrame,
    totalFrames: frames.length,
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
  };
}
