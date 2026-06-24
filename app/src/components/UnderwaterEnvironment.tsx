import { useRef, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function Surface() {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uOpacity: { value: 0.35 },
  }), []);

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      <planeGeometry args={[200, 200, 64, 64]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        transparent
        side={THREE.DoubleSide}
        vertexShader={`
          uniform float uTime;
          varying vec2 vUv;
          varying float vElevation;
          void main() {
            vUv = uv;
            vec3 pos = position;
            float wave1 = sin(pos.x * 0.05 + uTime * 0.5) * 0.5;
            float wave2 = sin(pos.z * 0.08 + uTime * 0.3) * 0.3;
            float wave3 = sin((pos.x + pos.z) * 0.03 + uTime * 0.2) * 0.4;
            pos.y += wave1 + wave2 + wave3;
            vElevation = pos.y;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `}
        fragmentShader={`
          uniform float uOpacity;
          varying vec2 vUv;
          varying float vElevation;
          void main() {
            vec3 deepColor = vec3(0.02, 0.15, 0.3);
            vec3 lightColor = vec3(0.1, 0.4, 0.6);
            float mixFactor = (vElevation + 1.0) * 0.5;
            vec3 color = mix(deepColor, lightColor, mixFactor);
            float alpha = uOpacity * (1.0 - length(vUv - 0.5) * 0.5);
            gl_FragColor = vec4(color, alpha);
          }
        `}
      />
    </mesh>
  );
}

function Seabed() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -100, 0]} receiveShadow>
      <planeGeometry args={[200, 200, 64, 64]} />
      <meshStandardMaterial
        color="#1a1408"
        roughness={0.95}
        metalness={0.0}
      />
    </mesh>
  );
}

function DepthGrid() {
  return (
    <group>
      {Array.from({ length: 11 }, (_, i) => {
        const y = -i * 10;
        return (
          <gridHelper
            key={`grid-${i}`}
            args={[120, 12, '#0a2538', '#0a1a25']}
            position={[0, y, 0]}
          />
        );
      })}
    </group>
  );
}

function CurrentParticles() {
  const pointsRef = useRef<THREE.Points>(null);
  const count = 3000;

  const [geo] = useState(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 200;
      positions[i * 3 + 1] = -Math.random() * 100;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 200;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geometry;
  });

  const speeds = useMemo(() => {
    const spd = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      spd[i] = 0.2 + Math.random() * 0.5;
    }
    return spd;
  }, []);

  useFrame((state) => {
    if (!pointsRef.current) return;
    const time = state.clock.elapsedTime;
    const posArr = geo.attributes.position.array as Float32Array;

    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      const iy = i * 3 + 1;
      const iz = i * 3 + 2;

      posArr[ix] += Math.sin(time * 0.1 + posArr[iy] * 0.02) * speeds[i] * 0.02;
      posArr[iy] += Math.cos(time * 0.15 + posArr[ix] * 0.01) * 0.005;
      posArr[iz] += Math.cos(time * 0.12 + posArr[ix] * 0.02) * speeds[i] * 0.02;

      if (posArr[ix] > 100) posArr[ix] = -100;
      if (posArr[ix] < -100) posArr[ix] = 100;
      if (posArr[iy] > 0) posArr[iy] = -100;
      if (posArr[iy] < -100) posArr[iy] = 0;
      if (posArr[iz] > 100) posArr[iz] = -100;
      if (posArr[iz] < -100) posArr[iz] = 100;
    }
    geo.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geo}>
      <pointsMaterial
        size={0.15}
        color="#8ecdd5"
        transparent
        opacity={0.6}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

function Bubbles() {
  const pointsRef = useRef<THREE.Points>(null);
  const count = 500;

  const [geo] = useState(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 80;
      positions[i * 3 + 1] = -Math.random() * 95;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 80;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geometry;
  });

  const speeds = useMemo(() => {
    return Array.from({ length: count }, () => 0.3 + Math.random() * 1.5);
  }, []);

  const wobble = useMemo(() => {
    return Array.from({ length: count }, () => Math.random() * Math.PI * 2);
  }, []);

  useFrame((state) => {
    if (!pointsRef.current) return;
    const time = state.clock.elapsedTime;
    const posArr = geo.attributes.position.array as Float32Array;

    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      posArr[ix + 1] += speeds[i] * 0.03;
      posArr[ix] += Math.sin(time * 2 + wobble[i]) * 0.01;
      posArr[ix + 2] += Math.cos(time * 1.5 + wobble[i]) * 0.01;

      if (posArr[ix + 1] > -0.5) {
        posArr[ix] = (Math.random() - 0.5) * 80;
        posArr[ix + 1] = -95;
        posArr[ix + 2] = (Math.random() - 0.5) * 80;
      }
    }
    geo.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geo}>
      <pointsMaterial
        size={0.2}
        color="#b8e6f5"
        transparent
        opacity={0.4}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

function GodRays() {
  const raysRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!raysRef.current) return;
    raysRef.current.rotation.y = state.clock.elapsedTime * 0.02;
  });

  return (
    <group ref={raysRef}>
      {Array.from({ length: 5 }, (_, i) => {
        const angle = (i / 5) * Math.PI * 2;
        return (
          <mesh
            key={`ray-${i}`}
            position={[
              Math.cos(angle) * 5,
              -30,
              Math.sin(angle) * 5,
            ]}
            rotation={[0, -angle, 0.1]}
          >
            <coneGeometry args={[8, 60, 4, 1, true]} />
            <meshBasicMaterial
              color="#1a4a6a"
              transparent
              opacity={0.04}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        );
      })}
    </group>
  );
}

export default function UnderwaterEnvironment() {
  return (
    <group>
      <ambientLight intensity={0.15} color="#0a3040" />
      <directionalLight
        position={[10, 5, 10]}
        intensity={0.8}
        color="#b8e6f5"
        castShadow
      />
      <pointLight position={[0, -50, 0]} intensity={0.3} color="#0a5060" distance={80} />
      <fog attach="fog" args={['#020b14', 20, 120]} />
      <Surface />
      <Seabed />
      <DepthGrid />
      <CurrentParticles />
      <Bubbles />
      <GodRays />
    </group>
  );
}
