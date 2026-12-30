import * as THREE from 'three';

function makeCanvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, size);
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
}

let cachedTextures: OfficeTextureSet | null = null;

/**
 * Generates lightweight cached HTML5 Canvas textures for Cikunir Tech Office
 * so floors and walls look rich & tactile with zero external image downloads.
 */
export function getOfficeTextures(): OfficeTextureSet {
  if (cachedTextures) return cachedTextures;

  // 1. Corridor Light-Grey Tiled Floor with grout seams
  const corridorTile = makeCanvasTexture(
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

  // 2. Warm Wood Plank / Parquet Floor (Pantry & Ruang Owner)
  const woodPlank = makeCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#8e6744';
      ctx.fillRect(0, 0, s, s);
      const rows = 8;
      const rowH = s / rows;
      for (let r = 0; r < rows; r++) {
        ctx.fillStyle = r % 2 === 0 ? '#9c734d' : '#855f3d';
        ctx.fillRect(0, r * rowH + 1, s, rowH - 2);
        // Plank joint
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
    (ctx, s) => {
      ctx.fillStyle = '#4e637a';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      for (let y = 0; y < s; y += 4) {
        for (let x = (y % 8 === 0 ? 0 : 2); x < s; x += 6) {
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

  // 5. Modern Office Wall Panels with horizontal accent stripe
  const officeWall = makeCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#bcc7d6';
      ctx.fillRect(0, 0, s, s);
      // Lower wainscot band
      ctx.fillStyle = '#6f7e91';
      ctx.fillRect(0, s * 0.68, s, s * 0.32);
      // Mid dark accent strip
      ctx.fillStyle = '#3f4b5c';
      ctx.fillRect(0, s * 0.66, s, 6);
      // Vertical architectural panel seam
      ctx.fillStyle = 'rgba(30,41,59,0.22)';
      ctx.fillRect(s / 2 - 1, 0, 2, s);
    },
    3,
    1
  );

  cachedTextures = {
    corridorTile,
    woodPlank,
    blueCarpet,
    industrialGrid,
    officeWall,
  };
  return cachedTextures;
}
