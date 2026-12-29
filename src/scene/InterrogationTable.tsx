import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TABLE_HEIGHT } from '../config/subjects';
import { SceneMode, SubjectConfig, SubjectId, SubjectRuntimeState } from '../types/game';

interface InterrogationTableProps {
  subjectConfigs: SubjectConfig[];
  tableRadius: number;
  subjects: Record<SubjectId, SubjectRuntimeState>;
  sceneMode: SceneMode;
  spotlightTarget: SubjectId;
  activeTurnSubjectId: SubjectId | null;
  jammedSubjectId: SubjectId | null;
}

interface SeatIndicatorProps {
  config: SubjectConfig;
  state: SubjectRuntimeState;
  sceneMode: SceneMode;
  isTargeted: boolean;
  isActiveTurn: boolean;
  isJammed: boolean;
}

function SeatIndicator({
  config,
  state,
  sceneMode,
  isTargeted,
  isActiveTurn,
  isJammed,
}: SeatIndicatorProps) {
  const ledMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!ledMatRef.current) return;

    if (!state.isLit) {
      ledMatRef.current.color.set('#1f1a18');
      ledMatRef.current.emissive.set('#000000');
      ledMatRef.current.emissiveIntensity = 0;
      if (lightRef.current) lightRef.current.intensity = 0;
      return;
    }

    const isAnomalyAlert =
      isJammed ||
      ((sceneMode === 'emergency' ||
        sceneMode === 'wrong_vote' ||
        sceneMode === 'kill_reveal' ||
        sceneMode === 'reveal') &&
        isTargeted);

    if (isAnomalyAlert) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 14);
      ledMatRef.current.color.set('#ff1e38');
      ledMatRef.current.emissive.set('#ff1e38');
      ledMatRef.current.emissiveIntensity = 1.6 + pulse * 2.8;
      if (lightRef.current) {
        lightRef.current.color.set('#ff1e38');
        lightRef.current.intensity = 0.65 + pulse * 1.1;
      }
    } else if (state.isTyping) {
      const blink = Math.sin(t * 11.5) > 0 ? 1 : 0.2;
      ledMatRef.current.color.set('#ffd27d');
      ledMatRef.current.emissive.set('#ffd27d');
      ledMatRef.current.emissiveIntensity = 0.6 + blink * 2.6;
      if (lightRef.current) {
        lightRef.current.color.set('#ffd27d');
        lightRef.current.intensity = 0.25 + blink * 0.85;
      }
    } else if (isActiveTurn && sceneMode === 'main') {
      // Soft luminous glow when it's this subject's turn to speak
      const glow = 0.75 + 0.25 * Math.sin(t * 3.5);
      ledMatRef.current.color.set('#f5be5b');
      ledMatRef.current.emissive.set('#f5be5b');
      ledMatRef.current.emissiveIntensity = 1.8 * glow;
      if (lightRef.current) {
        lightRef.current.color.set('#f5be5b');
        lightRef.current.intensity = 0.55 * glow;
      }
    } else {
      const breathe = 0.85 + 0.15 * Math.sin(t * 2.0 + config.seatIndex);
      const col = sceneMode === 'emergency' ? '#8c1d28' : '#c98a2b';
      ledMatRef.current.color.set(col);
      ledMatRef.current.emissive.set(col);
      ledMatRef.current.emissiveIntensity = 0.9 * breathe;
      if (lightRef.current) {
        lightRef.current.color.set(col);
        lightRef.current.intensity = 0.25 * breathe;
      }
    }
  });

  return (
    <group
      position={config.indicatorPosition}
      rotation={[0, config.angleRad, 0]}
    >
      {/* Sleek obsidian-brass tabletop console */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.3, 0.026, 0.1]} />
        <meshStandardMaterial color="#191d28" roughness={0.3} metalness={0.85} />
      </mesh>
      {/* Glowing LED light bar */}
      <mesh position={[0, 0.017, 0]}>
        <boxGeometry args={[0.24, 0.012, 0.032]} />
        <meshStandardMaterial
          ref={ledMatRef}
          color="#1f1a18"
          emissive="#000000"
          emissiveIntensity={0}
          roughness={0.2}
        />
      </mesh>
      <pointLight
        ref={lightRef}
        position={[0, 0.09, 0]}
        intensity={0}
        distance={1.35}
        decay={2}
      />
    </group>
  );
}

/** Modern Upholstered Midnight Lounge Chair */
function LoungeChair({ config }: { config: SubjectConfig }) {
  return (
    <group
      position={config.seatPosition}
      rotation={[0, config.angleRad + Math.PI, 0]}
      name={`chair-${config.id}`}
    >
      {/* Cushioned dark leather seat */}
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.58, 0.09, 0.54]} />
        <meshStandardMaterial color="#181b24" roughness={0.55} metalness={0.22} />
      </mesh>
      {/* Sculpted tall backrest */}
      <mesh position={[0, 0.88, -0.24]} castShadow receiveShadow>
        <boxGeometry args={[0.56, 0.72, 0.08]} />
        <meshStandardMaterial color="#151822" roughness={0.52} metalness={0.24} />
      </mesh>
      {/* Brushed bronze backrest trim */}
      <mesh position={[0, 1.24, -0.24]}>
        <boxGeometry args={[0.58, 0.025, 0.09]} />
        <meshStandardMaterial color="#6e5332" roughness={0.32} metalness={0.88} />
      </mesh>
      {/* Sleek armrests */}
      <mesh position={[-0.3, 0.64, -0.02]} castShadow>
        <boxGeometry args={[0.055, 0.045, 0.46]} />
        <meshStandardMaterial color="#1d212d" roughness={0.42} metalness={0.65} />
      </mesh>
      <mesh position={[0.3, 0.64, -0.02]} castShadow>
        <boxGeometry args={[0.055, 0.045, 0.46]} />
        <meshStandardMaterial color="#1d212d" roughness={0.42} metalness={0.65} />
      </mesh>
      {/* Tapered dark-bronze metal legs */}
      {[
        [-0.24, 0.22, -0.21],
        [0.24, 0.22, -0.21],
        [-0.24, 0.22, 0.21],
        [0.24, 0.22, 0.21],
      ].map(([lx, ly, lz], idx) => (
        <mesh key={idx} position={[lx, ly, lz]} castShadow>
          <cylinderGeometry args={[0.022, 0.015, 0.44, 10]} />
          <meshStandardMaterial color="#3b3126" roughness={0.35} metalness={0.86} />
        </mesh>
      ))}
    </group>
  );
}

export function InterrogationTable({
  subjectConfigs,
  tableRadius,
  subjects,
  sceneMode,
  spotlightTarget,
  activeTurnSubjectId,
  jammedSubjectId,
}: InterrogationTableProps) {
  const centerRingRef = useRef<THREE.MeshStandardMaterial>(null);
  const rimLightRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const isCrimson =
      sceneMode === 'emergency' ||
      sceneMode === 'wrong_vote' ||
      sceneMode === 'kill_reveal' ||
      sceneMode === 'reveal';

    if (centerRingRef.current) {
      if (isCrimson) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 7.5);
        centerRingRef.current.color.set('#ff1e38');
        centerRingRef.current.emissive.set('#ff1e38');
        centerRingRef.current.emissiveIntensity = 1.1 + pulse * 1.6;
      } else {
        const glow = 0.8 + 0.2 * Math.sin(t * 1.6);
        centerRingRef.current.color.set('#e5a94c');
        centerRingRef.current.emissive.set('#e5a94c');
        centerRingRef.current.emissiveIntensity = 0.95 * glow;
      }
    }

    if (rimLightRef.current) {
      const col = isCrimson ? '#dc2626' : '#c98d36';
      rimLightRef.current.color.set(col);
      rimLightRef.current.emissive.set(col);
      rimLightRef.current.emissiveIntensity = isCrimson ? 1.5 : 0.7;
    }
  });

  return (
    <group name="penthouse-round-table">
      {/* Modern reflective dark glass / obsidian marble circular tabletop */}
      <mesh position={[0, TABLE_HEIGHT, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[tableRadius, tableRadius * 0.985, 0.075, 64]} />
        <meshPhysicalMaterial
          color="#0c1018"
          roughness={0.14}
          metalness={0.62}
          clearcoat={0.85}
          clearcoatRoughness={0.12}
        />
      </mesh>

      {/* Soft glowing LED perimeter rim around the table edge */}
      <mesh position={[0, TABLE_HEIGHT + 0.004, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[tableRadius + 0.006, 0.016, 12, 72]} />
        <meshStandardMaterial
          ref={rimLightRef}
          color="#c98d36"
          emissive="#c98d36"
          emissiveIntensity={0.7}
          roughness={0.25}
          metalness={0.75}
        />
      </mesh>

      {/* Luminous centerpiece ring */}
      <mesh position={[0, TABLE_HEIGHT + 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.42, 0.47, 56]} />
        <meshStandardMaterial
          ref={centerRingRef}
          color="#e5a94c"
          emissive="#e5a94c"
          emissiveIntensity={0.95}
        />
      </mesh>

      {/* Frosted obsidian centerpiece inlay */}
      <mesh position={[0, TABLE_HEIGHT + 0.039, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.42, 40]} />
        <meshStandardMaterial color="#070a10" roughness={0.1} metalness={0.9} />
      </mesh>

      {/* Sculptural fluted dark-bronze pedestal base */}
      <mesh position={[0, TABLE_HEIGHT / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.36, 0.56, TABLE_HEIGHT, 32]} />
        <meshStandardMaterial color="#141720" roughness={0.42} metalness={0.78} />
      </mesh>
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[0.88, 0.94, 0.08, 32]} />
        <meshStandardMaterial color="#2a241e" roughness={0.35} metalness={0.86} />
      </mesh>

      {/* Dynamic Modern Lounge Chairs + Per-Seat Indicator LEDs (5..12 players) */}
      {subjectConfigs.map((cfg) => (
        <group key={cfg.id}>
          <LoungeChair config={cfg} />
          <SeatIndicator
            config={cfg}
            state={subjects[cfg.id]}
            sceneMode={sceneMode}
            isTargeted={cfg.id === spotlightTarget}
            isActiveTurn={cfg.id === activeTurnSubjectId}
            isJammed={cfg.id === jammedSubjectId}
          />
        </group>
      ))}
    </group>
  );
}
