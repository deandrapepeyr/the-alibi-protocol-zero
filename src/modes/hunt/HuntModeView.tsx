import { MutableRefObject, useCallback, useState } from 'react';
import { MobileLobbyControls } from '../../components/ui/MobileLobbyControls';
import { MobileLobbyInput } from '../../scene/LobbyCharacterController';
import {
  LobbyPlayer,
  LobbyTransform,
  LobbyTransformMap,
  PlayerRole,
  SubjectId,
} from '../../types/game';
import { HuntHudOverlay } from './HuntHudOverlay';
import { HuntScene } from './HuntScene';
import { HuntRoomId, HuntTaskStation } from './types';

interface HuntModeViewProps {
  players: LobbyPlayer[];
  localSubjectId: SubjectId;
  localRole: PlayerRole;
  fellowSaboteurs: SubjectId[];
  getDisplayName: (id: SubjectId) => string;
  isHost: boolean;
  localTransformRef: MutableRefObject<LobbyTransform>;
  remoteTransformsRef: MutableRefObject<LobbyTransformMap>;
  mobileInputRef: MutableRefObject<MobileLobbyInput>;
  onUpdateLocalTransform: (transform: LobbyTransform, forceBroadcast?: boolean) => void;
  onReturnToLobby: () => void;
}

/**
 * Self-contained entry point for Protocol Hunt (Free-Roam 3D Mode).
 * Completely isolated from the Alibi discussion mode so both modes stay modular & bug-free.
 */
export function HuntModeView({
  players,
  localSubjectId,
  localRole,
  fellowSaboteurs,
  getDisplayName,
  isHost,
  localTransformRef,
  remoteTransformsRef,
  mobileInputRef,
  onUpdateLocalTransform,
  onReturnToLobby,
}: HuntModeViewProps) {
  const [hudState, setHudState] = useState<{
    x: number;
    z: number;
    roomId: HuntRoomId;
    roomName: string;
    nearbyTask: HuntTaskStation | null;
    nearEmergency: boolean;
  }>({
    x: 0,
    z: 2.6,
    roomId: 'meeting',
    roomName: 'Meeting Hall',
    nearbyTask: null,
    nearEmergency: false,
  });

  const handleHudTick = useCallback(
    (info: {
      x: number;
      z: number;
      roomId: HuntRoomId;
      roomName: string;
      nearbyTask: HuntTaskStation | null;
      nearEmergency: boolean;
    }) => {
      setHudState(info);
    },
    []
  );

  return (
    <main className="fixed inset-0 w-full h-full overflow-hidden bg-[#060911]">
      <HuntScene
        players={players}
        localSubjectId={localSubjectId}
        localTransformRef={localTransformRef}
        remoteTransformsRef={remoteTransformsRef}
        mobileInputRef={mobileInputRef}
        onUpdateLocalTransform={onUpdateLocalTransform}
        onHudTick={handleHudTick}
      />

      <HuntHudOverlay
        localRole={localRole}
        fellowSaboteurs={fellowSaboteurs}
        getDisplayName={getDisplayName}
        isHost={isHost}
        playerX={hudState.x}
        playerZ={hudState.z}
        currentRoomId={hudState.roomId}
        currentRoomName={hudState.roomName}
        nearbyTask={hudState.nearbyTask}
        nearEmergency={hudState.nearEmergency}
        onReturnToLobby={onReturnToLobby}
      />

      {/* Reuses the existing dynamic floating mobile joystick + Jump button */}
      <MobileLobbyControls visible mobileInputRef={mobileInputRef} />
    </main>
  );
}
