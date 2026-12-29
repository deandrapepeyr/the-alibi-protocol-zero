import { MutableRefObject } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Sparkles } from 'lucide-react';
import { MobileLobbyInput } from '../../scene/LobbyCharacterController';

interface MobileLobbyControlsProps {
  visible: boolean;
  mobileInputRef: MutableRefObject<MobileLobbyInput>;
}

/**
 * Minimalist touch-only D-pad + Jump + Emote controls for Mobile / Tablet Lobby Free-Roam.
 * Hidden automatically on desktop (`pointer: fine`) via Tailwind media query.
 */
export function MobileLobbyControls({
  visible,
  mobileInputRef,
}: MobileLobbyControlsProps) {
  if (!visible) return null;

  const setDir = (dir: 'forward' | 'backward' | 'left' | 'right', active: boolean) => {
    mobileInputRef.current[dir] = active;
  };

  return (
    <div className="fixed inset-x-0 bottom-5 z-40 hidden [@media(pointer:coarse)]:flex items-end justify-between px-5 pointer-events-none select-none font-mono">
      {/* Left Minimalist D-Pad */}
      <div className="pointer-events-auto grid grid-cols-3 gap-1.5">
        <div />
        <button
          type="button"
          aria-label="Jalan maju"
          onPointerDown={() => setDir('forward', true)}
          onPointerUp={() => setDir('forward', false)}
          onPointerLeave={() => setDir('forward', false)}
          onPointerCancel={() => setDir('forward', false)}
          className="w-11 h-11 flex items-center justify-center border border-white/20 bg-black/50 text-amber-200 backdrop-blur-md active:bg-amber-500/35"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
        <div />

        <button
          type="button"
          aria-label="Jalan kiri"
          onPointerDown={() => setDir('left', true)}
          onPointerUp={() => setDir('left', false)}
          onPointerLeave={() => setDir('left', false)}
          onPointerCancel={() => setDir('left', false)}
          className="w-11 h-11 flex items-center justify-center border border-white/20 bg-black/50 text-amber-200 backdrop-blur-md active:bg-amber-500/35"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Jalan mundur"
          onPointerDown={() => setDir('backward', true)}
          onPointerUp={() => setDir('backward', false)}
          onPointerLeave={() => setDir('backward', false)}
          onPointerCancel={() => setDir('backward', false)}
          className="w-11 h-11 flex items-center justify-center border border-white/20 bg-black/50 text-amber-200 backdrop-blur-md active:bg-amber-500/35"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Jalan kanan"
          onPointerDown={() => setDir('right', true)}
          onPointerUp={() => setDir('right', false)}
          onPointerLeave={() => setDir('right', false)}
          onPointerCancel={() => setDir('right', false)}
          className="w-11 h-11 flex items-center justify-center border border-white/20 bg-black/50 text-amber-200 backdrop-blur-md active:bg-amber-500/35"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Right Jump + Emote Action Buttons */}
      <div className="pointer-events-auto flex items-center gap-2">
        <button
          type="button"
          onPointerDown={() => {
            mobileInputRef.current.emoteRequested = true;
          }}
          className="px-3.5 py-3 flex items-center gap-1.5 text-[10px] tracking-[0.14em] uppercase border border-amber-400/50 bg-black/55 text-amber-200 backdrop-blur-md active:bg-amber-500/35"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>EMOTE</span>
        </button>

        <button
          type="button"
          onPointerDown={() => {
            mobileInputRef.current.jumpRequested = true;
          }}
          className="px-4 py-3 text-[10px] font-semibold tracking-[0.16em] uppercase border border-red-500/60 bg-red-950/50 text-red-100 backdrop-blur-md active:bg-red-700/60"
        >
          JUMP
        </button>
      </div>
    </div>
  );
}
