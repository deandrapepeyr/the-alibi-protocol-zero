import { useCallback, useEffect, useRef, useState } from 'react';
import { Coins, Crown, Terminal } from 'lucide-react';
import { AdminMonitorModal } from './components/ui/AdminMonitorModal';
import { CinematicEventOverlay } from './components/ui/CinematicEventOverlay';
import { CinematicSubtitle } from './components/ui/CinematicSubtitle';
import { DemoControls } from './components/ui/DemoControls';
import { DossierPanel } from './components/ui/DossierPanel';
import {
  HowToPlayModal,
  TutorialPreviewState,
} from './components/ui/HowToPlayModal';
import { HudOverlay } from './components/ui/HudOverlay';
import { LobbyOverlay } from './components/ui/LobbyOverlay';
import { LobbyWaitingDock } from './components/ui/LobbyWaitingDock';
import { MidnightKillOverlay } from './components/ui/MidnightKillOverlay';
import { MobileLobbyControls } from './components/ui/MobileLobbyControls';
import { RoleRevealOverlay } from './components/ui/RoleRevealOverlay';
import { SkillDock } from './components/ui/SkillDock';
import { TerminalChat } from './components/ui/TerminalChat';
import { VotingPanel } from './components/ui/VotingPanel';
import { isSceneCase } from './config/cases';
import { HuntModeView } from './modes/hunt/HuntModeView';
import { COIN_RESPAWN_MS, ParkourCoin } from './config/lobbyParkour';
import { useGlobalPresence } from './hooks/useGlobalPresence';
import { useMultiplayerGame } from './hooks/useMultiplayerGame';
import { usePublicRooms } from './hooks/usePublicRooms';
import { audioEngine } from './lib/audioEngine';
import { BunkerScene } from './scene/BunkerScene';
import { MobileLobbyInput } from './scene/LobbyCharacterController';

const OWNER_ADMIN_PIN =
  (import.meta.env.VITE_ADMIN_PIN as string | undefined)?.trim() || 'pepe00';

const TUTORIAL_SEEN_KEY = 'alibi_tutorial_seen_v1';
const PARKOUR_COINS_KEY = 'alibi_parkour_coins_v1';
const PARKOUR_SUMMITS_KEY = 'alibi_parkour_summits_v1';

export function App() {
  const [tutorialOpen, setTutorialOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(TUTORIAL_SEEN_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [tutorialPreview, setTutorialPreview] = useState<TutorialPreviewState | null>(null);

  const handleCloseTutorial = () => {
    setTutorialOpen(false);
    setTutorialPreview(null);
    try {
      localStorage.setItem(TUTORIAL_SEEN_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };
  const [adminMonitorOpen, setAdminMonitorOpen] = useState(false);
  const [isAdminAuthorized, setIsAdminAuthorized] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('alibi_owner_monitor') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('monitor') === '1') {
      setAdminMonitorOpen(true);
    }

    // Prevent iOS Safari / Mobile PWA from getting stuck scrolled up with a black bottom gap after closing the keyboard
    const resetMobileViewport = () => {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    const handleFocusOut = () => {
      window.setTimeout(() => {
        resetMobileViewport();
        window.dispatchEvent(new Event('resize'));
      }, 120);
    };

    const handleFirstInteraction = () => {
      audioEngine.unlock();
    };

    window.addEventListener('pointerdown', handleFirstInteraction, { passive: true });
    window.addEventListener('keydown', handleFirstInteraction, { passive: true });
    window.addEventListener('focusout', handleFocusOut);
    window.visualViewport?.addEventListener('resize', resetMobileViewport);
    window.visualViewport?.addEventListener('scroll', resetMobileViewport);

    return () => {
      window.removeEventListener('pointerdown', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
      window.removeEventListener('focusout', handleFocusOut);
      window.visualViewport?.removeEventListener('resize', resetMobileViewport);
      window.visualViewport?.removeEventListener('scroll', resetMobileViewport);
    };
  }, []);

  const handleAuthorizeAdmin = (pin: string): boolean => {
    if (pin === OWNER_ADMIN_PIN) {
      setIsAdminAuthorized(true);
      try {
        sessionStorage.setItem('alibi_owner_monitor', '1');
      } catch {
        // ignore storage restrictions
      }
      return true;
    }
    return false;
  };

  const mobileInputRef = useRef<MobileLobbyInput>({
    joyX: 0,
    joyY: 0,
    jumpRequested: false,
    emoteRequested: false,
  });

  // Rooftop Sky Parkour Mini-Game state (persisted locally + live coin respawn)
  const [parkourCoins, setParkourCoins] = useState<number>(() => {
    try {
      return Math.max(0, parseInt(localStorage.getItem(PARKOUR_COINS_KEY) ?? '0', 10) || 0);
    } catch {
      return 0;
    }
  });
  const [parkourSummits, setParkourSummits] = useState<number>(() => {
    try {
      return Math.max(0, parseInt(localStorage.getItem(PARKOUR_SUMMITS_KEY) ?? '0', 10) || 0);
    } catch {
      return 0;
    }
  });
  const [parkourCollectedUntil, setParkourCollectedUntil] = useState<Record<string, number>>({});
  const parkourCollectedUntilRef = useRef<Record<string, number>>({});
  const [parkourToast, setParkourToast] = useState<string | null>(null);
  const parkourToastTimerRef = useRef<number | null>(null);
  const {
    isAudioMuted,
    toggleAudioMute,
    connectionMode,
    roomCode,
    isJoining,
    isAutoReconnecting,
    lobbyError,
    lobbyPlayers,
    localSubjectId,
    localColorId,
    selectColor,
    getSubjectColorId,
    isHost,
    selectedCategory,
    setSelectedCategory,
    turnTimerPreset,
    setTurnTimerPreset,
    enableJokerRole,
    setEnableJokerRole,
    enableRoleRevealAnim,
    setEnableRoleRevealAnim,
    isPublicRoom,
    setIsPublicRoom,
    matchInProgressInRoom,
    createRoom,
    joinRoom,
    leaveRoom,
    kickPlayer,
    startProtocol,
    startNextRound,
    newProtocolPlayAgain,
    isInLobbyFreeRoam,
    isGhostFreeRoam,
    localLobbyTransformRef,
    remoteLobbyTransformsRef,
    updateLocalLobbyTransform,
    lobbyChatMessages,
    lobbyBubbles,
    sendLobbyChat,
    sendLobbyEmote,
    activeCase,
    localRole,
    gameMode,
    setGameMode,
    saboteurSubjectIds,
    jokerSubjectId,
    fellowSaboteurs,
    localSecretWord,
    currentPrompt,
    activeSeats,
    aliveSeats,
    eliminatedSubjectIds,
    isSpectator,
    cycle,
    killTimer,
    cinematicEvent,
    roleRevealVisible,
    dismissRoleReveal,
    wordRevealPulseId,
    executeSaboteurKill,
    sabotageUsed,
    sabotageGlitchActive,
    triggerSabotageLog,
    skipSkillUsed,
    jammedSubjectId,
    eligibleSkipTargets,
    triggerSignalJam,
    activeTurnSubjectId,
    turnTimer,
    turnRound,
    votingReady,
    sceneMode,
    spotlightTarget,
    endingOutcome,
    introTimeline,
    subjects,
    messages,
    typingSubjects,
    triggerReplayIntro,
    triggerMainView,
    triggerEmergencySpotlight,
    triggerRevealGlitch,
    sendPlayerMessage,
    setPlayerTyping,
    votingOpen,
    votingCountdown,
    votingTimeLeft,
    resolveCountdown,
    votes,
    votesRevealed,
    toggleVotingPanel,
    castVote,
    getDisplayName,
    devForcedRole,
    setDevForcedRole,
    devBotCount,
    devAddBots,
    devClearBots,
    devTriggerScenario,
  } = useMultiplayerGame();

  const [reconnectCurtain, setReconnectCurtain] = useState<'solid' | 'fading' | 'hidden'>(() =>
    isAutoReconnecting ? 'solid' : 'hidden'
  );

  // Smoothly dissolve the reconnect curtain ONLY after room + presence players + 3D frame are settled
  useEffect(() => {
    if (reconnectCurtain !== 'solid') return;
    const isReady = !isAutoReconnecting && (!roomCode || lobbyPlayers.length > 0);
    if (!isReady) return;
    const settleTimer = window.setTimeout(() => {
      setReconnectCurtain('fading');
    }, 320);
    return () => window.clearTimeout(settleTimer);
  }, [isAutoReconnecting, lobbyPlayers.length, reconnectCurtain, roomCode]);

  useEffect(() => {
    if (reconnectCurtain === 'solid') {
      // Safety fallback so curtain never blocks on slow networks
      const maxTimer = window.setTimeout(() => setReconnectCurtain('fading'), 2800);
      return () => window.clearTimeout(maxTimer);
    }
    if (reconnectCurtain === 'fading') {
      const doneTimer = window.setTimeout(() => setReconnectCurtain('hidden'), 520);
      return () => window.clearTimeout(doneTimer);
    }
  }, [reconnectCurtain]);

  const currentLocalNickname = roomCode ? getDisplayName(localSubjectId) : 'Guest';

  // Periodically refresh respawned parkour coins so coins pop back in smoothly after 10s
  useEffect(() => {
    if (!isInLobbyFreeRoam) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setParkourCollectedUntil((prev) => {
        let changed = false;
        const next: Record<string, number> = {};
        for (const [k, exp] of Object.entries(prev)) {
          if (exp > now) {
            next[k] = exp;
          } else {
            changed = true;
          }
        }
        if (changed) {
          parkourCollectedUntilRef.current = next;
          return next;
        }
        return prev;
      });
    }, 600);
    return () => window.clearInterval(id);
  }, [isInLobbyFreeRoam]);

  const handleCollectParkourCoin = useCallback(
    (coin: ParkourCoin) => {
      const expiry = Date.now() + COIN_RESPAWN_MS;
      parkourCollectedUntilRef.current = {
        ...parkourCollectedUntilRef.current,
        [coin.id]: expiry,
      };
      setParkourCollectedUntil({ ...parkourCollectedUntilRef.current });

      setParkourCoins((prev) => {
        const next = prev + coin.value;
        try {
          localStorage.setItem(PARKOUR_COINS_KEY, String(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });

      if (coin.isSummitCrown) {
        setParkourSummits((prev) => {
          const next = prev + 1;
          try {
            localStorage.setItem(PARKOUR_SUMMITS_KEY, String(next));
          } catch {
            // ignore storage errors
          }
          return next;
        });
        sendLobbyEmote(`👑 Parkour Clear! +${coin.value} Koin`);
        setParkourToast(`👑 SKY SUMMIT CLEAR! +${coin.value} KOIN`);
      } else {
        setParkourToast(`+${coin.value} KOIN`);
      }

      if (parkourToastTimerRef.current) {
        window.clearTimeout(parkourToastTimerRef.current);
      }
      parkourToastTimerRef.current = window.setTimeout(() => {
        setParkourToast(null);
      }, coin.isSummitCrown ? 3200 : 1400);
    },
    [sendLobbyEmote]
  );

  const publicRooms = usePublicRooms({
    roomCode,
    sceneMode,
    isHost,
    isPublicRoom,
    hostName: currentLocalNickname,
    playerCount: lobbyPlayers.length,
    selectedCategory,
  });

  // Smooth 1.5s crossfade between Outdoor Rooftop Lobby ambience & Penthouse Discussion ambience
  useEffect(() => {
    audioEngine.setAmbientMode(
      tutorialPreview !== null || sceneMode !== 'lobby' ? 'penthouse' : 'rooftop'
    );
  }, [sceneMode, tutorialPreview]);
  const { onlinePlayers, localClientId } = useGlobalPresence({
    nickname: currentLocalNickname,
    roomCode,
    sceneMode,
    isAdminAuthorized,
  });

  // When Host starts in HUNT (Free-Roam 6-Room) mode, render the completely isolated HuntModeView
  if (gameMode === 'hunt' && sceneMode !== 'lobby') {
    return (
      <HuntModeView
        roomCode={roomCode}
        players={lobbyPlayers}
        saboteurIds={saboteurSubjectIds}
        localSubjectId={localSubjectId}
        localRole={localRole}
        fellowSaboteurs={fellowSaboteurs}
        getDisplayName={getDisplayName}
        isHost={isHost}
        localTransformRef={localLobbyTransformRef}
        remoteTransformsRef={remoteLobbyTransformsRef}
        mobileInputRef={mobileInputRef}
        onUpdateLocalTransform={updateLocalLobbyTransform}
        onReturnToLobby={isHost ? newProtocolPlayAgain : leaveRoom}
      />
    );
  }

  return (
    <main className="fixed inset-0 w-full h-full overflow-hidden bg-[#050608]">
      {/* 3D WebGL Secret Midnight Penthouse (dynamically scales 5..12 chairs + Free-Roam Lobby) */}
      <BunkerScene
        sceneMode={sceneMode}
        isInLobbyFreeRoam={isInLobbyFreeRoam}
        isGhostFreeRoam={isGhostFreeRoam}
        lobbyPlayers={lobbyPlayers}
        lobbyBubbles={lobbyBubbles}
        localLobbyTransformRef={localLobbyTransformRef}
        remoteLobbyTransformsRef={remoteLobbyTransformsRef}
        mobileInputRef={mobileInputRef}
        onUpdateLocalLobbyTransform={updateLocalLobbyTransform}
        parkourCollectedUntil={parkourCollectedUntil}
        parkourCollectedUntilRef={parkourCollectedUntilRef}
        onCollectParkourCoin={handleCollectParkourCoin}
        introTimeline={introTimeline}
        subjects={subjects}
        activeSeats={activeSeats}
        localSubjectId={localSubjectId}
        spotlightTarget={spotlightTarget}
        activeTurnSubjectId={activeTurnSubjectId}
        eliminatedSubjectIds={eliminatedSubjectIds}
        jammedSubjectId={jammedSubjectId}
        sabotageGlitchActive={sabotageGlitchActive}
        endingOutcome={endingOutcome}
        tutorialPreview={tutorialPreview}
        getDisplayName={getDisplayName}
        getSubjectColorId={getSubjectColorId}
      />

      {/* Minimal Frosted Glass Top-Left HUD & Ending Reveal Overlay */}
      <HudOverlay
        sceneMode={sceneMode}
        isHost={isHost}
        lobbyPlayerCount={lobbyPlayers.length}
        spotlightTarget={spotlightTarget}
        cycle={cycle}
        turnRound={turnRound}
        isSpectator={isSpectator}
        sabotageGlitchActive={sabotageGlitchActive}
        endingOutcome={endingOutcome}
        getDisplayName={getDisplayName}
        onNextRound={startNextRound}
        onNewProtocol={isHost ? newProtocolPlayAgain : leaveRoom}
      />

      {/* Clean Single Frosted-Glass Secret Scene/Word & Role Card (Hold-to-Peek) */}
      <DossierPanel
        sceneMode={sceneMode}
        localRole={localRole}
        cycle={cycle}
        wordRevealPulseId={wordRevealPulseId}
        fellowSaboteurs={fellowSaboteurs}
        secretWord={localSecretWord}
        currentPrompt={currentPrompt}
        isJoker={localRole === 'JOKER'}
        isSceneMode={isSceneCase(activeCase)}
        getDisplayName={getDisplayName}
      />

      {/* Floating Circular Skill Action Buttons (Bottom-Right) */}
      <SkillDock
        sceneMode={sceneMode}
        localSubjectId={localSubjectId}
        localRole={localRole}
        turnRound={turnRound}
        isSpectator={isSpectator}
        sabotageUsed={sabotageUsed}
        skipSkillUsed={skipSkillUsed}
        eligibleSkipTargets={eligibleSkipTargets}
        getDisplayName={getDisplayName}
        onTriggerGlitchScreen={triggerSabotageLog}
        onTriggerSignalJam={triggerSignalJam}
      />

      {/* Dark Terminal Lobby Overlay + Host Category Picker + Joker Toggle */}
      {sceneMode === 'lobby' && !tutorialPreview && (
        <LobbyOverlay
          connectionMode={connectionMode}
          roomCode={roomCode}
          isJoining={isJoining}
          isAutoReconnecting={isAutoReconnecting}
          lobbyError={lobbyError}
          lobbyPlayers={lobbyPlayers}
          localSubjectId={localSubjectId}
          isHost={isHost}
          canCreateRoom={isAdminAuthorized}
          onKickPlayer={kickPlayer}
          gameMode={gameMode}
          onSelectGameMode={setGameMode}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          turnTimerPreset={turnTimerPreset}
          onSelectTurnTimerPreset={setTurnTimerPreset}
          enableJokerRole={enableJokerRole}
          onToggleJokerRole={setEnableJokerRole}
          enableRoleRevealAnim={enableRoleRevealAnim}
          onToggleRoleRevealAnim={setEnableRoleRevealAnim}
          isPublicRoom={isPublicRoom}
          onTogglePublicRoom={setIsPublicRoom}
          matchInProgressInRoom={matchInProgressInRoom}
          publicRooms={publicRooms}
          onCreateRoom={(nick) => {
            if (!isAdminAuthorized) return;
            createRoom(nick);
          }}
          onJoinRoom={joinRoom}
          onLeaveRoom={leaveRoom}
          onStartProtocol={startProtocol}
          onOpenTutorial={() => setTutorialOpen(true)}
          onSecretAdminTrigger={() => setAdminMonitorOpen(true)}
        />
      )}

      {/* Scene 1 Cinematic Subtitle & Letterbox */}
      <CinematicSubtitle
        sceneMode={sceneMode}
        introTimeline={introTimeline}
        activeCase={activeCase}
      />

      {/* Top-Right Minimal Frosted Glass Icon Controls */}
      <DemoControls
        sceneMode={sceneMode}
        connectionMode={connectionMode}
        activeSeats={activeSeats}
        aliveSeats={aliveSeats}
        localSubjectId={localSubjectId}
        spotlightTarget={spotlightTarget}
        votingReady={votingReady}
        votingCountdown={votingCountdown}
        isAudioMuted={isAudioMuted}
        getDisplayName={getDisplayName}
        onToggleAudioMute={toggleAudioMute}
        onReplayIntro={triggerReplayIntro}
        onMainView={triggerMainView}
        onEmergencySpotlight={triggerEmergencySpotlight}
        onRevealGlitch={triggerRevealGlitch}
        onOpenVoting={() => toggleVotingPanel(true)}
        onOpenTutorial={() => setTutorialOpen(true)}
        onLeaveRoom={leaveRoom}
      />

      {/* Frosted Glass Turn-Based Chatbox (Spectator-aware) */}
      <TerminalChat
        sceneMode={sceneMode}
        localSubjectId={localSubjectId}
        isHost={isHost}
        activeTurnSubjectId={activeTurnSubjectId}
        turnTimer={turnTimer}
        isSpectator={isSpectator}
        jammedSubjectId={jammedSubjectId}
        votingReady={votingReady}
        votingCountdown={votingCountdown}
        messages={messages}
        typingSubjects={typingSubjects}
        getDisplayName={getDisplayName}
        onSendMessage={sendPlayerMessage}
        onPlayerTyping={setPlayerTyping}
        onOpenVoting={() => toggleVotingPanel(true)}
      />

      {/* Final Phase Frosted-Glass Automatic Voting Panel (Spectator-aware) */}
      <VotingPanel
        open={
          votingOpen &&
          sceneMode !== 'lobby' &&
          sceneMode !== 'midnight_kill' &&
          sceneMode !== 'wrong_vote' &&
          sceneMode !== 'kill_reveal'
        }
        localSubjectId={localSubjectId}
        isSpectator={isSpectator}
        aliveSeats={aliveSeats}
        eliminatedSubjectIds={eliminatedSubjectIds}
        votes={votes}
        votesRevealed={votesRevealed}
        votingTimeLeft={votingTimeLeft}
        resolveCountdown={resolveCountdown}
        getDisplayName={getDisplayName}
        onCastVote={castVote}
        onClose={() => toggleVotingPanel(false)}
      />

      {/* MIDNIGHT_KILL Blackout Target Picker / Crew Power Failure */}
      <MidnightKillOverlay
        sceneMode={sceneMode}
        localRole={localRole}
        saboteurSubjectIds={saboteurSubjectIds}
        isSpectator={isSpectator}
        aliveSeats={aliveSeats}
        killTimer={killTimer}
        getDisplayName={getDisplayName}
        onSelectKillTarget={executeSaboteurKill}
      />

      {/* Full-Screen Cinematic Cutscene Overlays (WRONG_VOTE & KILL_REVEAL) */}
      <CinematicEventOverlay event={cinematicEvent} />

      {/* Dramatic Match-Start Role Reveal Overlay (CREW / SABOTEUR / JOKER) */}
      <RoleRevealOverlay
        visible={roleRevealVisible && sceneMode === 'main'}
        localRole={localRole}
        secretWord={localSecretWord}
        isSceneMode={isSceneCase(activeCase)}
        fellowSaboteurs={fellowSaboteurs}
        getDisplayName={getDisplayName}
        onDismiss={dismissRoleReveal}
      />

      {/* Interactive 3-Role Live 3D Third-Person Tutorial Modal (Auto-shows once on first entry, skippable) */}
      <HowToPlayModal
        open={tutorialOpen}
        onClose={handleCloseTutorial}
        onPreviewChange={setTutorialPreview}
      />

      {/* High-Contrast Solid Owner Dev Console Pill (ONLY visible after PIN unlock) */}
      {isAdminAuthorized && !adminMonitorOpen && (
        <button
          type="button"
          onClick={() => setAdminMonitorOpen(true)}
          title="Open Owner Dev Console & Live Monitor"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0d121c] border border-emerald-500/80 text-[11px] font-bold text-emerald-200 shadow-[0_6px_24px_rgba(0,0,0,0.9)] hover:bg-[#151e2e] hover:border-emerald-400 hover:text-white transition-all cursor-pointer"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <Terminal className="w-3.5 h-3.5 text-emerald-400" />
          <span className="tracking-wide">DEV</span>
          <span className="h-3 w-px bg-slate-600" />
          <span className="tabular-nums text-white">{onlinePlayers.length} ONLINE</span>
          {roomCode && (
            <>
              <span className="h-3 w-px bg-slate-600" />
              <span className="font-mono text-amber-300">#{roomCode}</span>
            </>
          )}
        </button>
      )}

      {/* Private PIN-Locked Owner Live Monitor & Dev Sandbox Console */}
      <AdminMonitorModal
        open={adminMonitorOpen}
        isAuthorized={isAdminAuthorized}
        connectionMode={connectionMode}
        onlinePlayers={onlinePlayers}
        localClientId={localClientId}
        onAuthorize={handleAuthorizeAdmin}
        onClose={() => setAdminMonitorOpen(false)}
        roomCode={roomCode}
        sceneMode={sceneMode}
        lobbyPlayers={lobbyPlayers}
        localSubjectId={localSubjectId}
        activeCase={activeCase}
        saboteurSubjectIds={saboteurSubjectIds}
        jokerSubjectId={jokerSubjectId}
        eliminatedSubjectIds={eliminatedSubjectIds}
        activeTurnSubjectId={activeTurnSubjectId}
        turnTimer={turnTimer}
        turnRound={turnRound}
        cycle={cycle}
        roleRevealVisible={roleRevealVisible}
        totalPlayersInRoom={lobbyPlayers.length}
        devBotCount={devBotCount}
        devForcedRole={devForcedRole}
        isSpectator={isSpectator}
        onSetDevForcedRole={setDevForcedRole}
        onCreateTestRoom={() => {
          setIsPublicRoom(false);
          createRoom(currentLocalNickname === 'Guest' ? 'Dev' : currentLocalNickname);
        }}
        onJoinRoomByCode={(code) => {
          joinRoom(code, currentLocalNickname === 'Guest' ? 'Dev' : currentLocalNickname);
        }}
        onAddBots={devAddBots}
        onClearBots={devClearBots}
        onKickPlayer={kickPlayer}
        onStartProtocol={startProtocol}
        onTriggerScenario={devTriggerScenario}
      />
      {/* Touch-Only Mobile Controls for Lobby Free-Roam & Eliminated Ghost Free-Roam */}
      <MobileLobbyControls
        visible={isInLobbyFreeRoam || isGhostFreeRoam}
        mobileInputRef={mobileInputRef}
      />

      {/* Rooftop Sky Parkour Coin & Summit Counter HUD (Lobby Free-Roam only) */}
      {isInLobbyFreeRoam && !tutorialPreview && (
        <>
          <div className="pointer-events-none fixed top-14 left-3 sm:top-16 sm:left-4 z-30 flex items-center gap-2 font-sans">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0c1018]/90 border border-amber-400/50 shadow-lg text-xs font-bold">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-amber-200 tabular-nums">{parkourCoins}</span>
              <span className="text-[10px] text-slate-400 font-semibold">KOIN</span>
              {parkourSummits > 0 && (
                <>
                  <span className="h-3 w-px bg-slate-700" />
                  <Crown className="w-3.5 h-3.5 text-yellow-300" />
                  <span className="text-yellow-200 tabular-nums">{parkourSummits}</span>
                </>
              )}
            </div>
          </div>

          {parkourToast && (
            <div className="pointer-events-none fixed top-24 inset-x-0 z-40 flex justify-center font-sans">
              <div className="px-4 py-1.5 rounded-full bg-amber-500 text-slate-950 font-extrabold text-xs tracking-wide shadow-[0_8px_30px_rgba(245,158,11,0.55)] border border-yellow-200 animate-bounce">
                {parkourToast}
              </div>
            </div>
          )}
        </>
      )}

      {/* Waiting Room Color Picker, Quick Emote & Collapsible Lobby Chat Dock */}
      <LobbyWaitingDock
        visible={isInLobbyFreeRoam}
        localSubjectId={localSubjectId}
        localColorId={localColorId}
        lobbyPlayers={lobbyPlayers}
        getSubjectColorId={getSubjectColorId}
        onSelectColor={selectColor}
        messages={lobbyChatMessages}
        onSendChat={sendLobbyChat}
        onSendEmote={sendLobbyEmote}
      />
      {/* Smooth Full-Screen Reconnect Curtain (zero Create-Room flash & butter-smooth fade-in on refresh) */}
      {reconnectCurtain !== 'hidden' && (
        <div
          className={`fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#050608] font-sans transition-all duration-500 ease-out ${
            reconnectCurtain === 'fading'
              ? 'opacity-0 scale-[1.02] pointer-events-none'
              : 'opacity-100 scale-100'
          }`}
        >
          <div className="flex flex-col items-center gap-3.5 text-center px-6">
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-[0.14em] text-white">
                THE ALIBI
              </h1>
              <p className="text-[10px] font-medium tracking-[0.28em] text-amber-300/80 uppercase">
                PROTOCOL ZERO
              </p>
            </div>
            <div className="w-40 h-1 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-amber-400 to-rose-500 animate-pulse" />
            </div>
            <span className="text-[11px] font-medium text-neutral-400 tracking-wide">
              {roomCode
                ? `Memuat Room #${roomCode}...`
                : 'Menghubungkan kembali ke Room...'}
            </span>
          </div>
        </div>
      )}
    </main>
  );
}

export default App;
