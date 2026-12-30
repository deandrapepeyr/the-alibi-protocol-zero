import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  PARKOUR_COINS,
  PARKOUR_PLATFORMS,
  ParkourCoin,
  ParkourPlatform,
  ParkourZone,
  getPlatformWorldPos,
} from '../config/lobbyParkour';

interface LobbyParkourCourseProps {
  visible: boolean;
  /** Map of coinId -> expiry timestamp (ms). While Date.now() < expiry, coin is hidden (cooling down). */
  collectedUntil: Record<string, number>;
}

const ZONE_GLOW_HEX: Record<ParkourZone, string> = {
  start: '#34d399',
  ramp: '#f5b951',
  zigzag: '#fb923c',
  moving: '#22d3ee',
  gauntlet: '#f43f5e',
  summit: '#fde047',
};

function ParkourPadMesh({
  plat,
  slabMat,
  rimMat,
}: {
  plat: ParkourPlatform;
  slabMat: THREE.MeshStandardMaterial;
  rimMat: THREE.MeshStandardMaterial;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const centerY = plat.topY - plat.thickness / 2;
  const glowHex = ZONE_GLOW_HEX[plat.zone];
  const isMoving = Boolean(plat.moveAxis && plat.moveAmp && plat.moveSpeed);

  useFrame(({ clock }) => {
    if (!groupRef.current || !isMoving) return;
    const pos = getPlatformWorldPos(plat, clock.getElapsedTime());
    groupRef.current.position.x = pos.x;
    groupRef.current.position.z = pos.z;
  });

  return (
    <group ref={groupRef} position={[plat.x, 0, plat.z]}>
      {/* Main Floating Obsidian Deck */}
      <mesh position={[0, centerY, 0]} material={slabMat}>
        <boxGeometry args={[plat.width, plat.thickness, plat.depth]} />
      </mesh>

      {/* Zone-Colored Neon Architectural Rim */}
      <mesh position={[0, plat.topY - 0.025, 0]} material={rimMat}>
        <boxGeometry args={[plat.width + 0.04, 0.032, plat.depth + 0.04]} />
      </mesh>

      {/* Under-pad Hover Thruster Ring */}
      <mesh
        position={[0, plat.topY - plat.thickness - 0.015, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry
          args={[
            Math.min(plat.width, plat.depth) * 0.22,
            Math.min(plat.width, plat.depth) * 0.36,
            24,
          ]}
        />
        <meshBasicMaterial
          color={glowHex}
          transparent
          opacity={isMoving ? 0.8 : 0.55}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Start Pad Pillar & Clean Floating Entry Marker on Right Terrace Edge */}
      {plat.zone === 'start' && (
        <>
          <mesh position={[0, (plat.topY - plat.thickness) / 2, 0]} material={slabMat}>
            <cylinderGeometry args={[0.14, 0.22, plat.topY - plat.thickness, 14]} />
          </mesh>
          <Html position={[0, plat.topY + 0.95, 0]} center distanceFactor={6.5} zIndexRange={[5, 0]}>
            <div className="pointer-events-none px-2.5 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-400/70 text-[9px] font-bold tracking-widest text-emerald-200 uppercase whitespace-nowrap shadow-lg">
              SKY PARKOUR →
            </div>
          </Html>
        </>
      )}

      {/* Sky Summit Trophy Shrine Ring */}
      {plat.zone === 'summit' && (
        <>
          <mesh position={[0, plat.topY + 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.56, 0.72, 32]} />
            <meshBasicMaterial color="#fde047" transparent opacity={0.85} side={THREE.DoubleSide} />
          </mesh>
          <Html position={[0, plat.topY + 1.95, 0]} center distanceFactor={8} zIndexRange={[5, 0]}>
            <div className="pointer-events-none px-2.5 py-0.5 rounded-full bg-amber-950/90 border border-yellow-400/80 text-[9px] font-extrabold tracking-widest text-yellow-200 uppercase whitespace-nowrap shadow-lg">
              👑 SUMMIT (+10 KOIN)
            </div>
          </Html>
        </>
      )}

      {/* Emissive rims + Bloom provide crisp sky visibility without extra per-platform pointLights */}
    </group>
  );
}

const COIN_DISC_MAT = new THREE.MeshStandardMaterial({
  color: '#f5b942',
  emissive: '#d97706',
  emissiveIntensity: 0.75,
  metalness: 0.85,
  roughness: 0.18,
});
const CROWN_DISC_MAT = new THREE.MeshStandardMaterial({
  color: '#ffd84d',
  emissive: '#f59e0b',
  emissiveIntensity: 1.2,
  metalness: 0.85,
  roughness: 0.18,
});
const COIN_RING_MAT = new THREE.MeshStandardMaterial({
  color: '#fff3b0',
  emissive: '#fbbf24',
  emissiveIntensity: 0.9,
  metalness: 0.9,
  roughness: 0.15,
});
const COIN_DIAMOND_MAT = new THREE.MeshStandardMaterial({
  color: '#fff8d6',
  emissive: '#fde047',
  emissiveIntensity: 1.15,
  metalness: 0.8,
  roughness: 0.15,
});
const CROWN_HALO_MAT = new THREE.MeshBasicMaterial({
  color: '#fde047',
  transparent: true,
  opacity: 0.75,
});
const COIN_DISC_GEO = new THREE.CylinderGeometry(0.21, 0.21, 0.055, 18);
const CROWN_DISC_GEO = new THREE.CylinderGeometry(0.38, 0.38, 0.1, 22);
const COIN_RING_GEO = new THREE.TorusGeometry(0.21 * 0.64, 0.21 * 0.08, 8, 18);
const CROWN_RING_GEO = new THREE.TorusGeometry(0.38 * 0.64, 0.38 * 0.08, 8, 20);
const COIN_DIAMOND_GEO = new THREE.BoxGeometry(0.055 * 1.18, 0.21 * 0.52, 0.21 * 0.52);
const CROWN_DIAMOND_GEO = new THREE.BoxGeometry(0.1 * 1.18, 0.38 * 0.52, 0.38 * 0.52);
const CROWN_HALO_GEO = new THREE.TorusGeometry(0.62, 0.025, 8, 24);
const BURST_RING_GEO = new THREE.RingGeometry(0.24, 0.36, 20);

function SpinningGoldCoin({
  coin,
  isCollected,
}: {
  coin: ParkourCoin;
  isCollected: boolean;
}) {
  const coinRef = useRef<THREE.Group>(null);
  const burstRef = useRef<THREE.Mesh>(null);
  const wasCollectedRef = useRef(false);
  const burstProgressRef = useRef(1);

  const isCrown = Boolean(coin.isSummitCrown);
  const thickness = isCrown ? 0.1 : 0.055;

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();

    if (isCollected && !wasCollectedRef.current) {
      burstProgressRef.current = 0;
    }
    wasCollectedRef.current = isCollected;

    if (coinRef.current) {
      const targetScale = isCollected ? 0.001 : 1;
      const s = THREE.MathUtils.lerp(
        coinRef.current.scale.x,
        targetScale,
        1 - Math.exp(-dt * 14)
      );
      coinRef.current.scale.set(s, s, s);
      coinRef.current.visible = s > 0.02;
      if (coinRef.current.visible) {
        coinRef.current.rotation.y = t * (isCrown ? 2.4 : 2.9) + coin.x;
        coinRef.current.position.y =
          coin.y + Math.sin(t * 3.1 + coin.z) * (isCrown ? 0.11 : 0.07);
      }
    }

    if (burstRef.current) {
      if (burstProgressRef.current < 1) {
        burstProgressRef.current = Math.min(1, burstProgressRef.current + dt * 2.2);
        const p = burstProgressRef.current;
        const sc = 0.5 + p * (isCrown ? 3.8 : 2.2);
        burstRef.current.scale.set(sc, sc, sc);
        burstRef.current.visible = true;
        const mat = burstRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - p) * 0.9;
      } else {
        burstRef.current.visible = false;
      }
    }
  });

  return (
    <group>
      <group ref={coinRef} position={[coin.x, coin.y, coin.z]}>
        {/* Main Metallic Gold Coin Disc (shared geometry & material, no castShadow) */}
        <mesh
          rotation={[0, 0, Math.PI / 2]}
          geometry={isCrown ? CROWN_DISC_GEO : COIN_DISC_GEO}
          material={isCrown ? CROWN_DISC_MAT : COIN_DISC_MAT}
        />

        {/* Embossed Gold Rings on Both Faces */}
        <mesh
          position={[thickness * 0.52, 0, 0]}
          rotation={[0, Math.PI / 2, 0]}
          geometry={isCrown ? CROWN_RING_GEO : COIN_RING_GEO}
          material={COIN_RING_MAT}
        />
        <mesh
          position={[-thickness * 0.52, 0, 0]}
          rotation={[0, Math.PI / 2, 0]}
          geometry={isCrown ? CROWN_RING_GEO : COIN_RING_GEO}
          material={COIN_RING_MAT}
        />

        {/* Center Diamond Emblem */}
        <mesh
          rotation={[0, 0, Math.PI / 4]}
          geometry={isCrown ? CROWN_DIAMOND_GEO : COIN_DIAMOND_GEO}
          material={COIN_DIAMOND_MAT}
        />

        {isCrown && (
          <mesh
            rotation={[Math.PI / 2, 0, 0]}
            geometry={CROWN_HALO_GEO}
            material={CROWN_HALO_MAT}
          />
        )}
      </group>

      {/* Pickup Sparkle Burst Ring */}
      <mesh
        ref={burstRef}
        position={[coin.x, coin.y, coin.z]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={BURST_RING_GEO}
        visible={false}
      >
        <meshBasicMaterial
          color="#fde047"
          transparent
          opacity={0}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

/**
 * 22-Platform Challenging Sky-Tower Parkour Course located OFF TO THE RIGHT SIDE
 * of the Rooftop Terrace (leaving the main Lobby Terrace completely open!).
 */
export function LobbyParkourCourse({
  visible,
  collectedUntil,
}: LobbyParkourCourseProps) {
  const slabMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#151a26',
        roughness: 0.38,
        metalness: 0.45,
      }),
    []
  );

  const zoneRimMats = useMemo(() => {
    const makeRim = (color: string, emissive: string, intensity: number) =>
      new THREE.MeshStandardMaterial({
        color,
        emissive,
        emissiveIntensity: intensity,
        roughness: 0.24,
        metalness: 0.48,
      });
    return {
      start: makeRim('#34d399', '#10b981', 1.6),
      ramp: makeRim('#f5b951', '#d97706', 1.3),
      zigzag: makeRim('#fb923c', '#ea580c', 1.35),
      moving: makeRim('#22d3ee', '#06b6d4', 1.6),
      gauntlet: makeRim('#f43f5e', '#e11d48', 1.65),
      summit: makeRim('#fde047', '#f59e0b', 2.0),
    } satisfies Record<ParkourZone, THREE.MeshStandardMaterial>;
  }, []);

  if (!visible) return null;

  const now = Date.now();

  return (
    <group name="lobby-sky-parkour">
      {PARKOUR_PLATFORMS.map((plat) => (
        <ParkourPadMesh
          key={plat.id}
          plat={plat}
          slabMat={slabMat}
          rimMat={zoneRimMats[plat.zone]}
        />
      ))}

      {PARKOUR_COINS.map((coin) => {
        const expiry = collectedUntil[coin.id] ?? 0;
        const isCollected = expiry > now;
        return (
          <SpinningGoldCoin
            key={coin.id}
            coin={coin}
            isCollected={isCollected}
          />
        );
      })}
    </group>
  );
}
