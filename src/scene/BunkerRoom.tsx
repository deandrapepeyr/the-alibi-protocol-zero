import { useMemo } from 'react';
import * as THREE from 'three';
import { SceneMode } from '../types/game';

interface BunkerRoomProps {
  sceneMode: SceneMode;
}

interface BuildingSpec {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  hasBeacon: boolean;
  windows: Array<{ wx: number; wy: number; color: string }>;
}

/** Deterministic pseudo-random generator so skyline stays stable across renders */
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function BunkerRoom({ sceneMode }: BunkerRoomProps) {
  const isCrimson = sceneMode === 'emergency' || sceneMode === 'reveal';

  const slateWallMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#12151f',
        roughness: 0.68,
        metalness: 0.28,
      }),
    []
  );

  const darkWoodMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#1b1615',
        roughness: 0.58,
        metalness: 0.18,
      }),
    []
  );

  const brushedMetalMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#202532',
        roughness: 0.36,
        metalness: 0.84,
      }),
    []
  );

  const marbleFloorMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#0e1118',
        roughness: 0.28,
        metalness: 0.48,
      }),
    []
  );

  const buildingMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#0a0e1a',
        roughness: 0.85,
        metalness: 0.25,
      }),
    []
  );

  // Procedural Midnight City Skyline outside the panoramic -Z window
  const skyline = useMemo<BuildingSpec[]>(() => {
    const rand = seededRandom(4209);
    const buildings: BuildingSpec[] = [];
    const windowColors = ['#f6c677', '#ffe2ad', '#8cb4ff', '#d49a47'];

    for (let i = 0; i < 26; i++) {
      const x = -21 + i * 1.68 + (rand() - 0.5) * 0.8;
      const z = -12.5 - rand() * 11.0;
      const width = 1.4 + rand() * 1.8;
      const depth = 1.4 + rand() * 1.8;
      const height = 5.5 + rand() * 13.5;
      const hasBeacon = height > 13.5 && rand() > 0.35;

      const windows: Array<{ wx: number; wy: number; color: string }> = [];
      const cols = Math.max(2, Math.floor(width * 2.2));
      const rows = Math.max(4, Math.floor(height * 1.15));
      for (let r = 1; r < rows; r++) {
        if (rand() > 0.52) continue;
        for (let c = 0; c < cols; c++) {
          if (rand() > 0.42) continue;
          const wx = -width / 2 + 0.25 + (c / Math.max(1, cols - 1)) * (width - 0.5);
          const wy = 1.2 + (r / rows) * (height - 1.8);
          windows.push({
            wx,
            wy,
            color: windowColors[Math.floor(rand() * windowColors.length)],
          });
        }
      }

      buildings.push({ x, z, width, depth, height, hasBeacon, windows });
    }
    return buildings;
  }, []);

  const wallSlatPositions = useMemo(() => [-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2], []);
  const corridorLights = useMemo(() => [7.4, 9.6, 11.8], []);

  const warmAccent = isCrimson ? '#ff1e38' : '#e09f42';
  const warmAccentIntensity = isCrimson ? 2.2 : 1.15;
  const crimsonAccent = isCrimson ? '#ff1e38' : '#8f1b28';

  return (
    <group name="midnight-penthouse-lounge">
      {/* Polished dark slate/marble lounge floor (strictly inside z: -6..+6 to prevent Z-fighting with terrace) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
        material={marbleFloorMat}
      >
        <planeGeometry args={[12.4, 12.0]} />
      </mesh>

      {/* Glowing warm architectural inlay ring under the round table (fits up to 12 seats) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <ringGeometry args={[3.88, 3.96, 72]} />
        <meshStandardMaterial
          color={warmAccent}
          emissive={warmAccent}
          emissiveIntensity={isCrimson ? 1.8 : 0.75}
          roughness={0.3}
          metalness={0.6}
        />
      </mesh>

      {/* Ceiling with recessed dark coffer */}
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, 4.4, 0]}
        material={slateWallMat}
      >
        <planeGeometry args={[14, 14]} />
      </mesh>

      {/* Recessed ceiling perimeter amber LED cove strips */}
      <mesh position={[-5.55, 4.34, 0]}>
        <boxGeometry args={[0.06, 0.04, 11.2]} />
        <meshStandardMaterial
          color={warmAccent}
          emissive={warmAccent}
          emissiveIntensity={warmAccentIntensity}
        />
      </mesh>
      <mesh position={[5.55, 4.34, 0]}>
        <boxGeometry args={[0.06, 0.04, 11.2]} />
        <meshStandardMaterial
          color={warmAccent}
          emissive={warmAccent}
          emissiveIntensity={warmAccentIntensity}
        />
      </mesh>

      {/* ================= LEFT & RIGHT ARCHITECTURAL PANEL WALLS ================= */}
      {/* Left Wall (-X) */}
      <mesh position={[-6.0, 2.2, 0]} receiveShadow material={slateWallMat}>
        <boxGeometry args={[0.35, 4.4, 12.4]} />
      </mesh>
      {wallSlatPositions.map((z) => (
        <group key={`left-panel-${z}`} position={[-5.78, 2.2, z]}>
          <mesh material={darkWoodMat}>
            <boxGeometry args={[0.08, 3.9, 1.12]} />
          </mesh>
          <mesh position={[0.05, 0, 0.62]}>
            <boxGeometry args={[0.02, 3.7, 0.025]} />
            <meshStandardMaterial
              color={warmAccent}
              emissive={warmAccent}
              emissiveIntensity={warmAccentIntensity * 0.85}
            />
          </mesh>
        </group>
      ))}
      {/* Subtle crimson baseboard accent on left wall */}
      <mesh position={[-5.78, 0.14, 0]}>
        <boxGeometry args={[0.04, 0.035, 11.2]} />
        <meshStandardMaterial
          color={crimsonAccent}
          emissive={crimsonAccent}
          emissiveIntensity={isCrimson ? 2.2 : 0.7}
        />
      </mesh>

      {/* Right Wall (+X) */}
      <mesh position={[6.0, 2.2, 0]} receiveShadow material={slateWallMat}>
        <boxGeometry args={[0.35, 4.4, 12.4]} />
      </mesh>
      {wallSlatPositions.map((z) => (
        <group key={`right-panel-${z}`} position={[5.78, 2.2, z]}>
          <mesh material={darkWoodMat}>
            <boxGeometry args={[0.08, 3.9, 1.12]} />
          </mesh>
          <mesh position={[-0.05, 0, 0.62]}>
            <boxGeometry args={[0.02, 3.7, 0.025]} />
            <meshStandardMaterial
              color={warmAccent}
              emissive={warmAccent}
              emissiveIntensity={warmAccentIntensity * 0.85}
            />
          </mesh>
        </group>
      ))}
      <mesh position={[5.78, 0.14, 0]}>
        <boxGeometry args={[0.04, 0.035, 11.2]} />
        <meshStandardMaterial
          color={crimsonAccent}
          emissive={crimsonAccent}
          emissiveIntensity={isCrimson ? 2.2 : 0.7}
        />
      </mesh>

      {/* ================= PANORAMIC CITY VIEW WINDOW (-Z WALL) ================= */}
      {/* Low window sill & top header */}
      <mesh position={[0, 0.25, -6.0]} material={slateWallMat}>
        <boxGeometry args={[12.4, 0.5, 0.36]} />
      </mesh>
      <mesh position={[0, 4.18, -6.0]} material={slateWallMat}>
        <boxGeometry args={[12.4, 0.44, 0.36]} />
      </mesh>
      {/* Sleek matte-black vertical window mullions */}
      {[-5.6, -2.8, 0, 2.8, 5.6].map((mx) => (
        <mesh key={`mullion-${mx}`} position={[mx, 2.2, -5.95]} material={brushedMetalMat}>
          <boxGeometry args={[0.14, 3.85, 0.22]} />
        </mesh>
      ))}
      {/* Subtle tinted panoramic glass sheet */}
      <mesh position={[0, 2.2, -5.98]}>
        <planeGeometry args={[11.6, 3.6]} />
        <meshPhysicalMaterial
          color="#0c152b"
          transparent
          opacity={0.18}
          roughness={0.08}
          metalness={0.6}
        />
      </mesh>
      {/* Soft warm sill light strip */}
      <mesh position={[0, 0.52, -5.84]}>
        <boxGeometry args={[11.2, 0.03, 0.03]} />
        <meshStandardMaterial
          color={warmAccent}
          emissive={warmAccent}
          emissiveIntensity={isCrimson ? 2.0 : 0.9}
        />
      </mesh>

      {/* ================= PROCEDURAL MIDNIGHT CITY SKYLINE ================= */}
      <group name="city-skyline" position={[0, -3.6, 0]}>
        {/* Deep midnight city horizon glow backdrop */}
        <mesh position={[0, 5.5, -26.5]}>
          <planeGeometry args={[58, 22]} />
          <meshBasicMaterial color={isCrimson ? '#1c060c' : '#101830'} />
        </mesh>

        {skyline.map((b, idx) => (
          <group key={`bldg-${idx}`} position={[b.x, b.height / 2, b.z]}>
            <mesh material={buildingMat}>
              <boxGeometry args={[b.width, b.height, b.depth]} />
            </mesh>

            {/* Glowing skyscraper windows facing the penthouse */}
            {b.windows.map((w, wIdx) => (
              <mesh
                key={`win-${idx}-${wIdx}`}
                position={[w.wx, w.wy - b.height / 2, b.depth / 2 + 0.02]}
              >
                <planeGeometry args={[0.18, 0.26]} />
                <meshBasicMaterial color={w.color} />
              </mesh>
            ))}

            {/* Rooftop aviation crimson beacon */}
            {b.hasBeacon && (
              <mesh position={[0, b.height / 2 + 0.14, 0]}>
                <sphereGeometry args={[0.09, 8, 8]} />
                <meshBasicMaterial color="#ff2a44" />
              </mesh>
            )}
          </group>
        ))}
      </group>

      {/* ================= FRONT WALL (+Z) AROUND VIP DOUBLE DOORS ================= */}
      <mesh position={[-3.75, 2.2, 6.0]} receiveShadow material={slateWallMat}>
        <boxGeometry args={[4.9, 4.4, 0.38]} />
      </mesh>
      <mesh position={[3.75, 2.2, 6.0]} receiveShadow material={slateWallMat}>
        <boxGeometry args={[4.9, 4.4, 0.38]} />
      </mesh>
      <mesh position={[0, 3.7, 6.0]} receiveShadow material={slateWallMat}>
        <boxGeometry args={[2.6, 1.4, 0.38]} />
      </mesh>

      {/* Architectural vertical fluted panels & warm accent trims on exterior VIP facade (+Z side) */}
      {[-4.85, -3.55, -2.25, 2.25, 3.55, 4.85].map((fx) => (
        <group key={`facade-panel-${fx}`} position={[fx, 2.15, 6.23]}>
          <mesh receiveShadow castShadow material={darkWoodMat}>
            <boxGeometry args={[1.02, 3.9, 0.08]} />
          </mesh>
          <mesh position={[0, 0, 0.045]} material={brushedMetalMat}>
            <boxGeometry args={[0.04, 3.75, 0.025]} />
          </mesh>
          {(Math.abs(fx) === 2.25 || Math.abs(fx) === 4.85) && (
            <mesh position={[fx < 0 ? 0.54 : -0.54, 0, 0.03]}>
              <boxGeometry args={[0.025, 3.4, 0.025]} />
              <meshStandardMaterial
                color={warmAccent}
                emissive={warmAccent}
                emissiveIntensity={isCrimson ? 1.8 : 0.95}
              />
            </mesh>
          )}
        </group>
      ))}

      {/* Subtle architectural dark-metal baseboard on exterior front facade */}
      <mesh position={[-3.75, 0.14, 6.23]} material={brushedMetalMat}>
        <boxGeometry args={[4.85, 0.24, 0.08]} />
      </mesh>
      <mesh position={[3.75, 0.14, 6.23]} material={brushedMetalMat}>
        <boxGeometry args={[4.85, 0.24, 0.08]} />
      </mesh>

      {/* ================= OUTDOOR ROOFTOP TERRACE / VIP FOYER (+Z: 6.1 -> 15.8) ================= */}
      <group name="outdoor-rooftop-terrace">
        {/* Warm dark wood deck floor (offset at y = -0.012 to prevent Z-fighting with interior marble) */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -0.012, 10.95]}
          receiveShadow
          material={darkWoodMat}
        >
          <planeGeometry args={[12.8, 9.7]} />
        </mesh>

        {/* Elevated stone/metal welcome landing pad right in front of VIP doors (non-overlapping z & y) */}
        <mesh position={[0, 0.008, 6.96]} receiveShadow material={slateWallMat}>
          <boxGeometry args={[3.4, 0.03, 1.38]} />
        </mesh>
        <mesh position={[0, 0.025, 7.63]}>
          <boxGeometry args={[3.2, 0.008, 0.03]} />
          <meshStandardMaterial
            color="#e6a84c"
            emissive="#e6a84c"
            emissiveIntensity={1.2}
          />
        </mesh>

        {/* Dark stone perimeter border around the wood deck (raised clearly above deck) */}
        <mesh position={[0, 0.015, 15.75]} receiveShadow material={slateWallMat}>
          <boxGeometry args={[13.0, 0.045, 0.45]} />
        </mesh>
        <mesh position={[-6.3, 0.015, 11.0]} receiveShadow material={slateWallMat}>
          <boxGeometry args={[0.45, 0.045, 9.8]} />
        </mesh>
        <mesh position={[6.3, 0.015, 11.0]} receiveShadow material={slateWallMat}>
          <boxGeometry args={[0.45, 0.045, 9.8]} />
        </mesh>

        {/* Sleek cantilevered entrance awning above VIP smoked-glass doors */}
        <mesh position={[0, 3.65, 7.2]} material={slateWallMat}>
          <boxGeometry args={[6.8, 0.18, 2.4]} />
        </mesh>
        <mesh position={[0, 3.65, 8.41]} material={brushedMetalMat}>
          <boxGeometry args={[6.84, 0.2, 0.05]} />
        </mesh>
        <mesh position={[0, 3.55, 7.2]}>
          <boxGeometry args={[4.4, 0.03, 0.08]} />
          <meshStandardMaterial
            color="#f2ba66"
            emissive="#f2ba66"
            emissiveIntensity={1.9}
          />
        </mesh>

        {/* Dedicated warm canopy downlights illuminating VIP doors, facade panels, and terrace landing */}
        <pointLight
          position={[0, 3.35, 6.95]}
          color="#ffca7a"
          intensity={18}
          distance={10}
          decay={1.6}
        />
        <pointLight
          position={[-2.4, 3.15, 6.85]}
          color="#f2b863"
          intensity={8}
          distance={8}
          decay={1.8}
        />
        <pointLight
          position={[2.4, 3.15, 6.85]}
          color="#f2b863"
          intensity={8}
          distance={8}
          decay={1.8}
        />

        {/* Transparent Glass Balustrade Railings (Left, Right, Rear) */}
        {/* Rear railing (+Z = 15.75) */}
        <mesh position={[0, 0.58, 15.75]}>
          <boxGeometry args={[12.6, 1.05, 0.05]} />
          <meshPhysicalMaterial
            color="#0f182d"
            transparent
            opacity={0.26}
            roughness={0.08}
            metalness={0.65}
          />
        </mesh>
        <mesh position={[0, 1.12, 15.75]} material={brushedMetalMat}>
          <boxGeometry args={[12.75, 0.055, 0.09]} />
        </mesh>

        {/* Left railing (-X = -6.35) */}
        <mesh position={[-6.35, 0.58, 11.0]}>
          <boxGeometry args={[0.05, 1.05, 9.5]} />
          <meshPhysicalMaterial
            color="#0f182d"
            transparent
            opacity={0.26}
            roughness={0.08}
            metalness={0.65}
          />
        </mesh>
        <mesh position={[-6.35, 1.12, 11.0]} material={brushedMetalMat}>
          <boxGeometry args={[0.09, 0.055, 9.6]} />
        </mesh>

        {/* Right railing (+X = +6.35) */}
        <mesh position={[6.35, 0.58, 11.0]}>
          <boxGeometry args={[0.05, 1.05, 9.5]} />
          <meshPhysicalMaterial
            color="#0f182d"
            transparent
            opacity={0.26}
            roughness={0.08}
            metalness={0.65}
          />
        </mesh>
        <mesh position={[6.35, 1.12, 11.0]} material={brushedMetalMat}>
          <boxGeometry args={[0.09, 0.055, 9.6]} />
        </mesh>

        {/* Minimalist Outdoor Lounge Sofas (Left & Right) */}
        {[-4.75, 4.75].map((sx, idx) => (
          <group key={`terrace-sofa-${idx}`} position={[sx, 0, 11.0]}>
            {/* Sofa base */}
            <mesh position={[0, 0.24, 0]} castShadow receiveShadow material={slateWallMat}>
              <boxGeometry args={[1.05, 0.36, 3.0]} />
            </mesh>
            {/* Sofa backrest facing inward */}
            <mesh
              position={[sx < 0 ? -0.42 : 0.42, 0.62, 0]}
              castShadow
              material={slateWallMat}
            >
              <boxGeometry args={[0.24, 0.56, 3.0]} />
            </mesh>
            {/* Warm under-sofa ambient LED strip */}
            <mesh position={[sx < 0 ? 0.52 : -0.52, 0.05, 0]}>
              <boxGeometry args={[0.03, 0.03, 2.7]} />
              <meshStandardMaterial
                color="#e5a64a"
                emissive="#e5a64a"
                emissiveIntensity={1.4}
              />
            </mesh>
          </group>
        ))}

        {/* 4 Minimalist Architectural Planters with Dark Emerald Foliage */}
        {[
          [-5.25, 7.45],
          [5.25, 7.45],
          [-5.25, 14.55],
          [5.25, 14.55],
        ].map(([px, pz], idx) => (
          <group key={`planter-${idx}`} position={[px, 0, pz]}>
            <mesh position={[0, 0.32, 0]} castShadow receiveShadow material={brushedMetalMat}>
              <boxGeometry args={[0.85, 0.64, 0.85]} />
            </mesh>
            {/* Stylized layered minimalist greenery */}
            <mesh position={[0, 0.88, 0]} castShadow>
              <dodecahedronGeometry args={[0.38, 1]} />
              <meshStandardMaterial color="#183328" roughness={0.82} metalness={0.05} />
            </mesh>
            <mesh position={[0.16, 1.15, -0.1]} castShadow>
              <dodecahedronGeometry args={[0.26, 1]} />
              <meshStandardMaterial color="#1f4032" roughness={0.8} metalness={0.05} />
            </mesh>
          </group>
        ))}

        {/* Warm Terrace Walkway & Bollard Lights */}
        {corridorLights.map((z) => (
          <group key={`terrace-bollard-${z}`}>
            <mesh position={[-6.05, 0.32, z]} material={brushedMetalMat}>
              <cylinderGeometry args={[0.05, 0.05, 0.64, 10]} />
            </mesh>
            <mesh position={[-6.05, 0.58, z]}>
              <cylinderGeometry args={[0.052, 0.052, 0.1, 10]} />
              <meshStandardMaterial
                color="#f0b254"
                emissive="#f0b254"
                emissiveIntensity={2.0}
              />
            </mesh>
            <mesh position={[6.05, 0.32, z]} material={brushedMetalMat}>
              <cylinderGeometry args={[0.05, 0.05, 0.64, 10]} />
            </mesh>
            <mesh position={[6.05, 0.58, z]}>
              <cylinderGeometry args={[0.052, 0.052, 0.1, 10]} />
              <meshStandardMaterial
                color="#f0b254"
                emissive="#f0b254"
                emissiveIntensity={2.0}
              />
            </mesh>
          </group>
        ))}

        {/* Surrounding Outdoor City Skyline (Left, Right, Rear) */}
        <group name="terrace-skyline" position={[0, -4.0, 0]}>
          {[
            { x: -16.5, z: 9.0, w: 3.2, d: 3.2, h: 12.5 },
            { x: -18.0, z: 14.5, w: 3.8, d: 3.5, h: 16.0 },
            { x: -15.5, z: 20.5, w: 3.0, d: 3.0, h: 10.5 },
            { x: 16.5, z: 8.5, w: 3.4, d: 3.4, h: 14.5 },
            { x: 18.2, z: 15.0, w: 3.6, d: 3.2, h: 11.5 },
            { x: 15.8, z: 21.0, w: 3.2, d: 3.2, h: 15.0 },
            { x: -7.5, z: 25.5, w: 4.2, d: 3.6, h: 13.5 },
            { x: 0.5, z: 27.0, w: 4.8, d: 4.0, h: 17.5 },
            { x: 8.2, z: 25.0, w: 4.0, d: 3.6, h: 12.0 },
          ].map((b, i) => (
            <group key={`terrace-bldg-${i}`} position={[b.x, b.h / 2, b.z]}>
              <mesh material={buildingMat}>
                <boxGeometry args={[b.w, b.h, b.d]} />
              </mesh>
              <mesh position={[0, b.h * 0.2, b.z > 22 ? -b.d / 2 - 0.03 : 0]}>
                <boxGeometry args={[b.w * 0.55, 0.22, b.d + 0.06]} />
                <meshBasicMaterial color={i % 2 === 0 ? '#f0ba65' : '#89b4fa'} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Warm Terrace Ambient Overhead & Foyer Lights */}
        <pointLight
          position={[0, 3.2, 8.8]}
          color="#f2ba68"
          intensity={14}
          distance={14}
          decay={1.8}
        />
        <pointLight
          position={[0, 3.4, 13.4]}
          color="#7296e0"
          intensity={8}
          distance={16}
          decay={1.8}
        />
      </group>
    </group>
  );
}
