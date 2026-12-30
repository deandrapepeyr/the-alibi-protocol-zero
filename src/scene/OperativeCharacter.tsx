import {
  Component,
  ErrorInfo,
  ReactNode,
  Suspense,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { SkeletonUtils } from 'three-stdlib';
import {
  CharacterColorId,
  getCharacterColorPreset,
} from '../config/characterColors';

export interface OperativeCharacterProps {
  accentColor: string;
  colorId?: CharacterColorId;
  pose: 'standing' | 'seated';
  isMoving?: boolean;
  isJumping?: boolean;
  isActiveSpeaker?: boolean;
  isTyping?: boolean;
  isEliminated?: boolean;
  isGlitching?: boolean;
  seedOffset?: number;
}

const OPTIONAL_GLB_URL = '/models/sabotager.glb';

// Start preloading the 3D character model immediately
useGLTF.preload(OPTIONAL_GLB_URL);

interface GlbErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface GlbErrorBoundaryState {
  hasError: boolean;
}

class GlbErrorBoundary extends Component<GlbErrorBoundaryProps, GlbErrorBoundaryState> {
  state: GlbErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): GlbErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Gracefully fall back to procedural Tailored Noir Agent
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

/**
 * Real 3D GLB Agent renderer (`/models/agent.glb`):
 * - Uses `SkeletonUtils.clone(scene)` so every player gets an independent skinned instance.
 * - Plays the first embedded animation clip via `useAnimations` with slight per-player phase offset.
 * - Auto-normalizes scale and Y/X/Z bounds so feet sit flush on the Lobby floor and align cleanly on Penthouse chairs.
 * - Preserves all original embedded textures & materials.
 */
function GlbAgentModel({
  colorId,
  pose,
  isMoving = false,
  isJumping = false,
  isActiveSpeaker = false,
  isTyping = false,
  isEliminated = false,
  isGlitching = false,
  seedOffset = 0,
}: OperativeCharacterProps) {
  const { scene, animations } = useGLTF(OPTIONAL_GLB_URL);
  const groupRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const seedOffsetRef = useRef(seedOffset);
  const wasJumpingRef = useRef(false);
  const jumpElapsedRef = useRef(0);
  const landingSquashTimerRef = useRef(0);
  const walkBlendRef = useRef(0);
  const jumpBlendRef = useRef(0);

  // Scratch math objects to avoid per-frame GC allocations
  const scratchRootQuat = useMemo(() => new THREE.Quaternion(), []);
  const scratchParentQuat = useMemo(() => new THREE.Quaternion(), []);
  const scratchDeltaQuat = useMemo(() => new THREE.Quaternion(), []);
  const scratchAxis = useMemo(() => new THREE.Vector3(), []);

  // Independent skinned clone + per-instance recolorable materials + bounding-box normalization + humanoid bone lookup
  const { clonedScene, normScale, centerOffset, rigBones, tintSlots, clonedMaterials } = useMemo(() => {
    const clone = SkeletonUtils.clone(scene) as THREE.Group;

    interface RigBoneEntry {
      bone: THREE.Object3D;
      restQuat: THREE.Quaternion;
    }

    const foundBones: {
      cog: THREE.Object3D | null;
      lThigh: RigBoneEntry | null;
      rThigh: RigBoneEntry | null;
      lKnee: RigBoneEntry | null;
      rKnee: RigBoneEntry | null;
      lClavicle: RigBoneEntry | null;
      rClavicle: RigBoneEntry | null;
      lShoulder: RigBoneEntry | null;
      rShoulder: RigBoneEntry | null;
      lElbow: RigBoneEntry | null;
      rElbow: RigBoneEntry | null;
      spine: RigBoneEntry | null;
      head: RigBoneEntry | null;
      capeL1: RigBoneEntry | null;
      capeL2: RigBoneEntry | null;
      capeR1: RigBoneEntry | null;
      capeR2: RigBoneEntry | null;
    } = {
      cog: null,
      lThigh: null,
      rThigh: null,
      lKnee: null,
      rKnee: null,
      lClavicle: null,
      rClavicle: null,
      lShoulder: null,
      rShoulder: null,
      lElbow: null,
      rElbow: null,
      spine: null,
      head: null,
      capeL1: null,
      capeL2: null,
      capeR1: null,
      capeR2: null,
    };

    const slots: {
      hood: THREE.MeshStandardMaterial[];
      cape: THREE.MeshStandardMaterial[];
      trim: THREE.MeshStandardMaterial[];
      chest: THREE.MeshStandardMaterial[];
      coatBack: THREE.MeshStandardMaterial[];
      eyes: THREE.MeshStandardMaterial[];
    } = {
      hood: [],
      cape: [],
      trim: [],
      chest: [],
      coatBack: [],
      eyes: [],
    };

    const materialCache = new Map<THREE.Material, THREE.Material>();
    const createdClones: THREE.Material[] = [];

    const cloneIfRecolorable = (mat: THREE.Material): THREE.Material => {
      const name = mat.name || '';
      const isRecolorable =
        name.startsWith('Mat_Hood_Crimson') ||
        name.startsWith('Mat_Cape_Crimson') ||
        name.startsWith('Mat_Trim_Crimson') ||
        name.startsWith('Mat_Chest_Crimson') ||
        name.startsWith('Mat_Coat_BackBrown') ||
        name.startsWith('Mat_Eye_Glow');

      if (!isRecolorable) return mat;

      const existing = materialCache.get(mat);
      if (existing) return existing;

      const clonedMat = mat.clone();
      materialCache.set(mat, clonedMat);
      createdClones.push(clonedMat);

      if ((clonedMat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
        const std = clonedMat as THREE.MeshStandardMaterial;
        if (name.startsWith('Mat_Hood_Crimson')) slots.hood.push(std);
        else if (name.startsWith('Mat_Cape_Crimson')) slots.cape.push(std);
        else if (name.startsWith('Mat_Trim_Crimson')) slots.trim.push(std);
        else if (name.startsWith('Mat_Chest_Crimson')) slots.chest.push(std);
        else if (name.startsWith('Mat_Coat_BackBrown')) slots.coatBack.push(std);
        else if (name.startsWith('Mat_Eye_Glow')) {
          std.toneMapped = false;
          slots.eyes.push(std);
        }
      }
      return clonedMat;
    };

    // Clone recolorable materials per player, disable heavy per-submesh shadows (86 meshes!),
    // hide heavy inverted-hull Mat_Comic_Outline (72k tris/char, invisible against dark midnight room),
    // & locate main rig bones + save rest quaternions
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const isOutlineOnly =
          !Array.isArray(mesh.material) &&
          (mesh.material?.name || '').startsWith('Mat_Comic_Outline');
        if (isOutlineOnly) {
          mesh.visible = false;
        }
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
          mesh.frustumCulled = false;
        }
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map(cloneIfRecolorable);
        } else if (mesh.material) {
          mesh.material = cloneIfRecolorable(mesh.material);
        }
      }
      const n = child.name;
      if (n === 'COG_JNT_014' || /^hips$/i.test(n)) {
        foundBones.cog = child;
      } else if (n === 'L_thigh_JNT_075' || /l_?thigh|left_?upleg/i.test(n)) {
        foundBones.lThigh = { bone: child, restQuat: child.quaternion.clone() };
      } else if (n === 'R_thigh_JNT_080' || /r_?thigh|right_?upleg/i.test(n)) {
        foundBones.rThigh = { bone: child, restQuat: child.quaternion.clone() };
      } else if (n === 'L_knee_JNT_076' || (/l_?knee|left_?leg$/i.test(n) && !/_0$/.test(n))) {
        foundBones.lKnee = { bone: child, restQuat: child.quaternion.clone() };
      } else if (n === 'R_knee_JNT_081' || (/r_?knee|right_?leg$/i.test(n) && !/_0$/.test(n))) {
        foundBones.rKnee = { bone: child, restQuat: child.quaternion.clone() };
      } else if (n === 'L_clavicle_JNT_020') {
        foundBones.lClavicle = { bone: child, restQuat: child.quaternion.clone() };
      } else if (n === 'R_clavicle_JNT_047') {
        foundBones.rClavicle = { bone: child, restQuat: child.quaternion.clone() };
      } else if (n === 'L_shoulder_JNT_021' || /l_?shoulder|left_?arm$/i.test(n)) {
        foundBones.lShoulder = { bone: child, restQuat: child.quaternion.clone() };
      } else if (n === 'R_shoulder_JNT_048' || /r_?shoulder|right_?arm$/i.test(n)) {
        foundBones.rShoulder = { bone: child, restQuat: child.quaternion.clone() };
      } else if (n === 'L_elbow_JNT_022' || (/l_?elbow|left_?forearm$/i.test(n) && !/_0$/.test(n))) {
        foundBones.lElbow = { bone: child, restQuat: child.quaternion.clone() };
      } else if (n === 'R_elbow_JNT_049' || (/r_?elbow|right_?forearm$/i.test(n) && !/_0$/.test(n))) {
        foundBones.rElbow = { bone: child, restQuat: child.quaternion.clone() };
      } else if (n === 'spine1_JNT_015' || /^spine1/i.test(n)) {
        foundBones.spine = { bone: child, restQuat: child.quaternion.clone() };
      } else if (/^head$/i.test(n)) {
        foundBones.head = { bone: child, restQuat: child.quaternion.clone() };
      } else if (n === 'CapeL1') {
        foundBones.capeL1 = { bone: child, restQuat: child.quaternion.clone() };
      } else if (n === 'CapeL2') {
        foundBones.capeL2 = { bone: child, restQuat: child.quaternion.clone() };
      } else if (n === 'CapeR1') {
        foundBones.capeR1 = { bone: child, restQuat: child.quaternion.clone() };
      } else if (n === 'CapeR2') {
        foundBones.capeR2 = { bone: child, restQuat: child.quaternion.clone() };
      }
    });

    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const safeHeight = size.y > 0.001 ? size.y : 1.62;
    const targetHeight = pose === 'seated' ? 1.46 : 1.54;
    const scale = targetHeight / safeHeight;

    // For seated pose, measure exact pelvis (COG) position so hips rest flush ON TOP of the 0.495m chair cushion!
    let seatedOffset: [number, number, number] = [
      -center.x * scale,
      -box.min.y * scale - 0.08,
      -center.z * scale,
    ];
    if (pose === 'seated' && foundBones.cog) {
      const cogPos = new THREE.Vector3();
      foundBones.cog.getWorldPosition(cogPos);
      // Place chibi pelvis at y=0.56m cleanly above 0.495m chair cushion, z=0.05m so boots clear seat front
      seatedOffset = [
        -cogPos.x * scale,
        0.56 - cogPos.y * scale,
        0.05 - cogPos.z * scale,
      ];
    }

    return {
      clonedScene: clone,
      normScale: scale,
      centerOffset:
        pose === 'seated'
          ? seatedOffset
          : ([
              -center.x * scale,
              -box.min.y * scale,
              -center.z * scale,
            ] as [number, number, number]),
      rigBones: foundBones,
      tintSlots: slots,
      clonedMaterials: createdClones,
    };
  }, [pose, scene]);

  // Dispose cloned per-player materials on unmount
  useEffect(() => {
    return () => {
      for (const m of clonedMaterials) {
        m.dispose();
      }
    };
  }, [clonedMaterials]);

  // Dynamically apply the player's chosen 16-color suit palette instantaneously!
  useEffect(() => {
    const preset = getCharacterColorPreset(colorId);
    for (const m of tintSlots.hood) m.color.set(preset.hood);
    for (const m of tintSlots.cape) m.color.set(preset.cape);
    for (const m of tintSlots.trim) m.color.set(preset.trim);
    for (const m of tintSlots.chest) m.color.set(preset.chest);
    for (const m of tintSlots.coatBack) m.color.set(preset.coatBack);

    const eyeHex = isEliminated ? '#475569' : isGlitching ? '#ff1e38' : preset.eyes;
    const eyeIntensity = isEliminated ? 0.35 : isGlitching ? 3.2 : isActiveSpeaker || isTyping ? 2.6 : 1.9;
    for (const m of tintSlots.eyes) {
      m.color.set(eyeHex);
      m.emissive.set(eyeHex);
      m.emissiveIntensity = eyeIntensity;
    }
  }, [colorId, isActiveSpeaker, isEliminated, isGlitching, isTyping, tintSlots]);

  // Direct THREE.AnimationMixer bound directly to clonedScene (zero ref-timing bugs!)
  useEffect(() => {
    if (!animations || animations.length === 0) return;
    const mixer = new THREE.AnimationMixer(clonedScene);
    const clip = animations[0];
    const action = mixer.clipAction(clip);
    action.reset().setLoop(THREE.LoopRepeat, Infinity).play();

    if (clip.duration > 0 && seedOffsetRef.current > 0) {
      mixer.setTime((seedOffsetRef.current * 0.37) % clip.duration);
    }

    mixerRef.current = mixer;
    return () => {
      action.stop();
      mixer.uncacheRoot(clonedScene);
      mixerRef.current = null;
    };
  }, [animations, clonedScene]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();
    const damp = 1 - Math.exp(-dt * 12);

    // 1. Advance embedded GLB skeletal animation every frame (even dt=0 when eliminated so mixer resets bones cleanly!)
    if (mixerRef.current) {
      const speed = isEliminated
        ? 0
        : pose === 'seated'
          ? isTyping
            ? 1.35
            : 0.75
          : isMoving && !isJumping
            ? 1.8
            : isJumping
              ? 1.25
              : 1.0;
      mixerRef.current.update(dt * speed);
    }

    if (!groupRef.current) return;

    // 2. Smooth blend weights for walk & jump procedural skeletal overlays
    walkBlendRef.current = THREE.MathUtils.lerp(
      walkBlendRef.current,
      pose === 'standing' && isMoving && !isJumping ? 1 : 0,
      1 - Math.exp(-dt * 10)
    );
    jumpBlendRef.current = THREE.MathUtils.lerp(
      jumpBlendRef.current,
      pose === 'standing' && isJumping ? 1 : 0,
      1 - Math.exp(-dt * 12)
    );

    // Coordinate-system-independent rotation around any character-local axis (e.g. +X pitch or +Z arm raise/roll)
    // ALWAYS resets from restQuat when resetToRest=true so rotations never accumulate across frames.
    const applyAxisRotation = (
      entry: { bone: THREE.Object3D; restQuat: THREE.Quaternion } | null,
      axX: number,
      axY: number,
      axZ: number,
      angleRad: number,
      resetToRest = true
    ) => {
      if (!entry || !entry.bone.parent) return;
      if (resetToRest) {
        entry.bone.quaternion.copy(entry.restQuat);
      }
      if (Math.abs(angleRad) >= 0.001) {
        groupRef.current!.getWorldQuaternion(scratchRootQuat);
        entry.bone.parent.getWorldQuaternion(scratchParentQuat);
        const mirroredSign = entry.bone.parent.matrixWorld.determinant() < 0 ? -1 : 1;
        scratchAxis
          .set(axX, axY, axZ)
          .applyQuaternion(scratchRootQuat)
          .applyQuaternion(scratchParentQuat.invert())
          .normalize();
        scratchDeltaQuat.setFromAxisAngle(scratchAxis, angleRad * mirroredSign);
        entry.bone.quaternion.premultiply(scratchDeltaQuat);
      }
      entry.bone.updateMatrix();
      if (entry.bone.parent) {
        entry.bone.matrixWorld.multiplyMatrices(
          entry.bone.parent.matrixWorld,
          entry.bone.matrix
        );
      }
    };

    const applyPitchFromRest = (
      entry: { bone: THREE.Object3D; restQuat: THREE.Quaternion } | null,
      angleRad: number,
      resetToRest = true
    ) => applyAxisRotation(entry, 1, 0, 0, angleRad, resetToRest);

    groupRef.current.updateMatrixWorld(true);

    if (pose === 'seated') {
      // ALWAYS reset from restQuat (resetToRest=true) so constant Idle tracks never accumulate across frames!
      // Both thighs bend identically forward (-1.32 rad) above the cushion; both knees bend down (+1.32 rad) in front of seat!
      const typingNod = isTyping ? Math.sin(t * 10) * 0.04 : 0;
      applyPitchFromRest(
        rigBones.spine,
        isEliminated ? 0.14 : isActiveSpeaker ? 0.05 + typingNod : typingNod,
        true
      );
      applyPitchFromRest(rigBones.lThigh, -1.32, true);
      applyPitchFromRest(rigBones.rThigh, -1.32, true);
      applyPitchFromRest(rigBones.lKnee, 1.32, true);
      applyPitchFromRest(rigBones.rKnee, 1.32, true);
      applyPitchFromRest(rigBones.lShoulder, isTyping ? -0.45 + typingNod : -0.32, true);
      applyPitchFromRest(rigBones.rShoulder, isTyping ? -0.45 - typingNod : -0.32, true);

      const seatedY = isEliminated ? -0.05 : 0;
      groupRef.current.position.x = isGlitching
        ? (Math.random() - 0.5) * 0.03
        : THREE.MathUtils.lerp(groupRef.current.position.x, 0, damp);
      groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, seatedY, damp);
      groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, 0, damp);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        isEliminated ? 0.1 : 0,
        damp
      );
      groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, 0, damp);
      groupRef.current.scale.set(
        THREE.MathUtils.lerp(groupRef.current.scale.x, 1, damp),
        THREE.MathUtils.lerp(groupRef.current.scale.y, 1, damp),
        THREE.MathUtils.lerp(groupRef.current.scale.z, 1, damp)
      );
      return;
    }

    // ================= STANDING / WALK / JUMP SKELETAL + PROCEDURAL MOTION =================
    if (isJumping) {
      jumpElapsedRef.current += dt;
    } else {
      jumpElapsedRef.current = 0;
    }

    const wb = walkBlendRef.current;
    const jb = jumpBlendRef.current;
    const walkPhase = t * 10 + seedOffset;
    const jumpArc = Math.sin(Math.min(1, jumpElapsedRef.current * 3.8) * Math.PI);
    const airFlutter = Math.sin(jumpElapsedRef.current * 14) * 0.08 * jb;

    // ALWAYS evaluate from restQuat (resetToRest=true) every frame — even when idle (wb=0, jb=0) —
    // so Three.js constant-track optimization NEVER causes leg/arm rotations to accumulate or freeze twisted!
    const stride = Math.sin(walkPhase);
    const lThighPitch = stride * 0.46 * wb - (0.52 + 0.14 * jumpArc) * jb;
    const rThighPitch = -stride * 0.46 * wb - (0.32 + 0.10 * jumpArc) * jb;
    const lKneePitch = Math.max(0, -Math.cos(walkPhase)) * 0.42 * wb + (0.72 + 0.16 * jumpArc) * jb;
    const rKneePitch = Math.max(0, Math.cos(walkPhase)) * 0.42 * wb + (0.52 + 0.12 * jumpArc) * jb;

    // Dynamic arms: natural counter-swing when walking + expressive upward/outward raise & elbow tuck when jumping!
    const lArmPitch = -stride * 0.34 * wb - (0.42 + 0.16 * jumpArc) * jb;
    const rArmPitch = stride * 0.34 * wb - (0.34 + 0.14 * jumpArc) * jb;
    const armRaiseRoll = (0.88 + 0.22 * jumpArc) * jb + airFlutter;
    const lElbowPitch = -Math.max(0, stride) * 0.24 * wb - (0.58 + 0.15 * jumpArc) * jb;
    const rElbowPitch = -Math.max(0, -stride) * 0.24 * wb - (0.52 + 0.15 * jumpArc) * jb;
    const spinePitch = 0.06 * wb - (0.09 + 0.05 * jumpArc) * jb;

    applyPitchFromRest(rigBones.lThigh, lThighPitch, true);
    applyPitchFromRest(rigBones.rThigh, rThighPitch, true);
    applyPitchFromRest(rigBones.lKnee, lKneePitch, true);
    applyPitchFromRest(rigBones.rKnee, rKneePitch, true);

    if (wb > 0.005 || jb > 0.005) {
      applyPitchFromRest(rigBones.spine, spinePitch, true);

      // Shoulders: first lift outward/upward around +Z (roll), then pitch forward around +X
      applyAxisRotation(rigBones.lShoulder, 0, 0, 1, armRaiseRoll, true);
      applyPitchFromRest(rigBones.lShoulder, lArmPitch, false);
      applyAxisRotation(rigBones.rShoulder, 0, 0, 1, -armRaiseRoll, true);
      applyPitchFromRest(rigBones.rShoulder, rArmPitch, false);

      // Elbows bend naturally in mid-air & during arm swing
      applyPitchFromRest(rigBones.lElbow, lElbowPitch, true);
      applyPitchFromRest(rigBones.rElbow, rElbowPitch, true);

      // Subtle head lift & billowing twin cape wings during jump / run
      if (jb > 0.005) {
        applyPitchFromRest(rigBones.head, -0.10 * jb, true);
      }
      const capeBillow1 = 0.22 * wb + (0.52 + 0.18 * jumpArc) * jb;
      const capeBillow2 = 0.18 * wb + (0.40 + 0.20 * jumpArc) * jb;
      applyPitchFromRest(rigBones.capeL1, capeBillow1, true);
      applyPitchFromRest(rigBones.capeL2, capeBillow2, true);
      applyPitchFromRest(rigBones.capeR1, capeBillow1, true);
      applyPitchFromRest(rigBones.capeR2, capeBillow2, true);
    }

    // Detect jump landing for responsive brief squash
    if (wasJumpingRef.current && !isJumping) {
      landingSquashTimerRef.current = 0.14;
    }
    wasJumpingRef.current = isJumping;
    if (landingSquashTimerRef.current > 0) {
      landingSquashTimerRef.current = Math.max(0, landingSquashTimerRef.current - dt);
    }

    if (isGlitching) {
      groupRef.current.position.x = (Math.random() - 0.5) * 0.03;
    } else {
      groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, 0, damp);
    }

    let targetY = 0;
    let targetRotX = 0;
    let targetRotZ = 0;
    let targetScaleX = 1;
    let targetScaleY = 1;
    let targetScaleZ = 1;

    if (isJumping) {
      targetY = 0.02;
      targetRotX = -0.07;
      targetRotZ = 0;
      targetScaleX = 0.95;
      targetScaleY = 1.08;
      targetScaleZ = 0.95;
    } else if (landingSquashTimerRef.current > 0) {
      targetY = -0.02;
      targetRotX = 0.05;
      targetScaleX = 1.06;
      targetScaleY = 0.92;
      targetScaleZ = 1.06;
    } else if (isMoving) {
      const phase = t * 10 + seedOffset;
      targetY = (Math.sin(phase * 2) * 0.5 + 0.5) * 0.06;
      targetRotZ = Math.sin(phase) * 0.04;
      targetRotX = 0.08;
    } else {
      targetY = 0;
      targetRotX = 0;
      targetRotZ = 0;
      targetScaleY = 1 + Math.sin(t * 2.2 + seedOffset) * 0.01;
    }

    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, damp);
    groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, 0, damp);
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, damp);
    groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, targetRotZ, damp);
    groupRef.current.scale.set(
      THREE.MathUtils.lerp(groupRef.current.scale.x, targetScaleX, damp),
      THREE.MathUtils.lerp(groupRef.current.scale.y, targetScaleY, damp),
      THREE.MathUtils.lerp(groupRef.current.scale.z, targetScaleZ, damp)
    );
  });

  return (
    <group ref={groupRef} name="glb-noir-agent">
      <group
        position={centerOffset}
        scale={[normScale, normScale, normScale]}
      >
        <primitive object={clonedScene} />
      </group>
    </group>
  );
}

/**
 * Procedural "Tailored Noir Agent" (Opsi A):
 * - Smooth human proportions (capsules, tapered cylinders, spheres — zero sharp robot boxes)
 * - Matte charcoal/obsidian tailored blazer with V-neck lapels, light dress shirt, and accent silk tie + pocket square
 * - Clean noir silhouette head with sleek glossy dark sunglasses
 * - Zero Tron/neon LED strips on torso, shoulders, back, or arms
 */
function ProceduralNoirAgent({
  accentColor,
  pose,
  isMoving = false,
  isJumping = false,
  isActiveSpeaker = false,
  isTyping = false,
  isEliminated = false,
  isGlitching = false,
  seedOffset = 0,
}: OperativeCharacterProps) {
  const rootRef = useRef<THREE.Group>(null);
  const upperBodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);

  // Matte dark tailored suit fabric (#18181b)
  const suitMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#18181b',
        roughness: 0.72,
        metalness: 0.12,
      }),
    []
  );

  // Slightly deeper satin-finished lapel & trim
  const lapelMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#111318',
        roughness: 0.56,
        metalness: 0.14,
      }),
    []
  );

  // Crisp dark-silver/off-white dress shirt peeking inside V-neck
  const shirtMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#bfc5d0',
        roughness: 0.65,
        metalness: 0.04,
      }),
    []
  );

  // Sculptural matte noir silhouette for head, neck, hands
  const silhouetteMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#252933',
        roughness: 0.66,
        metalness: 0.08,
      }),
    []
  );

  // Swept-back dark hair silhouette
  const hairMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#0e1015',
        roughness: 0.62,
        metalness: 0.12,
      }),
    []
  );

  // Glossy tinted noir sunglasses with very subtle player-accent sheen
  const shadesMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#07090f',
        emissive: accentColor,
        emissiveIntensity: 0.22,
        roughness: 0.08,
        metalness: 0.88,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Polished dark leather dress shoes
  const shoeMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#0d0f13',
        roughness: 0.28,
        metalness: 0.22,
      }),
    []
  );

  // Rich silk tie & pocket square in player's accent color (subtle visibility, no neon glare)
  const tieMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: 0.28,
        roughness: 0.42,
        metalness: 0.15,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const targetColorObj = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();
    const damp = 1 - Math.exp(-dt * 12);

    const resolvedAccent = isEliminated ? '#3a1a1f' : accentColor;
    targetColorObj.set(resolvedAccent);
    tieMat.color.lerp(targetColorObj, damp);
    tieMat.emissive.lerp(targetColorObj, damp);
    shadesMat.emissive.lerp(targetColorObj, damp);
    tieMat.emissiveIntensity = THREE.MathUtils.lerp(
      tieMat.emissiveIntensity,
      isEliminated ? 0.05 : isGlitching ? 0.85 : isActiveSpeaker || isTyping ? 0.45 : 0.24,
      damp
    );
    shadesMat.emissiveIntensity = THREE.MathUtils.lerp(
      shadesMat.emissiveIntensity,
      isEliminated ? 0.04 : isGlitching ? 0.9 : isActiveSpeaker ? 0.35 : 0.2,
      damp
    );

    if (rootRef.current) {
      if (isGlitching) {
        rootRef.current.position.x = (Math.random() - 0.5) * 0.025;
      } else {
        rootRef.current.position.x = THREE.MathUtils.lerp(rootRef.current.position.x, 0, damp);
      }
    }

    if (pose === 'seated') {
      // ================= SEATED POSE (Penthouse Round Table) =================
      if (rootRef.current) {
        rootRef.current.position.y = THREE.MathUtils.lerp(
          rootRef.current.position.y,
          -0.27,
          damp
        );
      }

      if (upperBodyRef.current) {
        const breathe = Math.sin(t * 1.85 + seedOffset) * 0.007;
        upperBodyRef.current.position.y = 0.78 + breathe;
        upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(
          upperBodyRef.current.rotation.x,
          isEliminated ? 0.18 : isActiveSpeaker ? 0.055 : 0.02,
          damp
        );
      }

      if (headRef.current) {
        const headNod = isEliminated
          ? 0.28
          : isTyping
            ? 0.14 + Math.sin(t * 4) * 0.025
            : Math.sin(t * 1.05 + seedOffset) * 0.025;
        const headTurn = isEliminated
          ? 0
          : Math.sin(t * 0.6 + seedOffset * 1.7) * 0.065;
        headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, headNod, damp);
        headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, headTurn, damp);
      }

      if (leftLegRef.current && rightLegRef.current) {
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, -1.32, damp);
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -1.32, damp);
        leftLegRef.current.rotation.z = THREE.MathUtils.lerp(leftLegRef.current.rotation.z, 0.03, damp);
        rightLegRef.current.rotation.z = THREE.MathUtils.lerp(rightLegRef.current.rotation.z, -0.03, damp);
      }

      if (leftArmRef.current && rightArmRef.current) {
        const typingMotion = isTyping ? Math.sin(t * 14) * 0.045 : 0;
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(
          leftArmRef.current.rotation.x,
          -0.78 + typingMotion,
          damp
        );
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(
          rightArmRef.current.rotation.x,
          -0.78 - typingMotion,
          damp
        );
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, -0.08, damp);
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, 0.08, damp);
      }
      return;
    }

    // ================= STANDING / WALK / JUMP POSE (Lobby Free-Roam) =================
    const walkPhase = t * 10.2 + seedOffset;

    if (rootRef.current) {
      const strideBob = isMoving && !isJumping ? Math.abs(Math.sin(walkPhase)) * 0.038 : 0;
      rootRef.current.position.y = THREE.MathUtils.lerp(
        rootRef.current.position.y,
        strideBob,
        damp
      );
    }

    if (upperBodyRef.current) {
      const breathe = !isMoving && !isJumping ? Math.sin(t * 2.1 + seedOffset) * 0.008 : 0;
      upperBodyRef.current.position.y = 0.78 + breathe;
      const targetLean = isJumping ? 0.1 : isMoving ? 0.075 : 0;
      upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(
        upperBodyRef.current.rotation.x,
        targetLean,
        damp
      );
      upperBodyRef.current.rotation.z = THREE.MathUtils.lerp(
        upperBodyRef.current.rotation.z,
        isMoving && !isJumping ? Math.sin(walkPhase) * 0.028 : 0,
        damp
      );
    }

    if (headRef.current) {
      headRef.current.rotation.x = THREE.MathUtils.lerp(
        headRef.current.rotation.x,
        isJumping ? -0.06 : 0,
        damp
      );
      headRef.current.rotation.y = THREE.MathUtils.lerp(
        headRef.current.rotation.y,
        !isMoving ? Math.sin(t * 0.75 + seedOffset) * 0.075 : 0,
        damp
      );
    }

    if (leftLegRef.current && rightLegRef.current && leftArmRef.current && rightArmRef.current) {
      if (isJumping) {
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, -0.38, damp);
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0.25, damp);
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -0.45, damp);
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.32, damp);
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.2, damp);
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.2, damp);
      } else if (isMoving) {
        const swing = Math.sin(walkPhase) * 0.52;
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, swing, damp);
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -swing, damp);
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -swing * 0.78, damp);
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, swing * 0.78, damp);
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.06, damp);
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.06, damp);
      } else {
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, damp);
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, damp);
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0.03, damp);
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0.03, damp);
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.07, damp);
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.07, damp);
      }
    }
  });

  return (
    <group ref={rootRef} name="tailored-noir-agent">
      {/* ================= UPPER BODY (TAILORED SUIT, SHIRT, TIE, ARMS, HEAD) ================= */}
      <group ref={upperBodyRef} position={[0, 0.78, 0]}>
        {/* Tailored Blazer Lower Hem / Waist */}
        <mesh
          position={[0, 0.03, 0]}
          scale={[1.08, 1, 0.72]}
          castShadow
          material={suitMat}
        >
          <cylinderGeometry args={[0.148, 0.172, 0.22, 24]} />
        </mesh>

        {/* Smooth Tapered Blazer Torso */}
        <mesh
          position={[0, 0.33, 0]}
          scale={[1.12, 1, 0.7]}
          castShadow
          material={suitMat}
        >
          <cylinderGeometry args={[0.19, 0.145, 0.44, 24]} />
        </mesh>

        {/* Smooth Rounded Tailored Shoulders (blending seamlessly into sleeves) */}
        <mesh position={[-0.195, 0.5, 0]} scale={[1.05, 0.78, 0.92]} castShadow material={suitMat}>
          <sphereGeometry args={[0.088, 18, 14]} />
        </mesh>
        <mesh position={[0.195, 0.5, 0]} scale={[1.05, 0.78, 0.92]} castShadow material={suitMat}>
          <sphereGeometry args={[0.088, 18, 14]} />
        </mesh>

        {/* Dress Shirt V-Neck Insert */}
        <mesh position={[0, 0.43, 0.118]} scale={[0.92, 1, 0.45]} material={shirtMat}>
          <cylinderGeometry args={[0.082, 0.012, 0.26, 16]} />
        </mesh>

        {/* Crisp Blazer Collar with subtle accent collar trim */}
        <mesh position={[0, 0.555, -0.015]} material={lapelMat}>
          <cylinderGeometry args={[0.105, 0.125, 0.065, 20, 1, true, Math.PI * 0.25, Math.PI * 1.5]} />
        </mesh>
        <mesh position={[0, 0.588, -0.015]} rotation={[Math.PI / 2, 0, 0]} material={tieMat}>
          <torusGeometry args={[0.105, 0.005, 8, 24, Math.PI * 1.3]} />
        </mesh>
        <mesh
          position={[-0.062, 0.425, 0.124]}
          rotation={[0.06, 0.12, -0.25]}
          material={lapelMat}
        >
          <capsuleGeometry args={[0.022, 0.22, 6, 12]} />
        </mesh>
        <mesh
          position={[0.062, 0.425, 0.124]}
          rotation={[0.06, -0.12, 0.25]}
          material={lapelMat}
        >
          <capsuleGeometry args={[0.022, 0.22, 6, 12]} />
        </mesh>

        {/* Slim Silk Tie (Player Accent Color — sole refined chest color marker) */}
        <mesh position={[0, 0.515, 0.145]} material={tieMat}>
          <sphereGeometry args={[0.022, 12, 10]} />
        </mesh>
        <mesh position={[0, 0.41, 0.142]} scale={[1, 1, 0.35]} material={tieMat}>
          <cylinderGeometry args={[0.014, 0.024, 0.2, 12]} />
        </mesh>

        {/* Subtle Pocket Square Accent on Left Chest */}
        <mesh position={[0.105, 0.41, 0.128]} rotation={[0, 0.18, -0.08]} material={tieMat}>
          <boxGeometry args={[0.042, 0.014, 0.008]} />
        </mesh>

        {/* Neck */}
        <mesh position={[0, 0.585, 0]} material={silhouetteMat}>
          <cylinderGeometry args={[0.052, 0.062, 0.1, 16]} />
        </mesh>

        {/* ================= HEAD, SLEEK HAIR & GLOSSY NOIR SHADES ================= */}
        <group ref={headRef} position={[0, 0.735, 0]}>
          {/* Smooth realistic oval head silhouette */}
          <mesh scale={[0.85, 1.07, 0.93]} castShadow material={silhouetteMat}>
            <sphereGeometry args={[0.128, 24, 20]} />
          </mesh>

          {/* Clean swept-back dark hair silhouette */}
          <mesh position={[0, 0.032, -0.015]} scale={[0.89, 0.94, 0.96]} material={hairMat}>
            <sphereGeometry args={[0.128, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          </mesh>

          {/* Sleek thin glossy dark sunglasses wrapping across eyes */}
          <mesh position={[0, 0.018, 0.012]} material={shadesMat}>
            <cylinderGeometry
              args={[0.118, 0.118, 0.034, 24, 1, true, -Math.PI * 0.32, Math.PI * 0.64]}
            />
          </mesh>
        </group>

        {/* ================= ARTICULATED LEFT ARM (TAILORED SLEEVE) ================= */}
        <group ref={leftArmRef} position={[-0.235, 0.48, 0]}>
          <mesh position={[0, -0.145, 0]} castShadow material={suitMat}>
            <capsuleGeometry args={[0.048, 0.21, 8, 14]} />
          </mesh>
          <mesh position={[0, -0.375, 0.018]} rotation={[-0.1, 0, 0]} castShadow material={suitMat}>
            <capsuleGeometry args={[0.041, 0.2, 8, 14]} />
          </mesh>
          {/* Subtle dress shirt cuff peeking out */}
          <mesh position={[0, -0.495, 0.03]} material={shirtMat}>
            <cylinderGeometry args={[0.038, 0.036, 0.022, 14]} />
          </mesh>
          {/* Smooth hand */}
          <mesh position={[0, -0.545, 0.036]} scale={[0.85, 1.15, 0.75]} material={silhouetteMat}>
            <sphereGeometry args={[0.04, 14, 12]} />
          </mesh>
        </group>

        {/* ================= ARTICULATED RIGHT ARM (TAILORED SLEEVE) ================= */}
        <group ref={rightArmRef} position={[0.235, 0.48, 0]}>
          <mesh position={[0, -0.145, 0]} castShadow material={suitMat}>
            <capsuleGeometry args={[0.048, 0.21, 8, 14]} />
          </mesh>
          <mesh position={[0, -0.375, 0.018]} rotation={[-0.1, 0, 0]} castShadow material={suitMat}>
            <capsuleGeometry args={[0.041, 0.2, 8, 14]} />
          </mesh>
          <mesh position={[0, -0.495, 0.03]} material={shirtMat}>
            <cylinderGeometry args={[0.038, 0.036, 0.022, 14]} />
          </mesh>
          <mesh position={[0, -0.545, 0.036]} scale={[0.85, 1.15, 0.75]} material={silhouetteMat}>
            <sphereGeometry args={[0.04, 14, 12]} />
          </mesh>
        </group>
      </group>

      {/* ================= ARTICULATED LEFT LEG (SLIM TROUSERS & DRESS SHOE) ================= */}
      <group ref={leftLegRef} position={[-0.095, 0.76, 0]}>
        <mesh position={[0, -0.19, 0]} castShadow material={suitMat}>
          <capsuleGeometry args={[0.062, 0.27, 8, 14]} />
        </mesh>
        <mesh position={[0, -0.51, 0]} castShadow material={suitMat}>
          <capsuleGeometry args={[0.049, 0.27, 8, 14]} />
        </mesh>
        {/* Polished Leather Dress Shoe */}
        <mesh
          position={[0, -0.715, 0.045]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.92, 1.0, 0.78]}
          castShadow
          material={shoeMat}
        >
          <capsuleGeometry args={[0.046, 0.115, 8, 14]} />
        </mesh>
      </group>

      {/* ================= ARTICULATED RIGHT LEG (SLIM TROUSERS & DRESS SHOE) ================= */}
      <group ref={rightLegRef} position={[0.095, 0.76, 0]}>
        <mesh position={[0, -0.19, 0]} castShadow material={suitMat}>
          <capsuleGeometry args={[0.062, 0.27, 8, 14]} />
        </mesh>
        <mesh position={[0, -0.51, 0]} castShadow material={suitMat}>
          <capsuleGeometry args={[0.049, 0.27, 8, 14]} />
        </mesh>
        <mesh
          position={[0, -0.715, 0.045]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.92, 1.0, 0.78]}
          castShadow
          material={shoeMat}
        >
          <capsuleGeometry args={[0.046, 0.115, 8, 14]} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Smart OperativeCharacter Wrapper:
 * Loads `/models/agent.glb` directly via `useGLTF` inside Suspense + ErrorBoundary,
 * seamlessly falling back to the procedural Tailored Noir Agent while streaming or on error.
 */
export function OperativeCharacter(props: OperativeCharacterProps) {
  const proceduralFallback = <ProceduralNoirAgent {...props} />;

  return (
    <GlbErrorBoundary fallback={proceduralFallback}>
      <Suspense fallback={proceduralFallback}>
        <GlbAgentModel {...props} />
      </Suspense>
    </GlbErrorBoundary>
  );
}
