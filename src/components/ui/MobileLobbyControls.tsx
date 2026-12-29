import { MutableRefObject, useRef, useState } from 'react';
import { ArrowUp, Sparkles } from 'lucide-react';
import { MobileLobbyInput } from '../../scene/LobbyCharacterController';

interface MobileLobbyControlsProps {
  visible: boolean;
  mobileInputRef: MutableRefObject<MobileLobbyInput>;
}

const MAX_STICK_RADIUS = 34;

/**
 * Sleek frosted-glass 360° analog virtual joystick + circular Jump & Emote buttons
 * for touch devices (`pointer: coarse`) during Interactive 3D Lobby Free-Roam.
 */
export function MobileLobbyControls({
  visible,
  mobileInputRef,
}: MobileLobbyControlsProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  if (!visible) return null;

  const updateStickFromClientPoint = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const rawDx = clientX - centerX;
    const rawDy = clientY - centerY;
    const dist = Math.hypot(rawDx, rawDy);
    const clampedDist = Math.min(dist, MAX_STICK_RADIUS);
    const angle = Math.atan2(rawDy, rawDx);

    const x = dist > 0.5 ? Math.cos(angle) * clampedDist : 0;
    const y = dist > 0.5 ? Math.sin(angle) * clampedDist : 0;

    setKnobOffset({ x, y });
    mobileInputRef.current.joyX = x / MAX_STICK_RADIUS;
    mobileInputRef.current.joyY = y / MAX_STICK_RADIUS;
  };

  const resetStick = () => {
    activePointerIdRef.current = null;
    setIsDragging(false);
    setKnobOffset({ x: 0, y: 0 });
    mobileInputRef.current.joyX = 0;
    mobileInputRef.current.joyY = 0;
  };

  return (
    <div className="fixed inset-x-0 bottom-5 z-40 hidden [@media(pointer:coarse)]:flex items-end justify-between px-5 pb-[env(safe-area-inset-bottom)] pointer-events-none select-none font-sans">
      {/* Left 360° Analog Virtual Joystick */}
      <div
        ref={baseRef}
        role="slider"
        aria-label="Joystick gerak karakter"
        aria-valuenow={Math.round(Math.hypot(knobOffset.x, knobOffset.y))}
        onPointerDown={(e) => {
          e.preventDefault();
          activePointerIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          setIsDragging(true);
          updateStickFromClientPoint(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerIdRef.current !== e.pointerId) return;
          e.preventDefault();
          updateStickFromClientPoint(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activePointerIdRef.current !== e.pointerId) return;
          resetStick();
        }}
        onPointerCancel={(e) => {
          if (activePointerIdRef.current !== e.pointerId) return;
          resetStick();
        }}
        className="pointer-events-auto touch-none relative w-28 h-28 rounded-full bg-neutral-950/45 backdrop-blur-2xl border border-white/15 shadow-2xl flex items-center justify-center"
      >
        {/* Subtle inner guide ring */}
        <div className="pointer-events-none w-16 h-16 rounded-full border border-white/[0.07]" />

        {/* Draggable Thumb Knob */}
        <div
          className={`pointer-events-none absolute w-11 h-11 rounded-full border backdrop-blur-md transition-colors ${
            isDragging
              ? 'bg-amber-400/35 border-amber-300/80 shadow-[0_0_20px_rgba(245,185,81,0.45)]'
              : 'bg-white/20 border-white/30 shadow-lg'
          }`}
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
        />
      </div>

      {/* Right Circular Emote + Jump Buttons */}
      <div className="pointer-events-auto flex items-end gap-3">
        <div className="flex flex-col items-center gap-1">
          <button
            type="button"
            aria-label="Emote"
            onPointerDown={(e) => {
              e.preventDefault();
              mobileInputRef.current.emoteRequested = true;
            }}
            className="touch-none w-12 h-12 rounded-full flex items-center justify-center bg-neutral-950/55 backdrop-blur-2xl border border-amber-400/35 text-amber-200 active:bg-amber-500/35 active:scale-95 shadow-xl transition-all"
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
            className="touch-none w-14 h-14 rounded-full flex items-center justify-center bg-red-600/70 backdrop-blur-2xl border border-red-300/50 text-white active:bg-red-500 active:scale-95 shadow-[0_0_24px_rgba(220,38,38,0.4)] transition-all"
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
