import { useState } from 'react';
import {
  BookOpen,
  Eye,
  LogOut,
  MoreVertical,
  RotateCcw,
  Volume2,
  VolumeX,
  Vote,
  Zap,
} from 'lucide-react';
import { audioEngine } from '../../lib/audioEngine';
import { ConnectionMode, SceneMode, SubjectId } from '../../types/game';

interface DemoControlsProps {
  sceneMode: SceneMode;
  connectionMode: ConnectionMode;
  localSubjectId: SubjectId;
  getDisplayName: (id: SubjectId) => string;
  spotlightTarget: SubjectId;
  votingReady: boolean;
  votingCountdown: number | null;
  isAudioMuted: boolean;
  onToggleAudioMute: () => void;
  onReplayIntro: () => void;
  onMainView: () => void;
  onRevealGlitch: (target: SubjectId) => void;
  onOpenVoting: () => void;
  onOpenTutorial: () => void;
  onLeaveRoom: () => void;
}

export function DemoControls({
  sceneMode,
  connectionMode,
  localSubjectId,
  getDisplayName,
  spotlightTarget,
  votingReady,
  votingCountdown,
  isAudioMuted,
  onToggleAudioMute,
  onReplayIntro,
  onMainView,
  onRevealGlitch,
  onOpenVoting,
  onOpenTutorial,
  onLeaveRoom,
}: DemoControlsProps) {
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const glassBtn =
    'w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center bg-neutral-950/45 backdrop-blur-2xl border border-white/10 text-neutral-200 hover:bg-white/15 hover:text-white shadow-xl transition-all cursor-pointer';

  const audioButton = (
    <button
      type="button"
      onClick={() => {
        onToggleAudioMute();
        audioEngine.playUiToggle(isAudioMuted);
      }}
      title={isAudioMuted ? 'Unmute Audio' : 'Mute Audio'}
      aria-label={isAudioMuted ? 'Unmute audio' : 'Mute audio'}
      className={`${glassBtn} ${
        isAudioMuted ? 'text-neutral-500' : 'text-amber-300 border-amber-400/25'
      }`}
    >
      {isAudioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
    </button>
  );

  // During Lobby and cinematic cutscenes, show only the circular Audio button
  if (sceneMode === 'lobby' || sceneMode === 'wrong_vote' || sceneMode === 'kill_reveal') {
    return <div className="fixed top-3 right-3 sm:top-4 sm:right-4 z-50 font-sans">{audioButton}</div>;
  }

  return (
    <div className="fixed top-3 right-3 sm:top-4 sm:right-4 z-30 flex flex-col items-end gap-2 font-sans">
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Audio Mute/Unmute */}
        {audioButton}

        {/* Voting Button — ONLY shown after Round 2 completes (votingReady) */}
        {votingReady && (
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              setMoreMenuOpen(false);
              onOpenVoting();
            }}
            title="Voting"
            aria-label="Open voting"
            className="h-8 sm:h-10 px-2.5 sm:px-3.5 rounded-full flex items-center gap-1 sm:gap-1.5 bg-amber-400/20 backdrop-blur-2xl border border-amber-300/45 text-amber-100 hover:bg-amber-400/30 shadow-xl transition-all cursor-pointer text-[11px] sm:text-xs font-semibold"
          >
            <Vote className="w-4 h-4" />
            <span className="tabular-nums">
              {votingCountdown !== null && votingCountdown > 0 ? `${votingCountdown}s` : 'Vote'}
            </span>
          </button>
        )}

        {/* Overflow / Debug Menu (⋮) */}
        <button
          type="button"
          onClick={() => {
            audioEngine.playUiClick();
            setMoreMenuOpen((prev) => !prev);
          }}
          title="Menu"
          aria-label="More options"
          className={`${glassBtn} ${moreMenuOpen ? 'bg-white/15 text-white' : ''}`}
        >
          <MoreVertical className="w-4 h-4" />
        </button>

        {/* Lobby / Exit */}
        <button
          type="button"
          onClick={() => {
            audioEngine.playUiClick();
            setMoreMenuOpen(false);
            onLeaveRoom();
          }}
          title="Keluar ke Lobby"
          aria-label="Leave to lobby"
          className={`${glassBtn} hover:bg-red-500/20 hover:border-red-400/35 hover:text-red-200`}
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>

      {/* Overflow / Demo Menu Popover */}
      {moreMenuOpen && (
        <div className="w-48 rounded-2xl bg-neutral-950/75 backdrop-blur-2xl border border-white/10 shadow-2xl p-1.5 space-y-0.5">
          {sceneMode !== 'main' && (
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                setMoreMenuOpen(false);
                onMainView();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-neutral-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-amber-300" />
              <span className="truncate">
                {sceneMode === 'intro' ? 'Skip Intro' : `Kembali (${getDisplayName(localSubjectId)})`}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              setMoreMenuOpen(false);
              onOpenTutorial();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-neutral-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-300" />
            <span>Cara Main &amp; Role</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              setMoreMenuOpen(false);
              onReplayIntro();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-neutral-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-neutral-400" />
            <span>Replay Intro</span>
          </button>

          {connectionMode === 'offline' && (
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                setMoreMenuOpen(false);
                onRevealGlitch(spotlightTarget);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-red-300 hover:bg-red-500/15 hover:text-red-200 transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Reveal Glitch</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
