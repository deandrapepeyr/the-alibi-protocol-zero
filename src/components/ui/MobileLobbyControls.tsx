import { MutableRefObject, useRef, useState } from 'react';
import { ArrowUp, Sparkles } from 'lucide-react';
import { MobileLobbyInput } from '../../scene/LobbyCharacterController';

interface MobileLobbyControlsProps {
  visible: boolean;
  mobileInputRef: MutableRefObject<MobileLobbyInput>;
}

const MAX_STICK_RADIUS = 44;

/**
 * Dynamic floating 360° analog joystick (activates wherever the thumb lands in the
 * bottom-left quadrant) + circular Jump & Emote buttons for touch devices (`pointer: coarse`).
 */
export function MobileLobbyControls({
  visible,
  mobileInputRef,
}: MobileLobbyControlsProps) {
  const zoneRef = useRef<HTMLDivElement>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const originRef = useRef<{ x: number; y: number } | null>(null);

  const [basePos, setBasePos] = useState<{ x: number; y: number } | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  if (!visible) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const origin = originRef.current;
    if (!origin) return;

    const rawDx = clientX - origin.x;
    const rawDy = clientY - origin.y;
    const dist = Math.hypot(rawDx, rawDy);
    const clampedDist = Math.min(dist, MAX_STICK_RADIUS);
    const angle = Math.atan2(rawDy, rawDx);

    const x = dist > 1 ? Math.cos(angle) * clampedDist : 0;
    const y = dist > 1 ? Math.sin(angle) * clampedDist : 0;

    setKnobOffset({ x, y });
    mobileInputRef.current.joyX = x / MAX_STICK_RADIUS;
    mobileInputRef.current.joyY = y / MAX_STICK_RADIUS;
  };

  const resetStick = () => {
    activePointerIdRef.current = null;
    originRef.current = null;
    setIsDragging(false);
    setBasePos(null);
    setKnobOffset({ x: 0, y: 0 });
    mobileInputRef.current.joyX = 0;
    mobileInputRef.current.joyY = 0;
  };

  return (
    <div className="fixed inset-0 z-30 hidden [@media(pointer:coarse)]:block pointer-events-none select-none font-sans">
      {/* Flexible Left-Side Floating Joystick Touch Zone (bottom-left 48% width x 46% height) */}
      <div
        ref={zoneRef}
        aria-label="Zona joystick gerak karakter"
        onPointerDown={(e) => {
          e.preventDefault();
          const rect = zoneRef.current?.getBoundingClientRect();
          if (!rect) return;
          activePointerIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          originRef.current = { x: e.clientX, y: e.clientY };
          setBasePos({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
          });
          setKnobOffset({ x: 0, y: 0 });
          setIsDragging(true);
        }}
        onPointerMove={(e) => {
          if (activePointerIdRef.current !== e.pointerId) return;
          e.preventDefault();
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activePointerIdRef.current !== e.pointerId) return;
          resetStick();
        }}
        onPointerCancel={(e) => {
          if (activePointerIdRef.current !== e.pointerId) return;
          resetStick();
        }}
        className="pointer-events-auto touch-none fixed left-0 bottom-0 w-[48vw] max-w-[260px] h-[46dvh] max-h-[260px]"
      >
        {/* Dynamic Floating Joystick Ring (follows thumb origin when dragging, rests subtly at bottom-left when idle) */}
        <div
          className={`pointer-events-none absolute w-24 h-24 rounded-full backdrop-blur-xl border flex items-center justify-center transition-opacity duration-150 ${
            isDragging
              ? 'bg-neutral-950/45 border-white/25 opacity-100 shadow-2xl'
              : 'bg-neutral-950/25 border-white/12 opacity-65 left-6 bottom-6'
          }`}
          style={
            isDragging && basePos
              ? {
                  left: `${basePos.x - 48}px`,
                  top: `${basePos.y - 48}px`,
                }
              : undefined
          }
        >
          <div className="w-14 h-14 rounded-full border border-white/[0.08]" />
          <div
            className={`absolute w-10 h-10 rounded-full border backdrop-blur-md transition-colors ${
              isDragging
                ? 'bg-amber-400/40 border-amber-300/85 shadow-[0_0_20px_rgba(245,185,81,0.5)]'
                : 'bg-white/20 border-white/25'
            }`}
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
          />
        </div>
      </div>

      {/* Right Circular Emote + Jump Buttons */}
      <div className="pointer-events-auto fixed right-4 bottom-5 pb-[env(safe-area-inset-bottom)] flex items-end gap-2.5">
        <div className="flex flex-col items-center gap-1">
          <button
            type="button"
            aria-label="Emote"
            onPointerDown={(e) => {
              e.preventDefault();
              mobileInputRef.current.emoteRequested = true;
            }}
            className="touch-none w-11 h-11 rounded-full flex items-center justify-center bg-neutral-950/50 backdrop-blur-2xl border border-amber-400/35 text-amber-200 active:bg-amber-500/35 active:scale-95 shadow-xl transition-all"
          >
            <Sparkles className="w-4 h-4" />
          </button>
          <span className="text-[9px] font-semibold tracking-wider text-neutral-300 uppercase">
            Emote
          </span>
        </div>

        <div className="flex flex-col items-center gap-1">
          <button
            type="button"
            aria-label="Lompat"
            onPointerDown={(e) => {
              e.preventDefault();
              mobileInputRef.current.jumpRequested = true;
            }}
            className="touch-none w-13 h-13 w-[52px] h-[52px] rounded-full flex items-center justify-center bg-red-600/75 backdrop-blur-2xl border border-red-300/50 text-white active:bg-red-500 active:scale-95 shadow-[0_0_24px_rgba(220,38,38,0.4)] transition-all"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
          <span className="text-[9px] font-semibold tracking-wider text-red-200 uppercase">
            Jump
          </span>
        </div>
      </div>
    </div>
  );
}
