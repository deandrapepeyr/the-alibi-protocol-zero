import { CinematicEvent } from '../../types/game';

interface CinematicEventOverlayProps {
  event: CinematicEvent | null;
}

export function CinematicEventOverlay({ event }: CinematicEventOverlayProps) {
  if (!event) return null;

  if (event.type === 'vote_tied') {
    return (
      <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center font-sans overflow-hidden bg-black/55 backdrop-blur-[2px]">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at center, rgba(0,0,0,0.12) 0%, rgba(180,120,30,0.22) 100%)',
          }}
        />
        <div className="relative z-10 text-center px-6 animate-[cinematic-fade-up_0.45s_ease-out_forwards]">
          <h2 className="text-4xl sm:text-6xl font-bold tracking-[0.16em] text-white uppercase drop-shadow-[0_6px_30px_rgba(0,0,0,0.9)]">
            {event.nickname}
          </h2>
          <p className="mt-3 text-sm sm:text-base font-semibold tracking-[0.42em] text-amber-300 uppercase drop-shadow-[0_2px_16px_rgba(0,0,0,0.85)]">
            {event.subtitle}
          </p>
        </div>
      </div>
    );
  }

  if (event.type === 'wrong_vote') {
    const isSaboteurElim = event.subtitle === 'SABOTEUR ELIMINATED';

    return (
      <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center font-sans overflow-hidden bg-black/55">
        {/* Subtle dark radial crimson vignette */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at center, rgba(0,0,0,0.08) 0%, rgba(120,10,22,0.42) 100%)',
          }}
        />

        <div className="relative z-10 text-center px-6 animate-[cinematic-fade-up_0.5s_ease-out_forwards]">
          <h2 className="text-4xl sm:text-6xl font-bold tracking-[0.14em] text-white uppercase drop-shadow-[0_6px_30px_rgba(0,0,0,0.9)]">
            {event.nickname}
          </h2>
          <p
            className={`mt-3 text-sm sm:text-base font-semibold tracking-[0.42em] uppercase drop-shadow-[0_2px_16px_rgba(0,0,0,0.85)] ${
              isSaboteurElim ? 'text-rose-400' : 'text-amber-400'
            }`}
          >
            {event.subtitle}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center font-sans overflow-hidden bg-black/65">
      {/* Brief dramatic blackout flicker flash */}
      <div className="absolute inset-0 bg-black blackout-flicker" />

      {/* Fast horizontal crimson slash / glitch sweep */}
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-24 flex items-center justify-center overflow-hidden">
        <div
          className="crimson-slash-sweep w-[140%] h-2.5 sm:h-3"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,30,56,0) 0%, rgba(255,30,56,0.95) 45%, #ffffff 50%, rgba(255,30,56,0.95) 55%, rgba(255,30,56,0) 100%)',
            boxShadow: '0 0 42px 12px rgba(255,30,56,0.75)',
          }}
        />
      </div>

      {/* Minimal dramatic centered typography */}
      <div className="relative z-10 text-center px-6 animate-[cinematic-fade-up_0.45s_ease-out_forwards]">
        <h2 className="text-4xl sm:text-6xl font-bold tracking-[0.14em] text-white uppercase drop-shadow-[0_6px_30px_rgba(0,0,0,0.95)]">
          {event.nickname}
        </h2>
        <p className="mt-3 text-sm sm:text-base font-bold tracking-[0.46em] text-red-500 uppercase drop-shadow-[0_0_24px_rgba(255,30,56,0.85)]">
          {event.subtitle}
        </p>
      </div>
    </div>
  );
}
