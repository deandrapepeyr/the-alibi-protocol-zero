import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  Glitch,
  Vignette,
} from '@react-three/postprocessing';
import { BlendFunction, GlitchMode } from 'postprocessing';
import * as THREE from 'three';
import { SceneMode } from '../types/game';

interface SceneEffectsProps {
  sceneMode: SceneMode;
  sabotageGlitchActive: boolean;
  isMobile?: boolean;
}

const NORMAL_OFFSET = new THREE.Vector2(0.0004, 0.0004);
const REVEAL_OFFSET = new THREE.Vector2(0.0055, 0.0028);
const GLITCH_DELAY = new THREE.Vector2(0.12, 0.35);
const GLITCH_DURATION = new THREE.Vector2(0.12, 0.35);
const GLITCH_STRENGTH = new THREE.Vector2(0.22, 0.45);

export function SceneEffects({
  sceneMode,
  sabotageGlitchActive,
  isMobile = false,
}: SceneEffectsProps) {
  const isReveal = sceneMode === 'reveal';
  const isEmergency = sceneMode === 'emergency';
  const isGlitching =
    isReveal || sceneMode === 'kill_reveal' || sabotageGlitchActive;

  // On mobile GPUs, skip heavy multi-pass EffectComposer during normal gameplay for silky-smooth FPS;
  // only activate Glitch + Vignette during brief dramatic sabotage / kill / reveal beats!
  if (isMobile && !isGlitching) {
    return null;
  }

  return (
    <EffectComposer multisampling={0}>
      <Bloom
        intensity={isReveal ? 1.1 : isEmergency ? 0.9 : 0.62}
        luminanceThreshold={0.5}
        luminanceSmoothing={0.85}
        mipmapBlur
        levels={isMobile ? 3 : 5}
      />
      <ChromaticAberration
        blendFunction={BlendFunction.NORMAL}
        offset={isGlitching ? REVEAL_OFFSET : NORMAL_OFFSET}
        radialModulation={false}
        modulationOffset={0.15}
      />
      <Glitch
        delay={GLITCH_DELAY}
        duration={GLITCH_DURATION}
        strength={GLITCH_STRENGTH}
        mode={GlitchMode.SPORADIC}
        active={isGlitching}
        ratio={0.85}
      />
      <Vignette eskil={false} offset={0.22} darkness={0.74} />
    </EffectComposer>
  );
}
