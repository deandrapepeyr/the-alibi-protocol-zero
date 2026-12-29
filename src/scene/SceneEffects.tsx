import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  Glitch,
  Noise,
  Vignette,
} from '@react-three/postprocessing';
import { BlendFunction, GlitchMode } from 'postprocessing';
import * as THREE from 'three';
import { SceneMode } from '../types/game';

interface SceneEffectsProps {
  sceneMode: SceneMode;
  sabotageGlitchActive: boolean;
}

const NORMAL_OFFSET = new THREE.Vector2(0.0005, 0.0005);
const REVEAL_OFFSET = new THREE.Vector2(0.0055, 0.0028);

export function SceneEffects({ sceneMode, sabotageGlitchActive }: SceneEffectsProps) {
  const isReveal = sceneMode === 'reveal';
  const isEmergency = sceneMode === 'emergency';
  const isGlitching =
    isReveal || sceneMode === 'kill_reveal' || sabotageGlitchActive;

  return (
    <EffectComposer multisampling={0}>
      <Bloom
        intensity={isReveal ? 1.15 : isEmergency ? 0.95 : 0.7}
        luminanceThreshold={0.45}
        luminanceSmoothing={0.85}
        mipmapBlur
      />
      <ChromaticAberration
        blendFunction={BlendFunction.NORMAL}
        offset={isGlitching ? REVEAL_OFFSET : NORMAL_OFFSET}
        radialModulation={false}
        modulationOffset={0.15}
      />
      <Glitch
        delay={new THREE.Vector2(0.12, 0.35)}
        duration={new THREE.Vector2(0.12, 0.35)}
        strength={new THREE.Vector2(0.22, 0.45)}
        mode={GlitchMode.SPORADIC}
        active={isGlitching}
        ratio={0.85}
      />
      <Noise opacity={isGlitching ? 0.095 : 0.04} />
      <Vignette eskil={false} offset={0.22} darkness={0.78} />
    </EffectComposer>
  );
}
