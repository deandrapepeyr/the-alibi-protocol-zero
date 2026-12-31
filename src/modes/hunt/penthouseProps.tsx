import { MutableRefObject, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LobbyTransform } from '../../types/game';

/* ============================================================================
 * MIDNIGHT PENTHOUSE TOWER — HIGH-CONTRAST 3D ENVIRONMENT DESIGN KIT
 * Crisp, readable luxury noir-tech textures & detailed landmark room props.
 * Zero extra dynamic pointLights -> maintains high FPS on mobile & desktop!
 * ============================================================================ */

interface PenthouseTexturePack {
  midnightMarble: THREE.CanvasTexture;
  navyCarpet: THREE.CanvasTexture;
  walnutParquet: THREE.CanvasTexture;
  industrialSteel: THREE.CanvasTexture;
  noirFlutedWall: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  cctvScreen: THREE.CanvasTexture;
  radarScreen: THREE.CanvasTexture;
  serverScreen: THREE.CanvasTexture;
  artGoldNoir: THREE.CanvasTexture;
  nightSkyline: THREE.CanvasTexture;
  meetingScreen: THREE.CanvasTexture;
}

let cachedPack: PenthouseTexturePack | null = null;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function configureRepeat(tex: THREE.CanvasTexture, rx: number, ry: number): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function getPenthouseTextures(): PenthouseTexturePack {
  if (cachedPack) return cachedPack;

  // 1. Crisp Slate-Marble Corridor Tile with subtle gold veining (clearly readable under normal light!)
  const [mCan, mCtx] = makeCanvas(256, 256);
  mCtx.fillStyle = '#4c5b70';
  mCtx.fillRect(0, 0, 256, 256);
  mCtx.fillStyle = '#55657c';
  mCtx.fillRect(4, 4, 120, 120);
  mCtx.fillRect(132, 132, 120, 120);
  mCtx.strokeStyle = 'rgba(245, 198, 102, 0.22)';
  mCtx.lineWidth = 2;
  mCtx.beginPath();
  mCtx.moveTo(0, 62);
  mCtx.bezierCurveTo(75, 40, 140, 120, 256, 95);
  mCtx.moveTo(20, 210);
  mCtx.bezierCurveTo(110, 175, 175, 240, 256, 190);
  mCtx.stroke();
  mCtx.strokeStyle = '#2a3545';
  mCtx.lineWidth = 3;
  mCtx.strokeRect(1.5, 1.5, 125, 125);
  mCtx.strokeRect(129.5, 1.5, 125, 125);
  mCtx.strokeRect(1.5, 129.5, 125, 125);
  mCtx.strokeRect(129.5, 129.5, 125, 125);
  const midnightMarble = configureRepeat(new THREE.CanvasTexture(mCan), 14, 14);

  // 2. Smooth Plush Navy Velvet Carpet (NO grid lines — looks like real soft meeting-room carpet!)
  const [cCan, cCtx] = makeCanvas(128, 128);
  cCtx.fillStyle = '#334b6e';
  cCtx.fillRect(0, 0, 128, 128);
  // Subtle organic woven fiber speckles (zero tile border lines!)
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const v = (x * 17 + y * 31) % 11;
      if (v < 3) {
        cCtx.fillStyle = 'rgba(255, 255, 255, 0.045)';
        cCtx.fillRect(x, y, 2, 2);
      } else if (v === 5) {
        cCtx.fillStyle = 'rgba(15, 23, 42, 0.08)';
        cCtx.fillRect(x, y, 2, 2);
      }
    }
  }
  const navyCarpet = configureRepeat(new THREE.CanvasTexture(cCan), 12, 12);

  // 3. Warm Golden-Walnut Herringbone Parquet (CEO, Sky Lounge, VIP Pantry)
  const [wCan, wCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#8b5e3c';
  wCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    wCtx.fillStyle = y % 64 === 0 ? '#9c6b45' : '#7d5334';
    wCtx.fillRect(0, y, 256, 30);
    wCtx.strokeStyle = '#4f321c';
    wCtx.lineWidth = 2;
    wCtx.strokeRect(0, y, 128, 32);
    wCtx.strokeRect(128, y, 128, 32);
  }
  const walnutParquet = configureRepeat(new THREE.CanvasTexture(wCan), 8, 8);

  // 4. Crisp Brushed Industrial Steel Grating (Server Vault, Power Generator, Helipad, Storage)
  const [sCan, sCtx] = makeCanvas(128, 128);
  sCtx.fillStyle = '#424e61';
  sCtx.fillRect(0, 0, 128, 128);
  sCtx.strokeStyle = '#5a6a82';
  sCtx.lineWidth = 2;
  for (let i = 0; i < 128; i += 16) {
    sCtx.beginPath();
    sCtx.moveTo(i, 0);
    sCtx.lineTo(i, 128);
    sCtx.moveTo(0, i);
    sCtx.lineTo(128, i);
    sCtx.stroke();
  }
  sCtx.strokeStyle = '#252f3d';
  sCtx.lineWidth = 4;
  sCtx.strokeRect(0, 0, 128, 128);
  const industrialSteel = configureRepeat(new THREE.CanvasTexture(sCan), 8, 8);

  // 5. Architectural Fluted Wall Panel with Crisp Gold Trim (lighter upper panel so rooms pop cleanly!)
  const [wlCan, wlCtx] = makeCanvas(256, 256);
  wlCtx.fillStyle = '#4c596e';
  wlCtx.fillRect(0, 0, 256, 256);
  wlCtx.fillStyle = '#3f4c60';
  for (let x = 0; x < 256; x += 24) {
    wlCtx.fillRect(x, 0, 10, 198);
  }
  wlCtx.fillStyle = '#2b3546';
  wlCtx.fillRect(0, 204, 256, 52);
  wlCtx.fillStyle = '#eab308';
  wlCtx.fillRect(0, 198, 256, 6);
  const noirFlutedWall = configureRepeat(new THREE.CanvasTexture(wlCan), 2, 1);

  // 6. Yellow-Black Diagonal Hazard Stripe (Doorway thresholds & Generator borders)
  const [hCan, hCtx] = makeCanvas(128, 128);
  hCtx.fillStyle = '#eab308';
  hCtx.fillRect(0, 0, 128, 128);
  hCtx.fillStyle = '#111827';
  for (let i = -128; i < 256; i += 32) {
    hCtx.beginPath();
    hCtx.moveTo(i, 0);
    hCtx.lineTo(i + 16, 0);
    hCtx.lineTo(i - 112, 128);
    hCtx.lineTo(i - 128, 128);
    hCtx.closePath();
    hCtx.fill();
  }
  const hazardStripe = configureRepeat(new THREE.CanvasTexture(hCan), 3, 1);

  // 7. CCTV Multi-Cam Grid Screen
  const [ccCan, ccCtx] = makeCanvas(256, 144);
  ccCtx.fillStyle = '#071826';
  ccCtx.fillRect(0, 0, 256, 144);
  ccCtx.strokeStyle = '#38bdf8';
  ccCtx.lineWidth = 2;
  ccCtx.strokeRect(8, 8, 114, 60);
  ccCtx.strokeRect(134, 8, 114, 60);
  ccCtx.strokeRect(8, 76, 114, 60);
  ccCtx.strokeRect(134, 76, 114, 60);
  ccCtx.fillStyle = '#7dd3fc';
  ccCtx.font = 'bold 11px monospace';
  ccCtx.fillText('CAM-01 HALL', 16, 24);
  ccCtx.fillText('CAM-02 VAULT', 142, 24);
  ccCtx.fillText('CAM-03 LOUNGE', 16, 92);
  ccCtx.fillText('CAM-04 CEO', 142, 92);
  ccCtx.fillStyle = '#ef4444';
  ccCtx.fillRect(102, 15, 8, 8);
  const cctvScreen = new THREE.CanvasTexture(ccCan);
  cctvScreen.colorSpace = THREE.SRGBColorSpace;

  // 8. Helipad / Security Radar Screen
  const [rdCan, rdCtx] = makeCanvas(256, 144);
  rdCtx.fillStyle = '#062018';
  rdCtx.fillRect(0, 0, 256, 144);
  rdCtx.strokeStyle = '#34d399';
  rdCtx.lineWidth = 2;
  for (const r of [20, 42, 62]) {
    rdCtx.beginPath();
    rdCtx.arc(128, 72, r, 0, Math.PI * 2);
    rdCtx.stroke();
  }
  rdCtx.beginPath();
  rdCtx.moveTo(128, 72);
  rdCtx.lineTo(182, 34);
  rdCtx.stroke();
  const radarScreen = new THREE.CanvasTexture(rdCan);
  radarScreen.colorSpace = THREE.SRGBColorSpace;

  // 9. Server Diagnostic Screen
  const [svCan, svCtx] = makeCanvas(256, 144);
  svCtx.fillStyle = '#0b1426';
  svCtx.fillRect(0, 0, 256, 144);
  svCtx.fillStyle = '#38bdf8';
  svCtx.font = 'bold 13px monospace';
  svCtx.fillText('PROTOCOL ZERO // CORE', 16, 26);
  for (let i = 0; i < 6; i++) {
    svCtx.fillStyle = i % 2 === 0 ? '#22c55e' : '#fbbf24';
    svCtx.fillRect(16, 42 + i * 15, 80 + ((i * 37) % 130), 8);
  }
  const serverScreen = new THREE.CanvasTexture(svCan);
  serverScreen.colorSpace = THREE.SRGBColorSpace;

  // 10. Luxury Gold-Noir Abstract Painting
  const [arCan, arCtx] = makeCanvas(256, 160);
  const grad = arCtx.createLinearGradient(0, 0, 256, 160);
  grad.addColorStop(0, '#1e293b');
  grad.addColorStop(0.5, '#334155');
  grad.addColorStop(1, '#0f172a');
  arCtx.fillStyle = grad;
  arCtx.fillRect(0, 0, 256, 160);
  arCtx.strokeStyle = '#fbbf24';
  arCtx.lineWidth = 6;
  arCtx.beginPath();
  arCtx.arc(128, 78, 44, 0, Math.PI * 2);
  arCtx.stroke();
  arCtx.fillStyle = 'rgba(251, 191, 36, 0.45)';
  arCtx.fillRect(36, 110, 184, 14);
  const artGoldNoir = new THREE.CanvasTexture(arCan);
  artGoldNoir.colorSpace = THREE.SRGBColorSpace;

  // 11. Panoramic Midnight City Skyline Window (for Sky Lounge & Helipad Access!)
  const [skCan, skCtx] = makeCanvas(512, 192);
  const sGrad = skCtx.createLinearGradient(0, 0, 0, 192);
  sGrad.addColorStop(0, '#0a162e');
  sGrad.addColorStop(0.65, '#172a4f');
  sGrad.addColorStop(1, '#263b5e');
  skCtx.fillStyle = sGrad;
  skCtx.fillRect(0, 0, 512, 192);
  // City silhouette skyscrapers + glowing golden/cyan windows
  const buildings = [
    [10, 68, 48], [66, 44, 56], [130, 82, 44], [182, 34, 64],
    [256, 58, 52], [316, 28, 68], [392, 72, 46], [446, 48, 58],
  ];
  for (const [bx, by, bw] of buildings) {
    skCtx.fillStyle = '#09111f';
    skCtx.fillRect(bx, by, bw, 192 - by);
    for (let wy = by + 10; wy < 180; wy += 14) {
      for (let wx = bx + 6; wx < bx + bw - 8; wx += 11) {
        if ((wx + wy) % 3 !== 0) {
          skCtx.fillStyle = (wx * wy) % 5 === 0 ? '#38bdf8' : '#fbbf24';
          skCtx.fillRect(wx, wy, 5, 6);
        }
      }
    }
  }
  const nightSkyline = new THREE.CanvasTexture(skCan);
  nightSkyline.colorSpace = THREE.SRGBColorSpace;

  // 12. Grand Meeting Hall Executive Briefing Screen Texture
  const [msCan, msCtx] = makeCanvas(512, 224);
  const msGrad = msCtx.createLinearGradient(0, 0, 512, 224);
  msGrad.addColorStop(0, '#07111f');
  msGrad.addColorStop(1, '#0f1f36');
  msCtx.fillStyle = msGrad;
  msCtx.fillRect(0, 0, 512, 224);
  // Gold header bar
  msCtx.fillStyle = '#e8b853';
  msCtx.fillRect(20, 18, 472, 3);
  msCtx.fillStyle = '#fde68a';
  msCtx.font = 'bold 20px monospace';
  msCtx.fillText('PROTOCOL ZERO // TOWER BRIEFING', 24, 48);
  msCtx.fillStyle = '#38bdf8';
  msCtx.font = 'bold 12px monospace';
  msCtx.fillText('SECTOR STATUS: 11 ROOMS ONLINE', 24, 70);
  // Left radar ring diagram
  msCtx.strokeStyle = '#38bdf8';
  msCtx.lineWidth = 2;
  msCtx.beginPath();
  msCtx.arc(100, 148, 48, 0, Math.PI * 2);
  msCtx.stroke();
  msCtx.beginPath();
  msCtx.arc(100, 148, 26, 0, Math.PI * 2);
  msCtx.stroke();
  msCtx.fillStyle = '#ef4444';
  msCtx.beginPath();
  msCtx.arc(118, 134, 5, 0, Math.PI * 2);
  msCtx.fill();
  // Right sector telemetry bars
  const bars = [
    ['SERVER VAULT', 0.85, '#38bdf8'],
    ['POWER GEN', 0.92, '#22c55e'],
    ['SKY LOUNGE', 0.74, '#e879f9'],
    ['ARCHIVE SAFE', 0.96, '#fbbf24'],
  ] as const;
  bars.forEach(([lbl, pct, col], i) => {
    const by = 104 + i * 27;
    msCtx.fillStyle = '#cbd5e1';
    msCtx.font = 'bold 11px monospace';
    msCtx.fillText(lbl, 180, by + 10);
    msCtx.fillStyle = '#1e293b';
    msCtx.fillRect(295, by, 185, 13);
    msCtx.fillStyle = col;
    msCtx.fillRect(295, by, Math.round(185 * pct), 13);
  });
  const meetingScreen = new THREE.CanvasTexture(msCan);
  meetingScreen.colorSpace = THREE.SRGBColorSpace;

  cachedPack = {
    midnightMarble,
    navyCarpet,
    walnutParquet,
    industrialSteel,
    noirFlutedWall,
    hazardStripe,
    cctvScreen,
    radarScreen,
    serverScreen,
    artGoldNoir,
    nightSkyline,
    meetingScreen,
  };
  return cachedPack;
}

/* ================= SHARED LUXURY NOIR MATERIALS ================= */
export const PH_MATS = {
  mahogany: new THREE.MeshStandardMaterial({ color: '#7c4728', roughness: 0.36, metalness: 0.14 }),
  darkOak: new THREE.MeshStandardMaterial({ color: '#613c24', roughness: 0.45, metalness: 0.12 }),
  gold: new THREE.MeshStandardMaterial({ color: '#e8b853', roughness: 0.26, metalness: 0.78 }),
  chrome: new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.22, metalness: 0.85 }),
  darkSteel: new THREE.MeshStandardMaterial({ color: '#39465a', roughness: 0.4, metalness: 0.58 }),
  obsidian: new THREE.MeshStandardMaterial({ color: '#1b2333', roughness: 0.34, metalness: 0.38 }),
  leather: new THREE.MeshStandardMaterial({ color: '#3c3034', roughness: 0.5, metalness: 0.1 }),
  burgundyVelvet: new THREE.MeshStandardMaterial({ color: '#7f2940', roughness: 0.68, metalness: 0.08 }),
  creamMarble: new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.28, metalness: 0.18 }),
  whiteAppliance: new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.32, metalness: 0.15 }),
  hazardYellow: new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.42, metalness: 0.2 }),
  crateWood: new THREE.MeshStandardMaterial({ color: '#b88953', roughness: 0.8 }),
  leafGreen: new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.72 }),
  potDark: new THREE.MeshStandardMaterial({ color: '#2d3748', roughness: 0.48, metalness: 0.28 }),
  binBlue: new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.48 }),
  binYellow: new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.48 }),
  binGreen: new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.48 }),
  waterGallon: new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.2, transparent: true, opacity: 0.82 }),
  glassTint: new THREE.MeshStandardMaterial({
    color: '#7dd3fc',
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.34,
  }),
  ledCyan: new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  ledGreen: new THREE.MeshBasicMaterial({ color: '#22c55e' }),
  ledAmber: new THREE.MeshBasicMaterial({ color: '#fbbf24' }),
  ledRed: new THREE.MeshBasicMaterial({ color: '#ef4444' }),
  warmGlow: new THREE.MeshBasicMaterial({ color: '#fde68a' }),
};

/* ================= REUSABLE 3D ENVIRONMENT PROPS ================= */

export function ExecutiveChair3D({
  position,
  rotationY = 0,
  mat = PH_MATS.leather,
}: {
  position: [number, number, number];
  rotationY?: number;
  mat?: THREE.Material;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.46, 0]} material={mat}>
        <boxGeometry args={[0.56, 0.09, 0.54]} />
      </mesh>
      <mesh position={[0, 0.88, 0.23]} material={mat}>
        <boxGeometry args={[0.52, 0.74, 0.09]} />
      </mesh>
      <mesh position={[0, 1.24, 0.23]} material={PH_MATS.gold}>
        <boxGeometry args={[0.46, 0.04, 0.1]} />
      </mesh>
      <mesh position={[-0.29, 0.62, 0.02]} material={PH_MATS.gold}>
        <boxGeometry args={[0.05, 0.05, 0.4]} />
      </mesh>
      <mesh position={[0.29, 0.62, 0.02]} material={PH_MATS.gold}>
        <boxGeometry args={[0.05, 0.05, 0.4]} />
      </mesh>
      <mesh position={[0, 0.25, 0]} material={PH_MATS.gold}>
        <cylinderGeometry args={[0.04, 0.04, 0.38, 8]} />
      </mesh>
      <mesh position={[0, 0.06, 0]} material={PH_MATS.darkSteel}>
        <cylinderGeometry args={[0.28, 0.3, 0.06, 10]} />
      </mesh>
    </group>
  );
}

export function ServerVaultRack3D({
  position,
  rotationY = 0,
  alertRed = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  alertRed?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 1.28, 0]} material={PH_MATS.obsidian}>
        <boxGeometry args={[1.18, 2.56, 0.92]} />
      </mesh>
      <mesh position={[0, 2.57, 0]} material={PH_MATS.darkSteel}>
        <boxGeometry args={[1.22, 0.06, 0.96]} />
      </mesh>
      {[0.55, 0.95, 1.35, 1.75, 2.15].map((y, idx) => (
        <group key={y}>
          <mesh position={[0, y, 0.47]} material={PH_MATS.darkSteel}>
            <boxGeometry args={[1.02, 0.22, 0.02]} />
          </mesh>
          <mesh
            position={[-0.22, y, 0.485]}
            material={
              alertRed ? PH_MATS.ledRed : idx % 2 === 0 ? PH_MATS.ledCyan : PH_MATS.ledGreen
            }
          >
            <boxGeometry args={[0.42, 0.045, 0.015]} />
          </mesh>
          <mesh position={[0.35, y, 0.485]} material={alertRed ? PH_MATS.ledRed : PH_MATS.ledAmber}>
            <boxGeometry args={[0.1, 0.045, 0.015]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function PowerGeneratorUnit3D({
  position,
  rotationY = 0,
  isOffline = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  isOffline?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.16, 0]} material={PH_MATS.hazardYellow}>
        <boxGeometry args={[2.6, 0.32, 1.55]} />
      </mesh>
      <mesh position={[0, 1.0, 0]} rotation={[0, 0, Math.PI / 2]} material={PH_MATS.darkSteel}>
        <cylinderGeometry args={[0.62, 0.62, 2.2, 16]} />
      </mesh>
      {[-0.65, 0, 0.65].map((x) => (
        <mesh
          key={x}
          position={[x, 1.0, 0]}
          rotation={[0, 0, Math.PI / 2]}
          material={isOffline ? PH_MATS.obsidian : PH_MATS.ledCyan}
        >
          <cylinderGeometry args={[0.66, 0.66, 0.14, 16]} />
        </mesh>
      ))}
      <mesh position={[0.75, 1.85, 0]} material={PH_MATS.obsidian}>
        <cylinderGeometry args={[0.16, 0.2, 0.85, 12]} />
      </mesh>
    </group>
  );
}

export function SecurityCctvConsole3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const tex = useMemo(() => getPenthouseTextures(), []);
  const cctvMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: tex.cctvScreen }),
    [tex.cctvScreen]
  );
  const radarMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: tex.radarScreen }),
    [tex.radarScreen]
  );

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.78, 0]} material={PH_MATS.obsidian}>
        <boxGeometry args={[3.4, 0.12, 1.1]} />
      </mesh>
      <mesh position={[-1.45, 0.38, 0]} material={PH_MATS.darkSteel}>
        <boxGeometry args={[0.25, 0.76, 0.95]} />
      </mesh>
      <mesh position={[1.45, 0.38, 0]} material={PH_MATS.darkSteel}>
        <boxGeometry args={[0.25, 0.76, 0.95]} />
      </mesh>
      {[
        { x: -1.05, rot: 0.28, mat: cctvMat },
        { x: 0, rot: 0, mat: radarMat },
        { x: 1.05, rot: -0.28, mat: cctvMat },
      ].map((m, i) => (
        <group key={i} position={[m.x, 1.24, -0.18]} rotation={[0, m.rot, 0]}>
          <mesh material={PH_MATS.obsidian}>
            <boxGeometry args={[0.98, 0.62, 0.06]} />
          </mesh>
          <mesh position={[0, 0, 0.035]} material={m.mat}>
            <planeGeometry args={[0.9, 0.54]} />
          </mesh>
        </group>
      ))}
      <ExecutiveChair3D position={[0, 0, 1.05]} rotationY={0} />
    </group>
  );
}

export function LoungeSofaSet3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.32, 0]} material={PH_MATS.burgundyVelvet}>
        <boxGeometry args={[2.8, 0.42, 0.95]} />
      </mesh>
      <mesh position={[0, 0.76, -0.36]} material={PH_MATS.burgundyVelvet}>
        <boxGeometry args={[2.8, 0.58, 0.24]} />
      </mesh>
      <mesh position={[-1.32, 0.56, 0]} material={PH_MATS.burgundyVelvet}>
        <boxGeometry args={[0.2, 0.45, 0.95]} />
      </mesh>
      <mesh position={[1.32, 0.56, 0]} material={PH_MATS.burgundyVelvet}>
        <boxGeometry args={[0.2, 0.45, 0.95]} />
      </mesh>
      <mesh position={[0, 0.08, 0]} material={PH_MATS.gold}>
        <boxGeometry args={[2.76, 0.08, 0.9]} />
      </mesh>
      <mesh position={[0, 0.44, 1.25]} material={PH_MATS.glassTint}>
        <boxGeometry args={[1.65, 0.05, 0.85]} />
      </mesh>
      <mesh position={[0, 0.22, 1.25]} material={PH_MATS.gold}>
        <boxGeometry args={[1.55, 0.04, 0.75]} />
      </mesh>
    </group>
  );
}

export function SkyLoungeBar3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.56, 0]} material={PH_MATS.obsidian}>
        <boxGeometry args={[5.2, 1.12, 0.95]} />
      </mesh>
      <mesh position={[0, 1.15, 0]} material={PH_MATS.creamMarble}>
        <boxGeometry args={[5.4, 0.08, 1.15]} />
      </mesh>
      {/* Warm gold under-counter glow strip */}
      <mesh position={[0, 1.07, 0.5]} material={PH_MATS.warmGlow}>
        <boxGeometry args={[5.1, 0.05, 0.03]} />
      </mesh>
      <mesh position={[0, 0.16, 0.62]} rotation={[0, 0, Math.PI / 2]} material={PH_MATS.gold}>
        <cylinderGeometry args={[0.03, 0.03, 5.1, 8]} />
      </mesh>
      {[-1.8, -0.6, 0.6, 1.8].map((x) => (
        <group key={x} position={[x, 0, 1.15]}>
          <mesh position={[0, 0.78, 0]} material={PH_MATS.burgundyVelvet}>
            <cylinderGeometry args={[0.24, 0.22, 0.09, 14]} />
          </mesh>
          <mesh position={[0, 0.38, 0]} material={PH_MATS.gold}>
            <cylinderGeometry args={[0.035, 0.035, 0.74, 8]} />
          </mesh>
          <mesh position={[0, 0.04, 0]} material={PH_MATS.darkSteel}>
            <cylinderGeometry args={[0.22, 0.24, 0.05, 10]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Real VIP Pantry Kitchen Suite: Espresso Counter + Chrome Espresso Machine + Fridge + Gallon Dispenser + 3 Bins */
export function VipPantryKitchen3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Main Marble Kitchen Counter */}
      <mesh position={[-0.8, 0.5, 0]} material={PH_MATS.mahogany}>
        <boxGeometry args={[4.2, 1.0, 0.92]} />
      </mesh>
      <mesh position={[-0.8, 1.03, 0]} material={PH_MATS.creamMarble}>
        <boxGeometry args={[4.3, 0.07, 1.0]} />
      </mesh>
      {/* Commercial Espresso Machine */}
      <mesh position={[-1.9, 1.35, -0.05]} material={PH_MATS.chrome}>
        <boxGeometry args={[0.72, 0.56, 0.5]} />
      </mesh>
      <mesh position={[-1.9, 1.48, 0.22]} material={PH_MATS.ledAmber}>
        <boxGeometry args={[0.42, 0.06, 0.03]} />
      </mesh>
      {/* Stainless Double-Door Fridge */}
      <mesh position={[2.25, 1.15, 0]} material={PH_MATS.chrome}>
        <boxGeometry args={[1.15, 2.3, 0.95]} />
      </mesh>
      <mesh position={[2.25, 1.15, 0.49]} material={PH_MATS.darkSteel}>
        <boxGeometry args={[0.04, 2.1, 0.04]} />
      </mesh>
      {/* Water Dispenser + Blue Gallon */}
      <group position={[3.35, 0, 0]}>
        <mesh position={[0, 0.55, 0]} material={PH_MATS.whiteAppliance}>
          <boxGeometry args={[0.52, 1.1, 0.52]} />
        </mesh>
        <mesh position={[0, 1.35, 0]} material={PH_MATS.waterGallon}>
          <cylinderGeometry args={[0.19, 0.19, 0.52, 14]} />
        </mesh>
      </group>
      {/* 3 Color-Coded Recycling Bins (Blue / Yellow / Green) */}
      <mesh position={[4.3, 0.42, 0]} material={PH_MATS.binBlue}>
        <boxGeometry args={[0.44, 0.84, 0.44]} />
      </mesh>
      <mesh position={[4.85, 0.42, 0]} material={PH_MATS.binYellow}>
        <boxGeometry args={[0.44, 0.84, 0.44]} />
      </mesh>
      <mesh position={[5.4, 0.42, 0]} material={PH_MATS.binGreen}>
        <boxGeometry args={[0.44, 0.84, 0.44]} />
      </mesh>
    </group>
  );
}

/** Commercial Office Photocopier / Printer */
export function Photocopier3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.56, 0]} material={PH_MATS.whiteAppliance}>
        <boxGeometry args={[1.15, 1.12, 0.85]} />
      </mesh>
      <mesh position={[0, 1.18, -0.05]} material={PH_MATS.darkSteel}>
        <boxGeometry args={[1.08, 0.12, 0.72]} />
      </mesh>
      <mesh position={[0.35, 1.16, 0.35]} material={PH_MATS.ledCyan}>
        <boxGeometry args={[0.26, 0.05, 0.14]} />
      </mesh>
    </group>
  );
}

export function SteelVaultSafe3D({
  position,
  rotationY = 0,
  scale = 1,
}: {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh position={[0, 1.05, 0]} material={PH_MATS.darkSteel}>
        <boxGeometry args={[1.45, 2.1, 1.15]} />
      </mesh>
      <mesh position={[0, 1.05, 0.59]} material={PH_MATS.obsidian}>
        <boxGeometry args={[1.22, 1.85, 0.06]} />
      </mesh>
      <mesh position={[0, 1.05, 0.66]} rotation={[Math.PI / 2, 0, 0]} material={PH_MATS.gold}>
        <torusGeometry args={[0.26, 0.045, 10, 20]} />
      </mesh>
      <mesh position={[0, 1.05, 0.66]} material={PH_MATS.gold}>
        <boxGeometry args={[0.48, 0.05, 0.04]} />
      </mesh>
      <mesh position={[0, 1.05, 0.66]} material={PH_MATS.gold}>
        <boxGeometry args={[0.05, 0.48, 0.04]} />
      </mesh>
    </group>
  );
}

export function ExecutiveWorkstation3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const tex = useMemo(() => getPenthouseTextures(), []);
  const scrMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: tex.serverScreen }),
    [tex.serverScreen]
  );

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.78, 0]} material={PH_MATS.mahogany}>
        <boxGeometry args={[2.5, 0.1, 1.1]} />
      </mesh>
      <mesh position={[-1.12, 0.38, 0]} material={PH_MATS.obsidian}>
        <boxGeometry args={[0.14, 0.76, 0.96]} />
      </mesh>
      <mesh position={[1.12, 0.38, 0]} material={PH_MATS.obsidian}>
        <boxGeometry args={[0.14, 0.76, 0.96]} />
      </mesh>
      {[-0.46, 0.46].map((x) => (
        <group key={x} position={[x, 1.15, -0.2]}>
          <mesh material={PH_MATS.obsidian}>
            <boxGeometry args={[0.78, 0.48, 0.05]} />
          </mesh>
          <mesh position={[0, 0, 0.03]} material={scrMat}>
            <planeGeometry args={[0.72, 0.42]} />
          </mesh>
          <mesh position={[0, -0.28, -0.02]} material={PH_MATS.chrome}>
            <boxGeometry args={[0.07, 0.16, 0.04]} />
          </mesh>
        </group>
      ))}
      <ExecutiveChair3D position={[0, 0, 0.92]} rotationY={0} />
    </group>
  );
}

export function StorageCargoRack3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[
        [-1.3, -0.48],
        [1.3, -0.48],
        [-1.3, 0.48],
        [1.3, 0.48],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 1.25, z]} material={PH_MATS.darkSteel}>
          <boxGeometry args={[0.08, 2.5, 0.08]} />
        </mesh>
      ))}
      {[0.3, 1.15, 2.0].map((y, idx) => (
        <group key={y}>
          <mesh position={[0, y, 0]} material={PH_MATS.darkSteel}>
            <boxGeometry args={[2.72, 0.06, 1.04]} />
          </mesh>
          <mesh position={[-0.68, y + 0.36, 0]} material={PH_MATS.crateWood}>
            <boxGeometry args={[0.85, 0.64, 0.78]} />
          </mesh>
          <mesh
            position={[0.58, y + 0.32, 0]}
            material={idx === 1 ? PH_MATS.darkSteel : PH_MATS.crateWood}
          >
            <boxGeometry args={[0.92, 0.56, 0.74]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function PottedPlant3D({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.28, 0]} material={PH_MATS.potDark}>
        <cylinderGeometry args={[0.28, 0.22, 0.56, 12]} />
      </mesh>
      <mesh position={[0, 0.55, 0]} material={PH_MATS.gold}>
        <torusGeometry args={[0.28, 0.025, 8, 16]} />
      </mesh>
      <mesh position={[0, 0.96, 0]} material={PH_MATS.leafGreen}>
        <dodecahedronGeometry args={[0.42, 0]} />
      </mesh>
      <mesh position={[0.18, 1.16, 0.1]} material={PH_MATS.leafGreen}>
        <dodecahedronGeometry args={[0.26, 0]} />
      </mesh>
    </group>
  );
}

export function FramedPainting3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const tex = useMemo(() => getPenthouseTextures(), []);
  const artMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: tex.artGoldNoir }),
    [tex.artGoldNoir]
  );
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh material={PH_MATS.gold}>
        <boxGeometry args={[2.25, 1.42, 0.07]} />
      </mesh>
      <mesh position={[0, 0, 0.04]} material={artMat}>
        <planeGeometry args={[2.06, 1.24]} />
      </mesh>
    </group>
  );
}

/** Panoramic Midnight City Skyline Window (for Sky Lounge & Helipad Access!) */
export function SkylineWindow3D({
  position,
  rotationY = 0,
  width = 8.5,
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
}) {
  const tex = useMemo(() => getPenthouseTextures(), []);
  const skyMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: tex.nightSkyline }),
    [tex.nightSkyline]
  );
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh material={PH_MATS.gold}>
        <boxGeometry args={[width + 0.24, 2.34, 0.08]} />
      </mesh>
      <mesh position={[0, 0, 0.05]} material={skyMat}>
        <planeGeometry args={[width, 2.12]} />
      </mesh>
    </group>
  );
}

export function CctvCameraProp3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.12, 0]} material={PH_MATS.darkSteel}>
        <cylinderGeometry args={[0.04, 0.04, 0.24, 8]} />
      </mesh>
      <mesh position={[0, 0, 0.14]} rotation={[0.35, 0, 0]} material={PH_MATS.creamMarble}>
        <boxGeometry args={[0.18, 0.14, 0.34]} />
      </mesh>
      <mesh position={[0, -0.05, 0.31]} material={PH_MATS.ledRed}>
        <sphereGeometry args={[0.035, 8, 8]} />
      </mesh>
    </group>
  );
}

/** Exact Blueprint Prop: Wall-Mounted Electrical Switchboard / Breaker Cabinets (Power Generator) */
export function ElectricalBreakerRow3D({
  position,
  rotationY = 0,
  isOffline = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  isOffline?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[-2.2, 0, 2.2].map((x, idx) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.95, 0]} material={PH_MATS.darkSteel}>
            <boxGeometry args={[1.65, 1.9, 0.55]} />
          </mesh>
          <mesh position={[0, 1.15, 0.29]} material={PH_MATS.obsidian}>
            <boxGeometry args={[1.3, 0.65, 0.04]} />
          </mesh>
          <mesh
            position={[-0.3, 1.25, 0.32]}
            material={isOffline ? PH_MATS.ledRed : PH_MATS.ledGreen}
          >
            <boxGeometry args={[0.38, 0.1, 0.02]} />
          </mesh>
          <mesh
            position={[0.3, 1.25, 0.32]}
            material={idx === 1 ? PH_MATS.ledAmber : PH_MATS.ledCyan}
          >
            <boxGeometry args={[0.32, 0.1, 0.02]} />
          </mesh>
          <mesh position={[0, 0.55, 0.29]} material={PH_MATS.hazardYellow}>
            <boxGeometry args={[1.2, 0.14, 0.03]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Exact Blueprint Prop: Pegboard Tool Wall (CCTV Security) */
export function ToolPegboard3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh material={PH_MATS.creamMarble}>
        <boxGeometry args={[2.4, 1.2, 0.08]} />
      </mesh>
      <mesh position={[0, 0, 0.045]} material={PH_MATS.darkSteel}>
        <boxGeometry args={[2.22, 1.04, 0.03]} />
      </mesh>
      {[-0.8, -0.4, 0, 0.4, 0.8].map((x, i) => (
        <mesh key={x} position={[x, i % 2 === 0 ? 0.12 : -0.1, 0.08]} material={PH_MATS.chrome}>
          <boxGeometry args={[0.1, 0.55, 0.04]} />
        </mesh>
      ))}
    </group>
  );
}

/** Exact Blueprint Prop: Tall Steel Filing Cabinet Row (Archive & Brankas) */
export function FilingCabinetRow3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[-1.35, -0.45, 0.45, 1.35].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.9, 0]} material={PH_MATS.darkSteel}>
            <boxGeometry args={[0.82, 1.8, 0.72]} />
          </mesh>
          {[0.38, 0.86, 1.34].map((y) => (
            <group key={y}>
              <mesh position={[0, y, 0.37]} material={PH_MATS.obsidian}>
                <boxGeometry args={[0.68, 0.36, 0.02]} />
              </mesh>
              <mesh position={[0, y + 0.04, 0.39]} material={PH_MATS.chrome}>
                <boxGeometry args={[0.24, 0.05, 0.03]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Exact Blueprint Prop: Heavy Circular Bank-Vault Wall Door (Archive & Brankas) */
export function BankVaultDoor3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 1.05, 0]} material={PH_MATS.darkSteel}>
        <boxGeometry args={[2.3, 2.1, 0.38]} />
      </mesh>
      <mesh position={[0, 1.05, 0.22]} rotation={[Math.PI / 2, 0, 0]} material={PH_MATS.chrome}>
        <cylinderGeometry args={[0.82, 0.85, 0.14, 24]} />
      </mesh>
      <mesh position={[0, 1.05, 0.32]} rotation={[Math.PI / 2, 0, 0]} material={PH_MATS.obsidian}>
        <cylinderGeometry args={[0.62, 0.62, 0.06, 20]} />
      </mesh>
      <mesh position={[0, 1.05, 0.38]} rotation={[Math.PI / 2, 0, 0]} material={PH_MATS.gold}>
        <torusGeometry args={[0.34, 0.05, 10, 20]} />
      </mesh>
      <mesh position={[0, 1.05, 0.38]} material={PH_MATS.gold}>
        <boxGeometry args={[0.64, 0.06, 0.05]} />
      </mesh>
      <mesh position={[0, 1.05, 0.38]} material={PH_MATS.gold}>
        <boxGeometry args={[0.06, 0.64, 0.05]} />
      </mesh>
    </group>
  );
}

/** Exact Blueprint Prop: Wooden Shipping Crate Stack (Storage Basement) */
export function WoodenCrateCluster3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.52, 0]} material={PH_MATS.crateWood}>
        <boxGeometry args={[1.05, 1.04, 1.05]} />
      </mesh>
      <mesh position={[0, 0.52, 0]} material={PH_MATS.darkOak}>
        <boxGeometry args={[1.08, 0.12, 1.08]} />
      </mesh>
      <mesh position={[1.12, 0.38, 0.18]} rotation={[0, 0.2, 0]} material={PH_MATS.crateWood}>
        <boxGeometry args={[0.76, 0.76, 0.76]} />
      </mesh>
      <mesh position={[0.12, 1.38, -0.05]} rotation={[0, -0.15, 0]} material={PH_MATS.crateWood}>
        <boxGeometry args={[0.7, 0.68, 0.7]} />
      </mesh>
    </group>
  );
}

/** Exact Blueprint Prop: Square Bistro Dining Table + 2 Chairs (VIP Pantry) */
export function BistroDiningSet3D({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.76, 0]} material={PH_MATS.crateWood}>
        <boxGeometry args={[1.15, 0.08, 1.15]} />
      </mesh>
      <mesh position={[0, 0.38, 0]} material={PH_MATS.darkOak}>
        <cylinderGeometry args={[0.08, 0.14, 0.76, 10]} />
      </mesh>
      <ExecutiveChair3D position={[-0.95, 0, 0]} rotationY={-Math.PI / 2} mat={PH_MATS.darkOak} />
      <ExecutiveChair3D position={[0.95, 0, 0]} rotationY={Math.PI / 2} mat={PH_MATS.darkOak} />
    </group>
  );
}

/**
 * Architectural 3D Auto-Sliding Door (Stage 1):
 * - Fully CLOSED when player is far (> 4.1m), showing solid obsidian-steel frames,
 *   frosted glass upper windows, brushed gold trim & vertical chrome handles!
 * - Smoothly slides OPEN left & right as the player approaches (<= 4.1m) in useFrame (0 re-renders!).
 */
export function AutoSlidingDoor3D({
  position,
  rotationY = 0,
  openingWidth = 4.0,
  wallHeight = 3.8,
  isOffline = false,
  playerTransformRef,
}: {
  position: [number, number, number];
  rotationY?: number;
  openingWidth?: number;
  wallHeight?: number;
  isOffline?: boolean;
  playerTransformRef: MutableRefObject<LobbyTransform>;
}) {
  const leftLeafRef = useRef<THREE.Group>(null);
  const rightLeafRef = useRef<THREE.Group>(null);
  const openAmountRef = useRef(0);

  const doorHeight = 2.52;
  const headerH = Math.max(0.4, wallHeight - doorHeight);
  const jambW = 0.36;
  const halfSpan = openingWidth / 2;
  const clearSpan = Math.max(1.8, openingWidth - jambW * 2);
  const leafW = clearSpan / 2 + 0.04;
  const closedOffset = leafW / 2 - 0.01;
  const openSlideDist = leafW * 0.88;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.08);
    const p = playerTransformRef.current;
    const dist = Math.hypot(p.x - position[0], p.z - position[2]);
    const targetOpen = dist <= 4.1 ? 1 : 0;
    const speed = targetOpen > openAmountRef.current ? 9.5 : 5.5;
    openAmountRef.current = THREE.MathUtils.lerp(
      openAmountRef.current,
      targetOpen,
      1 - Math.exp(-dt * speed)
    );

    const slide = openAmountRef.current * openSlideDist;
    if (leftLeafRef.current) {
      leftLeafRef.current.position.x = -(closedOffset + slide);
    }
    if (rightLeafRef.current) {
      rightLeafRef.current.position.x = closedOffset + slide;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Upper Header Wall Transom (closes gap above doorway up to ceiling) */}
      <mesh position={[0, doorHeight + headerH / 2, 0]} material={PH_MATS.darkSteel}>
        <boxGeometry args={[openingWidth + 0.12, headerH, 0.68]} />
      </mesh>
      {/* Brushed Gold Lintel Trim */}
      <mesh position={[0, doorHeight + 0.04, 0]} material={PH_MATS.gold}>
        <boxGeometry args={[openingWidth + 0.14, 0.08, 0.74]} />
      </mesh>
      {/* Status Indicator LED Bars on both sides of transom */}
      <mesh position={[0, doorHeight + 0.24, 0.36]} material={isOffline ? PH_MATS.ledRed : PH_MATS.ledGreen}>
        <boxGeometry args={[0.78, 0.06, 0.03]} />
      </mesh>
      <mesh position={[0, doorHeight + 0.24, -0.36]} material={isOffline ? PH_MATS.ledRed : PH_MATS.ledGreen}>
        <boxGeometry args={[0.78, 0.06, 0.03]} />
      </mesh>

      {/* Left & Right Heavy Doorway Jamb Pillars with Gold Vertical Accent */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (halfSpan - jambW / 2), doorHeight / 2, 0]}>
          <mesh material={PH_MATS.obsidian}>
            <boxGeometry args={[jambW, doorHeight, 0.72]} />
          </mesh>
          <mesh position={[-side * (jambW / 2 + 0.01), 0, 0]} material={PH_MATS.gold}>
            <boxGeometry args={[0.04, doorHeight, 0.74]} />
          </mesh>
        </group>
      ))}

      {/* Sliding Left & Right Full Door Leaves */}
      {[
        { ref: leftLeafRef, side: -1 },
        { ref: rightLeafRef, side: 1 },
      ].map(({ ref, side }) => (
        <group key={side} ref={ref} position={[side * closedOffset, 0, 0]}>
          {/* Solid Lower Kick Panel */}
          <mesh position={[0, 0.52, 0]} material={PH_MATS.obsidian}>
            <boxGeometry args={[leafW, 1.04, 0.12]} />
          </mesh>
          {/* Mid Gold Accent Rail */}
          <mesh position={[0, 1.06, 0]} material={PH_MATS.gold}>
            <boxGeometry args={[leafW, 0.07, 0.14]} />
          </mesh>
          {/* Upper Frosted Glass Window Pane */}
          <mesh position={[0, 1.74, 0]} material={PH_MATS.glassTint}>
            <boxGeometry args={[leafW - 0.16, 1.24, 0.06]} />
          </mesh>
          {/* Top & Side Steel Door Frame */}
          <mesh position={[0, 2.42, 0]} material={PH_MATS.darkSteel}>
            <boxGeometry args={[leafW, 0.16, 0.12]} />
          </mesh>
          <mesh position={[-side * (leafW / 2 - 0.05), 1.74, 0]} material={PH_MATS.darkSteel}>
            <boxGeometry args={[0.1, 1.32, 0.12]} />
          </mesh>
          <mesh position={[side * (leafW / 2 - 0.05), 1.74, 0]} material={PH_MATS.darkSteel}>
            <boxGeometry args={[0.1, 1.32, 0.12]} />
          </mesh>
          {/* Vertical Chrome Pull Handle near center seam */}
          <mesh position={[-side * (leafW / 2 - 0.18), 1.18, 0.1]} material={PH_MATS.chrome}>
            <cylinderGeometry args={[0.022, 0.022, 0.56, 8]} />
          </mesh>
          <mesh position={[-side * (leafW / 2 - 0.18), 1.18, -0.1]} material={PH_MATS.chrome}>
            <cylinderGeometry args={[0.022, 0.022, 0.56, 8]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Architectural Luxury Wall Sconce Light (warm glow on corridor walls, turns off during Lights Out) */
export function WallSconce3D({
  position,
  rotationY = 0,
  isOffline = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  isOffline?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0, 0.04]} material={PH_MATS.obsidian}>
        <boxGeometry args={[0.16, 0.62, 0.08]} />
      </mesh>
      <mesh position={[0, 0, 0.09]} material={PH_MATS.gold}>
        <boxGeometry args={[0.12, 0.54, 0.04]} />
      </mesh>
      <mesh position={[0, 0, 0.13]} material={isOffline ? PH_MATS.obsidian : PH_MATS.warmGlow}>
        <cylinderGeometry args={[0.045, 0.045, 0.44, 10]} />
      </mesh>
    </group>
  );
}

/** Wall-Mounted Grand Presentation Screen + Soundbar (Grand Meeting Hall) */
export function MeetingPresentationScreen3D({
  position,
  rotationY = 0,
  isOffline = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  isOffline?: boolean;
}) {
  const tex = useMemo(() => getPenthouseTextures(), []);
  const screenMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: tex.meetingScreen }),
    [tex.meetingScreen]
  );

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Outer Brushed Gold & Obsidian Frame */}
      <mesh material={PH_MATS.gold}>
        <boxGeometry args={[5.84, 2.38, 0.1]} />
      </mesh>
      <mesh position={[0, 0, 0.03]} material={PH_MATS.obsidian}>
        <boxGeometry args={[5.68, 2.22, 0.08]} />
      </mesh>
      {/* Glowing Briefing Display (turns dark during Lights Out) */}
      <mesh position={[0, 0, 0.08]} material={isOffline ? PH_MATS.obsidian : screenMat}>
        <planeGeometry args={[5.48, 2.04]} />
      </mesh>
      {/* Sleek Soundbar Mounted Below Screen */}
      <mesh position={[0, -1.36, 0.08]} material={PH_MATS.obsidian}>
        <boxGeometry args={[2.8, 0.14, 0.14]} />
      </mesh>
      <mesh position={[0, -1.36, 0.16]} material={isOffline ? PH_MATS.obsidian : PH_MATS.ledCyan}>
        <boxGeometry args={[0.35, 0.025, 0.02]} />
      </mesh>
    </group>
  );
}

/** Ceiling-Mounted 3D Conference Projector */
export function CeilingProjector3D({
  position,
  rotationY = 0,
  isOffline = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  isOffline?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.24, 0]} material={PH_MATS.chrome}>
        <cylinderGeometry args={[0.04, 0.04, 0.48, 8]} />
      </mesh>
      <mesh position={[0, 0.46, 0]} material={PH_MATS.obsidian}>
        <cylinderGeometry args={[0.14, 0.14, 0.05, 12]} />
      </mesh>
      <mesh material={PH_MATS.whiteAppliance}>
        <boxGeometry args={[0.64, 0.2, 0.52]} />
      </mesh>
      <mesh position={[0, 0, -0.27]} rotation={[Math.PI / 2, 0, 0]} material={PH_MATS.obsidian}>
        <cylinderGeometry args={[0.08, 0.09, 0.06, 12]} />
      </mesh>
      <mesh
        position={[0, 0, -0.305]}
        rotation={[Math.PI / 2, 0, 0]}
        material={isOffline ? PH_MATS.obsidian : PH_MATS.ledCyan}
      >
        <cylinderGeometry args={[0.055, 0.055, 0.02, 12]} />
      </mesh>
    </group>
  );
}

/** Per-Seat Tabletop Dossier Folder + Water Glass + Conference Mic (Grand Meeting Hall) */
export function TablePlaceSetting3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Dark Dossier Folder + Crisp Paper Sheet */}
      <mesh position={[0, 0.012, 0]} material={PH_MATS.obsidian}>
        <boxGeometry args={[0.38, 0.018, 0.28]} />
      </mesh>
      <mesh position={[0.01, 0.024, 0]} rotation={[0, 0.06, 0]} material={PH_MATS.creamMarble}>
        <boxGeometry args={[0.33, 0.01, 0.23]} />
      </mesh>
      {/* Glass of Water to the right */}
      <mesh position={[0.28, 0.065, -0.04]} material={PH_MATS.waterGallon}>
        <cylinderGeometry args={[0.042, 0.036, 0.12, 10]} />
      </mesh>
      {/* Tabletop Conference Gooseneck Microphone */}
      <mesh position={[-0.25, 0.02, -0.08]} material={PH_MATS.obsidian}>
        <boxGeometry args={[0.09, 0.03, 0.11]} />
      </mesh>
      <mesh position={[-0.25, 0.12, -0.04]} rotation={[0.35, 0, 0]} material={PH_MATS.darkSteel}>
        <cylinderGeometry args={[0.009, 0.012, 0.22, 6]} />
      </mesh>
      <mesh position={[-0.25, 0.21, 0.01]} material={PH_MATS.ledGreen}>
        <sphereGeometry args={[0.016, 6, 6]} />
      </mesh>
    </group>
  );
}

/** Wall-Mounted Red Fire Extinguisher (APAR) Prop for Corridors */
export function FireExtinguisher3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Wall Bracket */}
      <mesh position={[0, 0.95, 0.03]} material={PH_MATS.obsidian}>
        <boxGeometry args={[0.26, 0.72, 0.06]} />
      </mesh>
      {/* Red Glossy Cylinder Tank */}
      <mesh position={[0, 0.88, 0.16]} material={PH_MATS.ledRed}>
        <cylinderGeometry args={[0.1, 0.1, 0.54, 12]} />
      </mesh>
      {/* Chrome Valve & Nozzle */}
      <mesh position={[0, 1.2, 0.16]} material={PH_MATS.chrome}>
        <cylinderGeometry args={[0.035, 0.05, 0.12, 8]} />
      </mesh>
      <mesh position={[0.08, 1.22, 0.18]} rotation={[0, 0, -0.5]} material={PH_MATS.obsidian}>
        <boxGeometry args={[0.14, 0.035, 0.035]} />
      </mesh>
    </group>
  );
}

/** Exact Blueprint Prop: Helipad Airlock Glass Sliding Doors + Gear Lockers */
export function HelipadAirlockBay3D({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      {/* 4 Grey Flight-Gear Lockers on left */}
      {[-3.2, -2.55, -1.9, -1.25].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 1.0, 0]} material={PH_MATS.darkSteel}>
            <boxGeometry args={[0.58, 2.0, 0.62]} />
          </mesh>
          <mesh position={[0, 1.45, 0.32]} material={PH_MATS.obsidian}>
            <boxGeometry args={[0.38, 0.18, 0.02]} />
          </mesh>
        </group>
      ))}
      {/* Center Double Glass Airlock Doors */}
      <mesh position={[0.8, 1.05, 0]} material={PH_MATS.chrome}>
        <boxGeometry args={[2.5, 2.1, 0.18]} />
      </mesh>
      <mesh position={[0.2, 1.05, 0.02]} material={PH_MATS.glassTint}>
        <boxGeometry args={[1.05, 1.85, 0.16]} />
      </mesh>
      <mesh position={[1.4, 1.05, 0.02]} material={PH_MATS.glassTint}>
        <boxGeometry args={[1.05, 1.85, 0.16]} />
      </mesh>
      {/* Red Emergency Equipment Box on right */}
      <mesh position={[2.8, 0.55, 0.1]} material={PH_MATS.ledRed}>
        <boxGeometry args={[0.55, 0.9, 0.45]} />
      </mesh>
    </group>
  );
}
