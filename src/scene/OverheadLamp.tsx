import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSubjectConfig } from '../config/subjects';
import { EndingOutcome, SceneMode, SubjectConfig, SubjectId } from '../types/game';

interface OverheadLampProps {
  subjectConfigs: SubjectConfig[];
  sceneMode: SceneMode;
  spotlightTarget: SubjectId;
  endingOutcome: EndingOutcome | null;
}

const COLOR_BLACKOUT_RED = new THREE.Color('#6e0410');
const COLOR_CRIMSON_WARM = new THREE.Color('#c81e30');
const COLOR_BLOOD_RED = new THREE.Color('#9e081a');
const COLOR_EMERGENCY_RED = new THREE.Color('#ff1e38');
const COLOR_DIM_CRIMSON = new THREE.Color('#751220');
const COLOR_WARM_GOLD = new THREE.Color('#f4c47a');
const COLOR_WARM_FILL = new THREE.Color('#e8be82');
const COLOR_TARGET_KILL = new THREE.Color('#ff223b');
const COLOR_TARGET_WRONG = new THREE.Color('#ff5e4d');
const COLOR_TARGET_FAIL = new THREE.Color('#d40a22');
const COLOR_TARGET_REVEAL = new THREE.Color('#fff2f4');

/**
 * Modern Architectural Warm Ring Chandelier + Soft Realistic Lighting
 * (No harsh volumetric cone — uses natural soft spotlight + warm ambient fill)
 */
export function OverheadLamp({
  subjectConfigs,
  sceneMode,
  spotlightTarget,
  endingOutcome,
}: OverheadLampProps) {
  const mainSpotRef = useRef<THREE.SpotLight>(null);
  const softFillRef = useRef<THREE.PointLight>(null);
  const targetSpotRef = useRef<THREE.SpotLight>(null);
  const outerRingMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const innerRingMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const chandelierRef = useRef<THREE.Group>(null);

  const tableTarget = useMemo(() => new THREE.Object3D(), []);
  const subjectTarget = useMemo(() => new THREE.Object3D(), []);

  const targetVec = useMemo(() => {
    const cfg = getSubjectConfig(spotlightTarget, subjectConfigs);
    return new THREE.Vector3(cfg.seatPosition[0], 1.15, cfg.seatPosition[2]);
  }, [spotlightTarget, subjectConfigs]);

  useEffect(() => {
    tableTarget.position.set(0, 0.78, 0);
  }, [tableTarget]);

  useEffect(() => {
    subjectTarget.position.copy(targetVec);
    subjectTarget.updateMatrixWorld();
  }, [subjectTarget, targetVec]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();

    if (chandelierRef.current) {
      chandelierRef.current.rotation.y = Math.sin(t * 0.22) * 0.035;
    }

    const subtleShimmer = 0.97 + 0.02 * Math.sin(t * 7.5) + 0.01 * Math.sin(t * 19.0);
    const isEmergency = sceneMode === 'emergency';
    const isReveal = sceneMode === 'reveal';
    const isWrongVote = sceneMode === 'wrong_vote';
    const isKillReveal = sceneMode === 'kill_reveal';
    const isMidnightBlackout = sceneMode === 'midnight_kill';
    const isFailedEnding = isReveal && endingOutcome !== null && !endingOutcome.isCorrect;

    if (
      mainSpotRef.current &&
      softFillRef.current &&
      outerRingMatRef.current &&
      innerRingMatRef.current
    ) {
      if (isMidnightBlackout || isKillReveal) {
        const pulse = 0.4 + 0.6 * Math.sin(t * (isKillReveal ? 5.0 : 1.8));
        mainSpotRef.current.color.lerp(COLOR_BLACKOUT_RED, 1 - Math.exp(-dt * 5));
        mainSpotRef.current.intensity = THREE.MathUtils.lerp(
          mainSpotRef.current.intensity,
          (isKillReveal ? 3.5 + pulse * 3.5 : 4.5 + pulse * 4.0) * subtleShimmer,
          1 - Math.exp(-dt * 6)
        );
        softFillRef.current.color.lerp(COLOR_BLACKOUT_RED, 0.15);
        softFillRef.current.intensity = THREE.MathUtils.lerp(
          softFillRef.current.intensity,
          isKillReveal ? 1.0 + pulse * 1.0 : 1.4 + pulse * 1.2,
          1 - Math.exp(-dt * 6)
        );
        outerRingMatRef.current.color.lerp(COLOR_BLACKOUT_RED, 0.15);
        outerRingMatRef.current.emissive.lerp(COLOR_BLACKOUT_RED, 0.15);
        outerRingMatRef.current.emissiveIntensity = 0.65 + pulse * 0.45;
        innerRingMatRef.current.emissive.lerp(COLOR_BLACKOUT_RED, 0.15);
        innerRingMatRef.current.emissiveIntensity = 0.45;
      } else if (isWrongVote) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 4.8);
        mainSpotRef.current.color.lerp(COLOR_CRIMSON_WARM, 1 - Math.exp(-dt * 5));
        mainSpotRef.current.intensity = THREE.MathUtils.lerp(
          mainSpotRef.current.intensity,
          (16 + pulse * 10) * subtleShimmer,
          1 - Math.exp(-dt * 6)
        );
        softFillRef.current.color.lerp(COLOR_CRIMSON_WARM, 0.15);
        softFillRef.current.intensity = THREE.MathUtils.lerp(
          softFillRef.current.intensity,
          3.4 + pulse * 2.0,
          1 - Math.exp(-dt * 6)
        );
        outerRingMatRef.current.color.lerp(COLOR_CRIMSON_WARM, 0.15);
        outerRingMatRef.current.emissive.lerp(COLOR_CRIMSON_WARM, 0.15);
        outerRingMatRef.current.emissiveIntensity = 1.5 + pulse * 0.8;
        innerRingMatRef.current.emissive.lerp(COLOR_CRIMSON_WARM, 0.15);
        innerRingMatRef.current.emissiveIntensity = 1.3 + pulse * 0.6;
      } else if (isFailedEnding) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
        mainSpotRef.current.color.lerp(COLOR_BLOOD_RED, 1 - Math.exp(-dt * 4));
        mainSpotRef.current.intensity = THREE.MathUtils.lerp(
          mainSpotRef.current.intensity,
          (18 + pulse * 8) * subtleShimmer,
          1 - Math.exp(-dt * 6)
        );
        softFillRef.current.color.lerp(COLOR_BLOOD_RED, 0.15);
        softFillRef.current.intensity = THREE.MathUtils.lerp(
          softFillRef.current.intensity,
          4.0,
          1 - Math.exp(-dt * 6)
        );
        outerRingMatRef.current.color.lerp(COLOR_BLOOD_RED, 0.15);
        outerRingMatRef.current.emissive.lerp(COLOR_BLOOD_RED, 0.15);
        outerRingMatRef.current.emissiveIntensity = 1.6 + pulse * 0.6;
        innerRingMatRef.current.emissive.lerp(COLOR_BLOOD_RED, 0.15);
        innerRingMatRef.current.emissiveIntensity = 1.4;
      } else if (isEmergency) {
        const pulse = 0.55 + 0.45 * Math.sin(t * 6.5);
        mainSpotRef.current.color.lerp(COLOR_EMERGENCY_RED, 1 - Math.exp(-dt * 5));
        mainSpotRef.current.intensity = THREE.MathUtils.lerp(
          mainSpotRef.current.intensity,
          (24 + pulse * 14) * subtleShimmer,
          1 - Math.exp(-dt * 8)
        );
        softFillRef.current.color.lerp(COLOR_EMERGENCY_RED, 0.15);
        softFillRef.current.intensity = THREE.MathUtils.lerp(
          softFillRef.current.intensity,
          5.0 + pulse * 2.5,
          1 - Math.exp(-dt * 8)
        );
        outerRingMatRef.current.color.lerp(COLOR_EMERGENCY_RED, 0.15);
        outerRingMatRef.current.emissive.lerp(COLOR_EMERGENCY_RED, 0.15);
        outerRingMatRef.current.emissiveIntensity = 2.0 + pulse * 1.1;
        innerRingMatRef.current.emissive.lerp(COLOR_EMERGENCY_RED, 0.15);
        innerRingMatRef.current.emissiveIntensity = 1.8;
      } else if (isReveal) {
        mainSpotRef.current.color.lerp(COLOR_DIM_CRIMSON, 1 - Math.exp(-dt * 6));
        mainSpotRef.current.intensity = THREE.MathUtils.lerp(
          mainSpotRef.current.intensity,
          10 * subtleShimmer,
          1 - Math.exp(-dt * 6)
        );
        softFillRef.current.color.lerp(COLOR_DIM_CRIMSON, 0.15);
        softFillRef.current.intensity = THREE.MathUtils.lerp(
          softFillRef.current.intensity,
          2.2,
          1 - Math.exp(-dt * 6)
        );
        outerRingMatRef.current.color.lerp(COLOR_DIM_CRIMSON, 0.15);
        outerRingMatRef.current.emissive.lerp(COLOR_DIM_CRIMSON, 0.15);
        outerRingMatRef.current.emissiveIntensity = 0.95;
        innerRingMatRef.current.emissive.lerp(COLOR_DIM_CRIMSON, 0.15);
        innerRingMatRef.current.emissiveIntensity = 0.85;
      } else {
        // Warm, soft, natural luxury penthouse lighting
        mainSpotRef.current.color.lerp(COLOR_WARM_GOLD, 1 - Math.exp(-dt * 4));
        mainSpotRef.current.intensity = THREE.MathUtils.lerp(
          mainSpotRef.current.intensity,
          30 * subtleShimmer,
          1 - Math.exp(-dt * 8)
        );
        softFillRef.current.color.lerp(COLOR_WARM_FILL, 0.15);
        softFillRef.current.intensity = THREE.MathUtils.lerp(
          softFillRef.current.intensity,
          6.5 * subtleShimmer,
          1 - Math.exp(-dt * 6)
        );
        outerRingMatRef.current.color.lerp(COLOR_WARM_GOLD, 0.15);
        outerRingMatRef.current.emissive.lerp(COLOR_WARM_GOLD, 0.15);
        outerRingMatRef.current.emissiveIntensity = 1.45 * subtleShimmer;
        innerRingMatRef.current.emissive.lerp(COLOR_WARM_GOLD, 0.15);
        innerRingMatRef.current.emissiveIntensity = 1.65 * subtleShimmer;
      }
    }

    if (targetSpotRef.current) {
      const targetIntensity = isKillReveal
        ? 72
        : isWrongVote
          ? 58
          : isFailedEnding
            ? 38
            : isReveal
              ? 78 * (0.92 + 0.08 * Math.sin(t * 28.0))
              : isEmergency
                ? 42
                : 0;

      const targetColor = isKillReveal
        ? COLOR_TARGET_KILL
        : isWrongVote
          ? COLOR_TARGET_WRONG
          : isFailedEnding
            ? COLOR_TARGET_FAIL
            : isReveal
              ? COLOR_TARGET_REVEAL
              : COLOR_TARGET_KILL;

      targetSpotRef.current.color.lerp(targetColor, 1 - Math.exp(-dt * 6));
      targetSpotRef.current.intensity = THREE.MathUtils.lerp(
        targetSpotRef.current.intensity,
        targetIntensity,
        1 - Math.exp(-dt * 6)
      );
      targetSpotRef.current.angle = THREE.MathUtils.lerp(
        targetSpotRef.current.angle,
        isReveal || isKillReveal ? 0.26 : isWrongVote ? 0.34 : 0.44,
        1 - Math.exp(-dt * 5)
      );
    }
  });

  const revealOrigin = useMemo(
    () => [targetVec.x * 0.45, 4.15, targetVec.z * 0.45] as [number, number, number],
    [targetVec]
  );

  return (
    <group name="penthouse-chandelier">
      <primitive object={tableTarget} />
      <primitive object={subjectTarget} />

      <group ref={chandelierRef} position={[0, 4.4, 0]}>
        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, i) => (
          <mesh
            key={i}
            position={[Math.sin(ang) * 1.12, -0.62, Math.cos(ang) * 1.12]}
          >
            <cylinderGeometry args={[0.008, 0.008, 1.24, 6]} />
            <meshStandardMaterial color="#2a2e38" roughness={0.4} metalness={0.85} />
          </mesh>
        ))}

        {/* Outer Ring Light */}
        <mesh position={[0, -1.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.15, 0.028, 14, 64]} />
          <meshStandardMaterial
            ref={outerRingMatRef}
            color="#f4c47a"
            emissive="#f4c47a"
            emissiveIntensity={1.45}
            roughness={0.22}
          />
        </mesh>

        {/* Inner Ring Light */}
        <mesh position={[0, -1.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.62, 0.022, 14, 56]} />
          <meshStandardMaterial
            ref={innerRingMatRef}
            color="#f4c47a"
            emissive="#f4c47a"
            emissiveIntensity={1.65}
            roughness={0.22}
          />
        </mesh>

        {/* Soft natural overhead spotlight (penumbra=0.92, no harsh cone mesh) */}
        <spotLight
          ref={mainSpotRef}
          position={[0, -1.35, 0]}
          target={tableTarget}
          angle={1.05}
          penumbra={0.92}
          intensity={30}
          distance={16}
          decay={1.6}
          color="#f4c47a"
          castShadow
          shadow-mapSize-width={512}
          shadow-mapSize-height={512}
          shadow-bias={-0.0004}
        />

        {/* Gentle warm radial fill for natural reflections on dark glass table & chairs */}
        <pointLight
          ref={softFillRef}
          position={[0, -1.65, 0]}
          color="#e8be82"
          intensity={6.5}
          distance={12}
          decay={1.8}
        />
      </group>

      {/* Dedicated Spotlight for Emergency / Reveal (no second shadow map needed) */}
      <spotLight
        ref={targetSpotRef}
        position={revealOrigin}
        target={subjectTarget}
        angle={0.28}
        penumbra={0.45}
        intensity={0}
        distance={11}
        decay={1.5}
        color="#fff2f4"
      />
    </group>
  );
}
