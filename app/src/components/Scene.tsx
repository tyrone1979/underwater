import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import UnderwaterEnvironment from './UnderwaterEnvironment';
import SensorArray from './SensorArray';
import type { SensorState } from '@/types';

interface SceneProps {
  sensorStates: Record<string, SensorState>;
  highlightedSensor: string | null;
}

export default function Scene({ sensorStates, highlightedSensor }: SceneProps) {
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 1 }}>
      <Canvas
        camera={{
          position: [30, -20, 50],
          fov: 50,
          near: 0.1,
          far: 300,
        }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          gl.setClearColor('#020b14');
          gl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        }}
      >
        <Suspense fallback={null}>
          <UnderwaterEnvironment />
          <SensorArray
            sensorStates={sensorStates}
            highlightedSensor={highlightedSensor}
          />
        </Suspense>
        <OrbitControls
          enablePan
          enableZoom
          enableRotate
          target={[0, -50, 0]}
          minDistance={15}
          maxDistance={120}
          minPolarAngle={0}
          maxPolarAngle={Math.PI * 0.85}
          rotateSpeed={0.5}
          zoomSpeed={0.8}
          panSpeed={0.5}
        />
      </Canvas>
    </div>
  );
}
