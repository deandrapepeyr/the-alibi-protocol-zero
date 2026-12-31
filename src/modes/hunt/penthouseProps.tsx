import { useMemo } from 'react';
import * as THREE from 'three';

/* ============================================================================
 * MIDNIGHT PENTHOUSE TOWER — 3D ENVIRONMENT DESIGN KIT
 * Handcrafted procedural luxury noir-tech textures & reusable 3D room assets.
 * Zero extra dynamic pointLights -> stays buttery smooth on mobile & desktop!
 * ============================================================================ */

interface PenthouseTexturePack {
  midnightMarble: THREE.CanvasTexture;
  navyCarpet: THREE.CanvasTexture;
  walnutParquet: THREE.CanvasTexture;
  industrialSteel: THREE.CanvasTexture;
  noirFlutedWall: THREE.CanvasTexture;
  cctvScreen: THREE.CanvasTexture;
  radarScreen: THREE.CanvasTexture;
  serverScreen: THREE.CanvasTexture;
  artGoldNoir: THREE.CanvasTexture;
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

  // 1. Midnight Obsidian Marble Tile with subtle gold veining (Corridors)
  const [mCan, mCtx] = makeCanvas(256, 256);
  mCtx.fillStyle = '#1b2230';
  mCtx.fillRect(0, 0, 256, 256);
  mCtx.strokeStyle = 'rgba(245, 185, 81, 0.14)';
  mCtx.lineWidth = 2;
  mCtx.beginPath();
  mCtx.moveTo(0, 62);
  mCtx.bezierCurveTo(75, 40, 140, 120, 256, 95);
  mCtx.moveTo(20, 210);
  mCtx.bezierCurveTo(110, 175, 175, 240, 256, 190);
  mCtx.stroke();
  mCtx.strokeStyle = '#0e131d';
  mCtx.lineWidth = 3;
  mCtx.strokeRect(1.5, 1.5, 125, 125);
  mCtx.strokeRect(129.5, 1.5, 125, 125);
  mCtx.strokeRect(1.5, 129.5, 125, 125);
  mCtx.strokeRect(129.5, 129.5, 125, 125);
  const midnightMarble = configureRepeat(new THREE.CanvasTexture(mCan), 14, 14);

  // 2. Navy Velvet Executive Carpet (Grand Meeting Hall & Workspace)
  const [cCan, cCtx] = makeCanvas(128, 128);
  cCtx.fillStyle = '#24344d';
  cCtx.fillRect(0, 0, 128, 128);
  cCtx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 0; y < 128; y += 8) {
    for (let x = (y % 16 === 0 ? 0 : 4); x < 128; x += 8) {
      cCtx.fillRect(x, y, 2, 2);
    }
  }
  cCtx.strokeStyle = 'rgba(15,23,42,0.45)';
  cCtx.lineWidth = 2;
  cCtx.strokeRect(0, 0, 128, 128);
  const navyCarpet = configureRepeat(new THREE.CanvasTexture(cCan), 10, 10);

  // 3. Dark Walnut Herringbone Parquet (CEO, Sky Lounge, VIP Pantry)
  const [wCan, wCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#5c3c24';
  wCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    wCtx.fillStyle = y % 64 === 0 ? '#68452a' : '#53351f';
    wCtx.fillRect(0, y, 256, 30);
    wCtx.strokeStyle = '#382213';
    wCtx.lineWidth = 2;
    wCtx.strokeRect(0, y, 128, 32);
    wCtx.strokeRect(128, y, 128, 32);
  }
  const walnutParquet = configureRepeat(new THREE.CanvasTexture(wCan), 8, 8);

  // 4. Industrial Steel Grating (Server Vault, Power Generator, Helipad, Storage)
  const [sCan, sCtx] = makeCanvas(128, 128);
  sCtx.fillStyle = '#252e3c';
  sCtx.fillRect(0, 0, 128, 128);
  sCtx.strokeStyle = '#384457';
  sCtx.lineWidth = 2;
  for (let i = 0; i < 128; i += 16) {
    sCtx.beginPath();
    sCtx.moveTo(i, 0);
    sCtx.lineTo(i, 128);
    sCtx.moveTo(0, i);
    sCtx.lineTo(128, i);
    sCtx.stroke();
  }
  sCtx.strokeStyle = '#131922';
  sCtx.lineWidth = 4;
  sCtx.strokeRect(0, 0, 128, 128);
  const industrialSteel = configureRepeat(new THREE.CanvasTexture(sCan), 8, 8);

  // 5. Noir Fluted Architectural Wall Panel with Gold Accent Strip
  const [wlCan, wlCtx] = makeCanvas(256, 256);
  wlCtx.fillStyle = '#232b3a';
  wlCtx.fillRect(0, 0, 256, 256);
  wlCtx.fillStyle = '#1b2230';
  for (let x = 0; x < 256; x += 24) {
    wlCtx.fillRect(x, 0, 10, 210);
  }
  // Lower dark wainscot
  wlCtx.fillStyle = '#151b26';
  wlCtx.fillRect(0, 206, 256, 50);
  // Crisp brushed gold trim line
  wlCtx.fillStyle = '#d4a348';
  wlCtx.fillRect(0, 202, 256, 5);
  const noirFlutedWall = configureRepeat(new THREE.CanvasTexture(wlCan), 2, 1);

  // 6. CCTV Multi-Cam Grid Screen
  const [ccCan, ccCtx] = makeCanvas(256, 144);
  ccCtx.fillStyle = '#07131e';
  ccCtx.fillRect(0, 0, 256, 144);
  ccCtx.strokeStyle = '#38bdf8';
  ccCtx.lineWidth = 2;
  ccCtx.strokeRect(8, 8, 114, 60);
  ccCtx.strokeRect(134, 8, 114, 60);
  ccCtx.strokeRect(8, 76, 114, 60);
  ccCtx.strokeRect(134, 76, 114, 60);
  ccCtx.fillStyle = '#38bdf8';
  ccCtx.font = 'bold 11px monospace';
  ccCtx.fillText('CAM-01 HALL', 16, 24);
  ccCtx.fillText('CAM-02 VAULT', 142, 24);
  ccCtx.fillText('CAM-03 LOUNGE', 16, 92);
  ccCtx.fillText('CAM-04 CEO', 142, 92);
  ccCtx.fillStyle = '#ef4444';
  ccCtx.fillRect(102, 15, 8, 8);
  const cctvScreen = new THREE.CanvasTexture(ccCan);
  cctvScreen.colorSpace = THREE.SRGBColorSpace;

  // 7. Helipad / Security Radar Screen
  const [rdCan, rdCtx] = makeCanvas(256, 144);
  rdCtx.fillStyle = '#061a14';
  rdCtx.fillRect(0, 0, 256, 144);
  rdCtx.strokeStyle = '#10b981';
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

  // 8. Server Diagnostic Screen
  const [svCan, svCtx] = makeCanvas(256, 144);
  svCtx.fillStyle = '#090e1a';
  svCtx.fillRect(0, 0, 256, 144);
  svCtx.fillStyle = '#38bdf8';
  svCtx.font = 'bold 13px monospace';
  svCtx.fillText('PROTOCOL ZERO // CORE', 16, 26);
  for (let i = 0; i < 6; i++) {
    svCtx.fillStyle = i % 2 === 0 ? '#10b981' : '#f59e0b';
    svCtx.fillRect(16, 42 + i * 15, 80 + ((i * 37) % 130), 8);
  }
  const serverScreen = new THREE.CanvasTexture(svCan);
  serverScreen.colorSpace = THREE.SRGBColorSpace;

  // 9. Luxury Gold-Noir Abstract Painting (CEO & Sky Lounge)
  const [arCan, arCtx] = makeCanvas(256, 160);
  const grad = arCtx.createLinearGradient(0, 0, 256, 160);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.5, '#1e293b');
  grad.addColorStop(1, '#090d16');
  arCtx.fillStyle = grad;
  arCtx.fillRect(0, 0, 256, 160);
  arCtx.strokeStyle = '#f5b951';
  arCtx.lineWidth = 5;
  arCtx.beginPath();
  arCtx.arc(128, 80, 44, 0, Math.PI * 2);
  arCtx.stroke();
  arCtx.fillStyle = 'rgba(245, 185, 81, 0.32)';
  arCtx.fillRect(36, 108, 184, 14);
  const artGoldNoir = new THREE.CanvasTexture(arCan);
  artGoldNoir.colorSpace = THREE.SRGBColorSpace;

  cachedPack = {
    midnightMarble,
    navyCarpet,
    walnutParquet,
    industrialSteel,
    noirFlutedWall,
    cctvScreen,
    radarScreen,
    serverScreen,
    artGoldNoir,
  };
  return cachedPack;
}

/* ================= SHARED LUXURY NOIR MATERIALS ================= */
export const PH_MATS = {
  mahogany: new THREE.MeshStandardMaterial({ color: '#5c341f', roughness: 0.36, metalness: 0.16 }),
  darkOak: new THREE.MeshStandardMaterial({ color: '#472c1c', roughness: 0.45, metalness: 0.12 }),
  gold: new THREE.MeshStandardMaterial({ color: '#d8a648', roughness: 0.28, metalness: 0.78 }),
  chrome: new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.22, metalness: 0.85 }),
  darkSteel: new THREE.MeshStandardMaterial({ color: '#273142', roughness: 0.42, metalness: 0.62 }),
  obsidian: new THREE.MeshStandardMaterial({ color: '#111622', roughness: 0.32, metalness: 0.4 }),
  leather: new THREE.MeshStandardMaterial({ color: '#292226', roughness: 0.52, metalness: 0.12 }),
  burgundyVelvet: new THREE.MeshStandardMaterial({ color: '#5b1f2e', roughness: 0.72, metalness: 0.08 }),
  creamMarble: new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.3, metalness: 0.2 }),
  hazardYellow: new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.45, metalness: 0.2 }),
  crateWood: new THREE.MeshStandardMaterial({ color: '#9c7344', roughness: 0.82 }),
  leafGreen: new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.75 }),
  potDark: new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.5, metalness: 0.3 }),
  glassTint: new THREE.MeshStandardMaterial({
    color: '#7dd3fc',
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.32,
  }),
  ledCyan: new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  ledGreen: new THREE.MeshBasicMaterial({ color: '#22c55e' }),
  ledAmber: new THREE.MeshBasicMaterial({ color: '#f5b951' }),
  ledRed: new THREE.MeshBasicMaterial({ color: '#ef4444' }),
};

/* ================= REUSABLE 3D ENVIRONMENT PROPS ================= */

/** 1. Luxury Executive Swivel Chair (used in Grand Meeting Hall, CEO, Security, Workspace) */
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
      {/* Gold trim crest on chair back */}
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

/** 2. Server Vault Data Rack with LED Blade Strips */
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
      {/* 5 horizontal server blade LED bars */}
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

/** 3. Heavy Industrial Power Generator Turbine & Copper Coil Unit */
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
      {/* Hazard Plinth Base */}
      <mesh position={[0, 0.16, 0]} material={PH_MATS.hazardYellow}>
        <boxGeometry args={[2.6, 0.32, 1.55]} />
      </mesh>
      {/* Main Steel Generator Core */}
      <mesh position={[0, 1.0, 0]} rotation={[0, 0, Math.PI / 2]} material={PH_MATS.darkSteel}>
        <cylinderGeometry args={[0.62, 0.62, 2.2, 16]} />
      </mesh>
      {/* Glowing Energy Coils */}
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
      {/* Top Exhaust Stack */}
      <mesh position={[0.75, 1.85, 0]} material={PH_MATS.obsidian}>
        <cylinderGeometry args={[0.16, 0.2, 0.85, 12]} />
      </mesh>
    </group>
  );
}

/** 4. Curved 3-Monitor CCTV Surveillance Console */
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
      {/* Sleek Dark Console Desk */}
      <mesh position={[0, 0.78, 0]} material={PH_MATS.obsidian}>
        <boxGeometry args={[3.4, 0.12, 1.1]} />
      </mesh>
      <mesh position={[-1.45, 0.38, 0]} material={PH_MATS.darkSteel}>
        <boxGeometry args={[0.25, 0.76, 0.95]} />
      </mesh>
      <mesh position={[1.45, 0.38, 0]} material={PH_MATS.darkSteel}>
        <boxGeometry args={[0.25, 0.76, 0.95]} />
      </mesh>
      {/* 3 Angled Surveillance Monitors */}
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

/** 5. Luxury Velvet Lounge Sofa + Gold-Trim Glass Coffee Table */
export function LoungeSofaSet3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Sofa Base & Cushions */}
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
      {/* Gold Trim Base */}
      <mesh position={[0, 0.08, 0]} material={PH_MATS.gold}>
        <boxGeometry args={[2.76, 0.08, 0.9]} />
      </mesh>
      {/* Glass Coffee Table in front */}
      <mesh position={[0, 0.44, 1.25]} material={PH_MATS.glassTint}>
        <boxGeometry args={[1.65, 0.05, 0.85]} />
      </mesh>
      <mesh position={[0, 0.22, 1.25]} material={PH_MATS.gold}>
        <boxGeometry args={[1.55, 0.04, 0.75]} />
      </mesh>
    </group>
  );
}

/** 6. Sky Lounge Cocktail Bar Counter + Barstools */
export function SkyLoungeBar3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Obsidian Bar Body */}
      <mesh position={[0, 0.56, 0]} material={PH_MATS.obsidian}>
        <boxGeometry args={[5.2, 1.12, 0.95]} />
      </mesh>
      {/* Cream Marble Countertop */}
      <mesh position={[0, 1.15, 0]} material={PH_MATS.creamMarble}>
        <boxGeometry args={[5.4, 0.08, 1.15]} />
      </mesh>
      {/* Brushed Gold Footrail */}
      <mesh position={[0, 0.16, 0.62]} rotation={[0, 0, Math.PI / 2]} material={PH_MATS.gold}>
        <cylinderGeometry args={[0.03, 0.03, 5.1, 8]} />
      </mesh>
      {/* 4 High Barstools */}
      {[-1.8, -0.6, 0.6, 1.8].map((x) => (
        <group key={x} position={[x, 0, 1.15]}>
          <mesh position={[0, 0.78, 0]} material={PH_MATS.leather}>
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

/** 7. Heavy Steel Bank Vault Safe / Archive Vault Door */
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
      {/* Gold Vault Wheel */}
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

/** 8. Dual-Monitor Executive Workstation Desk */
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
      {/* Dual Monitors */}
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

/** 9. Heavy Cargo Storage Rack with Wooden Crates */
export function StorageCargoRack3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* 4 Vertical Steel Posts */}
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
      {/* 3 Shelf Levels + Stacked Crates */}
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
            material={idx === 1 ? PH_MATS.obsidian : PH_MATS.crateWood}
          >
            <boxGeometry args={[0.92, 0.56, 0.74]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** 10. Decorative Potted Indoor Plant (Gold Rim Noir Planter) */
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

/** 11. Wall-Mounted Framed Gold-Noir Artwork */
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

/** 12. Ceiling-Mounted CCTV Security Camera Prop */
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
