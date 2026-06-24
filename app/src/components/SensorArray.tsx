import { useRef, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SEGMENTS } from '@/types';
import type { SensorState } from '@/types';

interface SensorArrayProps {
  sensorStates: Record<string, SensorState>;
  highlightedSensor: string | null;
}

function SensorRope({ state, highlighted }: { state: SensorState; highlighted: boolean }) {
  const tubeRef = useRef<THREE.Mesh>(null);

  const curve = useMemo(() => {
    return new THREE.CatmullRomCurve3(
      state.ropePoints.map(p => new THREE.Vector3(p.x, p.y, p.z)),
      false,
      'centripetal'
    );
  }, [state.ropePoints]);

  const geometry = useMemo(() => {
    return new THREE.TubeGeometry(curve, 20, 0.08, 6, false);
  }, [curve]);

  useFrame(() => {
    if (!tubeRef.current) return;
    const mat = tubeRef.current.material as THREE.MeshStandardMaterial;
    mat.opacity = highlighted ? 0.9 : 0.35;
    mat.emissiveIntensity = highlighted ? 0.5 : 0.1;
  });

  return (
    <mesh ref={tubeRef} geometry={geometry}>
      <meshStandardMaterial
        color="#4a7a8a"
        transparent
        opacity={0.35}
        emissive="#1a4a5a"
        emissiveIntensity={0.1}
      />
    </mesh>
  );
}

function DirectionArrow({ state }: { state: SensorState }) {
  const arrowRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!arrowRef.current) return;
    const h = (state.rotation.heading * Math.PI) / 180;
    const p = (state.rotation.pitch * Math.PI) / 180;

    arrowRef.current.position.set(
      state.position.x,
      state.position.y,
      state.position.z
    );

    const euler = new THREE.Euler(-p, h, 0, 'YXZ');
    arrowRef.current.quaternion.setFromEuler(euler);
  });

  return (
    <group ref={arrowRef}>
      <mesh position={[0, 0, 1.5]}>
        <cylinderGeometry args={[0.03, 0.12, 3, 6]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0, 0, 3.2]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.2, 0.5, 4]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
}

function RollArrow({ state, color }: { state: SensorState; color: string }) {
  const arrowRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!arrowRef.current) return;
    const h = (state.rotation.heading * Math.PI) / 180;
    const p = (state.rotation.pitch * Math.PI) / 180;
    const r = (state.rotation.roll * Math.PI) / 180;

    arrowRef.current.position.set(
      state.position.x,
      state.position.y,
      state.position.z
    );

    const euler = new THREE.Euler(-p, h, r, 'YXZ');
    arrowRef.current.quaternion.setFromEuler(euler);
  });

  return (
    <group ref={arrowRef}>
      <mesh position={[1.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.08, 2, 6]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[2.3, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.15, 0.4, 4]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

function SensorSphere({ state, color, highlighted }: { state: SensorState; color: string; highlighted: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (!meshRef.current) return;
    meshRef.current.position.set(
      state.position.x,
      state.position.y,
      state.position.z
    );

    const h = (state.rotation.heading * Math.PI) / 180;
    const p = (state.rotation.pitch * Math.PI) / 180;
    const r = (state.rotation.roll * Math.PI) / 180;
    const euler = new THREE.Euler(-p, h, r, 'YXZ');
    meshRef.current.quaternion.setFromEuler(euler);

    if (glowRef.current) {
      glowRef.current.position.set(
        state.position.x,
        state.position.y,
        state.position.z
      );
      const mat = glowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = highlighted ? 0.35 : 0.15;
    }
  });

  return (
    <group>
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.4, 16, 16]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={highlighted ? 1.2 : 0.6}
          metalness={0.3}
          roughness={0.4}
        />
      </mesh>
      <mesh ref={glowRef}>
        <sphereGeometry args={[0.8, 16, 16]} />
        <meshBasicMaterial color={color} transparent opacity={0.15} />
      </mesh>
    </group>
  );
}

function SegmentConnection({ states, segmentIndex }: { states: Record<string, SensorState>; segmentIndex: number }) {
  const segment = SEGMENTS[segmentIndex];
  const sensorNames = segment.sensors;
  const [lineObj] = useState(() => {
    const pts = sensorNames.map(() => new THREE.Vector3(0, -50, 0));
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: segment.color,
      transparent: true,
      opacity: 0.4,
    });
    return new THREE.Line(geo, mat);
  });

  useFrame(() => {
    const geo = lineObj.geometry;
    const points: THREE.Vector3[] = [];

    for (const name of sensorNames) {
      const state = states[name];
      if (state) {
        points.push(new THREE.Vector3(state.position.x, state.position.y, state.position.z));
      }
    }

    if (points.length >= 2) {
      geo.setFromPoints(points);
    }
  });

  if (sensorNames.length < 2) return null;

  return <primitive object={lineObj} />;
}

function SensorRing({ states }: { states: Record<string, SensorState> }) {
  const allNames = SEGMENTS.flatMap(s => s.sensors);
  const [lineObj] = useState(() => {
    const pts = allNames.map(() => new THREE.Vector3(0, -50, 0));
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: '#8ecdd5',
      transparent: true,
      opacity: 0.2,
    });
    return new THREE.Line(geo, mat);
  });

  useFrame(() => {
    const geo = lineObj.geometry;
    const points: THREE.Vector3[] = [];

    for (const segment of SEGMENTS) {
      for (const name of segment.sensors) {
        const state = states[name];
        if (state) {
          points.push(new THREE.Vector3(state.position.x, state.position.y, state.position.z));
        }
      }
    }

    if (points.length >= 2) {
      geo.setFromPoints(points);
    }
  });

  return <primitive object={lineObj} />;
}

export default function SensorArray({ sensorStates, highlightedSensor }: SensorArrayProps) {
  return (
    <group>
      {Object.entries(sensorStates).map(([name, state]) => {
        const segment = SEGMENTS.find(s => s.sensors.includes(name));
        const color = segment?.color || '#ffffff';

        return (
          <group key={name}>
            <SensorSphere
              state={state}
              color={color}
              highlighted={highlightedSensor === name}
            />
            <SensorRope state={state} highlighted={highlightedSensor === name} />
            <DirectionArrow state={state} />
            <RollArrow state={state} color={color} />
          </group>
        );
      })}

      {SEGMENTS.map((_, i) => (
        <SegmentConnection key={`seg-${i}`} states={sensorStates} segmentIndex={i} />
      ))}

      <SensorRing states={sensorStates} />
    </group>
  );
}
