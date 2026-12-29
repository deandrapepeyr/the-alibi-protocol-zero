import { useRef, useState } from 'react';
import { CinematicEventOverlay } from './components/ui/CinematicEventOverlay';
import { CinematicSubtitle } from './components/ui/CinematicSubtitle';
import { DemoControls } from './components/ui/DemoControls';
import { DossierPanel } from './components/ui/DossierPanel';
import { HowToPlayModal } from './components/ui/HowToPlayModal';
import { HudOverlay } from './components/ui/HudOverlay';
import { LobbyOverlay } from './components/ui/LobbyOverlay';
import { MidnightKillOverlay } from './components/ui/MidnightKillOverlay';
import { MobileLobbyControls } from './components/ui/MobileLobbyControls';
import { RoleRevealOverlay } from './components/ui/RoleRevealOverlay';
import { SkillDock } from './components/ui/SkillDock';
import { TerminalChat } from './components/ui/TerminalChat';
import { VotingPanel } from './components/ui/VotingPanel';
import { useMultiplayerGame } from './hooks/useMultiplayerGame';
import { BunkerScene } from './scene/BunkerScene';
import { MobileLobbyInput } from './scene/LobbyCharacterController';

export function App() {
  const [tutorialOpen, setTutorialOpen] = useState(false);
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
    isHost,
    selectedCategory,
    setSelectedCategory,
    enableJokerRole,
    setEnableJokerRole,
    createRoom,
    joinRoom,
    leaveRoom,
    startProtocol,
    startNextRound,
    newProtocolPlayAgain,
    isInLobbyFreeRoam,
    localLobbyTransformRef,
    remoteLobbyTransformsRef,
    updateLocalLobbyTransform,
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
  } = useMultiplayerGame();

  return (
    <main className="relative w-full h-[100dvh] overflow-hidden bg-[#050608]">
      {/* 3D WebGL Secret Midnight Penthouse (dynamically scales 5..12 chairs + Free-Roam Lobby) */}
      <BunkerScene
        sceneMode={sceneMode}
        isInLobbyFreeRoam={isInLobbyFreeRoam}
        lobbyPlayers={lobbyPlayers}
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
        getDisplayName={getDisplayName}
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

      {/* Clean Single Frosted-Glass Secret Word & Role Card */}
      <DossierPanel
        sceneMode={sceneMode}
        localRole={localRole}
        fellowSaboteurs={fellowSaboteurs}
        secretWord={localSecretWord}
        currentPrompt={currentPrompt}
        isJoker={localRole === 'JOKER'}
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
      {sceneMode === 'lobby' && (
        <LobbyOverlay
          connectionMode={connectionMode}
          roomCode={roomCode}
          isJoining={isJoining}
          lobbyError={lobbyError}
          lobbyPlayers={lobbyPlayers}
          localSubjectId={localSubjectId}
          isHost={isHost}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          enableJokerRole={enableJokerRole}
          onToggleJokerRole={setEnableJokerRole}
          onCreateRoom={createRoom}
          onJoinRoom={joinRoom}
          onLeaveRoom={leaveRoom}
          onStartProtocol={startProtocol}
          onOpenTutorial={() => setTutorialOpen(true)}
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
        fellowSaboteurs={fellowSaboteurs}
        getDisplayName={getDisplayName}
        onDismiss={dismissRoleReveal}
      />

      {/* How to Play & Roles Guide Modal */}
      <HowToPlayModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
      />
      {/* Touch-Only Mobile Controls for Interactive 3D Lobby Free-Roam */}
      <MobileLobbyControls
        visible={isInLobbyFreeRoam}
        mobileInputRef={mobileInputRef}
      />
    </main>
  );
}

export default App;
