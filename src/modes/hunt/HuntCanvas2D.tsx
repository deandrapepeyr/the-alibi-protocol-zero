import { MutableRefObject, useEffect, useRef } from 'react';
import { getCharacterColorPreset } from '../../config/characterColors';
import { audioEngine } from '../../lib/audioEngine';
import { MobileLobbyInput } from '../../scene/LobbyCharacterController';
import {
  LobbyPlayer,
  LobbyTransform,
  LobbyTransformMap,
  PlayerRole,
  SubjectId,
} from '../../types/game';
import {
  HUNT_EMERGENCY_BUTTON,
  HUNT_MAP_BOUNDS,
  HUNT_MAP_IMAGE_URL,
  HUNT_MEETING_CENTER,
  HUNT_SABOTAGE_STATIONS,
  HUNT_SHADOW_SEGMENTS,
  HUNT_TASK_STATIONS,
  HUNT_VENTS,
  getHuntSpawnPoint,
  getRoomAtPosition,
  resolveHuntMove2D,
} from './mapConfig';
import { HuntRoomId, HuntTaskStation, HuntVent } from './types';
import { HuntActiveSabotage, HuntBody } from './useHuntGame';

export interface HuntHudTickInfo {
  x: number;
  z: number;
  yaw: number;
  roomId: HuntRoomId;
  roomName: string;
  nearbyTask: HuntTaskStation | null;
  nearEmergency: boolean;
  nearbyBody: HuntBody | null;
  nearbyKillTarget: { subjectId: SubjectId; nickname: string; x: number; z: number } | null;
  nearSabotageFix: boolean;
  nearbyVent: HuntVent | null;
}

interface HuntCanvas2DProps {
  players: LobbyPlayer[];
  deadIds: SubjectId[];
  saboteurIds: SubjectId[];
  bodies: HuntBody[];
  ventingPlayers: Partial<Record<SubjectId, string>>;
  localVentId: string | null;
  killTargetId: SubjectId | null;
  introActive: boolean;
  introStartedAt: number;
  completedTaskIds: string[];
  activeSabotage: HuntActiveSabotage | null;
  localSubjectId: SubjectId;
  localRole: PlayerRole;
  isLocalDead: boolean;
  controlsLocked: boolean;
  teleportResetNonce: number;
  localTransformRef: MutableRefObject<LobbyTransform>;
  remoteTransformsRef: MutableRefObject<LobbyTransformMap>;
  mobileInputRef: MutableRefObject<MobileLobbyInput>;
  onUpdateLocalTransform: (transform: LobbyTransform, forceBroadcast?: boolean) => void;
  onHudTick: (info: HuntHudTickInfo) => void;
}

const MOVE_SPEED_2D = 12.8;

/** Ray-vs-segment intersection returning distance `t` along ray `(ox, oz) + t * (dx, dz)` */
function intersectRaySegment(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  x1: number,
  z1: number,
  x2: number,
  z2: number
): number | null {
  const sx = x2 - x1;
  const sz = z2 - z1;
  const denom = dx * sz - dz * sx;
  if (Math.abs(denom) < 1e-8) return null;
  const qpx = x1 - ox;
  const qpz = z1 - oz;
  const t = (qpx * sz - qpz * sx) / denom;
  const u = (qpx * dz - qpz * dx) / denom;
  if (t >= 0 && u >= 0 && u <= 1) return t;
  return null;
}

/** Checks if target point `(tx, tz)` has unobstructed line-of-sight from `(ox, oz)` */
function hasLineOfSight(
  ox: number,
  oz: number,
  tx: number,
  tz: number,
  maxDist: number
): boolean {
  const dx = tx - ox;
  const dz = tz - oz;
  const dist = Math.hypot(dx, dz);
  if (dist > maxDist) return false;
  if (dist < 0.05) return true;
  const ndx = dx / dist;
  const ndz = dz / dist;
  for (const [x1, z1, x2, z2] of HUNT_SHADOW_SEGMENTS) {
    const hit = intersectRaySegment(ox, oz, ndx, ndz, x1, z1, x2, z2);
    if (hit !== null && hit < dist - 0.15) {
      return false;
    }
  }
  return true;
}

/** Computes crisp 2D Among Us raycasted visibility polygon around `(ox, oz)` */
function computeVisionPolygon(
  ox: number,
  oz: number,
  radius: number
): Array<{ x: number; z: number; angle: number }> {
  const angles: number[] = [];
  const baseSteps = 56;
  for (let i = 0; i < baseSteps; i++) {
    angles.push((i / baseSteps) * Math.PI * 2 - Math.PI);
  }

  const rPad = radius + 4;
  for (const [x1, z1, x2, z2] of HUNT_SHADOW_SEGMENTS) {
    // Quick bounding-box reject for distant walls
    if (
      Math.max(x1, x2) < ox - rPad ||
      Math.min(x1, x2) > ox + rPad ||
      Math.max(z1, z2) < oz - rPad ||
      Math.min(z1, z2) > oz + rPad
    ) {
      continue;
    }
    const a1 = Math.atan2(z1 - oz, x1 - ox);
    const a2 = Math.atan2(z2 - oz, x2 - ox);
    angles.push(a1 - 0.0008, a1, a1 + 0.0008, a2 - 0.0008, a2, a2 + 0.0008);
  }

  const points: Array<{ x: number; z: number; angle: number }> = [];
  for (const angle of angles) {
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    let minT = radius;
    for (const [x1, z1, x2, z2] of HUNT_SHADOW_SEGMENTS) {
      const hit = intersectRaySegment(ox, oz, dx, dz, x1, z1, x2, z2);
      if (hit !== null && hit < minT) {
        minT = hit;
      }
    }
    points.push({ x: ox + dx * minT, z: oz + dz * minT, angle });
  }

  points.sort((a, b) => a.angle - b.angle);
  return points;
}

/** Draw a crisp, animated 2D Protocol Zero Operative Character (hooded cloak + glowing visor!) */
function drawOperative2D(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  scale: number,
  colorHex: string,
  facingRight: boolean,
  isMoving: boolean,
  isGhost: boolean,
  isKillTarget: boolean,
  nickname: string,
  timeSec: number
) {
  const r = 1.42 * scale;
  const bob = isMoving ? Math.abs(Math.sin(timeSec * 12)) * r * 0.22 : Math.sin(timeSec * 2.4) * r * 0.04;
  const legSwing = isMoving ? Math.sin(timeSec * 12) * r * 0.28 : 0;

  ctx.save();
  ctx.translate(sx, sy);

  // Pulsing red target lock-on ring for Impostor's nearest killable victim
  if (isKillTarget) {
    const pulse = 1 + Math.sin(timeSec * 8) * 0.12;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = Math.max(2.5, r * 0.15);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.2, r * 1.45 * pulse, r * 0.95 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (isGhost) {
    ctx.globalAlpha = 0.45;
  }

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.32, r * 0.85, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  const dir = facingRight ? 1 : -1;

  // Animated feet (hidden for floating Ghosts)
  if (!isGhost) {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = Math.max(1.5, r * 0.1);

    ctx.beginPath();
    ctx.ellipse(-r * 0.32 + legSwing, r * 0.22, r * 0.26, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(r * 0.32 - legSwing, r * 0.22, r * 0.26, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Back cape / backpack
  ctx.fillStyle = colorHex;
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = Math.max(2, r * 0.12);
  ctx.beginPath();
  ctx.roundRect(-dir * r * 0.92, -r * 0.92 - bob, r * 0.42, r * 0.95, r * 0.18);
  ctx.fill();
  ctx.stroke();

  // Main hooded cloak torso & head (iconic rounded Among Us / Protocol Zero silhouette)
  ctx.fillStyle = colorHex;
  ctx.beginPath();
  ctx.roundRect(-r * 0.72, -r * 1.48 - bob, r * 1.44, r * 1.65, [r * 0.72, r * 0.72, r * 0.35, r * 0.35]);
  ctx.fill();
  ctx.stroke();

  // Subtle top highlight on hood
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.beginPath();
  ctx.ellipse(-dir * r * 0.12, -r * 1.15 - bob, r * 0.44, r * 0.24, -0.25 * dir, 0, Math.PI * 2);
  ctx.fill();

  // Sleek glowing cyan visor
  ctx.fillStyle = '#38bdf8';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = Math.max(1.5, r * 0.1);
  ctx.beginPath();
  ctx.roundRect(
    dir > 0 ? -r * 0.08 : -r * 0.76,
    -r * 1.16 - bob,
    r * 0.84,
    r * 0.46,
    r * 0.22
  );
  ctx.fill();
  ctx.stroke();

  // Visor shine
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.beginPath();
  ctx.ellipse(
    dir > 0 ? r * 0.42 : -r * 0.42,
    -r * 1.01 - bob,
    r * 0.18,
    r * 0.09,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.globalAlpha = 1;

  // Crisp Nameplate Pill above head
  const label = isKillTarget ? `☠ ${nickname}` : isGhost ? `${nickname} (Ghost)` : nickname;
  const fontSize = Math.max(10, Math.round(r * 0.48));
  ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
  const textW = ctx.measureText(label).width;
  const padX = 8;
  const pillW = textW + padX * 2;
  const pillH = fontSize + 7;
  const pillY = -r * 1.75 - bob - pillH;

  ctx.fillStyle = isKillTarget ? 'rgba(153, 27, 27, 0.92)' : 'rgba(9, 13, 22, 0.82)';
  ctx.strokeStyle = isKillTarget ? '#f87171' : 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-pillW / 2, pillY, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isKillTarget ? '#fef2f2' : '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, pillY + pillH / 2 + 0.5);

  ctx.restore();
}

/** Draw a fallen victim body with crimson stain & pulsing report ring */
function drawFallenBody2D(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  scale: number,
  colorHex: string,
  nickname: string,
  timeSec: number
) {
  const r = 1.35 * scale;
  ctx.save();
  ctx.translate(sx, sy);

  // Pulsing red report ring
  const pulse = 1 + Math.sin(timeSec * 6) * 0.1;
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.45 * pulse, r * 0.95 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Dark crimson stain
  ctx.fillStyle = 'rgba(153, 27, 27, 0.72)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.1, r * 1.15, r * 0.65, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Fallen cloak body lying sideways
  ctx.fillStyle = colorHex;
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-r * 0.9, -r * 0.42, r * 1.65, r * 0.84, r * 0.35);
  ctx.fill();
  ctx.stroke();

  // Cracked visor
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.roundRect(-r * 0.72, -r * 0.24, r * 0.44, r * 0.32, r * 0.12);
  ctx.fill();
  ctx.stroke();

  // Label
  const label = `☠ ${nickname}`;
  const fontSize = Math.max(10, Math.round(r * 0.46));
  ctx.font = `800 ${fontSize}px Inter, system-ui, sans-serif`;
  const textW = ctx.measureText(label).width;
  const pillW = textW + 14;
  const pillH = fontSize + 6;
  ctx.fillStyle = 'rgba(127, 29, 29, 0.92)';
  ctx.strokeStyle = '#f87171';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-pillW / 2, -r * 1.25, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, -r * 1.25 + pillH / 2);

  ctx.restore();
}

export function HuntCanvas2D(props: HuntCanvas2DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mapImgRef = useRef<HTMLImageElement | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const facingRightRef = useRef<boolean>(true);
  const footstepTimerRef = useRef<number>(0);
  const lastHudSyncRef = useRef<number>(0);
  const camRef = useRef<{ x: number; z: number; scale: number }>({
    x: HUNT_MEETING_CENTER.x,
    z: HUNT_MEETING_CENTER.z,
    scale: 16,
  });
  const smoothRemotesRef = useRef<
    Record<string, { x: number; z: number; facingRight: boolean; isMoving: boolean }>
  >({});

  // Keep latest props in a ref so the single 60fps requestAnimationFrame loop never restarts!
  const propsRef = useRef(props);
  propsRef.current = props;

  // Preload crisp 2D Midnight Penthouse Tower artwork
  useEffect(() => {
    const img = new Image();
    img.src = HUNT_MAP_IMAGE_URL;
    img.onload = () => {
      mapImgRef.current = img;
    };
  }, []);

  // Spawn around the 12 Grand Meeting Hall chairs on match start or after any meeting
  useEffect(() => {
    const myIdx = Math.max(
      0,
      props.players.findIndex((p) => p.subjectId === props.localSubjectId)
    );
    const [sx, sz] = getHuntSpawnPoint(myIdx, Math.max(1, props.players.length));
    facingRightRef.current = sx < HUNT_MEETING_CENTER.x;

    const init: LobbyTransform = {
      x: sx,
      y: 0,
      z: sz,
      rotY: facingRightRef.current ? 1 : -1,
      isMoving: false,
      isJumping: false,
      emoteAt: 0,
    };
    props.localTransformRef.current = init;
    props.onUpdateLocalTransform(init, true);
    camRef.current.x = HUNT_MEETING_CENTER.x;
    camRef.current.z = HUNT_MEETING_CENTER.z;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.localSubjectId, props.teleportResetNonce]);

  // Keyboard WASD + Arrow controls
  useEffect(() => {
    const isInput = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
    };
    const onDown = (e: KeyboardEvent) => {
      if (isInput(e.target)) return;
      keysRef.current[e.code] = true;
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  // Single 60fps Game & Render Loop (movement, collision, footsteps, raycast shadows, sprites)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      rafId = window.requestAnimationFrame(frame);
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      const timeSec = now / 1000;

      const p = propsRef.current;
      const canvas = canvasRef.current;
      if (!canvas) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (canvas.width !== Math.round(vw * dpr) || canvas.height !== Math.round(vh * dpr)) {
        canvas.width = Math.round(vw * dpr);
        canvas.height = Math.round(vh * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 1. Movement & Sliding 2D Collision
      const movementDisabled = p.controlsLocked || p.introActive || Boolean(p.localVentId);
      const keys = keysRef.current;
      const mobile = p.mobileInputRef.current;

      let moveX = !movementDisabled && Math.abs(mobile.joyX) > 0.04 ? mobile.joyX : 0;
      let moveZ = !movementDisabled && Math.abs(mobile.joyY) > 0.04 ? mobile.joyY : 0;
      if (!movementDisabled) {
        if (keys['KeyA'] || keys['ArrowLeft']) moveX -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) moveX += 1;
        if (keys['KeyW'] || keys['ArrowUp']) moveZ -= 1;
        if (keys['KeyS'] || keys['ArrowDown']) moveZ += 1;
      }

      const mag = Math.hypot(moveX, moveZ);
      const isMoving = mag > 0.04;
      const cur = p.localTransformRef.current;
      let nextX = cur.x;
      let nextZ = cur.z;

      if (isMoving) {
        const clamped = Math.min(1, mag);
        const stepX = (moveX / mag) * MOVE_SPEED_2D * clamped * dt;
        const stepZ = (moveZ / mag) * MOVE_SPEED_2D * clamped * dt;
        [nextX, nextZ] = resolveHuntMove2D(cur.x, cur.z, cur.x + stepX, cur.z + stepZ);
        if (Math.abs(moveX) > 0.08) {
          facingRightRef.current = moveX > 0;
        }
      }

      const nextTransform: LobbyTransform = {
        x: nextX,
        y: 0,
        z: nextZ,
        rotY: facingRightRef.current ? 1 : -1,
        isMoving,
        isJumping: false,
        emoteAt: cur.emoteAt,
      };
      const transitioned = cur.isMoving !== nextTransform.isMoving;
      if (isMoving || transitioned) {
        p.onUpdateLocalTransform(nextTransform, transitioned);
      }

      // Surface-aware footsteps
      if (isMoving && !movementDisabled) {
        footstepTimerRef.current -= dt;
        if (footstepTimerRef.current <= 0) {
          footstepTimerRef.current = 0.34;
          const room = getRoomAtPosition(nextX, nextZ);
          const surface =
            room.id === 'ceo' || room.id === 'pantry' || room.id === 'sky_lounge'
              ? 'wood'
              : room.id === 'meeting' || room.id === 'workspace'
                ? 'carpet'
                : 'tile';
          audioEngine.playFootstep(surface);
        }
      } else {
        footstepTimerRef.current = 0.08;
      }

      // 2. Smooth Remote Player Interpolation
      const remoteAlpha = 1 - Math.exp(-dt * 12);
      for (let i = 0; i < p.players.length; i++) {
        const pl = p.players[i];
        if (pl.subjectId === p.localSubjectId) continue;
        const [sx, sz] = getHuntSpawnPoint(i, p.players.length);
        const rem = p.remoteTransformsRef.current[pl.subjectId];
        const prev = smoothRemotesRef.current[pl.subjectId] ?? {
          x: sx,
          z: sz,
          facingRight: sx < HUNT_MEETING_CENTER.x,
          isMoving: false,
        };
        if (rem && !p.introActive) {
          const nx = prev.x + (rem.x - prev.x) * remoteAlpha;
          const nz = prev.z + (rem.z - prev.z) * remoteAlpha;
          const dx = nx - prev.x;
          const speed = Math.hypot(dx, nz - prev.z) / Math.max(dt, 0.001);
          smoothRemotesRef.current[pl.subjectId] = {
            x: nx,
            z: nz,
            facingRight: Math.abs(dx) > 0.01 ? dx > 0 : rem.rotY >= 0,
            isMoving: rem.isMoving || speed > 0.8,
          };
        } else {
          smoothRemotesRef.current[pl.subjectId] = {
            x: sx,
            z: sz,
            facingRight: sx < HUNT_MEETING_CENTER.x,
            isMoving: false,
          };
        }
      }

      // 3. Throttled HUD & Proximity Detection (~10 Hz)
      if (now - lastHudSyncRef.current > 100) {
        lastHudSyncRef.current = now;
        const room = getRoomAtPosition(nextX, nextZ);

        let nearbyTask: HuntTaskStation | null = null;
        if (p.localRole !== 'SABOTEUR') {
          for (const task of HUNT_TASK_STATIONS) {
            if (p.completedTaskIds.includes(task.id)) continue;
            if (Math.hypot(nextX - task.x, nextZ - task.z) <= 6.2) {
              nearbyTask = task;
              break;
            }
          }
        }

        const nearEmergency =
          !p.isLocalDead &&
          Math.hypot(nextX - HUNT_EMERGENCY_BUTTON.x, nextZ - HUNT_EMERGENCY_BUTTON.z) <=
            HUNT_EMERGENCY_BUTTON.interactRadius;

        let nearbyBody: HuntBody | null = null;
        if (!p.isLocalDead) {
          for (const body of p.bodies) {
            if (Math.hypot(nextX - body.x, nextZ - body.z) <= 7.5) {
              nearbyBody = body;
              break;
            }
          }
        }

        let nearSabotageFix = false;
        if (!p.isLocalDead && p.activeSabotage) {
          const st = HUNT_SABOTAGE_STATIONS.find((s) => s.type === p.activeSabotage?.type);
          if (st && Math.hypot(nextX - st.x, nextZ - st.z) <= 7.0) {
            nearSabotageFix = true;
          }
        }

        let nearbyKillTarget: { subjectId: SubjectId; nickname: string; x: number; z: number } | null =
          null;
        if (p.localRole === 'SABOTEUR' && !p.isLocalDead && !p.localVentId && !p.introActive) {
          let bestDist = 7.4;
          for (let i = 0; i < p.players.length; i++) {
            const pl = p.players[i];
            if (
              pl.subjectId === p.localSubjectId ||
              p.deadIds.includes(pl.subjectId) ||
              p.saboteurIds.includes(pl.subjectId) ||
              Boolean(p.ventingPlayers[pl.subjectId])
            ) {
              continue;
            }
            const pos = smoothRemotesRef.current[pl.subjectId];
            const [fx, fz] = getHuntSpawnPoint(i, p.players.length);
            const px = pos ? pos.x : fx;
            const pz = pos ? pos.z : fz;
            const d = Math.hypot(nextX - px, nextZ - pz);
            if (d < bestDist && hasLineOfSight(nextX, nextZ, px, pz, bestDist + 1)) {
              bestDist = d;
              nearbyKillTarget = { subjectId: pl.subjectId, nickname: pl.nickname, x: px, z: pz };
            }
          }
        }

        let nearbyVent: HuntVent | null = null;
        if (p.localRole === 'SABOTEUR' && !p.isLocalDead) {
          for (const v of HUNT_VENTS) {
            if (Math.hypot(nextX - v.x, nextZ - v.z) <= 5.4) {
              nearbyVent = v;
              break;
            }
          }
        }

        p.onHudTick({
          x: nextX,
          z: nextZ,
          yaw: 0,
          roomId: room.id,
          roomName: room.name,
          nearbyTask,
          nearEmergency,
          nearbyBody,
          nearbyKillTarget,
          nearSabotageFix,
          nearbyVent,
        });
      }

      // 4. Camera Follow (Zoomed-out Meeting Intro -> Tight Among Us Play Zoom -> Vent Spy Focus)
      const baseScale = Math.max(vw, vh) / 52; // responsive Among Us zoom
      const activeVent = p.localVentId
        ? HUNT_VENTS.find((v) => v.id === p.localVentId) ?? null
        : null;

      let targetCamX = nextX;
      let targetCamZ = nextZ;
      let targetScale = baseScale;

      if (p.introActive) {
        const elapsedSec = Math.max(0, (now - p.introStartedAt) / 1000);
        const tNorm = Math.min(1, elapsedSec / 5.5);
        const introScale = Math.min(vw / 58, vh / 38);
        if (tNorm < 0.62) {
          targetCamX = HUNT_MEETING_CENTER.x;
          targetCamZ = HUNT_MEETING_CENTER.z;
          targetScale = introScale;
        } else {
          const blend = (tNorm - 0.62) / 0.38;
          const ease = blend * blend * (3 - 2 * blend);
          targetCamX = HUNT_MEETING_CENTER.x + (nextX - HUNT_MEETING_CENTER.x) * ease;
          targetCamZ = HUNT_MEETING_CENTER.z + (nextZ - HUNT_MEETING_CENTER.z) * ease;
          targetScale = introScale + (baseScale - introScale) * ease;
        }
      } else if (activeVent) {
        targetCamX = activeVent.x;
        targetCamZ = activeVent.z;
        targetScale = baseScale * 0.9;
      }

      const camAlpha = 1 - Math.exp(-dt * 8.5);
      camRef.current.x += (targetCamX - camRef.current.x) * camAlpha;
      camRef.current.z += (targetCamZ - camRef.current.z) * camAlpha;
      camRef.current.scale += (targetScale - camRef.current.scale) * camAlpha;

      const camX = camRef.current.x;
      const camZ = camRef.current.z;
      const scale = camRef.current.scale;
      const toScreenX = (wx: number) => vw / 2 + (wx - camX) * scale;
      const toScreenY = (wz: number) => vh / 2 + (wz - camZ) * scale;

      // ================= RENDER FRAME =================
      ctx.save();
      ctx.scale(dpr, dpr);

      // Outer dark slate background
      ctx.fillStyle = '#0c121d';
      ctx.fillRect(0, 0, vw, vh);

      // Draw crisp Midnight Penthouse Tower 2D Map Artwork (100% pixel-identical!)
      const img = mapImgRef.current;
      if (img) {
        const mapX = toScreenX(HUNT_MAP_BOUNDS.minX);
        const mapY = toScreenY(HUNT_MAP_BOUNDS.minZ);
        const mapW = (HUNT_MAP_BOUNDS.maxX - HUNT_MAP_BOUNDS.minX) * scale;
        const mapH = (HUNT_MAP_BOUNDS.maxZ - HUNT_MAP_BOUNDS.minZ) * scale;
        ctx.drawImage(img, mapX, mapY, mapW, mapH);
      }

      // Draw Crew Task "!" Highlight Badges on Map
      if (p.localRole !== 'SABOTEUR') {
        for (const task of HUNT_TASK_STATIONS) {
          const done = p.completedTaskIds.includes(task.id);
          if (done) continue;
          const tx = toScreenX(task.x);
          const ty = toScreenY(task.z);
          const pulse = 1 + Math.sin(timeSec * 5 + task.x) * 0.12;
          ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
          ctx.beginPath();
          ctx.arc(tx, ty, 1.8 * scale * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(tx, ty, 0.95 * scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.font = `900 ${Math.max(10, Math.round(scale * 1.05))}px Inter, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('!', tx, ty + 0.5);
        }
      }

      // Draw Impostor Vent Glow Rings (subtle sky-blue outline for Impostor)
      if (p.localRole === 'SABOTEUR' && !p.isLocalDead) {
        for (const v of HUNT_VENTS) {
          const vx = toScreenX(v.x);
          const vy = toScreenY(v.z);
          const isCurrent = p.localVentId === v.id;
          ctx.strokeStyle = isCurrent ? '#38bdf8' : 'rgba(56, 189, 248, 0.55)';
          ctx.lineWidth = isCurrent ? 3 : 1.8;
          ctx.beginPath();
          ctx.roundRect(vx - 1.55 * scale, vy - 1.15 * scale, 3.1 * scale, 2.3 * scale, 4);
          ctx.stroke();
        }
      }

      // Draw Active Sabotage Flashing Beacon
      if (p.activeSabotage) {
        const st = HUNT_SABOTAGE_STATIONS.find((s) => s.type === p.activeSabotage?.type);
        if (st) {
          const sx = toScreenX(st.x);
          const sy = toScreenY(st.z);
          const pulse = 1 + Math.sin(timeSec * 8) * 0.2;
          ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
          ctx.beginPath();
          ctx.arc(sx, sy, 2.6 * scale * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }

      // Vision parameters for real 2D Line-of-Sight Shadows (Fog of War)
      const isLightsOutActive = p.activeSabotage?.type === 'lights';
      const isLightsOutForMe = isLightsOutActive && p.localRole !== 'SABOTEUR' && !p.isLocalDead;
      const isImpostorVision = p.localRole === 'SABOTEUR' || p.isLocalDead;
      const visionOriginX = activeVent ? activeVent.x : nextX;
      const visionOriginZ = activeVent ? activeVent.z : nextZ;
      const visionRadius = p.introActive
        ? 45
        : isLightsOutForMe
          ? 8.5
          : isImpostorVision
            ? isLightsOutActive
              ? 18
              : 30
            : 23;

      // Draw Fallen Bodies (ONLY if inside Line-of-Sight!)
      for (const body of p.bodies) {
        if (!p.introActive && !hasLineOfSight(visionOriginX, visionOriginZ, body.x, body.z, visionRadius + 1.5)) {
          continue;
        }
        const victim = p.players.find((pl) => pl.subjectId === body.victimId);
        const col = getCharacterColorPreset(victim?.colorId, body.victimId);
        drawFallenBody2D(
          ctx,
          toScreenX(body.x),
          toScreenY(body.z),
          scale,
          col.swatch,
          victim?.nickname ?? body.victimId,
          timeSec
        );
      }

      // Collect & Y-Sort Visible Characters (Local + Line-of-Sight Remote Players)
      interface RenderChar {
        x: number;
        z: number;
        color: string;
        facingRight: boolean;
        isMoving: boolean;
        isGhost: boolean;
        isKillTarget: boolean;
        nickname: string;
      }
      const chars: RenderChar[] = [];

      // Add local player (hidden while tucked inside a Vent!)
      const localPlayer = p.players.find((pl) => pl.subjectId === p.localSubjectId);
      if (localPlayer && !p.localVentId) {
        const col = getCharacterColorPreset(localPlayer.colorId, localPlayer.subjectId);
        chars.push({
          x: nextX,
          z: nextZ,
          color: p.isLocalDead ? '#7dd3fc' : col.swatch,
          facingRight: facingRightRef.current,
          isMoving,
          isGhost: p.isLocalDead,
          isKillTarget: false,
          nickname: localPlayer.nickname,
        });
      }

      // Add remote players (hidden if venting, dead-from-alive, OR behind a wall!)
      for (let i = 0; i < p.players.length; i++) {
        const pl = p.players[i];
        if (pl.subjectId === p.localSubjectId) continue;
        if (p.ventingPlayers[pl.subjectId]) continue;
        const isPlDead = p.deadIds.includes(pl.subjectId);
        if (isPlDead && !p.isLocalDead) continue;

        const pos = smoothRemotesRef.current[pl.subjectId];
        const [fx, fz] = getHuntSpawnPoint(i, p.players.length);
        const rx = pos ? pos.x : fx;
        const rz = pos ? pos.z : fz;

        if (!p.introActive && !hasLineOfSight(visionOriginX, visionOriginZ, rx, rz, visionRadius + 1.2)) {
          continue;
        }

        const col = getCharacterColorPreset(pl.colorId, pl.subjectId);
        chars.push({
          x: rx,
          z: rz,
          color: isPlDead ? '#7dd3fc' : col.swatch,
          facingRight: pos ? pos.facingRight : true,
          isMoving: pos ? pos.isMoving : false,
          isGhost: isPlDead,
          isKillTarget: p.killTargetId === pl.subjectId,
          nickname: pl.nickname,
        });
      }

      chars.sort((a, b) => a.z - b.z);
      for (const ch of chars) {
        drawOperative2D(
          ctx,
          toScreenX(ch.x),
          toScreenY(ch.z),
          scale,
          ch.color,
          ch.facingRight,
          ch.isMoving,
          ch.isGhost,
          ch.isKillTarget,
          ch.nickname,
          timeSec
        );
      }

      // 5. Real 2D Among Us Raycasted Line-of-Sight Shadow Mask (Fog of War!)
      if (!p.introActive) {
        const poly = computeVisionPolygon(visionOriginX, visionOriginZ, visionRadius);
        ctx.save();
        ctx.beginPath();
        // Outer full-screen rectangle
        ctx.rect(0, 0, vw, vh);
        // Cut out exact raycasted visibility polygon using even-odd fill rule!
        if (poly.length > 2) {
          ctx.moveTo(toScreenX(poly[0].x), toScreenY(poly[0].z));
          for (let i = 1; i < poly.length; i++) {
            ctx.lineTo(toScreenX(poly[i].x), toScreenY(poly[i].z));
          }
          ctx.closePath();
        }
        ctx.fillStyle = isLightsOutForMe
          ? 'rgba(0, 0, 0, 0.97)'
          : isLightsOutActive
            ? 'rgba(3, 6, 14, 0.90)'
            : 'rgba(5, 9, 18, 0.80)';
        ctx.fill('evenodd');

        // Soft radial falloff around the edge of the vision circle
        const cxS = toScreenX(visionOriginX);
        const cyS = toScreenY(visionOriginZ);
        const rPx = visionRadius * scale;
        const grad = ctx.createRadialGradient(cxS, cyS, rPx * 0.52, cxS, cyS, rPx);
        grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        grad.addColorStop(
          1,
          isLightsOutForMe ? 'rgba(0, 0, 0, 0.96)' : 'rgba(5, 9, 18, 0.78)'
        );
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cxS, cyS, rPx + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Red pulsing Reactor Meltdown tint
      if (p.activeSabotage?.type === 'reactor') {
        const pulseAlpha = 0.08 + Math.abs(Math.sin(timeSec * 3.5)) * 0.14;
        ctx.fillStyle = `rgba(220, 38, 38, ${pulseAlpha})`;
        ctx.fillRect(0, 0, vw, vh);
      }

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full block touch-none select-none bg-[#0c121d]"
    />
  );
}
