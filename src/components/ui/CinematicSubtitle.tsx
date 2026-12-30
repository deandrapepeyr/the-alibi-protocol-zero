import { CATEGORY_LABELS, WordPairCase } from '../../config/cases';
import { IntroTimelineState, SceneMode } from '../../types/game';

interface CinematicSubtitleProps {
  sceneMode: SceneMode;
  introTimeline: IntroTimelineState;
  activeCase: WordPairCase;
}

export function CinematicSubtitle({
  sceneMode,
  introTimeline,
  activeCase,
}: CinematicSubtitleProps) {
  const isIntro = sceneMode === 'intro';
  const showSubtitle = isIntro && introTimeline.subtitleVisible;

  return (
    <>
      <div
        className={`pointer-events-none fixed inset-x-0 top-0 z-20 bg-black transition-all duration-1000 ease-out ${
          isIntro ? 'h-12 opacity-95' : 'h-0 opacity-0'
        }`}
      />
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 bg-black transition-all duration-1000 ease-out ${
          isIntro ? 'h-16 opacity-95' : 'h-0 opacity-0'
        }`}
      />

      <div
        className={`pointer-events-none fixed inset-x-0 bottom-20 z-30 flex justify-center px-6 transition-all duration-700 ${
          showSubtitle ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
        }`}
      >
        <div className="max-w-2xl text-center px-6 py-3.5 bg-black/78 border-y border-amber-500/45 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.85)]">
          <p className="font-mono text-[10px] tracking-[0.26em] text-amber-400/90 uppercase mb-1">
            THE ALIBI: PROTOCOL ZERO // KATEGORI: {CATEGORY_LABELS[activeCase.category] ?? activeCase.category}
          </p>
          <p className="text-sm sm:text-base font-light tracking-wide text-neutral-100 leading-relaxed">
            &ldquo;{activeCase.introText}&rdquo;
          </p>
        </div>
      </div>
    </>
  );
}
