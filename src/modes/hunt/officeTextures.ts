import * as THREE from 'three';

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, width, height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface OfficeTextureSet {
  corridorTile: THREE.CanvasTexture;
  woodPlank: THREE.CanvasTexture;
  blueCarpet: THREE.CanvasTexture;
  industrialGrid: THREE.CanvasTexture;
  officeWall: THREE.CanvasTexture;
  serverRackFront: THREE.CanvasTexture;
  cctvScreen: THREE.CanvasTexture;
  officeMonitorScreen: THREE.CanvasTexture;
  pegboardTools: THREE.CanvasTexture;
}

let cachedTextures: OfficeTextureSet | null = null;
const signTextureCache = new Map<string, THREE.CanvasTexture>();

export function getRoomSignTexture(label: string): THREE.CanvasTexture {
  const existing = signTextureCache.get(label);
  if (existing) return existing;
  const tex = makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2 + 1);
  });
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  signTextureCache.set(label, tex);
  return tex;
}

const nameplateTextureCache = new Map<string, THREE.CanvasTexture>();

/**
 * Crisp 3D WebGL Sprite nameplate texture (depth-tested & fog-affected so it NEVER bleeds through walls!).
 */
export function getNameplateTexture(
  label: string,
  dotColor: string,
  isDanger = false
): THREE.CanvasTexture {
  const key = `${label}__${dotColor}__${isDanger ? '1' : '0'}`;
  const existing = nameplateTextureCache.get(key);
  if (existing) return existing;

  const tex = makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const padX = 12;
    const padY = 12;
    const bw = w - padX * 2;
    const bh = h - padY * 2;
    const r = bh / 2;

    // Rounded dark pill background
    ctx.beginPath();
    ctx.moveTo(padX + r, padY);
    ctx.lineTo(padX + bw - r, padY);
    ctx.quadraticCurveTo(padX + bw, padY, padX + bw, padY + r);
    ctx.quadraticCurveTo(padX + bw, padY + bh, padX + bw - r, padY + bh);
    ctx.lineTo(padX + r, padY + bh);
    ctx.quadraticCurveTo(padX, padY + bh, padX, padY + r);
    ctx.quadraticCurveTo(padX, padY, padX + r, padY);
    ctx.closePath();

    ctx.fillStyle = isDanger ? 'rgba(127, 29, 29, 0.92)' : 'rgba(9, 13, 22, 0.84)';
    ctx.fill();
    ctx.strokeStyle = isDanger ? 'rgba(248, 113, 113, 0.85)' : 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Accent dot
    ctx.fillStyle = dotColor;
    ctx.beginPath();
    ctx.arc(padX + 24, h / 2, 7, 0, Math.PI * 2);
    ctx.fill();

    // Nickname text
    ctx.fillStyle = isDanger ? '#fecaca' : '#f8fafc';
    ctx.font = 'bold 21px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const clipped = label.length > 14 ? `${label.slice(0, 13)}…` : label;
    ctx.fillText(clipped, padX + 40, h / 2 + 1);
  });

  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  nameplateTextureCache.set(key, tex);
  return tex;
}

/**
 * Generates lightweight cached HTML5 Canvas textures for Cikunir Tech Office
 * (floors, walls, server rack blades, CCTV monitor feeds, PC desktop UI, and Workshop pegboard tools).
 */
export function getOfficeTextures(): OfficeTextureSet {
  if (cachedTextures) return cachedTextures;

  // 1. Corridor Light-Grey Tiled Floor
  const corridorTile = makeCanvasTexture(
    256,
    256,
    (ctx, s) => {
      ctx.fillStyle = '#8d99a8';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#97a3b3';
      ctx.fillRect(3, 3, s / 2 - 6, s / 2 - 6);
      ctx.fillRect(s / 2 + 3, s / 2 + 3, s / 2 - 6, s / 2 - 6);
      ctx.strokeStyle = '#5f6b7a';
      ctx.lineWidth = 4;
      ctx.strokeRect(0, 0, s / 2, s / 2);
      ctx.strokeRect(s / 2, 0, s / 2, s / 2);
      ctx.strokeRect(0, s / 2, s / 2, s / 2);
      ctx.strokeRect(s / 2, s / 2, s / 2, s / 2);
    },
    10,
    10
  );

  // 2. Warm Wood Plank Floor (Pantry & Ruang Owner)
  const woodPlank = makeCanvasTexture(
    256,
    256,
    (ctx, s) => {
      ctx.fillStyle = '#8e6744';
      ctx.fillRect(0, 0, s, s);
      const rows = 8;
      const rowH = s / rows;
      for (let r = 0; r < rows; r++) {
        ctx.fillStyle = r % 2 === 0 ? '#9c734d' : '#855f3d';
        ctx.fillRect(0, r * rowH + 1, s, rowH - 2);
        const jointX = ((r * 83) % (s - 40)) + 20;
        ctx.fillStyle = '#5c3f26';
        ctx.fillRect(jointX, r * rowH, 2, rowH);
        ctx.fillRect(0, r * rowH, s, 2);
      }
    },
    5,
    5
  );

  // 3. Soft Blue Woven Office Carpet (Meeting Room & Main Office)
  const blueCarpet = makeCanvasTexture(
    128,
    128,
    (ctx, s) => {
      ctx.fillStyle = '#4e637a';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      for (let y = 0; y < s; y += 4) {
        for (let x = y % 8 === 0 ? 0 : 2; x < s; x += 6) {
          ctx.fillRect(x, y, 2, 2);
        }
      }
      ctx.strokeStyle = 'rgba(20,30,45,0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, s, s);
    },
    8,
    8
  );

  // 4. Industrial Dark Slate Tile (Server Room & Workshop)
  const industrialGrid = makeCanvasTexture(
    256,
    256,
    (ctx, s) => {
      ctx.fillStyle = '#3c4554';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#252c38';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, s - 4, s - 4);
      ctx.strokeStyle = '#4d586b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, s / 2);
      ctx.lineTo(s, s / 2);
      ctx.moveTo(s / 2, 0);
      ctx.lineTo(s / 2, s);
      ctx.stroke();
    },
    6,
    6
  );

  // 5. Modern Office Wall Panels
  const officeWall = makeCanvasTexture(
    256,
    256,
    (ctx, s) => {
      ctx.fillStyle = '#bcc7d6';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#6f7e91';
      ctx.fillRect(0, s * 0.68, s, s * 0.32);
      ctx.fillStyle = '#3f4b5c';
      ctx.fillRect(0, s * 0.66, s, 6);
      ctx.fillStyle = 'rgba(30,41,59,0.22)';
      ctx.fillRect(s / 2 - 1, 0, 2, s);
    },
    3,
    1
  );

  // 6. Detailed Server Rack Front (drive blades, vent grills, blinking LEDs)
  const serverRackFront = makeCanvasTexture(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    const blades = 10;
    const bh = (h - 24) / blades;
    for (let i = 0; i < blades; i++) {
      const y = 12 + i * bh;
      ctx.fillStyle = i % 2 === 0 ? '#1e293b' : '#172033';
      ctx.fillRect(10, y + 2, w - 20, bh - 4);
      // Vent perforations
      ctx.fillStyle = '#090d16';
      for (let vx = 16; vx < w - 42; vx += 8) {
        ctx.fillRect(vx, y + 6, 4, bh - 12);
      }
      // Status LEDs (green, cyan, occasional red)
      ctx.fillStyle = i === 2 || i === 7 ? '#ef4444' : '#22c55e';
      ctx.fillRect(w - 30, y + 7, 6, 5);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(w - 20, y + 7, 6, 5);
    }
  });

  // 7. Detailed CCTV 4-Feed Security Monitor Screen
  const cctvScreen = makeCanvasTexture(256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#06131f';
    ctx.fillRect(0, 0, w, h);
    // 2x2 camera feed quadrants
    ctx.fillStyle = '#0d2538';
    ctx.fillRect(8, 8, w / 2 - 12, h / 2 - 12);
    ctx.fillRect(w / 2 + 4, 8, w / 2 - 12, h / 2 - 12);
    ctx.fillRect(8, h / 2 + 4, w / 2 - 12, h / 2 - 12);
    ctx.fillRect(w / 2 + 4, h / 2 + 4, w / 2 - 12, h / 2 - 12);
    // Crosshairs & REC labels
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('CAM-01 HALL', 14, 24);
    ctx.fillText('CAM-02 SERVER', w / 2 + 10, 24);
    ctx.fillText('CAM-03 PANTRY', 14, h / 2 + 20);
    ctx.fillText('CAM-04 OFFICE', w / 2 + 10, h / 2 + 20);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(w - 18, 18, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // 8. Detailed Office PC Monitor Screen (IDE / dashboard UI)
  const officeMonitorScreen = makeCanvasTexture(256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    // Top window bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, w, 20);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(8, 6, 8, 8);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(20, 6, 8, 8);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(32, 6, 8, 8);
    // Sidebar
    ctx.fillStyle = '#172033';
    ctx.fillRect(0, 20, 56, h - 20);
    // Code / chart lines
    const colors = ['#38bdf8', '#a78bfa', '#34d399', '#fbbf24', '#e2e8f0'];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(68, 32 + i * 14, 60 + ((i * 37) % 105), 6);
    }
  });

  // 9. Workshop Pegboard with Wrench, Screwdriver, Hammer & Pliers
  const pegboardTools = makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#b48a5a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#6b4c2e';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    // Peg holes grid
    ctx.fillStyle = '#5c4026';
    for (let y = 16; y < h - 12; y += 16) {
      for (let x = 16; x < w - 12; x += 16) {
        ctx.fillRect(x, y, 3, 3);
      }
    }
    // Wrench silhouettes
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(30, 24, 10, 74);
    ctx.fillRect(24, 18, 22, 14);
    ctx.fillRect(58, 30, 8, 66);
    ctx.fillRect(54, 24, 16, 12);
    // Screwdrivers (red & amber handles)
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(96, 22, 14, 28);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(101, 50, 4, 48);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(126, 22, 14, 28);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(131, 50, 4, 48);
    // Hammer
    ctx.fillStyle = '#78350f';
    ctx.fillRect(172, 38, 10, 62);
    ctx.fillStyle = '#475569';
    ctx.fillRect(158, 24, 38, 18);
    // Pliers
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(212, 54, 7, 40);
    ctx.fillRect(223, 54, 7, 40);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(214, 26, 14, 30);
  });

  cachedTextures = {
    corridorTile,
    woodPlank,
    blueCarpet,
    industrialGrid,
    officeWall,
    serverRackFront,
    cctvScreen,
    officeMonitorScreen,
    pegboardTools,
  };
  return cachedTextures;
}
