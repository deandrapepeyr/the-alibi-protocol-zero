import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SceneMode } from '../types/game';

interface DustParticlesProps {
  sceneMode: SceneMode;
  count?: number;
}

export function DustParticles({ sceneMode, count = 240 }: DustParticlesProps) {
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, speeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const spd = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Spread dust across the interrogation room and near the doorway
      pos[i * 3] = (Math.random() - 0.5) * 8.5;
      pos[i * 3 + 1] = 0.25 + Math.random() * 3.8;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 9.5 + 1.0;
      spd[i] = 0.04 + Math.random() * 0.08;
    }

    return { positions: pos, speeds: spd };
  }, [count]);

  // Soft circular alpha sprite for subtle floating dust motes
  const spriteTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      grad.addColorStop(0, 'rgba(255, 240, 210, 0.9)');
      grad.addColorStop(0.4, 'rgba(255, 220, 170, 0.35)');
      grad.addColorStop(1, 'rgba(255, 220, 170, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 32, 32);
    }
    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }, []);

  useFrame(({ clock }, delta) => {
    if (!pointsRef.current) return;
    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();
    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      arr[idx] += Math.sin(t * 0.4 + i) * 0.0008;
      arr[idx + 1] += speeds[i] * dt * 0.25;
      arr[idx + 2] += Math.cos(t * 0.35 + i * 1.7) * 0.0008;

      if (arr[idx + 1] > 4.1) {
        arr[idx + 1] = 0.25;
      }
    }
    posAttr.needsUpdate = true;
  });

  const particleColor =
    sceneMode === 'emergency' || sceneMode === 'reveal' ? '#ff6b7a' : '#e8c488';

  return (
    <points ref={pointsRef} name="dust-particles">
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        map={spriteTexture}
        color={particleColor}
        size={0.055}
        transparent
        opacity={0.42}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}
