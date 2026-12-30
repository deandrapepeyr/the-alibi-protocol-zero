import type { CharacterColorId } from '../config/characterColors';

export type SceneMode =
  | 'lobby'
  | 'intro'
  | 'main'
  | 'emergency'
  | 'wrong_vote'
  | 'midnight_kill'
  | 'kill_reveal'
  | 'reveal';

export interface CinematicEvent {
  type: 'wrong_vote' | 'kill_reveal' | 'vote_tied';
  subjectId?: SubjectId;
  nickname: string;
  subtitle: string;
}

export type ConnectionMode = 'realtime' | 'offline';

export type GameMode = 'alibi' | 'hunt';

export type PlayerRole = 'CREW' | 'SABOTEUR' | 'JOKER';

export type SubjectId =
  | 'SUBJECT-A'
  | 'SUBJECT-B'
  | 'SUBJECT-C'
  | 'SUBJECT-D'
  | 'SUBJECT-E'
  | 'SUBJECT-F'
  | 'SUBJECT-G'
  | 'SUBJECT-H'
  | 'SUBJECT-I'
  | 'SUBJECT-J'
  | 'SUBJECT-K'
  | 'SUBJECT-L';

export interface SubjectConfig {
  id: SubjectId;
  seatIndex: number;
  angleRad: number;
  seatPosition: [number, number, number];
  indicatorPosition: [number, number, number];
  accentColor: string;
  isPlayer: boolean;
  isAnomalyTarget: boolean;
}

export interface SubjectRuntimeState {
  id: SubjectId;
  isLit: boolean;
  isTyping: boolean;
  bpm: number | null;
  status: 'STANDBY' | 'ONLINE' | 'TRANSMITTING' | 'ANOMALY';
}

export interface ChatMessage {
  id: string;
  sender: SubjectId | 'SYSTEM';
  text: string;
  timestamp: string;
  isAlert?: boolean;
}

export interface IntroTimelineState {
  elapsed: number; // seconds since intro start
  doorOpenProgress: number; // 0 -> 1
  litCount: number; // 0 -> 5
  subtitleVisible: boolean;
  completed: boolean;
}

export interface LobbyPlayer {
  clientId: string;
  nickname: string;
  subjectId: SubjectId;
  colorId?: CharacterColorId;
  isHost: boolean;
  joinedAt: number;
  isSimulated?: boolean;
}

export type VoteMap = Partial<Record<SubjectId, SubjectId>>;

export interface LobbyTransform {
  x: number;
  y: number;
  z: number;
  rotY: number;
  isMoving: boolean;
  isJumping: boolean;
  emoteAt: number;
}

export type LobbyTransformMap = Partial<Record<SubjectId, LobbyTransform>>;

export interface LobbyChatMessage {
  id: string;
  senderId: SubjectId;
  senderName: string;
  text: string;
}

export type LobbyBubbleMap = Partial<Record<SubjectId, { text: string; createdAt: number }>>;

export interface SignalJamState {
  skipSkillUsed: boolean;
  skippedSubjectId: SubjectId | null;
  jammedSubjectId: SubjectId | null;
}

export type EndingWinner = 'CREW' | 'SABOTEUR' | 'JOKER';

export interface EndingOutcome {
  winner: EndingWinner;
  accusedSubjectId: SubjectId;
  actualSaboteurIds: SubjectId[];
  actualJokerId?: SubjectId | null;
  isCorrect: boolean; // true = CREW WINS
  voteSummary: string;
  crewWord: string;
  saboteurWord: string;
}
