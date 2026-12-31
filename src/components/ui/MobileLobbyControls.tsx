import { MutableRefObject, useRef, useState } from 'react';
import { ArrowUp, Sparkles } from 'lucide-react';
import { MobileLobbyInput } from '../../scene/LobbyCharacterController';

interface MobileLobbyControlsProps {
  visible: boolean;
  mobileInputRef: MutableRefObject<MobileLobbyInput>;
  hideActionButtons?: boolean;
  size?: 'default' | 'large';
}

/**
 * Dynamic floating 360° analog joystick (activates wherever the thumb lands in the
 * bottom-left quadrant) + optional circular Jump & Emote buttons for touch devices (`pointer: coarse`).
 */
export function MobileLobbyControls({
  visible,
  mobileInputRef,
  hideActionButtons = false,
  size = 'default',
}: MobileLobbyControlsProps) {
  const zoneRef = useRef<HTMLDivElement>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const originRef = useRef<{ x: number; y: number } | null>(null);

  const [basePos, setBasePos] = useState<{ x: number; y: number } | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  if (!visible) return null;

  const isLarge = size === 'large';
  const maxStickRadius = isLarge ? 56 : 44;
  const ringHalfPx = isLarge ? 72 : 48;

  const updateStick = (clientX: number, clientY: number) => {
    const origin = originRef.current;
    if (!origin) return;

    const rawDx = clientX - origin.x;
    const rawDy = clientY - origin.y;
    const dist = Math.hypot(rawDx, rawDy);
    const clampedDist = Math.min(dist, maxStickRadius);
    const angle = Math.atan2(rawDy, rawDx);

    const x = dist > 1 ? Math.cos(angle) * clampedDist : 0;
    const y = dist > 1 ? Math.sin(angle) * clampedDist : 0;

    setKnobOffset({ x, y });
    mobileInputRef.current.joyX = x / maxStickRadius;
    mobileInputRef.current.joyY = y / maxStickRadius;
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
      {/* Flexible Left-Side Floating Joystick Touch Zone */}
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
        className={`pointer-events-auto touch-none fixed left-0 bottom-0 ${
          isLarge
            ? 'w-[50vw] max-w-[300px] h-[50dvh] max-h-[300px]'
            : 'w-[48vw] max-w-[260px] h-[46dvh] max-h-[260px]'
        }`}
      >
        {/* Dynamic Floating Joystick Ring (follows thumb origin when dragging, rests comfortably at bottom-left when idle) */}
        <div
          className={`pointer-events-none absolute rounded-full backdrop-blur-xl border flex items-center justify-center transition-opacity duration-150 ${
            isLarge ? 'w-36 h-36' : 'w-24 h-24'
          } ${
            isDragging
              ? 'bg-neutral-950/50 border-white/30 opacity-100 shadow-2xl'
              : 'bg-neutral-950/35 border-white/18 opacity-80 left-5 bottom-6'
          }`}
          style={
            isDragging && basePos
              ? {
                  left: `${basePos.x - ringHalfPx}px`,
                  top: `${basePos.y - ringHalfPx}px`,
                }
              : undefined
          }
        >
          <div
            className={`rounded-full border border-white/[0.1] ${
              isLarge ? 'w-20 h-20' : 'w-14 h-14'
            }`}
          />
          <div
            className={`absolute rounded-full border-2 backdrop-blur-md transition-colors ${
              isLarge ? 'w-14 h-14' : 'w-10 h-10'
            } ${
              isDragging
                ? 'bg-amber-400/45 border-amber-300/90 shadow-[0_0_24px_rgba(245,185,81,0.55)]'
                : 'bg-white/25 border-white/35'
            }`}
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
          />
        </div>
      </div>

      {/* Right Circular Emote + Jump Buttons (hidden in Hunt mode so Hunt action dock sits ergonomically at bottom-right) */}
      {!hideActionButtons && (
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
              className="touch-none w-[52px] h-[52px] rounded-full flex items-center justify-center bg-red-600/75 backdrop-blur-2xl border border-red-300/50 text-white active:bg-red-500 active:scale-95 shadow-[0_0_24px_rgba(220,38,38,0.4)] transition-all"
            >
              <ArrowUp className="w-5 h-5" />
            </button>
            <span className="text-[9px] font-semibold tracking-wider text-red-200 uppercase">
              Jump
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
