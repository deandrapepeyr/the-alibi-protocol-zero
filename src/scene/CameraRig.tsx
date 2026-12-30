import { MutableRefObject, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getSubjectConfig, INTRO_DURATION_SECONDS } from '../config/subjects';
import {
  IntroTimelineState,
  LobbyTransform,
  SceneMode,
  SubjectConfig,
  SubjectId,
} from '../types/game';

interface CameraRigProps {
  subjectConfigs: SubjectConfig[];
  eyeRadius: number;
  sceneMode: SceneMode;
  isInLobbyFreeRoam: boolean;
  isGhostFreeRoam?: boolean;
  tutorialPreview?: { role: 'CREW' | 'IMPOSTOR' | 'JOKER'; slideIndex: number } | null;
  localLobbyTransformRef: MutableRefObject<LobbyTransform>;
  introTimeline: IntroTimelineState;
  localSubjectId: SubjectId;
  spotlightTarget: SubjectId;
  activeTurnSubjectId: SubjectId | null;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function CameraRig({
  subjectConfigs,
  eyeRadius,
  sceneMode,
  isInLobbyFreeRoam,
  isGhostFreeRoam = false,
  tutorialPreview = null,
  localLobbyTransformRef,
  introTimeline,
  localSubjectId,
  spotlightTarget,
  activeTurnSubjectId,
}: CameraRigProps) {
  const { camera } = useThree();

  const desiredPos = useRef(new THREE.Vector3(0, 1.62, 11.4));
  const desiredLookAt = useRef(new THREE.Vector3(0, 1.4, 0));
  const currentLookAt = useRef(new THREE.Vector3(0, 1.4, 0));
  const pointerRef = useRef({ x: 0, y: 0 });
  const prevModeRef = useRef<SceneMode>('lobby');

  // Compute local player's seat camera position, forward look-at, and right vector
  const localSeatCamera = useMemo(() => {
    const cfg = getSubjectConfig(localSubjectId, subjectConfigs);
    const sin = Math.sin(cfg.angleRad);
    const cos = Math.cos(cfg.angleRad);

    const seatPos = new THREE.Vector3(sin * eyeRadius, 1.44, cos * eyeRadius);
    const baseLook = new THREE.Vector3(-sin * 0.55, 1.18, -cos * 0.55);
    const rightVec = new THREE.Vector3(cos, 0, -sin);

    return { seatPos, baseLook, rightVec };
  }, [eyeRadius, localSubjectId, subjectConfigs]);

  const targetPos = useMemo(() => {
    const cfg = getSubjectConfig(spotlightTarget, subjectConfigs);
    return new THREE.Vector3(cfg.seatPosition[0], 1.25, cfg.seatPosition[2]);
  }, [spotlightTarget, subjectConfigs]);

  const activeSpeakerPos = useMemo(() => {
    if (!activeTurnSubjectId || activeTurnSubjectId === localSubjectId) return null;
    const cfg = getSubjectConfig(activeTurnSubjectId, subjectConfigs);
    return new THREE.Vector3(cfg.seatPosition[0], 1.32, cfg.seatPosition[2]);
  }, [activeTurnSubjectId, localSubjectId, subjectConfigs]);

  // Subtle mouse-look parallax in Main View
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();

    // Snap camera to corridor start when entering intro from non-lobby or replaying
    if (
      sceneMode === 'intro' &&
      ((prevModeRef.current !== 'intro' && prevModeRef.current !== 'lobby') ||
        introTimeline.elapsed < 0.12)
    ) {
      camera.position.set(0, 1.62, 11.4);
      currentLookAt.current.set(0, 1.45, 0);
    }
    prevModeRef.current = sceneMode;

    if (tutorialPreview) {
      // Live 3D Third-Person Tutorial Camera inside the Midnight Penthouse!
      const { role, slideIndex } = tutorialPreview;
      if (slideIndex === 0) {
        // Third-person over-the-shoulder behind "Kamu" (SUBJECT-A) looking across the round table
        desiredPos.current.set(
          1.35 + Math.sin(t * 0.35) * 0.18,
          2.12 + Math.cos(t * 0.45) * 0.04,
          4.15
        );
        desiredLookAt.current.set(-0.15, 1.08, -0.55);
      } else if (slideIndex === 1) {
        // Third-person side-angle panning toward the active speaker ("Dito" at SUBJECT-C)
        desiredPos.current.set(
          3.35 + Math.sin(t * 0.4) * 0.25,
          2.05,
          2.15 + Math.cos(t * 0.4) * 0.22
        );
        desiredLookAt.current.set(0, 1.15, -1.1);
      } else if (slideIndex === 2) {
        // Dramatic Third-Person orbit overlooking all 4 agents (crimson blackout for Impostor Kill!)
        const orbitAngle = t * 0.32 + 0.55;
        const radius = role === 'IMPOSTOR' ? 3.85 : 4.25;
        desiredPos.current.set(
          Math.sin(orbitAngle) * radius,
          role === 'IMPOSTOR' ? 2.25 : 2.55,
          Math.cos(orbitAngle) * radius
        );
        desiredLookAt.current.set(0, 1.05, 0);
      } else {
        // Slide 3: Ghost elevated Third-Person roam for Crew, or hero Third-Person orbit for Impostor/Joker
        const orbitAngle = t * 0.28 + 2.4;
        const radius = role === 'CREW' ? 4.45 : 3.55;
        desiredPos.current.set(
          Math.sin(orbitAngle) * radius,
          role === 'CREW' ? 2.75 + Math.sin(t * 0.9) * 0.12 : 1.95,
          Math.cos(orbitAngle) * radius
        );
        desiredLookAt.current.set(0, 1.15, role === 'CREW' ? 0 : 0.9);
      }
    } else if (sceneMode === 'lobby' && isInLobbyFreeRoam) {
      // Third-person elevated oblique follow camera on the Rooftop Terrace & Side Sky-Parkour Wing
      // Smoothly follows out over the right railing and climbs up to the Y=12.6m Sky Summit!
      const p = localLobbyTransformRef.current;
      const onParkourWing = p.x > 4.6 || p.y > 0.6;
      desiredPos.current.set(
        THREE.MathUtils.clamp(p.x + (onParkourWing ? 0.55 : 0.85), -5.8, 16.8),
        2.55 + p.y * 0.96,
        THREE.MathUtils.clamp(p.z + (onParkourWing ? 4.4 : 3.85), 8.5, 19.2)
      );
      desiredLookAt.current.set(p.x, p.y + 1.05, p.z - 0.45);
    } else if (
      isGhostFreeRoam &&
      (sceneMode === 'main' || sceneMode === 'emergency' || sceneMode === 'midnight_kill')
    ) {
      // Eliminated Ghost Free-Roam follow camera inside the Midnight Penthouse!
      const p = localLobbyTransformRef.current;
      const radialLen = Math.hypot(p.x, p.z) || 1;
      const outX = (p.x / radialLen) * 2.1;
      const outZ = (p.z / radialLen) * 2.1;
      desiredPos.current.set(
        THREE.MathUtils.clamp(p.x + outX * 0.55 + 0.5, -5.45, 5.45),
        2.4 + p.y * 0.35,
        THREE.MathUtils.clamp(p.z + Math.max(1.8, outZ * 0.65), -5.2, 5.45)
      );
      desiredLookAt.current.set(p.x * 0.65, p.y + 1.15, p.z * 0.65);
    } else if (sceneMode === 'lobby') {
      // Scenic Outdoor Rooftop Terrace preview facing the glowing VIP glass doors
      desiredPos.current.set(
        2.4 + Math.sin(t * 0.25) * 0.35,
        2.35 + Math.cos(t * 0.35) * 0.06,
        13.8
      );
      desiredLookAt.current.set(0, 1.5, 6.2);
    } else if (sceneMode === 'intro') {
      const e = introTimeline.elapsed;

      // Phase A (0 -> 2.0s): Hold in dark corridor facing closed steel blast door
      // Phase B (1.8s -> 6.6s): Slow cinematic dolly in through doorway into round table room
      const dollyP = smoothstep(1.8, 6.6, e);
      // Phase C (7.4s -> 10.5s): Smooth glide into the player's own assigned seat (SUBJECT-A..E)
      const seatP = smoothstep(7.4, INTRO_DURATION_SECONDS, e);

      const corridorPos = new THREE.Vector3(0, 1.62, 11.4);
      const roomOverviewPos = new THREE.Vector3(0, 1.82, 4.35);

      const pos = corridorPos.clone().lerp(roomOverviewPos, dollyP);
      pos.lerp(localSeatCamera.seatPos, seatP);

      // Very subtle handheld cinema drift
      pos.x += Math.sin(t * 0.7) * 0.03 * (1 - seatP);
      pos.y += Math.cos(t * 0.9) * 0.015;

      const lookCorridor = new THREE.Vector3(0, 1.45, 0);
      const lookTable = new THREE.Vector3(0, 1.08, -0.2);

      const look = lookCorridor
        .clone()
        .lerp(lookTable, dollyP)
        .lerp(localSeatCamera.baseLook, seatP);

      desiredPos.current.copy(pos);
      desiredLookAt.current.copy(look);
    } else if (sceneMode === 'main') {
      // Scene 2: First-person seated at localSubjectId's chair.
      // Smoothly turn head toward activeTurnSubjectId when another subject has the floor!
      const swayX = Math.sin(t * 0.6) * 0.012;
      const swayY = Math.sin(t * 1.1) * 0.01;
      desiredPos.current
        .copy(localSeatCamera.seatPos)
        .addScaledVector(localSeatCamera.rightVec, swayX);
      desiredPos.current.y += swayY;

      if (activeSpeakerPos) {
        desiredLookAt.current
          .copy(activeSpeakerPos)
          .addScaledVector(localSeatCamera.rightVec, pointerRef.current.x * 0.25);
        desiredLookAt.current.y -= pointerRef.current.y * 0.1;
      } else {
        desiredLookAt.current
          .copy(localSeatCamera.baseLook)
          .addScaledVector(localSeatCamera.rightVec, pointerRef.current.x * 0.65);
        desiredLookAt.current.y -= pointerRef.current.y * 0.16;
      }
    } else if (sceneMode === 'midnight_kill') {
      // Blackout tense first-person seat sway looking toward the shadowed lounge center
      const dreadX = Math.sin(t * 0.9) * 0.04;
      const dreadY = Math.cos(t * 1.4) * 0.02;
      desiredPos.current
        .copy(localSeatCamera.seatPos)
        .addScaledVector(localSeatCamera.rightVec, dreadX);
      desiredPos.current.y += dreadY;
      desiredLookAt.current.copy(localSeatCamera.baseLook);
    } else if (sceneMode === 'emergency') {
      // Emergency Spotlight: Smooth orbital camera circling and highlighting spotlightTarget
      const orbitAngle = t * 0.48 + 0.65;
      const radius = 2.15;
      const camX = targetPos.x + Math.sin(orbitAngle) * radius;
      const camZ = targetPos.z + Math.cos(orbitAngle) * radius;

      desiredPos.current.set(
        THREE.MathUtils.clamp(camX, -4.6, 4.6),
        1.56 + Math.sin(t * 1.3) * 0.08,
        THREE.MathUtils.clamp(camZ, -4.6, 4.6)
      );
      desiredLookAt.current.set(targetPos.x, 1.26, targetPos.z);
    } else if (sceneMode === 'wrong_vote') {
      // Scene A: Dramatic slow zoom-in toward the wrongly voted-out subject's chair
      const dirToCenter = new THREE.Vector3(0, 0, 0)
        .sub(new THREE.Vector3(targetPos.x, 0, targetPos.z))
        .normalize();

      desiredPos.current.set(
        targetPos.x + dirToCenter.x * 1.52,
        1.36 + Math.sin(t * 0.9) * 0.015,
        targetPos.z + dirToCenter.z * 1.52
      );
      desiredLookAt.current.set(targetPos.x, 1.32, targetPos.z);
    } else if (sceneMode === 'kill_reveal') {
      // Scene B: Rapid snap pan toward the victim's chair with crisp impact micro-shake
      const dirToCenter = new THREE.Vector3(0, 0, 0)
        .sub(new THREE.Vector3(targetPos.x, 0, targetPos.z))
        .normalize();

      const shakeX = (Math.random() - 0.5) * 0.025;
      const shakeY = (Math.random() - 0.5) * 0.025;

      desiredPos.current.set(
        targetPos.x + dirToCenter.x * 1.68 + shakeX,
        1.34 + shakeY,
        targetPos.z + dirToCenter.z * 1.68
      );
      desiredLookAt.current.set(targetPos.x, 1.3, targetPos.z);
    } else if (sceneMode === 'reveal') {
      // Reveal Glitch: Tight tense push-in on spotlightTarget with micro glitch shake
      const dirToCenter = new THREE.Vector3(0, 0, 0)
        .sub(new THREE.Vector3(targetPos.x, 0, targetPos.z))
        .normalize();

      const shakeX = (Math.random() - 0.5) * 0.032;
      const shakeY = (Math.random() - 0.5) * 0.025;

      desiredPos.current.set(
        targetPos.x + dirToCenter.x * 1.55 + shakeX,
        1.36 + shakeY,
        targetPos.z + dirToCenter.z * 1.55
      );
      desiredLookAt.current.set(targetPos.x, 1.32, targetPos.z);
    }

    const lerpSpeed =
      sceneMode === 'kill_reveal'
        ? 7.8
        : sceneMode === 'wrong_vote'
          ? 2.6
          : sceneMode === 'reveal'
            ? 5.5
            : 3.2;
    const alpha = 1 - Math.exp(-dt * lerpSpeed);

    camera.position.lerp(desiredPos.current, alpha);
    currentLookAt.current.lerp(desiredLookAt.current, alpha);
    camera.lookAt(currentLookAt.current);
  });

  return null;
}
