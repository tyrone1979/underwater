export interface SensorData {
  time: string;
  location: string;
  sensor: string;
  depth: number;
  heading: number;
  pitch: number;
  roll: number;
}

export interface SensorFrame {
  timestamp: string;
  sensors: SensorData[];
}

export interface SegmentConfig {
  name: string;
  color: string;
  sensors: string[];
  baseX: number;
  baseZ: number;
}

export interface SensorState {
  position: { x: number; y: number; z: number };
  velocity: { x: number; y: number; z: number };
  rotation: { heading: number; pitch: number; roll: number };
  targetPosition: { x: number; y: number; z: number };
  targetRotation: { heading: number; pitch: number; roll: number };
  depthRatio: number;
  anchorPosition: { x: number; y: number; z: number };
  ropePoints: { x: number; y: number; z: number }[];
}

export const SEGMENTS: SegmentConfig[] = [
  { name: 'L15', color: '#ff3333', sensors: ['Y23_T23', 'Y24_T24'], baseX: -10, baseZ: -10 },
  { name: 'L16', color: '#ff8800', sensors: ['Y25_T25', 'Y26_T26'], baseX: 0, baseZ: -10 },
  { name: 'L17', color: '#00cc66', sensors: ['Y27_T27', 'Y28_T28'], baseX: 10, baseZ: -10 },
  { name: 'L18', color: '#3366ff', sensors: ['Y29_T29', 'Y30_T30'], baseX: 15, baseZ: 0 },
];

export const SENSOR_POSITIONS: Record<string, { ratio: number; baseDepth: number; x: number; z: number }> = {
  Y23_T23: { ratio: 1/3, baseDepth: -60, x: -10, z: -10 },
  Y24_T24: { ratio: 2/3, baseDepth: -60, x: -10, z: -10 },
  Y25_T25: { ratio: 1/3, baseDepth: -65, x: 0, z: -10 },
  Y26_T26: { ratio: 2/3, baseDepth: -70, x: 0, z: -10 },
  Y27_T27: { ratio: 1/3, baseDepth: -75, x: 10, z: -10 },
  Y28_T28: { ratio: 2/3, baseDepth: -80, x: 10, z: -10 },
  Y29_T29: { ratio: 1/3, baseDepth: -85, x: 15, z: 0 },
  Y30_T30: { ratio: 2/3, baseDepth: -85, x: 15, z: 0 },
};

export const PHYSICS = {
  SPRING_K: 0.15,
  DAMPING: 0.92,
  NOISE_SCALE: 0.3,
  DRIFT_SCALE: 2.0,
  BUOYANCY: 0.05,
  SEND_INTERVAL: 50,
  LERP_FACTOR: 0.1,
};
