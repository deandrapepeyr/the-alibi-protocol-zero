import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface BlastDoorProps {
  openProgress: number; // 0 = closed, 1 = open
  isShaking?: boolean;
}

/**
 * Modern Dark Smoked-Glass & Brushed-Metal VIP Lounge Double Sliding Doors
 */
export function BlastDoor({ openProgress, isShaking = false }: BlastDoorProps) {
  const leftLeafRef = useRef<THREE.Group>(null);
  const rightLeafRef = useRef<THREE.Group>(null);
  const currentOpenRef = useRef(0);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();
    currentOpenRef.current = THREE.MathUtils.lerp(
      currentOpenRef.current,
      openProgress,
      1 - Math.exp(-dt * 4.5)
    );

    const shake = isShaking ? Math.sin(t * 48) * 0.018 + Math.cos(t * 71) * 0.01 : 0;
    const slideOffset = currentOpenRef.current * 1.28;
    if (leftLeafRef.current) {
      leftLeafRef.current.position.x = -0.64 - slideOffset + shake;
    }
    if (rightLeafRef.current) {
      rightLeafRef.current.position.x = 0.64 + slideOffset - shake;
    }
  });

  const isUnlocked = openProgress > 0.05;

  return (
    <group position={[0, 0, 6.0]} name="vip-glass-doors">
      {/* Brushed obsidian-metal perimeter frame */}
      <mesh position={[-1.36, 1.5, 0]}>
        <boxGeometry args={[0.16, 3.05, 0.44]} />
        <meshStandardMaterial color="#1f2430" roughness={0.32} metalness={0.88} />
      </mesh>
      <mesh position={[1.36, 1.5, 0]}>
        <boxGeometry args={[0.16, 3.05, 0.44]} />
        <meshStandardMaterial color="#1f2430" roughness={0.32} metalness={0.88} />
      </mesh>
      <mesh position={[0, 3.05, 0]}>
        <boxGeometry args={[2.88, 0.18, 0.46]} />
        <meshStandardMaterial color="#1f2430" roughness={0.32} metalness={0.88} />
      </mesh>
      {/* Brushed-metal door threshold sill raised slightly (y = 0.018) to avoid Z-fighting */}
      <mesh position={[0, 0.018, 0]} receiveShadow>
        <boxGeometry args={[2.88, 0.036, 0.48]} />
        <meshStandardMaterial color="#232836" roughness={0.34} metalness={0.85} />
      </mesh>

      {/* Sleek horizontal status LED above doorway */}
      <mesh position={[0, 3.05, 0.24]}>
        <boxGeometry args={[0.85, 0.045, 0.03]} />
        <meshStandardMaterial
          color={isUnlocked ? '#f0b254' : '#ff1e38'}
          emissive={isUnlocked ? '#f0b254' : '#ff1e38'}
          emissiveIntensity={2.2}
        />
      </mesh>

      {/* Left modern smoked-glass & metal sliding door */}
      <group ref={leftLeafRef} position={[-0.64, 1.5, 0]}>
        {/* Outer brushed-metal frame */}
        <mesh position={[0, 1.4, 0]}>
          <boxGeometry args={[1.26, 0.14, 0.1]} />
          <meshStandardMaterial color="#1a1f2b" roughness={0.34} metalness={0.86} />
        </mesh>
        <mesh position={[0, -1.4, 0]}>
          <boxGeometry args={[1.26, 0.16, 0.1]} />
          <meshStandardMaterial color="#1a1f2b" roughness={0.34} metalness={0.86} />
        </mesh>
        <mesh position={[-0.57, 0, 0]}>
          <boxGeometry args={[0.12, 2.94, 0.1]} />
          <meshStandardMaterial color="#1a1f2b" roughness={0.34} metalness={0.86} />
        </mesh>
        <mesh position={[0.57, 0, 0]}>
          <boxGeometry args={[0.12, 2.94, 0.1]} />
          <meshStandardMaterial color="#1a1f2b" roughness={0.34} metalness={0.86} />
        </mesh>

        {/* Dark smoked reflective glass inset */}
        <mesh>
          <boxGeometry args={[1.04, 2.66, 0.045]} />
          <meshPhysicalMaterial
            color="#070a12"
            roughness={0.08}
            metalness={0.75}
            transparent
            opacity={0.84}
          />
        </mesh>

        {/* Sleek illuminated vertical handle strip */}
        <mesh position={[0.54, 0, 0.065]}>
          <boxGeometry args={[0.03, 1.05, 0.03]} />
          <meshStandardMaterial
            color={isUnlocked ? '#e6a84c' : '#dc2626'}
            emissive={isUnlocked ? '#e6a84c' : '#dc2626'}
            emissiveIntensity={1.8}
          />
        </mesh>
      </group>

      {/* Right modern smoked-glass & metal sliding door */}
      <group ref={rightLeafRef} position={[0.64, 1.5, 0]}>
        <mesh position={[0, 1.4, 0]}>
          <boxGeometry args={[1.26, 0.14, 0.1]} />
          <meshStandardMaterial color="#1a1f2b" roughness={0.34} metalness={0.86} />
        </mesh>
        <mesh position={[0, -1.4, 0]}>
          <boxGeometry args={[1.26, 0.16, 0.1]} />
          <meshStandardMaterial color="#1a1f2b" roughness={0.34} metalness={0.86} />
        </mesh>
        <mesh position={[-0.57, 0, 0]}>
          <boxGeometry args={[0.12, 2.94, 0.1]} />
          <meshStandardMaterial color="#1a1f2b" roughness={0.34} metalness={0.86} />
        </mesh>
        <mesh position={[0.57, 0, 0]}>
          <boxGeometry args={[0.12, 2.94, 0.1]} />
          <meshStandardMaterial color="#1a1f2b" roughness={0.34} metalness={0.86} />
        </mesh>

        {/* Dark smoked reflective glass inset */}
        <mesh>
          <boxGeometry args={[1.04, 2.66, 0.045]} />
          <meshPhysicalMaterial
            color="#070a12"
            roughness={0.08}
            metalness={0.75}
            transparent
            opacity={0.84}
          />
        </mesh>

        {/* Sleek illuminated vertical handle strip */}
        <mesh position={[-0.54, 0, 0.065]}>
          <boxGeometry args={[0.03, 1.05, 0.03]} />
          <meshStandardMaterial
            color={isUnlocked ? '#e6a84c' : '#dc2626'}
            emissive={isUnlocked ? '#e6a84c' : '#dc2626'}
            emissiveIntensity={1.8}
          />
        </mesh>
      </group>
    </group>
  );
}
