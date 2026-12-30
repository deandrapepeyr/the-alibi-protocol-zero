import { useEffect, useRef, useState } from 'react';
import { Eye } from 'lucide-react';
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
import { useGlobalPresence } from './hooks/useGlobalPresence';
import { useMultiplayerGame } from './hooks/useMultiplayerGame';
import { usePublicRooms } from './hooks/usePublicRooms';
import { audioEngine } from './lib/audioEngine';
import { BunkerScene } from './scene/BunkerScene';
import { MobileLobbyInput } from './scene/LobbyCharacterController';

const OWNER_ADMIN_PIN =
  (import.meta.env.VITE_ADMIN_PIN as string | undefined)?.trim() || 'pepe00';

const TUTORIAL_SEEN_KEY = 'alibi_tutorial_seen_v1';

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
  const {
    isAudioMuted,
    toggleAudioMute,
    connectionMode,
    roomCode,
    isJoining,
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
    isPublicRoom,
    setIsPublicRoom,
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
    saboteurSubjectIds,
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

  const currentLocalNickname = roomCode ? getDisplayName(localSubjectId) : 'Guest';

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
          lobbyError={lobbyError}
          lobbyPlayers={lobbyPlayers}
          localSubjectId={localSubjectId}
          isHost={isHost}
          onKickPlayer={kickPlayer}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          turnTimerPreset={turnTimerPreset}
          onSelectTurnTimerPreset={setTurnTimerPreset}
          enableJokerRole={enableJokerRole}
          onToggleJokerRole={setEnableJokerRole}
          isPublicRoom={isPublicRoom}
          onTogglePublicRoom={setIsPublicRoom}
          publicRooms={publicRooms}
          onCreateRoom={createRoom}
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

      {/* Discrete Owner-Only Live Monitor Pill (ONLY visible after PIN unlock) */}
      {isAdminAuthorized && !adminMonitorOpen && (
        <button
          type="button"
          onClick={() => setAdminMonitorOpen(true)}
          title="Open Owner Live Monitor"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/75 border border-emerald-400/40 text-[10px] font-semibold text-emerald-200 backdrop-blur-xl shadow-lg hover:bg-emerald-900/80 transition-colors cursor-pointer"
        >
          <Eye className="w-3 h-3 text-emerald-400" />
          <span className="tabular-nums">{onlinePlayers.length} ONLINE</span>
        </button>
      )}

      {/* Private PIN-Locked Owner Live Monitor & Dev Sandbox Modal */}
      <AdminMonitorModal
        open={adminMonitorOpen}
        isAuthorized={isAdminAuthorized}
        onlinePlayers={onlinePlayers}
        localClientId={localClientId}
        onAuthorize={handleAuthorizeAdmin}
        onClose={() => setAdminMonitorOpen(false)}
        roomCode={roomCode}
        sceneMode={sceneMode}
        totalPlayersInRoom={lobbyPlayers.length}
        devBotCount={devBotCount}
        devForcedRole={devForcedRole}
        isSpectator={isSpectator}
        onSetDevForcedRole={setDevForcedRole}
        onCreateTestRoom={() => {
          setIsPublicRoom(false);
          createRoom(currentLocalNickname === 'Guest' ? 'Dev' : currentLocalNickname);
        }}
        onAddBots={devAddBots}
        onClearBots={devClearBots}
        onStartProtocol={startProtocol}
        onTriggerScenario={devTriggerScenario}
      />
      {/* Touch-Only Mobile Controls for Lobby Free-Roam & Eliminated Ghost Free-Roam */}
      <MobileLobbyControls
        visible={isInLobbyFreeRoam || isGhostFreeRoam}
        mobileInputRef={mobileInputRef}
      />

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
    </main>
  );
}

export default App;
