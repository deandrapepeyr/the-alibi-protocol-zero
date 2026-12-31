import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import {
  WORD_PAIR_CASES,
  WordCategory,
  WordPairCase,
  getClusterWordsForCase,
  getSceneEventsForCase,
  getSceneLocationForCase,
  getWordPairById,
  isSceneCase,
  loadPersistedUsedCaseIds,
  loadPersistedUsedEvents,
  loadPersistedUsedLocations,
  loadPersistedUsedWords,
  pickRandomWordPair,
  savePersistedUsedEvents,
  savePersistedUsedLocations,
  savePersistedUsedWords,
} from '../config/cases';
import {
  CharacterColorId,
  DEFAULT_SLOT_COLORS,
  isValidCharacterColorId,
  loadSavedCharacterColor,
  pickFirstAvailableColor,
  saveCharacterColor,
} from '../config/characterColors';
import {
  INTRO_DURATION_SECONDS,
  MIN_PLAYERS,
  SUBJECT_CONFIGS,
  SUBJECT_IDS,
  TurnTimerPreset,
  getSaboteurCount,
  getTurnDurationSeconds,
} from '../config/subjects';
import { audioEngine } from '../lib/audioEngine';
import {
  computeHumanTypingDurationMs,
  generateParasiteReply,
} from '../lib/parasiteAI';
import {
  generateRoomCode,
  getSessionClientId,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';
import {
  ChatMessage,
  CinematicEvent,
  ConnectionMode,
  EndingOutcome,
  GameMode,
  IntroTimelineState,
  LobbyBubbleMap,
  LobbyChatMessage,
  LobbyPlayer,
  LobbyTransform,
  LobbyTransformMap,
  PlayerRole,
  SceneMode,
  SubjectId,
  SubjectRuntimeState,
  VoteMap,
} from '../types/game';

interface PresencePayload {
  clientId: string;
  tabId?: string;
  nickname: string;
  joinedAt: number;
  colorId?: CharacterColorId;
}

interface TurnChangePayload {
  turnOrder?: SubjectId[];
  activeTurnSubjectId: SubjectId | null;
  turnTimer: number;
  turnRound: number;
  totalTurnsCompleted: number;
  votingReady: boolean;
}

const MAX_INTERROGATION_ROUNDS = 2;
const MIDNIGHT_KILL_SECONDS = 15;
const RECONNECT_GRACE_MS = 15_000;
const ACTIVE_ROOM_SESSION_KEY = 'alibi_active_room_session_v1';
const TAB_INSTANCE_KEY = 'alibi_tab_instance_id_v1';

/** Unique per-tab ID that persists across refreshes of the SAME tab, but differs in a 2nd tab */
function getTabInstanceId(): string {
  try {
    let id = sessionStorage.getItem(TAB_INSTANCE_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem(TAB_INSTANCE_KEY, id);
    }
    return id;
  } catch {
    return `tab-${Date.now()}`;
  }
}

interface SavedRoomSession {
  roomCode: string;
  nickname: string;
  isCreator: boolean;
}

function saveActiveRoomSession(session: SavedRoomSession): void {
  try {
    sessionStorage.setItem(ACTIVE_ROOM_SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage errors
  }
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('room', session.roomCode);
    window.history.replaceState(null, '', url.toString());
  } catch {
    // ignore history errors
  }
}

function clearActiveRoomSession(): void {
  try {
    sessionStorage.removeItem(ACTIVE_ROOM_SESSION_KEY);
  } catch {
    // ignore storage errors
  }
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('room')) {
      url.searchParams.delete('room');
      window.history.replaceState(null, '', url.toString());
    }
  } catch {
    // ignore history errors
  }
}

function loadSavedRoomSession(): SavedRoomSession | null {
  try {
    const raw = sessionStorage.getItem(ACTIVE_ROOM_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedRoomSession>;
      if (parsed.roomCode && /^\d{4}$/.test(parsed.roomCode)) {
        return {
          roomCode: parsed.roomCode,
          nickname: typeof parsed.nickname === 'string' ? parsed.nickname : '',
          isCreator: Boolean(parsed.isCreator),
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const urlRoom = params.get('room');
    if (urlRoom && /^\d{4}$/.test(urlRoom)) {
      const savedNick = localStorage.getItem('alibi_saved_nickname') ?? '';
      return {
        roomCode: urlRoom,
        nickname: savedNick,
        isCreator: false,
      };
    }
  } catch {
    // ignore URL errors
  }
  return null;
}

/** Fisher-Yates shuffle for fair randomized speaking order each cycle */
function shuffleSubjects(list: SubjectId[]): SubjectId[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Pure unbiased Fisher-Yates shuffle for speaking order — everyone (including Impostors!)
 * has an equal chance to speak first so 3-player games stay completely unpredictable.
 */
function shuffleTurnOrderFair(
  list: SubjectId[],
  _saboteurIds: SubjectId[]
): SubjectId[] {
  return shuffleSubjects(list);
}

function formatElapsedTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const secs = Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0');
  return `00:${mins}:${secs}`;
}

function createInitialSubjects(allLit: boolean): Record<SubjectId, SubjectRuntimeState> {
  const map = {} as Record<SubjectId, SubjectRuntimeState>;
  for (const cfg of SUBJECT_CONFIGS) {
    map[cfg.id] = {
      id: cfg.id,
      isLit: allLit,
      isTyping: false,
      bpm: 68 + cfg.seatIndex * 4,
      status: allLit ? 'ONLINE' : 'STANDBY',
    };
  }
  return map;
}

function createCaseOpeningMessages(wordPair: WordPairCase, turnSeconds: number): ChatMessage[] {
  const label = isSceneCase(wordPair) ? 'SCENE RAHASIA' : 'KATA RAHASIA';
  return [
    {
      id: `sys-case-${wordPair.id}`,
      sender: 'SYSTEM',
      text: `THE ALIBI: PROTOCOL ZERO // CYCLE 1 — ${label} DIBAGIKAN (${wordPair.category.toUpperCase()}).`,
      timestamp: '00:00:08',
      isAlert: true,
    },
    {
      id: `sys-rules-${wordPair.id}`,
      sender: 'SYSTEM',
      text: `INTEROGASI BERGILIRAN AKTIF (${turnSeconds} DETIK/GILIRAN). TAHAN KARTU DOSSIER UNTUK CEK ${label} & PERTANYAAN.`,
      timestamp: '00:00:10',
    },
  ];
}

export function useMultiplayerGame() {
  const clientId = useMemo(() => getSessionClientId(), []);
  const tabId = useMemo(() => getTabInstanceId(), []);
  const connectionMode: ConnectionMode = isSupabaseConfigured ? 'realtime' : 'offline';

  // Room & Lobby State
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const [isAutoReconnecting, setIsAutoReconnecting] = useState<boolean>(
    () => loadSavedRoomSession() !== null
  );
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [lobbyPlayers, setLobbyPlayers] = useState<LobbyPlayer[]>([]);
  const [lobbyChatMessages, setLobbyChatMessages] = useState<LobbyChatMessage[]>([]);
  const [lobbyBubbles, setLobbyBubbles] = useState<LobbyBubbleMap>({});
  const [nicknamesBySubject, setNicknamesBySubject] = useState<
    Partial<Record<SubjectId, string>>
  >({});
  const [localColorId, setLocalColorId] = useState<CharacterColorId>(() =>
    loadSavedCharacterColor()
  );
  const [colorsBySubject, setColorsBySubject] = useState<
    Partial<Record<SubjectId, CharacterColorId>>
  >({});
  const [localSubjectId, setLocalSubjectId] = useState<SubjectId>('SUBJECT-A');
  const [isHost, setIsHost] = useState(true);
  const [gameMode, setGameMode] = useState<GameMode>('alibi');
  const [selectedCategory, setSelectedCategory] = useState<WordCategory>('scene');
  const [turnTimerPreset, setTurnTimerPreset] = useState<TurnTimerPreset>(45);
  const [enableJokerRole, setEnableJokerRole] = useState<boolean>(false);
  const [enableRoleRevealAnim, setEnableRoleRevealAnim] = useState<boolean>(() => {
    try {
      return localStorage.getItem('alibi_enable_role_reveal_v1') === '1';
    } catch {
      return false;
    }
  });
  const [isPublicRoom, setIsPublicRoom] = useState<boolean>(true);
  const [matchInProgressInRoom, setMatchInProgressInRoom] = useState<boolean>(false);
  const [devForcedRole, setDevForcedRole] = useState<PlayerRole | null>(null);

  // Secret Word Pair, Multi-Cycle, Multi-Saboteur, Joker & Elimination State
  const [activeCase, setActiveCase] = useState<WordPairCase>(WORD_PAIR_CASES[0]);
  const [saboteurSubjectIds, setSaboteurSubjectIds] = useState<SubjectId[]>(['SUBJECT-C']);
  const [jokerSubjectId, setJokerSubjectId] = useState<SubjectId | null>(null);
  const [activeSeats, setActiveSeats] = useState<SubjectId[]>([
    'SUBJECT-A',
    'SUBJECT-B',
    'SUBJECT-C',
    'SUBJECT-D',
  ]);
  const [turnOrder, setTurnOrder] = useState<SubjectId[]>([
    'SUBJECT-A',
    'SUBJECT-B',
    'SUBJECT-C',
    'SUBJECT-D',
  ]);
  const [eliminatedSubjectIds, setEliminatedSubjectIds] = useState<SubjectId[]>([]);
  const [cycle, setCycle] = useState<number>(1);
  const [killTimer, setKillTimer] = useState<number>(MIDNIGHT_KILL_SECONDS);
  const [killAnnouncement, setKillAnnouncement] = useState<string | null>(null);
  const [cinematicEvent, setCinematicEvent] = useState<CinematicEvent | null>(null);
  const [roleRevealVisible, setRoleRevealVisible] = useState<boolean>(false);
  const [wordRevealPulseId, setWordRevealPulseId] = useState<number>(0);

  const [sabotageUsed, setSabotageUsed] = useState(false);
  const [sabotageGlitchActive, setSabotageGlitchActive] = useState(false);

  // Round-2 Saboteur Skill: 1x SIGNAL JAM (SKIP TURN)
  const [skipSkillUsed, setSkipSkillUsed] = useState(false);
  const [skippedSubjectId, setSkippedSubjectId] = useState<SubjectId | null>(null);
  const [jammedSubjectId, setJammedSubjectId] = useState<SubjectId | null>(null);

  // Turn-Based Interrogation State
  const [activeTurnSubjectId, setActiveTurnSubjectId] = useState<SubjectId | null>('SUBJECT-A');
  const [turnTimer, setTurnTimer] = useState<number>(45);
  const [turnRound, setTurnRound] = useState<number>(1);
  const [totalTurnsCompleted, setTotalTurnsCompleted] = useState<number>(0);
  const [votingReady, setVotingReady] = useState<boolean>(false);

  // Scene & Visual State
  const [sceneMode, setSceneMode] = useState<SceneMode>('lobby');
  const [spotlightTarget, setSpotlightTarget] = useState<SubjectId>('SUBJECT-C');
  const [endingOutcome, setEndingOutcome] = useState<EndingOutcome | null>(null);
  const [introRunId, setIntroRunId] = useState(1);
  const [introTimeline, setIntroTimeline] = useState<IntroTimelineState>({
    elapsed: 0,
    doorOpenProgress: 0,
    litCount: 0,
    subtitleVisible: false,
    completed: false,
  });

  const [subjects, setSubjects] = useState<Record<SubjectId, SubjectRuntimeState>>(() =>
    createInitialSubjects(false)
  );
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    createCaseOpeningMessages(WORD_PAIR_CASES[0], 45)
  );

  // Final Voting & Audio State
  const [votingOpen, setVotingOpen] = useState(false);
  const [votingSessionActive, setVotingSessionActive] = useState(false);
  const [votingCountdown, setVotingCountdown] = useState<number | null>(null);
  const [votingTimeLeft, setVotingTimeLeft] = useState<number>(30);
  const [resolveCountdown, setResolveCountdown] = useState<number | null>(null);
  const [votes, setVotes] = useState<VoteMap>({});
  const [votesRevealed, setVotesRevealed] = useState(false);
  const [isAudioMuted, setIsAudioMuted] = useState(false);

  // Refs for fresh async access
  const channelRef = useRef<RealtimeChannel | null>(null);
  const introStartRef = useRef<number>(performance.now());
  const sessionStartRef = useRef<number>(performance.now());
  const typingBroadcastTimeoutRef = useRef<number | null>(null);
  const sabotageGlitchTimeoutRef = useRef<number | null>(null);
  const killAnnouncementTimeoutRef = useRef<number | null>(null);
  const cinematicTimeoutRef = useRef<number | null>(null);
  const roleRevealTimeoutRef = useRef<number | null>(null);
  const pendingRoleRevealRef = useRef<boolean>(false);
  const revealDelayTimeoutRef = useRef<number | null>(null);
  const revealPendingRef = useRef(false);
  const hasResolvedVoteRef = useRef(false);
  const voteRevealBroadcastedRef = useRef(false);
  const autoResolveTimeoutRef = useRef<number | null>(null);
  const usedCaseIdsRef = useRef<string[]>(loadPersistedUsedCaseIds());
  const usedWordsRef = useRef<string[]>(loadPersistedUsedWords());
  const usedEventsRef = useRef<string[]>(loadPersistedUsedEvents());
  const usedLocationsRef = useRef<string[]>(loadPersistedUsedLocations());

  const recordUsedScenarioTokens = useCallback((scenario: WordPairCase) => {
    if (!usedCaseIdsRef.current.includes(scenario.id)) {
      usedCaseIdsRef.current = [...usedCaseIdsRef.current, scenario.id].slice(-500);
    }
    const words = getClusterWordsForCase(scenario);
    if (words.length > 0) {
      const nextWords = [...usedWordsRef.current];
      for (const w of words) {
        if (!nextWords.includes(w)) nextWords.push(w);
      }
      usedWordsRef.current = nextWords;
      savePersistedUsedWords(nextWords);
    }
    const events = getSceneEventsForCase(scenario);
    if (events.length > 0) {
      const nextEvents = [...usedEventsRef.current];
      for (const ev of events) {
        if (!nextEvents.includes(ev)) nextEvents.push(ev);
      }
      usedEventsRef.current = nextEvents;
      savePersistedUsedEvents(nextEvents);
    }
    const loc = getSceneLocationForCase(scenario);
    if (loc) {
      const nextLocs = [...usedLocationsRef.current];
      if (!nextLocs.includes(loc)) nextLocs.push(loc);
      usedLocationsRef.current = nextLocs;
      savePersistedUsedLocations(nextLocs);
    }
  }, []);

  const pickNextSessionCase = useCallback(
    (category: WordCategory, ensureExcludedId?: string): WordPairCase => {
      const excludeIds =
        ensureExcludedId && !usedCaseIdsRef.current.includes(ensureExcludedId)
          ? [...usedCaseIdsRef.current, ensureExcludedId]
          : usedCaseIdsRef.current;

      const picked = pickRandomWordPair(category, {
        excludeIds,
        usedWords: usedWordsRef.current,
        usedEvents: usedEventsRef.current,
        usedLocations: usedLocationsRef.current,
        onResetUsedWords: () => {
          usedWordsRef.current = [];
          savePersistedUsedWords([]);
        },
        onResetUsedEvents: () => {
          usedEventsRef.current = [];
          savePersistedUsedEvents([]);
        },
        onResetUsedLocations: () => {
          usedLocationsRef.current = [];
          savePersistedUsedLocations([]);
        },
      });
      recordUsedScenarioTokens(picked);
      return picked;
    },
    [recordUsedScenarioTokens]
  );
  const signalJamTimeoutRef = useRef<number | null>(null);
  const jamProcessedForTurnRef = useRef<string | null>(null);
  const killResolvedRef = useRef(false);
  const soloSimTimerRef = useRef<number[]>([]);

  const localLobbyTransformRef = useRef<LobbyTransform>({
    x: 0,
    y: 0,
    z: 10.8,
    rotY: Math.PI,
    isMoving: false,
    isJumping: false,
    emoteAt: 0,
  });
  const remoteLobbyTransformsRef = useRef<LobbyTransformMap>({});
  const lastMoveBroadcastMsRef = useRef<number>(0);
  const lobbyBubbleTimersRef = useRef<Partial<Record<SubjectId, number>>>({});
  const lockedSeatByClientIdRef = useRef<Record<string, SubjectId>>({});
  const devBotsRef = useRef<LobbyPlayer[]>([]);

  const isHostRef = useRef(isHost);
  const localSubjectIdRef = useRef(localSubjectId);
  const selectedCategoryRef = useRef(selectedCategory);
  const turnTimerPresetRef = useRef<TurnTimerPreset>(turnTimerPreset);
  const sceneModeRef = useRef(sceneMode);
  const messagesRef = useRef(messages);
  const votesRef = useRef(votes);
  const spotlightTargetRef = useRef(spotlightTarget);
  const lobbyPlayersRef = useRef(lobbyPlayers);
  const nicknamesBySubjectRef = useRef(nicknamesBySubject);
  const localColorIdRef = useRef<CharacterColorId>(localColorId);
  const colorsBySubjectRef = useRef(colorsBySubject);
  const presenceTrackMetaRef = useRef<{ nickname: string; joinedAt: number }>({
    nickname: 'OPERATOR-01',
    joinedAt: Date.now(),
  });
  const activeCaseRef = useRef(activeCase);
  const saboteurSubjectIdsRef = useRef(saboteurSubjectIds);
  const jokerSubjectIdRef = useRef(jokerSubjectId);
  const activeSeatsRef = useRef(activeSeats);
  const turnOrderRef = useRef(turnOrder);
  const eliminatedRef = useRef(eliminatedSubjectIds);
  const cycleRef = useRef(cycle);
  const activeTurnRef = useRef(activeTurnSubjectId);
  const totalTurnsCompletedRef = useRef(totalTurnsCompleted);
  const votingOpenRef = useRef(votingOpen);
  const votingSessionActiveRef = useRef(votingSessionActive);
  const enableRoleRevealAnimRef = useRef(enableRoleRevealAnim);
  const votingOpenedCycleRef = useRef<number>(0);
  const gameModeRef = useRef<GameMode>(gameMode);
  const turnRoundRef = useRef(turnRound);
  const turnTimerRef = useRef(turnTimer);
  const votingReadyRef = useRef(votingReady);
  const votingTimeLeftRef = useRef(votingTimeLeft);
  const votesRevealedRef = useRef(votesRevealed);
  const skipSkillUsedRef = useRef(skipSkillUsed);
  const skippedSubjectIdRef = useRef(skippedSubjectId);
  const sabotageUsedRef = useRef(sabotageUsed);
  const disconnectTimersRef = useRef<Partial<Record<SubjectId, number>>>({});

  const clearDisconnectTimers = useCallback(() => {
    for (const timerId of Object.values(disconnectTimersRef.current)) {
      if (typeof timerId === 'number') window.clearTimeout(timerId);
    }
    disconnectTimersRef.current = {};
  }, []);

  useEffect(() => {
    votingOpenRef.current = votingOpen;
  }, [votingOpen]);
  useEffect(() => {
    votingSessionActiveRef.current = votingSessionActive;
  }, [votingSessionActive]);
  useEffect(() => {
    enableRoleRevealAnimRef.current = enableRoleRevealAnim;
    try {
      localStorage.setItem('alibi_enable_role_reveal_v1', enableRoleRevealAnim ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [enableRoleRevealAnim]);
  useEffect(() => {
    gameModeRef.current = gameMode;
  }, [gameMode]);
  useEffect(() => {
    turnRoundRef.current = turnRound;
  }, [turnRound]);
  useEffect(() => {
    turnTimerRef.current = turnTimer;
  }, [turnTimer]);
  useEffect(() => {
    votingReadyRef.current = votingReady;
  }, [votingReady]);
  useEffect(() => {
    votingTimeLeftRef.current = votingTimeLeft;
  }, [votingTimeLeft]);
  useEffect(() => {
    votesRevealedRef.current = votesRevealed;
  }, [votesRevealed]);
  useEffect(() => {
    skipSkillUsedRef.current = skipSkillUsed;
  }, [skipSkillUsed]);
  useEffect(() => {
    skippedSubjectIdRef.current = skippedSubjectId;
  }, [skippedSubjectId]);
  useEffect(() => {
    sabotageUsedRef.current = sabotageUsed;
  }, [sabotageUsed]);

  useEffect(() => {
    isHostRef.current = isHost;
  }, [isHost]);
  useEffect(() => {
    localSubjectIdRef.current = localSubjectId;
  }, [localSubjectId]);
  useEffect(() => {
    selectedCategoryRef.current = selectedCategory;
  }, [selectedCategory]);
  useEffect(() => {
    turnTimerPresetRef.current = turnTimerPreset;
  }, [turnTimerPreset]);
  useEffect(() => {
    sceneModeRef.current = sceneMode;
  }, [sceneMode]);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);
  useEffect(() => {
    votesRef.current = votes;
  }, [votes]);
  useEffect(() => {
    spotlightTargetRef.current = spotlightTarget;
  }, [spotlightTarget]);
  useEffect(() => {
    lobbyPlayersRef.current = lobbyPlayers;
    if (lobbyPlayers.length > 0) {
      setNicknamesBySubject((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const p of lobbyPlayers) {
          const clean = p.nickname.trim();
          if (clean && next[p.subjectId] !== clean) {
            next[p.subjectId] = clean;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
      setColorsBySubject((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const p of lobbyPlayers) {
          if (p.colorId && next[p.subjectId] !== p.colorId) {
            next[p.subjectId] = p.colorId;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }
  }, [lobbyPlayers]);
  useEffect(() => {
    nicknamesBySubjectRef.current = nicknamesBySubject;
  }, [nicknamesBySubject]);
  useEffect(() => {
    localColorIdRef.current = localColorId;
  }, [localColorId]);
  useEffect(() => {
    colorsBySubjectRef.current = colorsBySubject;
  }, [colorsBySubject]);
  useEffect(() => {
    activeCaseRef.current = activeCase;
  }, [activeCase]);
  useEffect(() => {
    saboteurSubjectIdsRef.current = saboteurSubjectIds;
  }, [saboteurSubjectIds]);
  useEffect(() => {
    jokerSubjectIdRef.current = jokerSubjectId;
  }, [jokerSubjectId]);
  useEffect(() => {
    activeSeatsRef.current = activeSeats;
  }, [activeSeats]);
  useEffect(() => {
    turnOrderRef.current = turnOrder;
  }, [turnOrder]);
  useEffect(() => {
    eliminatedRef.current = eliminatedSubjectIds;
  }, [eliminatedSubjectIds]);
  useEffect(() => {
    cycleRef.current = cycle;
  }, [cycle]);
  useEffect(() => {
    activeTurnRef.current = activeTurnSubjectId;
  }, [activeTurnSubjectId]);
  useEffect(() => {
    totalTurnsCompletedRef.current = totalTurnsCompleted;
  }, [totalTurnsCompleted]);

  const aliveSeats = useMemo(
    () => activeSeats.filter((id) => !eliminatedSubjectIds.includes(id)),
    [activeSeats, eliminatedSubjectIds]
  );

  const isSpectator = eliminatedSubjectIds.includes(localSubjectId);

  const localRole: PlayerRole =
    saboteurSubjectIds.includes(localSubjectId)
      ? 'SABOTEUR'
      : localSubjectId === jokerSubjectId
        ? 'JOKER'
        : 'CREW';

  const fellowSaboteurs = useMemo<SubjectId[]>(
    () =>
      localRole === 'SABOTEUR'
        ? saboteurSubjectIds.filter((id) => id !== localSubjectId)
        : [],
    [localRole, localSubjectId, saboteurSubjectIds]
  );

  const localSecretWord =
    localRole === 'SABOTEUR' ? activeCase.saboteurWord : activeCase.crewWord;

  const allAliveVoted = useMemo(
    () => aliveSeats.length > 0 && aliveSeats.every((id) => Boolean(votes[id])),
    [aliveSeats, votes]
  );

  const effectiveVotesRevealed =
    votesRevealed || allAliveVoted || ((votingSessionActive || votingOpen) && votingTimeLeft <= 0);

  const currentPrompt =
    activeCase.prompts[(cycle - 1) % activeCase.prompts.length] ??
    activeCase.prompts[0] ??
    'Deskripsikan kata rahasiamu dalam 1 kalimat singkat!';

  const getNicknameForSubject = useCallback((id: SubjectId): string => {
    const live = lobbyPlayersRef.current.find((p) => p.subjectId === id)?.nickname?.trim();
    if (live) return live;
    const saved = nicknamesBySubjectRef.current[id]?.trim();
    if (saved) return saved;
    return id;
  }, []);

  /** Reactive display name helper for all in-game UI & 3D nameplates */
  const getDisplayName = useCallback(
    (id: SubjectId): string => {
      const live = lobbyPlayers.find((p) => p.subjectId === id)?.nickname?.trim();
      if (live) return live;
      const saved = nicknamesBySubject[id]?.trim();
      if (saved) return saved;
      return id;
    },
    [lobbyPlayers, nicknamesBySubject]
  );

  /** Reactive character color helper for 3D avatars, floor rings, & UI badges */
  const getSubjectColorId = useCallback(
    (id: SubjectId): CharacterColorId => {
      const live = lobbyPlayers.find((p) => p.subjectId === id)?.colorId;
      if (live && isValidCharacterColorId(live)) return live;
      const saved = colorsBySubject[id];
      if (saved && isValidCharacterColorId(saved)) return saved;
      return DEFAULT_SLOT_COLORS[id] ?? 'crimson';
    },
    [colorsBySubject, lobbyPlayers]
  );

  const dismissRoleReveal = useCallback(() => {
    if (roleRevealTimeoutRef.current) {
      window.clearTimeout(roleRevealTimeoutRef.current);
      roleRevealTimeoutRef.current = null;
    }
    pendingRoleRevealRef.current = false;
    setRoleRevealVisible(false);
  }, []);

  const triggerRoleRevealSplash = useCallback(() => {
    if (roleRevealTimeoutRef.current) {
      window.clearTimeout(roleRevealTimeoutRef.current);
      roleRevealTimeoutRef.current = null;
    }
    pendingRoleRevealRef.current = false;
    // Skip full-screen role card splash when Host disabled Role Card Animation (ideal for local/in-person play)
    if (!enableRoleRevealAnimRef.current) {
      setRoleRevealVisible(false);
      return;
    }
    setRoleRevealVisible(true);
    roleRevealTimeoutRef.current = window.setTimeout(() => {
      roleRevealTimeoutRef.current = null;
      setRoleRevealVisible(false);
    }, 7800);
  }, []);

  const clearSoloTimers = useCallback(() => {
    soloSimTimerRef.current.forEach((t) => window.clearTimeout(t));
    soloSimTimerRef.current = [];
  }, []);

  const pushLobbyBubble = useCallback((subjectId: SubjectId, text: string) => {
    const clean = text.trim().slice(0, 52);
    if (!clean) return;
    const prevTimer = lobbyBubbleTimersRef.current[subjectId];
    if (prevTimer) window.clearTimeout(prevTimer);

    const createdAt = Date.now();
    setLobbyBubbles((prev) => ({
      ...prev,
      [subjectId]: { text: clean, createdAt },
    }));

    lobbyBubbleTimersRef.current[subjectId] = window.setTimeout(() => {
      setLobbyBubbles((prev) => {
        if (prev[subjectId]?.createdAt !== createdAt) return prev;
        const next = { ...prev };
        delete next[subjectId];
        return next;
      });
    }, 3600);
  }, []);

  const toggleAudioMute = useCallback(() => {
    const nextMuted = audioEngine.toggleMute();
    setIsAudioMuted(nextMuted);
  }, []);

  useEffect(() => {
    const handleUnlock = () => audioEngine.unlock();
    window.addEventListener('pointerdown', handleUnlock, { once: true });
    window.addEventListener('keydown', handleUnlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
  }, []);

  const appendMessage = useCallback((msg: ChatMessage) => {
    setMessages((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev;
      audioEngine.playMessagePing(Boolean(msg.isAlert));
      return [...prev.slice(-34), msg];
    });
  }, []);

  const broadcastEvent = useCallback((event: string, payload: Record<string, unknown>) => {
    if (!channelRef.current) return;
    void channelRef.current.send({
      type: 'broadcast',
      event,
      payload,
    });
  }, []);

  /** Choose any of the 16 Sabotager suit colors (pre-room or live inside the Waiting Room!) */
  const selectColor = useCallback(
    (nextColorId: CharacterColorId) => {
      if (!isValidCharacterColorId(nextColorId)) return;

      // Inside a room, prevent picking a color already worn by another player
      if (lobbyPlayersRef.current.length > 0) {
        const takenByOther = lobbyPlayersRef.current.some(
          (p) => p.clientId !== clientId && p.colorId === nextColorId
        );
        if (takenByOther) return;
      }

      localColorIdRef.current = nextColorId;
      setLocalColorId(nextColorId);
      saveCharacterColor(nextColorId);

      // Immediately update local lobby player & color map for zero-latency 3D preview
      if (lobbyPlayersRef.current.length > 0) {
        const mySeat = localSubjectIdRef.current;
        const updated = lobbyPlayersRef.current.map((p) =>
          p.clientId === clientId || p.subjectId === mySeat
            ? { ...p, colorId: nextColorId }
            : p
        );
        lobbyPlayersRef.current = updated;
        setLobbyPlayers(updated);
        setColorsBySubject((prev) => ({ ...prev, [mySeat]: nextColorId }));

        broadcastEvent('lobby:color', {
          clientId,
          subjectId: mySeat,
          colorId: nextColorId,
        });

        if (channelRef.current) {
          void channelRef.current.track({
            clientId,
            tabId,
            nickname: presenceTrackMetaRef.current.nickname,
            joinedAt: presenceTrackMetaRef.current.joinedAt,
            colorId: nextColorId,
          } satisfies PresencePayload);
        }
      }
    },
    [broadcastEvent, clientId]
  );

  /**
   * Updates local player's free-roam transform at 60fps (via ref) and broadcasts
   * `lobby:move` throttled to ~90ms (or immediately on jump/emote).
   */
  const updateLocalLobbyTransform = useCallback(
    (transform: LobbyTransform, forceBroadcast = false) => {
      localLobbyTransformRef.current = transform;
      const now = performance.now();
      if (forceBroadcast || now - lastMoveBroadcastMsRef.current >= 90) {
        lastMoveBroadcastMsRef.current = now;
        broadcastEvent('lobby:move', {
          subjectId: localSubjectId,
          transform,
        });
      }
    },
    [broadcastEvent, localSubjectId]
  );

  const applyTurnState = useCallback(
    (payload: TurnChangePayload, announceVoting = false) => {
      if (payload.turnOrder && payload.turnOrder.length > 0) {
        setTurnOrder(payload.turnOrder);
      }
      setActiveTurnSubjectId(payload.activeTurnSubjectId);
      setTurnTimer(payload.turnTimer);
      setTurnRound(payload.turnRound);
      setTotalTurnsCompleted(payload.totalTurnsCompleted);
      setVotingReady(payload.votingReady);

      if (payload.votingReady) {
        if (!votingOpenRef.current && votingOpenedCycleRef.current !== cycleRef.current) {
          setVotingCountdown((prev) => (prev === null ? 4 : prev));
        }
      } else {
        setVotingCountdown(null);
      }

      if (payload.votingReady && announceVoting) {
        appendMessage({
          id: `voting-ready-c${cycleRef.current}-${Date.now()}`,
          sender: 'SYSTEM',
          text: `CYCLE ${cycleRef.current}: 2 PUTARAN SELESAI — VOTING DIBUKA OTOMATIS DALAM 4 DETIK...`,
          timestamp: formatElapsedTime((performance.now() - sessionStartRef.current) / 1000),
          isAlert: true,
        });
      }
    },
    [appendMessage]
  );

  // Advance turn strictly following the shuffled turnOrder of ALIVE seats
  const advanceTurnAndBroadcast = useCallback(
    (timedOutSubject?: SubjectId) => {
      const aliveOrdered = turnOrderRef.current.filter(
        (id) => !eliminatedRef.current.includes(id)
      );
      if (aliveOrdered.length === 0) return;

      const turnSeconds = getTurnDurationSeconds(
        activeSeatsRef.current.length,
        turnTimerPresetRef.current
      );

      if (timedOutSubject) {
        const name = getNicknameForSubject(timedOutSubject);
        const timeoutMsg: ChatMessage = {
          id: `timeout-${timedOutSubject}-${Date.now()}`,
          sender: 'SYSTEM',
          text: `[TIMEOUT] ${name} melewati batas ${turnSeconds} detik tanpa pernyataan alibi.`,
          timestamp: formatElapsedTime((performance.now() - sessionStartRef.current) / 1000),
          isAlert: true,
        };
        appendMessage(timeoutMsg);
        broadcastEvent('chat:message', timeoutMsg as unknown as Record<string, unknown>);
      }

      const nextCompleted = totalTurnsCompletedRef.current + 1;
      const totalRequiredTurns = aliveOrdered.length * MAX_INTERROGATION_ROUNDS;

      if (nextCompleted >= totalRequiredTurns) {
        const payload: TurnChangePayload = {
          turnOrder: aliveOrdered,
          activeTurnSubjectId: null,
          turnTimer: 0,
          turnRound: MAX_INTERROGATION_ROUNDS,
          totalTurnsCompleted: nextCompleted,
          votingReady: true,
        };
        applyTurnState(payload, true);
        broadcastEvent('turn:change', payload as unknown as Record<string, unknown>);
        return;
      }

      const nextSeat = aliveOrdered[nextCompleted % aliveOrdered.length];
      const nextRound = Math.floor(nextCompleted / aliveOrdered.length) + 1;

      const payload: TurnChangePayload = {
        turnOrder: aliveOrdered,
        activeTurnSubjectId: nextSeat,
        turnTimer: turnSeconds,
        turnRound: nextRound,
        totalTurnsCompleted: nextCompleted,
        votingReady: false,
      };

      applyTurnState(payload, false);
      broadcastEvent('turn:change', payload as unknown as Record<string, unknown>);
    },
    [appendMessage, applyTurnState, broadcastEvent]
  );

  const applyStartMatch = useCallback(
    (
      scenario: WordPairCase,
      seats: SubjectId[],
      shuffledOrder: SubjectId[],
      chosenSaboteurs: SubjectId[],
      chosenJoker: SubjectId | null,
      rosterNicknames?: Partial<Record<SubjectId, string>>,
      skipIntro = false,
      canonicalSeatByClientId?: Record<string, SubjectId>,
      overrideTimerPreset?: TurnTimerPreset,
      rosterColors?: Partial<Record<SubjectId, CharacterColorId>>
    ) => {
      clearSoloTimers();
      if (killAnnouncementTimeoutRef.current) {
        window.clearTimeout(killAnnouncementTimeoutRef.current);
      }
      if (cinematicTimeoutRef.current) {
        window.clearTimeout(cinematicTimeoutRef.current);
      }
      if (revealDelayTimeoutRef.current) {
        window.clearTimeout(revealDelayTimeoutRef.current);
      }
      if (autoResolveTimeoutRef.current) {
        window.clearTimeout(autoResolveTimeoutRef.current);
        autoResolveTimeoutRef.current = null;
      }
      revealPendingRef.current = false;
      hasResolvedVoteRef.current = false;
      voteRevealBroadcastedRef.current = false;
      audioEngine.stopEmergencyLoop();
      audioEngine.stopMidnightHeartbeat();

      recordUsedScenarioTokens(scenario);

      introStartRef.current = performance.now();
      sessionStartRef.current = performance.now();

      const effectivePreset =
        overrideTimerPreset !== undefined ? overrideTimerPreset : turnTimerPresetRef.current;
      if (overrideTimerPreset !== undefined) {
        setTurnTimerPreset(overrideTimerPreset);
        turnTimerPresetRef.current = overrideTimerPreset;
      }
      const turnSeconds = getTurnDurationSeconds(seats.length, effectivePreset);

      if (rosterNicknames) {
        setNicknamesBySubject((prev) => ({ ...prev, ...rosterNicknames }));
      }
      if (rosterColors) {
        setColorsBySubject((prev) => ({ ...prev, ...rosterColors }));
      }
      // Lock canonical clientId -> subjectId map from Host so EVERY client agrees on who has which seat/role/chat!
      const seatLock: Record<string, SubjectId> =
        canonicalSeatByClientId && Object.keys(canonicalSeatByClientId).length > 0
          ? { ...canonicalSeatByClientId }
          : {};
      if (Object.keys(seatLock).length === 0) {
        for (const p of lobbyPlayersRef.current) {
          seatLock[p.clientId] = p.subjectId;
        }
      }
      lockedSeatByClientIdRef.current = seatLock;

      const myCanonicalSeat = seatLock[clientId];
      if (myCanonicalSeat) {
        setLocalSubjectId(myCanonicalSeat);
      }

      activeCaseRef.current = scenario;
      saboteurSubjectIdsRef.current = chosenSaboteurs;
      setActiveCase(scenario);
      setActiveSeats(seats);
      setTurnOrder(shuffledOrder);
      setSaboteurSubjectIds(chosenSaboteurs);
      setJokerSubjectId(chosenJoker);
      setEliminatedSubjectIds([]);
      setCycle(1);
      setKillTimer(MIDNIGHT_KILL_SECONDS);
      setKillAnnouncement(null);
      setCinematicEvent(null);
      killResolvedRef.current = false;

      setSabotageUsed(false);
      setSabotageGlitchActive(false);
      setSkipSkillUsed(false);
      setSkippedSubjectId(null);
      setJammedSubjectId(null);
      jamProcessedForTurnRef.current = null;
      if (signalJamTimeoutRef.current) {
        window.clearTimeout(signalJamTimeoutRef.current);
      }

      setActiveTurnSubjectId(shuffledOrder[0] ?? seats[0] ?? 'SUBJECT-A');
      setTurnTimer(turnSeconds);
      setTurnRound(1);
      setTotalTurnsCompleted(0);
      setVotingReady(false);

      setEndingOutcome(null);
      setMatchInProgressInRoom(false);
      clearDisconnectTimers();
      votingOpenedCycleRef.current = 0;
      votingOpenRef.current = false;
      votingSessionActiveRef.current = false;
      setVotingOpen(false);
      setVotingSessionActive(false);
      setVotingCountdown(null);
      setVotingTimeLeft(30);
      setResolveCountdown(null);
      votesRef.current = {};
      setVotes({});
      setVotesRevealed(false);
      setMessages(createCaseOpeningMessages(scenario, turnSeconds));

      if (skipIntro) {
        setSceneMode('main');
        setIntroTimeline({
          elapsed: INTRO_DURATION_SECONDS,
          doorOpenProgress: 1,
          litCount: seats.length,
          subtitleVisible: false,
          completed: true,
        });
        setSubjects(() => {
          const next = createInitialSubjects(false);
          for (const id of seats) {
            if (next[id]) {
              next[id] = { ...next[id], isLit: true, status: 'ONLINE' };
            }
          }
          return next;
        });
        triggerRoleRevealSplash();
      } else {
        pendingRoleRevealRef.current = true;
        setRoleRevealVisible(false);
        setSceneMode('intro');
        setIntroRunId((n) => n + 1);
        setIntroTimeline({
          elapsed: 0,
          doorOpenProgress: 0,
          litCount: 0,
          subtitleVisible: false,
          completed: false,
        });
        setSubjects(createInitialSubjects(false));
      }
    },
    [clearSoloTimers, triggerRoleRevealSplash]
  );

  const applyMainView = useCallback(() => {
    setEndingOutcome(null);
    setSceneMode('main');
    if (pendingRoleRevealRef.current) {
      triggerRoleRevealSplash();
    }
    setIntroTimeline({
      elapsed: INTRO_DURATION_SECONDS,
      doorOpenProgress: 1,
      litCount: activeSeatsRef.current.length,
      subtitleVisible: false,
      completed: true,
    });
    setSubjects((prev) => {
      const next = { ...prev };
      for (const cfg of SUBJECT_CONFIGS) {
        const isActiveSeat = activeSeatsRef.current.includes(cfg.id);
        next[cfg.id] = {
          ...next[cfg.id],
          isLit: isActiveSeat && !eliminatedRef.current.includes(cfg.id),
          status: !isActiveSeat
            ? 'STANDBY'
            : next[cfg.id].isTyping
              ? 'TRANSMITTING'
              : 'ONLINE',
        };
      }
      return next;
    });
  }, []);

  const applyEmergencySpotlight = useCallback(
    (target: SubjectId, flaggedBy?: SubjectId) => {
      setEndingOutcome(null);
      setSpotlightTarget(target);
      setSceneMode('emergency');
      setIntroTimeline((prev) => ({
        ...prev,
        doorOpenProgress: 1,
        litCount: 5,
        subtitleVisible: false,
        completed: true,
      }));
      setSubjects((prev) => {
        const next = { ...prev };
        for (const cfg of SUBJECT_CONFIGS) {
          next[cfg.id] = {
            ...next[cfg.id],
            isLit: !eliminatedRef.current.includes(cfg.id),
            status: cfg.id === target ? 'ANOMALY' : 'ONLINE',
          };
        }
        return next;
      });
      appendMessage({
        id: `flag-${target}-${Date.now()}`,
        sender: 'SYSTEM',
        text: flaggedBy
          ? `EMERGENCY FLAG: ${getNicknameForSubject(flaggedBy)} MENUDUH ${getNicknameForSubject(target)}. LAMPU DARURAT AKTIF.`
          : `PERINGATAN DARURAT: LAMPU SOROT DIARAHKAN KE ${getNicknameForSubject(target)}.`,
        timestamp: formatElapsedTime((performance.now() - sessionStartRef.current) / 1000),
        isAlert: true,
      });
    },
    [appendMessage, getNicknameForSubject]
  );

  const applySabotageGlitch = useCallback(
    (fakeLogText: string) => {
      audioEngine.playRevealSting(true);
      setSabotageGlitchActive(true);
      if (sabotageGlitchTimeoutRef.current) {
        window.clearTimeout(sabotageGlitchTimeoutRef.current);
      }
      sabotageGlitchTimeoutRef.current = window.setTimeout(() => {
        setSabotageGlitchActive(false);
      }, 1500);

      appendMessage({
        id: `sabotage-${Date.now()}`,
        sender: 'SYSTEM',
        text: fakeLogText,
        timestamp: formatElapsedTime((performance.now() - sessionStartRef.current) / 1000),
        isAlert: true,
      });
    },
    [appendMessage]
  );

  const applyEndingReveal = useCallback(
    (outcome: EndingOutcome) => {
      clearSoloTimers();
      if (killAnnouncementTimeoutRef.current) {
        window.clearTimeout(killAnnouncementTimeoutRef.current);
      }
      if (cinematicTimeoutRef.current) {
        window.clearTimeout(cinematicTimeoutRef.current);
      }
      if (revealDelayTimeoutRef.current) {
        window.clearTimeout(revealDelayTimeoutRef.current);
      }
      revealPendingRef.current = false;
      audioEngine.stopEmergencyLoop();
      audioEngine.stopMidnightHeartbeat();
      audioEngine.playRevealSting(outcome.isCorrect);
      if (!outcome.isCorrect) {
        audioEngine.playBlastDoorHydraulics('close');
      }

      setKillAnnouncement(null);
      setCinematicEvent(null);
      setEndingOutcome(outcome);
      setSpotlightTarget(outcome.accusedSubjectId);
      setVotingOpen(false);
      setVotingReady(false);
      setVotingCountdown(null);
      setSceneMode('reveal');

      setIntroTimeline((prev) => ({
        ...prev,
        doorOpenProgress: outcome.isCorrect ? 1 : 0,
        litCount: 5,
        subtitleVisible: false,
        completed: true,
      }));

      setSubjects((prev) => {
        const next = { ...prev };
        for (const cfg of SUBJECT_CONFIGS) {
          next[cfg.id] = {
            ...next[cfg.id],
            isLit: true,
            isTyping: false,
            status:
              cfg.id === outcome.accusedSubjectId ||
              outcome.actualSaboteurIds.includes(cfg.id)
                ? 'ANOMALY'
                : 'ONLINE',
          };
        }
        return next;
      });

      const saboteurListText = outcome.actualSaboteurIds
        .map((id) => getNicknameForSubject(id))
        .join(', ');
      const jokerName = outcome.actualJokerId
        ? getNicknameForSubject(outcome.actualJokerId)
        : '';
      appendMessage({
        id: `ending-${outcome.accusedSubjectId}-${Date.now()}`,
        sender: 'SYSTEM',
        text:
          outcome.winner === 'JOKER'
            ? `JOKER WINS — SYSTEM DECEIVED! ${jokerName} BERHASIL MEMANCING VOTE! SABOTEUR ASLI: ${saboteurListText}.`
            : outcome.isCorrect
              ? `SABOTEUR TERMINATED — CREW WINS! SEMUA SABOTEUR (${saboteurListText}) TERBONGKAR ${outcome.voteSummary}.`
              : `INNOCENT ELIMINATED — SABOTEUR WINS! PELAKU ASLI: ${saboteurListText}.`,
        timestamp: formatElapsedTime((performance.now() - sessionStartRef.current) / 1000),
        isAlert: true,
      });
    },
    [appendMessage, clearSoloTimers, getNicknameForSubject]
  );

  const applyEnterMidnightKill = useCallback(
    (votedOutId: SubjectId | null, nextEliminated: SubjectId[], wasSaboteur: boolean) => {
      clearSoloTimers();
      audioEngine.stopEmergencyLoop();
      killResolvedRef.current = false;

      setEliminatedSubjectIds(nextEliminated);
      setVotingOpen(false);
      setVotingReady(false);
      votingOpenRef.current = false;
      votingSessionActiveRef.current = false;
      setVotingOpen(false);
      setVotingSessionActive(false);
      setVotingCountdown(null);
      setVotingTimeLeft(30);
      setResolveCountdown(null);
      hasResolvedVoteRef.current = false;
      voteRevealBroadcastedRef.current = false;
      if (autoResolveTimeoutRef.current) {
        window.clearTimeout(autoResolveTimeoutRef.current);
        autoResolveTimeoutRef.current = null;
      }
      votesRef.current = {};
      setVotes({});
      setVotesRevealed(false);
      setKillTimer(MIDNIGHT_KILL_SECONDS);
      setKillAnnouncement(null);
      setSceneMode('midnight_kill');

      setSubjects((prev) => {
        const next = { ...prev };
        for (const id of nextEliminated) {
          if (next[id]) {
            next[id] = { ...next[id], isLit: false, isTyping: false, status: 'STANDBY' };
          }
        }
        return next;
      });

      appendMessage({
        id: `vote-elim-${votedOutId ?? 'tie'}-${Date.now()}`,
        sender: 'SYSTEM',
        text:
          votedOutId === null
            ? 'POWER FAILURE — FASE MIDNIGHT KILL DIMULAI (15 DETIK)...'
            : wasSaboteur
              ? `${getNicknameForSubject(votedOutId)} ADALAH SABOTEUR! NAMUN MASIH ADA SABOTEUR TERSISA — FASE MIDNIGHT KILL DIMULAI (15 DETIK)...`
              : `${getNicknameForSubject(votedOutId)} BUKAN SABOTEUR! POWER FAILURE — FASE MIDNIGHT KILL DIMULAI (15 DETIK)...`,
        timestamp: formatElapsedTime((performance.now() - sessionStartRef.current) / 1000),
        isAlert: true,
      });
    },
    [appendMessage, clearSoloTimers, getNicknameForSubject]
  );

  const applyVoteTiedCutscene = useCallback(() => {
    clearSoloTimers();
    if (cinematicTimeoutRef.current) {
      window.clearTimeout(cinematicTimeoutRef.current);
    }
    audioEngine.stopEmergencyLoop();
    audioEngine.playWrongVoteImpact();

    setVotingOpen(false);
    votingOpenRef.current = false;
    votingSessionActiveRef.current = false;
    setVotingOpen(false);
    setVotingSessionActive(false);
    setVotingReady(false);
    setVotingCountdown(null);
    setVotingTimeLeft(30);
    setResolveCountdown(null);
    hasResolvedVoteRef.current = false;
    voteRevealBroadcastedRef.current = false;
    if (autoResolveTimeoutRef.current) {
      window.clearTimeout(autoResolveTimeoutRef.current);
      autoResolveTimeoutRef.current = null;
    }
    votesRef.current = {};
    setVotes({});
    setVotesRevealed(false);
    setCinematicEvent({
      type: 'vote_tied',
      nickname: 'VOTE TIED',
      subtitle: 'NO ONE ELIMINATED',
    });

    appendMessage({
      id: `vote-tied-${Date.now()}`,
      sender: 'SYSTEM',
      text: '[VOTE TIED] Hasil voting seri — tidak ada pemain yang dieliminasi.',
      timestamp: formatElapsedTime((performance.now() - sessionStartRef.current) / 1000),
      isAlert: true,
    });

    cinematicTimeoutRef.current = window.setTimeout(() => {
      setCinematicEvent(null);
      const remainingAlive = activeSeatsRef.current.filter(
        (id) => !eliminatedRef.current.includes(id)
      );

      if (remainingAlive.length >= 3) {
        applyEnterMidnightKill(null, eliminatedRef.current, false);
        return;
      }

      // Fallback to next Cycle if < 3 alive
      const nextCycle = cycleRef.current + 1;
      const turnSeconds = getTurnDurationSeconds(
        activeSeatsRef.current.length,
        turnTimerPresetRef.current
      );
      setCycle(nextCycle);
      setSceneMode('main');
      setSkipSkillUsed(false);
      setSkippedSubjectId(null);
      setJammedSubjectId(null);
      jamProcessedForTurnRef.current = null;

      if (isHostRef.current) {
        const nextWordPair = pickNextSessionCase(
          selectedCategoryRef.current,
          activeCaseRef.current.id
        );
        activeCaseRef.current = nextWordPair;
        setActiveCase(nextWordPair);
        setWordRevealPulseId((n) => n + 1);
        broadcastEvent('cycle:new_word', {
          caseId: nextWordPair.id,
          caseData: nextWordPair,
        });

        const shuffledNext = shuffleTurnOrderFair(remainingAlive, saboteurSubjectIdsRef.current);
        const nextTurnPayload: TurnChangePayload = {
          turnOrder: shuffledNext,
          activeTurnSubjectId: shuffledNext[0] ?? null,
          turnTimer: turnSeconds,
          turnRound: 1,
          totalTurnsCompleted: 0,
          votingReady: false,
        };
        applyTurnState(nextTurnPayload, false);
        broadcastEvent('turn:change', nextTurnPayload as unknown as Record<string, unknown>);
      }
    }, 3000);
  }, [appendMessage, applyEnterMidnightKill, applyTurnState, broadcastEvent, clearSoloTimers]);

  const applyWrongVoteCutscene = useCallback(
    (
      votedOutId: SubjectId,
      nextEliminated: SubjectId[],
      wasSaboteur: boolean,
      leadsToSaboteurWin: boolean
    ) => {
      clearSoloTimers();
      if (cinematicTimeoutRef.current) {
        window.clearTimeout(cinematicTimeoutRef.current);
      }
      audioEngine.stopEmergencyLoop();
      audioEngine.playWrongVoteImpact();

      const nickname = getNicknameForSubject(votedOutId);
      setVotingOpen(false);
      setVotingReady(false);
      votingOpenRef.current = false;
      votingSessionActiveRef.current = false;
      setVotingOpen(false);
      setVotingSessionActive(false);
      setVotingCountdown(null);
      setVotingTimeLeft(30);
      setResolveCountdown(null);
      hasResolvedVoteRef.current = false;
      voteRevealBroadcastedRef.current = false;
      if (autoResolveTimeoutRef.current) {
        window.clearTimeout(autoResolveTimeoutRef.current);
        autoResolveTimeoutRef.current = null;
      }
      votesRef.current = {};
      setVotes({});
      setVotesRevealed(false);
      setEliminatedSubjectIds(nextEliminated);
      setSpotlightTarget(votedOutId);
      setSceneMode('wrong_vote');
      setCinematicEvent({
        type: 'wrong_vote',
        subjectId: votedOutId,
        nickname,
        subtitle: wasSaboteur ? 'SABOTEUR ELIMINATED' : 'NOT A SABOTEUR',
      });

      setSubjects((prev) => ({
        ...prev,
        [votedOutId]: {
          ...prev[votedOutId],
          isLit: true,
          isTyping: false,
          status: 'ANOMALY',
        },
      }));

      appendMessage({
        id: `wrong-vote-cutscene-${votedOutId}-${Date.now()}`,
        sender: 'SYSTEM',
        text: wasSaboteur
          ? `${nickname} adalah SABOTEUR! Masih ada Saboteur tersisa.`
          : `${nickname} BUKAN SABOTEUR.`,
        timestamp: formatElapsedTime((performance.now() - sessionStartRef.current) / 1000),
        isAlert: true,
      });

      cinematicTimeoutRef.current = window.setTimeout(() => {
        setCinematicEvent(null);
        setSubjects((prev) => ({
          ...prev,
          [votedOutId]: {
            ...prev[votedOutId],
            isLit: false,
            isTyping: false,
            status: 'STANDBY',
          },
        }));

        if (leadsToSaboteurWin) {
          const remainingAlive = activeSeatsRef.current.filter(
            (id) => !nextEliminated.includes(id)
          );
          const aliveSaboteurs = remainingAlive.filter((id) =>
            saboteurSubjectIdsRef.current.includes(id)
          );
          const aliveCrew = remainingAlive.filter(
            (id) => !saboteurSubjectIdsRef.current.includes(id)
          );
          const scenario = activeCaseRef.current;
          const outcome: EndingOutcome = {
            winner: 'SABOTEUR',
            accusedSubjectId: votedOutId,
            actualSaboteurIds: saboteurSubjectIdsRef.current,
            actualJokerId: jokerSubjectIdRef.current,
            isCorrect: false,
            voteSummary: `(${aliveSaboteurs.length} Saboteur vs ${aliveCrew.length} Crew)`,
            crewWord: scenario.crewWord,
            saboteurWord: scenario.saboteurWord,
          };
          applyEndingReveal(outcome);
          if (isHostRef.current) {
            broadcastEvent('scene:reveal', { outcome });
          }
          return;
        }

        applyEnterMidnightKill(votedOutId, nextEliminated, wasSaboteur);
      }, 3500);
    },
    [
      appendMessage,
      applyEndingReveal,
      applyEnterMidnightKill,
      broadcastEvent,
      clearSoloTimers,
      getNicknameForSubject,
    ]
  );

  const applySaboteurKillResult = useCallback(
    (victimId: SubjectId | null) => {
      if (killResolvedRef.current) return;
      killResolvedRef.current = true;

      if (cinematicTimeoutRef.current) {
        window.clearTimeout(cinematicTimeoutRef.current);
      }

      audioEngine.stopMidnightHeartbeat();

      // Impostor chose NOT to kill (or timed out) — zero elimination, resume smoothly to next Cycle!
      if (!victimId) {
        audioEngine.playUiConfirm();
        setKillAnnouncement(null);
        setVotingOpen(false);
        setVotingReady(false);
        setVotingCountdown(null);
        setSceneMode('main');
        setCinematicEvent({
          type: 'vote_tied',
          nickname: 'NO ONE ELIMINATED',
          subtitle: 'TIDAK ADA KORBAN MALAM INI',
        });

        appendMessage({
          id: `midnight-skip-${Date.now()}`,
          sender: 'SYSTEM',
          text: '[MIDNIGHT] Lampu kembali menyala — tidak ada korban malam ini.',
          timestamp: formatElapsedTime((performance.now() - sessionStartRef.current) / 1000),
        });

        cinematicTimeoutRef.current = window.setTimeout(() => {
          setCinematicEvent(null);
          const remainingAlive = activeSeatsRef.current.filter(
            (id) => !eliminatedRef.current.includes(id)
          );
          const nextCycle = cycleRef.current + 1;
          const turnSeconds = getTurnDurationSeconds(
            activeSeatsRef.current.length,
            turnTimerPresetRef.current
          );
          setCycle(nextCycle);
          votingOpenRef.current = false;
          votingSessionActiveRef.current = false;
          setVotingOpen(false);
          setVotingSessionActive(false);
          setVotingReady(false);
          setVotingCountdown(null);
          setSceneMode('main');
          votesRef.current = {};
          setVotes({});
          setVotesRevealed(false);
          setSkipSkillUsed(false);
          setSkippedSubjectId(null);
          setJammedSubjectId(null);
          jamProcessedForTurnRef.current = null;

          if (isHostRef.current) {
            const nextWordPair = pickNextSessionCase(
              selectedCategoryRef.current,
              activeCaseRef.current.id
            );
            activeCaseRef.current = nextWordPair;
            setActiveCase(nextWordPair);
            setWordRevealPulseId((n) => n + 1);
            broadcastEvent('cycle:new_word', {
              caseId: nextWordPair.id,
              caseData: nextWordPair,
            });

            const shuffledNext = shuffleTurnOrderFair(remainingAlive, saboteurSubjectIdsRef.current);
            const nextTurnPayload: TurnChangePayload = {
              turnOrder: shuffledNext,
              activeTurnSubjectId: shuffledNext[0] ?? null,
              turnTimer: turnSeconds,
              turnRound: 1,
              totalTurnsCompleted: 0,
              votingReady: false,
            };
            applyTurnState(nextTurnPayload, false);
            broadcastEvent('turn:change', nextTurnPayload as unknown as Record<string, unknown>);
          }

          appendMessage({
            id: `cycle-start-${nextCycle}-${Date.now()}`,
            sender: 'SYSTEM',
            text: `CYCLE ${nextCycle} DIMULAI — ${
              isSceneCase(activeCaseRef.current) ? 'SCENE RAHASIA' : 'KATA RAHASIA'
            } BARU DIBAGIKAN (${remainingAlive.length} PEMAIN TERSISA, IMPOSTOR TETAP SAMA).`,
            timestamp: formatElapsedTime((performance.now() - sessionStartRef.current) / 1000),
          });
        }, 2600);
        return;
      }

      audioEngine.playKillImpact();

      const nextEliminated = eliminatedRef.current.includes(victimId)
        ? eliminatedRef.current
        : [...eliminatedRef.current, victimId];
      const nickname = getNicknameForSubject(victimId);

      setEliminatedSubjectIds(nextEliminated);
      setSpotlightTarget(victimId);
      setKillAnnouncement(null);
      setVotingOpen(false);
      setVotingReady(false);
      setVotingCountdown(null);
      setSceneMode('kill_reveal');
      setCinematicEvent({
        type: 'kill_reveal',
        subjectId: victimId,
        nickname,
        subtitle: 'ELIMINATED',
      });

      setSubjects((prev) => ({
        ...prev,
        [victimId]: {
          ...prev[victimId],
          isLit: false,
          isTyping: false,
          status: 'STANDBY',
        },
      }));

      appendMessage({
        id: `midnight-victim-${victimId}-${Date.now()}`,
        sender: 'SYSTEM',
        text: `[MIDNIGHT KILL] ${nickname} TELAH DIELIMINASI DALAM GELAP!`,
        timestamp: formatElapsedTime((performance.now() - sessionStartRef.current) / 1000),
        isAlert: true,
      });

      // After 3.5 seconds of dramatic KILL_REVEAL cutscene, check win condition or start next Cycle!
      cinematicTimeoutRef.current = window.setTimeout(() => {
        setCinematicEvent(null);
        const remainingAlive = activeSeatsRef.current.filter(
          (id) => !nextEliminated.includes(id)
        );
        const aliveSaboteurs = remainingAlive.filter((id) =>
          saboteurSubjectIdsRef.current.includes(id)
        );
        const aliveCrew = remainingAlive.filter(
          (id) => !saboteurSubjectIdsRef.current.includes(id)
        );

        if (aliveSaboteurs.length >= aliveCrew.length) {
          const scenario = activeCaseRef.current;
          const outcome: EndingOutcome = {
            winner: 'SABOTEUR',
            accusedSubjectId: victimId,
            actualSaboteurIds: saboteurSubjectIdsRef.current,
            actualJokerId: jokerSubjectIdRef.current,
            isCorrect: false,
            voteSummary: `(${aliveSaboteurs.length} Saboteur vs ${aliveCrew.length} Crew)`,
            crewWord: scenario.crewWord,
            saboteurWord: scenario.saboteurWord,
          };
          applyEndingReveal(outcome);
          if (isHostRef.current) {
            broadcastEvent('scene:reveal', { outcome });
          }
          return;
        }

        // Advance to next Cycle with freshly shuffled turnOrder & reset Round-2 Signal Jam skill
        const nextCycle = cycleRef.current + 1;
        const turnSeconds = getTurnDurationSeconds(
        activeSeatsRef.current.length,
        turnTimerPresetRef.current
      );
        setCycle(nextCycle);
        votingOpenRef.current = false;
        votingSessionActiveRef.current = false;
        setVotingOpen(false);
        setVotingSessionActive(false);
        setVotingReady(false);
        setVotingCountdown(null);
        setSceneMode('main');
        votesRef.current = {};
        setVotes({});
        setVotesRevealed(false);
        setSkipSkillUsed(false);
        setSkippedSubjectId(null);
        setJammedSubjectId(null);
        jamProcessedForTurnRef.current = null;

        if (isHostRef.current) {
          const nextWordPair = pickNextSessionCase(
            selectedCategoryRef.current,
            activeCaseRef.current.id
          );
          activeCaseRef.current = nextWordPair;
          setActiveCase(nextWordPair);
          setWordRevealPulseId((n) => n + 1);
          broadcastEvent('cycle:new_word', {
            caseId: nextWordPair.id,
            caseData: nextWordPair,
          });

          const shuffledNext = shuffleTurnOrderFair(remainingAlive, saboteurSubjectIdsRef.current);
          const nextTurnPayload: TurnChangePayload = {
            turnOrder: shuffledNext,
            activeTurnSubjectId: shuffledNext[0] ?? null,
            turnTimer: turnSeconds,
            turnRound: 1,
            totalTurnsCompleted: 0,
            votingReady: false,
          };
          applyTurnState(nextTurnPayload, false);
          broadcastEvent('turn:change', nextTurnPayload as unknown as Record<string, unknown>);
        }

        appendMessage({
          id: `cycle-start-${nextCycle}-${Date.now()}`,
          sender: 'SYSTEM',
          text: `CYCLE ${nextCycle} DIMULAI — ${
            isSceneCase(activeCaseRef.current) ? 'SCENE RAHASIA' : 'KATA RAHASIA'
          } BARU DIBAGIKAN (${remainingAlive.length} PEMAIN TERSISA, IMPOSTOR TETAP SAMA).`,
          timestamp: formatElapsedTime((performance.now() - sessionStartRef.current) / 1000),
        });
      }, 3500);
    },
    [appendMessage, applyEndingReveal, applyTurnState, broadcastEvent, getNicknameForSubject]
  );

  const applyReturnToRoomLobby = useCallback(() => {
    clearSoloTimers();
    if (killAnnouncementTimeoutRef.current) {
      window.clearTimeout(killAnnouncementTimeoutRef.current);
    }
    if (cinematicTimeoutRef.current) {
      window.clearTimeout(cinematicTimeoutRef.current);
    }
    if (revealDelayTimeoutRef.current) {
      window.clearTimeout(revealDelayTimeoutRef.current);
    }
    if (autoResolveTimeoutRef.current) {
      window.clearTimeout(autoResolveTimeoutRef.current);
      autoResolveTimeoutRef.current = null;
    }
    revealPendingRef.current = false;
    hasResolvedVoteRef.current = false;
    voteRevealBroadcastedRef.current = false;
    audioEngine.stopEmergencyLoop();
    audioEngine.stopMidnightHeartbeat();
    clearDisconnectTimers();
    setEndingOutcome(null);
    setMatchInProgressInRoom(false);
    setKillAnnouncement(null);
    setCinematicEvent(null);
    dismissRoleReveal();
    setEliminatedSubjectIds([]);
    setCycle(1);
    votingOpenedCycleRef.current = 0;
    votingOpenRef.current = false;
    votingSessionActiveRef.current = false;
    setVotingOpen(false);
    setVotingSessionActive(false);
    setVotingCountdown(null);
    setVotingTimeLeft(30);
    setResolveCountdown(null);
    setVotingReady(false);
    votesRef.current = {};
    setVotes({});
    setVotesRevealed(false);
    setSabotageUsed(false);
    setSabotageGlitchActive(false);
    setSkipSkillUsed(false);
    setSkippedSubjectId(null);
    setJammedSubjectId(null);
    jamProcessedForTurnRef.current = null;
    if (signalJamTimeoutRef.current) {
      window.clearTimeout(signalJamTimeoutRef.current);
    }
    setSceneMode('lobby');
    setIntroTimeline({
      elapsed: 0,
      doorOpenProgress: 0,
      litCount: 0,
      subtitleVisible: false,
      completed: false,
    });
    setSubjects(createInitialSubjects(false));
  }, [clearSoloTimers]);

  // Host resolves voting outcome: Correct -> CREW WINS | Wrong -> <=2 SABOTEUR WINS, >=3 MIDNIGHT_KILL!
  const resolveAndBroadcastEnding = useCallback(
    (explicitTarget?: SubjectId, forceImmediateReveal = false) => {
      const currentVotes = votesRef.current;
      const alive = activeSeatsRef.current.filter(
        (id) => !eliminatedRef.current.includes(id)
      );
      const counts: Partial<Record<SubjectId, number>> = {};
      Object.values(currentVotes).forEach((t) => {
        if (!t || eliminatedRef.current.includes(t)) return;
        counts[t] = (counts[t] ?? 0) + 1;
      });

      let mostVoted: SubjectId = explicitTarget ?? alive[0] ?? spotlightTargetRef.current;
      let topCount = 0;

      if (!explicitTarget) {
        let maxVotes = 0;
        for (const id of alive) {
          const c = counts[id] ?? 0;
          if (c > maxVotes) maxVotes = c;
        }

        const topVotedIds =
          maxVotes > 0 ? alive.filter((id) => (counts[id] ?? 0) === maxVotes) : [];

        // If voting is TIED (2+ subjects share maxVotes) or nobody voted -> no one is eliminated!
        if (topVotedIds.length !== 1 && !forceImmediateReveal) {
          applyVoteTiedCutscene();
          broadcastEvent('cycle:vote_tied', {});
          return;
        }

        if (topVotedIds.length === 1) {
          mostVoted = topVotedIds[0];
          topCount = maxVotes;
        }
      } else {
        topCount = counts[explicitTarget] ?? 0;
      }

      const totalVotes = Object.keys(currentVotes).length;
      const actualSaboteurIds = saboteurSubjectIdsRef.current;
      const actualJokerId = jokerSubjectIdRef.current;
      const scenario = activeCaseRef.current;
      const votedIsSaboteur = actualSaboteurIds.includes(mostVoted);

      // 0) JOKER VOTED OUT -> JOKER WINS IMMEDIATELY!
      if (actualJokerId && mostVoted === actualJokerId) {
        const outcome: EndingOutcome = {
          winner: 'JOKER',
          accusedSubjectId: mostVoted,
          actualSaboteurIds,
          actualJokerId,
          isCorrect: false,
          voteSummary:
            totalVotes > 0 ? `(${topCount}/${totalVotes} suara)` : '(Eksekusi Langsung)',
          crewWord: scenario.crewWord,
          saboteurWord: scenario.saboteurWord,
        };
        applyEndingReveal(outcome);
        broadcastEvent('scene:reveal', { outcome });
        return;
      }

      // Forced demo reveal bypasses multi-cycle
      if (forceImmediateReveal) {
        const outcome: EndingOutcome = {
          winner: votedIsSaboteur ? 'CREW' : 'SABOTEUR',
          accusedSubjectId: mostVoted,
          actualSaboteurIds,
          actualJokerId,
          isCorrect: votedIsSaboteur,
          voteSummary:
            totalVotes > 0 ? `(${topCount}/${totalVotes} suara)` : '(Eksekusi Langsung)',
          crewWord: scenario.crewWord,
          saboteurWord: scenario.saboteurWord,
        };
        applyEndingReveal(outcome);
        broadcastEvent('scene:reveal', { outcome });
        return;
      }

      // Eliminate voted-out subject & evaluate Multi-Saboteur win conditions
      const nextEliminated = eliminatedRef.current.includes(mostVoted)
        ? eliminatedRef.current
        : [...eliminatedRef.current, mostVoted];
      const remainingAlive = activeSeatsRef.current.filter(
        (id) => !nextEliminated.includes(id)
      );
      const aliveSaboteurs = remainingAlive.filter((id) =>
        actualSaboteurIds.includes(id)
      );
      const aliveCrew = remainingAlive.filter(
        (id) => !actualSaboteurIds.includes(id)
      );

      // 1) CREW WINS when ALL Saboteurs have been eliminated!
      if (aliveSaboteurs.length === 0) {
        const outcome: EndingOutcome = {
          winner: 'CREW',
          accusedSubjectId: mostVoted,
          actualSaboteurIds,
          actualJokerId,
          isCorrect: true,
          voteSummary:
            totalVotes > 0 ? `(${topCount}/${totalVotes} suara)` : '(Semua Saboteur Tereliminasi)',
          crewWord: scenario.crewWord,
          saboteurWord: scenario.saboteurWord,
        };
        applyEndingReveal(outcome);
        broadcastEvent('scene:reveal', { outcome });
        return;
      }

      // 2) Play WRONG_VOTE dramatic cutscene (~3.5s) before SABOTEUR WINS or MIDNIGHT_KILL!
      const leadsToSaboteurWin = aliveSaboteurs.length >= aliveCrew.length;
      applyWrongVoteCutscene(
        mostVoted,
        nextEliminated,
        votedIsSaboteur,
        leadsToSaboteurWin
      );
      broadcastEvent('cycle:wrong_vote', {
        votedOutId: mostVoted,
        nextEliminated,
        wasSaboteur: votedIsSaboteur,
        leadsToSaboteurWin,
      });
    },
    [applyEndingReveal, applyVoteTiedCutscene, applyWrongVoteCutscene, broadcastEvent]
  );

  // Saboteur triggers kill (or skips with null) during MIDNIGHT_KILL
  const executeSaboteurKill = useCallback(
    (victimId: SubjectId | null) => {
      if (sceneModeRef.current !== 'midnight_kill' || killResolvedRef.current) return;
      applySaboteurKillResult(victimId);
      broadcastEvent('saboteur:kill', { victimId });
    },
    [applySaboteurKillResult, broadcastEvent]
  );

  // Clean up Realtime channel & leave room
  const leaveRoom = useCallback(() => {
    clearSoloTimers();
    if (killAnnouncementTimeoutRef.current) {
      window.clearTimeout(killAnnouncementTimeoutRef.current);
    }
    if (cinematicTimeoutRef.current) {
      window.clearTimeout(cinematicTimeoutRef.current);
    }
    if (revealDelayTimeoutRef.current) {
      window.clearTimeout(revealDelayTimeoutRef.current);
    }
    if (autoResolveTimeoutRef.current) {
      window.clearTimeout(autoResolveTimeoutRef.current);
      autoResolveTimeoutRef.current = null;
    }
    revealPendingRef.current = false;
    hasResolvedVoteRef.current = false;
    voteRevealBroadcastedRef.current = false;
    audioEngine.stopEmergencyLoop();
    audioEngine.stopMidnightHeartbeat();
    clearDisconnectTimers();
    if (channelRef.current && supabase) {
      // Notify active match immediately on intentional leave (no 15s grace wait!)
      if (sceneModeRef.current !== 'lobby') {
        void channelRef.current.send({
          type: 'broadcast',
          event: 'player:voluntary_leave',
          payload: {
            clientId,
            subjectId: localSubjectIdRef.current,
          },
        });
      }
      void supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
    setRoomCode(null);
    clearActiveRoomSession();
    setIsAutoReconnecting(false);
    setLobbyPlayers([]);
    setLobbyChatMessages([]);
    setLobbyBubbles({});
    setNicknamesBySubject({});
    lockedSeatByClientIdRef.current = {};
    devBotsRef.current = [];
    // Keep usedCaseIdsRef / usedWordsRef / usedEventsRef / usedLocationsRef persisted across rooms
    // so starting a brand-new game won't repeat words or scenes from the previous game.
    setLobbyError(null);
    setMatchInProgressInRoom(false);
    setEndingOutcome(null);
    setKillAnnouncement(null);
    setCinematicEvent(null);
    dismissRoleReveal();
    setEliminatedSubjectIds([]);
    setCycle(1);
    setSceneMode('lobby');
    setIntroTimeline({
      elapsed: 0,
      doorOpenProgress: 0,
      litCount: 0,
      subtitleVisible: false,
      completed: false,
    });
    votingOpenedCycleRef.current = 0;
    votingOpenRef.current = false;
    votingSessionActiveRef.current = false;
    setVotingOpen(false);
    setVotingSessionActive(false);
    setVotingCountdown(null);
    setVotingReady(false);
    votesRef.current = {};
    setVotes({});
    setSubjects(createInitialSubjects(false));
  }, [clearSoloTimers]);

  // Connect to a room (Supabase Realtime Broadcast + Presence, or Offline fallback)
  const connectToRoom = useCallback(
    async (code: string, nickname: string, isCreator: boolean) => {
      const cleanCode = code.replace(/\D/g, '').slice(0, 4);
      if (cleanCode.length !== 4) {
        setLobbyError('Masukkan 4 digit Room Code yang valid.');
        return;
      }

      setLobbyError(null);
      setIsJoining(true);

      if (channelRef.current && supabase) {
        await supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }

      const displayNick = nickname.trim() || (isCreator ? 'OPERATOR-01' : 'GUEST');

      // OFFLINE / LOCAL MODE (starts clean with only the local player; use Dev Sandbox to add bots)
      if (!isSupabaseConfigured || !supabase) {
        const localPlayer: LobbyPlayer = {
          clientId,
          nickname: displayNick,
          subjectId: 'SUBJECT-A',
          colorId: localColorIdRef.current,
          isHost: true,
          joinedAt: Date.now(),
          isSimulated: false,
        };

        setRoomCode(cleanCode);
        saveActiveRoomSession({
          roomCode: cleanCode,
          nickname: displayNick,
          isCreator,
        });
        setLocalSubjectId('SUBJECT-A');
        setIsHost(true);
        setLobbyPlayers([localPlayer]);
        lobbyPlayersRef.current = [localPlayer];
        setIsJoining(false);
        setIsAutoReconnecting(false);
        return;
      }

      // SUPABASE REALTIME CHANNEL (BROADCAST & PRESENCE)
      const joinedAt = Date.now();
      presenceTrackMetaRef.current = { nickname: displayNick, joinedAt };
      const channel = supabase.channel(`alibi-room-${cleanCode}`, {
        config: {
          broadcast: { self: false },
          presence: { key: clientId },
        },
      });

      let duplicateRejected = false;

      // Removes a player cleanly from the active match (called immediately on voluntary leave,
      // or after the 15-second reconnect grace period expires if they don't come back).
      const finalizePlayerDisconnect = (leftId: SubjectId) => {
        if (sceneModeRef.current === 'lobby') return;
        if (!activeSeatsRef.current.includes(leftId)) return;

        const existingTimer = disconnectTimersRef.current[leftId];
        if (typeof existingTimer === 'number') {
          window.clearTimeout(existingTimer);
          delete disconnectTimersRef.current[leftId];
        }

        const nextActiveSeats = activeSeatsRef.current.filter((id) => id !== leftId);
        activeSeatsRef.current = nextActiveSeats;
        setActiveSeats(nextActiveSeats);

        const nextEliminated = eliminatedRef.current.filter((id) => id !== leftId);
        eliminatedRef.current = nextEliminated;
        setEliminatedSubjectIds(nextEliminated);

        const nextTurnOrder = turnOrderRef.current.filter((id) => id !== leftId);
        turnOrderRef.current = nextTurnOrder;
        setTurnOrder(nextTurnOrder);

        setVotes((prev) => {
          const next = { ...prev };
          delete next[leftId];
          for (const [voter, target] of Object.entries(next) as Array<[SubjectId, SubjectId]>) {
            if (target === leftId) delete next[voter];
          }
          votesRef.current = next;
          return next;
        });

        setSubjects((prev) => {
          const next = { ...prev };
          if (next[leftId]) {
            next[leftId] = {
              ...next[leftId],
              isLit: false,
              isTyping: false,
              status: 'STANDBY',
            };
          }
          return next;
        });

        const leftName = nicknamesBySubjectRef.current[leftId] ?? leftId;
        appendMessage({
          id: `left-${leftId}-${Date.now()}`,
          sender: 'SYSTEM',
          text: `${leftName} meninggalkan permainan.`,
          timestamp: formatElapsedTime(
            (performance.now() - sessionStartRef.current) / 1000
          ),
          isAlert: true,
        });

        if (isHostRef.current && sceneModeRef.current !== 'reveal') {
          const remainingAlive = nextActiveSeats.filter(
            (id) => !nextEliminated.includes(id)
          );
          const aliveSaboteurs = remainingAlive.filter((id) =>
            saboteurSubjectIdsRef.current.includes(id)
          );
          const aliveCrew = remainingAlive.filter(
            (id) => !saboteurSubjectIdsRef.current.includes(id)
          );

          if (aliveSaboteurs.length === 0 && remainingAlive.length > 0) {
            const scenario = activeCaseRef.current;
            const outcome: EndingOutcome = {
              winner: 'CREW',
              accusedSubjectId: leftId,
              actualSaboteurIds: saboteurSubjectIdsRef.current,
              actualJokerId: jokerSubjectIdRef.current,
              isCorrect: true,
              voteSummary: '(Impostor meninggalkan ruangan)',
              crewWord: scenario.crewWord,
              saboteurWord: scenario.saboteurWord,
            };
            applyEndingReveal(outcome);
            broadcastEvent('scene:reveal', { outcome });
          } else if (aliveSaboteurs.length >= aliveCrew.length && remainingAlive.length > 0) {
            const scenario = activeCaseRef.current;
            const outcome: EndingOutcome = {
              winner: 'SABOTEUR',
              accusedSubjectId: leftId,
              actualSaboteurIds: saboteurSubjectIdsRef.current,
              actualJokerId: jokerSubjectIdRef.current,
              isCorrect: false,
              voteSummary: `(${aliveSaboteurs.length} Saboteur vs ${aliveCrew.length} Crew)`,
              crewWord: scenario.crewWord,
              saboteurWord: scenario.saboteurWord,
            };
            applyEndingReveal(outcome);
            broadcastEvent('scene:reveal', { outcome });
          } else if (
            sceneModeRef.current === 'main' &&
            activeTurnRef.current === leftId
          ) {
            const nextSpeaker = nextTurnOrder[0] ?? remainingAlive[0] ?? null;
            const turnSeconds = getTurnDurationSeconds(
              nextActiveSeats.length,
              turnTimerPresetRef.current
            );
            const nextTurnPayload: TurnChangePayload = {
              turnOrder: nextTurnOrder,
              activeTurnSubjectId: nextSpeaker,
              turnTimer: turnSeconds,
              turnRound: turnRoundRef.current,
              totalTurnsCompleted: totalTurnsCompletedRef.current,
              votingReady: false,
            };
            applyTurnState(nextTurnPayload, false);
            broadcastEvent(
              'turn:change',
              nextTurnPayload as unknown as Record<string, unknown>
            );
          }
        }
      };

      channel.on('presence', { event: 'sync' }, () => {
        if (duplicateRejected) return;
        const state = channel.presenceState<PresencePayload>();

        // Anti-multi-tab check: ONLY reject if this same browser/device (same clientId) is already
        // in this room from a DIFFERENT tab (different tabId). Rapidly refreshing the SAME tab
        // shares the exact same tabId so it is NEVER falsely rejected!
        const myPresenceEntries = state[clientId];
        if (myPresenceEntries && myPresenceEntries.length > 1) {
          const otherTabEntries = myPresenceEntries.filter(
            (e) => e.tabId && e.tabId !== tabId
          );
          if (otherTabEntries.length > 0) {
            const earliestOtherJoinedAt = Math.min(
              ...otherTabEntries.map((e) => e.joinedAt)
            );
            if (joinedAt > earliestOtherJoinedAt) {
              duplicateRejected = true;
              void supabase?.removeChannel(channel);
              if (channelRef.current === channel) {
                channelRef.current = null;
              }
              setRoomCode(null);
              clearActiveRoomSession();
              setLobbyPlayers([]);
              setIsJoining(false);
              setIsAutoReconnecting(false);
              setLobbyError(
                'Perangkat/browser ini sudah bergabung di room ini pada tab lain.'
              );
              return;
            }
          }
        }

        const flat: PresencePayload[] = [];

        Object.values(state).forEach((entries) => {
          if (entries && entries.length > 0) {
            flat.push(entries[0]);
          }
        });

        flat.sort((a, b) => {
          if (a.joinedAt !== b.joinedAt) return a.joinedAt - b.joinedAt;
          return a.clientId.localeCompare(b.clientId);
        });

        const limited = flat.slice(0, SUBJECT_IDS.length);

        // Reject joining if an earlier player in the room already uses the same nickname (case-insensitive)
        if (sceneModeRef.current === 'lobby') {
          const myIndex = limited.findIndex((p) => p.clientId === clientId);
          if (myIndex > 0) {
            const myNorm = limited[myIndex].nickname.trim().toLowerCase();
            const hasEarlierSameName = limited
              .slice(0, myIndex)
              .some((p) => p.nickname.trim().toLowerCase() === myNorm);
            if (hasEarlierSameName) {
              duplicateRejected = true;
              void supabase?.removeChannel(channel);
              if (channelRef.current === channel) {
                channelRef.current = null;
              }
              setRoomCode(null);
              clearActiveRoomSession();
              setLobbyPlayers([]);
              setIsJoining(false);
              setIsAutoReconnecting(false);
              setLobbyError(
                `Nickname "${limited[myIndex].nickname}" sudah dipakai di room ini. Gunakan nama lain.`
              );
              return;
            }
          }
        }

        // Deterministic deduplication fallback in case two players ever hit JOIN at the exact same ms
        const seenNameCounts = new Map<string, number>();
        const inActiveMatch = sceneModeRef.current !== 'lobby';
        const usedSeats = new Set<SubjectId>();
        const usedColors = new Set<CharacterColorId>();

        const mapped: LobbyPlayer[] = limited.map((p, index) => {
          const baseName = p.nickname.trim() || `PLAYER-${index + 1}`;
          const norm = baseName.toLowerCase();
          const count = (seenNameCounts.get(norm) ?? 0) + 1;
          seenNameCounts.set(norm, count);
          const uniqueNick = count === 1 ? baseName : `${baseName} (${count})`;

          let seatId: SubjectId = SUBJECT_IDS[index];
          if (inActiveMatch) {
            const locked = lockedSeatByClientIdRef.current[p.clientId];
            if (locked && !usedSeats.has(locked)) {
              seatId = locked;
            } else {
              seatId =
                SUBJECT_IDS.find((id) => !usedSeats.has(id)) ?? SUBJECT_IDS[index];
            }
          }
          usedSeats.add(seatId);

          const preferredColor =
            p.colorId && isValidCharacterColorId(p.colorId)
              ? p.colorId
              : DEFAULT_SLOT_COLORS[seatId];
          const resolvedColor = pickFirstAvailableColor(usedColors, preferredColor);
          usedColors.add(resolvedColor);

          return {
            clientId: p.clientId,
            nickname: uniqueNick,
            subjectId: seatId,
            colorId: resolvedColor,
            isHost: index === 0,
            joinedAt: p.joinedAt,
          };
        });

        // Preserve any Dev Sandbox simulated bots alongside real Presence players (up to 12 seats total)
        const mergedWithBots: LobbyPlayer[] = [...mapped];
        if (devBotsRef.current.length > 0) {
          for (const bot of devBotsRef.current) {
            if (mergedWithBots.length >= SUBJECT_IDS.length) break;
            const lockedBotSeat = inActiveMatch
              ? lockedSeatByClientIdRef.current[bot.clientId]
              : undefined;
            const botSeat =
              lockedBotSeat && !usedSeats.has(lockedBotSeat)
                ? lockedBotSeat
                : SUBJECT_IDS.find((id) => !usedSeats.has(id));
            if (!botSeat) break;
            usedSeats.add(botSeat);
            const botColor = pickFirstAvailableColor(
              usedColors,
              bot.colorId ?? DEFAULT_SLOT_COLORS[botSeat]
            );
            usedColors.add(botColor);
            mergedWithBots.push({
              ...bot,
              subjectId: botSeat,
              colorId: botColor,
              isHost: false,
              isSimulated: true,
            });
          }
        }

        setLobbyPlayers(mergedWithBots);

        const me = mapped.find((p) => p.clientId === clientId);
        if (me) {
          if (!inActiveMatch) {
            setLocalSubjectId(me.subjectId);
          }
          if (me.colorId && me.colorId !== localColorIdRef.current) {
            localColorIdRef.current = me.colorId;
            setLocalColorId(me.colorId);
          }
          setIsHost(me.isHost);
        }

        // If Host is currently in an active match, notify any late-joining player in Lobby
        // so they stay safely in the Rooftop Lobby & automatically join on Next Round!
        if (inActiveMatch && isHostRef.current) {
          void channel.send({
            type: 'broadcast',
            event: 'room:status',
            payload: { inProgress: true },
          });
        }

        // 15-Second Grace Period for mid-game disconnects (e.g. accidental page refresh / brief signal drop):
        // - If a player returns within 15s, cancel their timer so they keep their seat & rejoin seamlessly!
        // - If they still haven't returned after 15s, remove them cleanly via finalizePlayerDisconnect().
        if (inActiveMatch && mergedWithBots.length > 0) {
          const presentSeats = new Set<SubjectId>(mergedWithBots.map((p) => p.subjectId));

          // Cancel pending disconnect timers for any seat that came back online!
          for (const seatId of presentSeats) {
            const pendingTimer = disconnectTimersRef.current[seatId];
            if (typeof pendingTimer === 'number') {
              window.clearTimeout(pendingTimer);
              delete disconnectTimersRef.current[seatId];
            }
          }

          // Start a 15s grace timer for any active seat currently missing from Presence
          const missingSeats = activeSeatsRef.current.filter(
            (id) => !presentSeats.has(id)
          );
          for (const missingId of missingSeats) {
            if (typeof disconnectTimersRef.current[missingId] === 'number') continue;
            disconnectTimersRef.current[missingId] = window.setTimeout(() => {
              delete disconnectTimersRef.current[missingId];
              const stillPresent = lobbyPlayersRef.current.some(
                (p) => p.subjectId === missingId
              );
              if (!stillPresent && sceneModeRef.current !== 'lobby') {
                finalizePlayerDisconnect(missingId);
              }
            }, RECONNECT_GRACE_MS);
          }
        }
      });

      // Immediate seat cleanup when a player intentionally clicks Leave Room
      channel.on('broadcast', { event: 'player:voluntary_leave' }, ({ payload }) => {
        const { clientId: leftClientId, subjectId: leftSeat } = payload as {
          clientId?: string;
          subjectId?: SubjectId;
        };
        const resolvedSeat =
          (leftClientId && lockedSeatByClientIdRef.current[leftClientId]) || leftSeat;
        if (resolvedSeat) {
          finalizePlayerDisconnect(resolvedSeat);
        }
      });

      // Mid-Game Rejoin Handshake:
      // - If the requester had a locked seat still active in this match (< 15s refresh), send full match snapshot!
      // - Otherwise, they are a new late-joiner -> keep them safely in Lobby until Next Round!
      channel.on('broadcast', { event: 'match:rejoin_request' }, ({ payload }) => {
        if (sceneModeRef.current === 'lobby') return;
        const { requesterClientId } = payload as { requesterClientId?: string };
        if (!requesterClientId || requesterClientId === clientId) return;

        // Host handles it; if Host itself was the one who refreshed, the earliest remaining in-game player replies!
        const inGamePlayers = lobbyPlayersRef.current.filter(
          (p) =>
            !p.isSimulated &&
            p.clientId !== requesterClientId &&
            Boolean(lockedSeatByClientIdRef.current[p.clientId])
        );
        const responderClientId = isHostRef.current
          ? clientId
          : inGamePlayers[0]?.clientId;
        if (responderClientId !== clientId) return;

        const lockedSeat = lockedSeatByClientIdRef.current[requesterClientId];
        if (lockedSeat && activeSeatsRef.current.includes(lockedSeat)) {
          // Cancel grace timer right away & send full state snapshot!
          const pendingTimer = disconnectTimersRef.current[lockedSeat];
          if (typeof pendingTimer === 'number') {
            window.clearTimeout(pendingTimer);
            delete disconnectTimersRef.current[lockedSeat];
          }
          void channel.send({
            type: 'broadcast',
            event: 'match:rejoin_snapshot',
            payload: {
              targetClientId: requesterClientId,
              gameMode: gameModeRef.current,
              sceneMode: sceneModeRef.current,
              activeCase: activeCaseRef.current,
              activeSeats: activeSeatsRef.current,
              turnOrder: turnOrderRef.current,
              saboteurSubjectIds: saboteurSubjectIdsRef.current,
              jokerSubjectId: jokerSubjectIdRef.current,
              eliminatedSubjectIds: eliminatedRef.current,
              cycle: cycleRef.current,
              turnRound: turnRoundRef.current,
              totalTurnsCompleted: totalTurnsCompletedRef.current,
              activeTurnSubjectId: activeTurnRef.current,
              turnTimer: turnTimerRef.current,
              votingReady: votingReadyRef.current,
              votingOpen: votingSessionActiveRef.current || votingOpenRef.current,
              votingTimeLeft: votingTimeLeftRef.current,
              votes: votesRef.current,
              votesRevealed: votesRevealedRef.current,
              messages: messagesRef.current.slice(-40),
              nicknamesBySubject: nicknamesBySubjectRef.current,
              colorsBySubject: colorsBySubjectRef.current,
              seatByClientId: lockedSeatByClientIdRef.current,
              turnTimerPreset: turnTimerPresetRef.current,
              skipSkillUsed: skipSkillUsedRef.current,
              skippedSubjectId: skippedSubjectIdRef.current,
              sabotageUsed: sabotageUsedRef.current,
            },
          });
        } else {
          void channel.send({
            type: 'broadcast',
            event: 'room:status',
            payload: { inProgress: true },
          });
        }
      });

      // Apply received Mid-Game Rejoin Snapshot and snap straight back into our chair!
      channel.on('broadcast', { event: 'match:rejoin_snapshot' }, ({ payload }) => {
        if (sceneModeRef.current !== 'lobby') return;
        const snap = payload as {
          targetClientId?: string;
          gameMode?: GameMode;
          sceneMode?: SceneMode;
          activeCase?: WordPairCase;
          activeSeats?: SubjectId[];
          turnOrder?: SubjectId[];
          saboteurSubjectIds?: SubjectId[];
          jokerSubjectId?: SubjectId | null;
          eliminatedSubjectIds?: SubjectId[];
          cycle?: number;
          turnRound?: number;
          totalTurnsCompleted?: number;
          activeTurnSubjectId?: SubjectId | null;
          turnTimer?: number;
          votingReady?: boolean;
          votingOpen?: boolean;
          votingTimeLeft?: number;
          votes?: VoteMap;
          votesRevealed?: boolean;
          messages?: ChatMessage[];
          nicknamesBySubject?: Partial<Record<SubjectId, string>>;
          colorsBySubject?: Partial<Record<SubjectId, CharacterColorId>>;
          seatByClientId?: Record<string, SubjectId>;
          turnTimerPreset?: TurnTimerPreset;
          skipSkillUsed?: boolean;
          skippedSubjectId?: SubjectId | null;
          sabotageUsed?: boolean;
        };

        if (snap.targetClientId !== clientId || !snap.activeCase || !snap.activeSeats) return;

        if (snap.seatByClientId) {
          lockedSeatByClientIdRef.current = { ...snap.seatByClientId };
          const mySeat = snap.seatByClientId[clientId];
          if (mySeat) {
            localSubjectIdRef.current = mySeat;
            setLocalSubjectId(mySeat);
          }
        }
        if (snap.gameMode === 'hunt' || snap.gameMode === 'alibi') {
          gameModeRef.current = snap.gameMode;
          setGameMode(snap.gameMode);
        }
        if (snap.nicknamesBySubject) {
          setNicknamesBySubject((prev) => ({ ...prev, ...snap.nicknamesBySubject }));
        }
        if (snap.colorsBySubject) {
          setColorsBySubject((prev) => ({ ...prev, ...snap.colorsBySubject }));
        }
        if (typeof snap.turnTimerPreset === 'number') {
          setTurnTimerPreset(snap.turnTimerPreset);
        }

        activeCaseRef.current = snap.activeCase;
        setActiveCase(snap.activeCase);
        activeSeatsRef.current = snap.activeSeats;
        setActiveSeats(snap.activeSeats);
        if (snap.turnOrder) {
          turnOrderRef.current = snap.turnOrder;
          setTurnOrder(snap.turnOrder);
        }
        if (snap.saboteurSubjectIds) {
          saboteurSubjectIdsRef.current = snap.saboteurSubjectIds;
          setSaboteurSubjectIds(snap.saboteurSubjectIds);
        }
        jokerSubjectIdRef.current = snap.jokerSubjectId ?? null;
        setJokerSubjectId(snap.jokerSubjectId ?? null);
        const elim = snap.eliminatedSubjectIds ?? [];
        eliminatedRef.current = elim;
        setEliminatedSubjectIds(elim);

        const nextCycle = snap.cycle ?? 1;
        cycleRef.current = nextCycle;
        setCycle(nextCycle);
        setTurnRound(snap.turnRound ?? 1);
        setTotalTurnsCompleted(snap.totalTurnsCompleted ?? 0);
        setActiveTurnSubjectId(snap.activeTurnSubjectId ?? null);
        setTurnTimer(snap.turnTimer ?? 45);
        setVotingReady(Boolean(snap.votingReady));
        votingOpenRef.current = Boolean(snap.votingOpen);
        votingSessionActiveRef.current = Boolean(snap.votingOpen);
        setVotingOpen(Boolean(snap.votingOpen));
        setVotingSessionActive(Boolean(snap.votingOpen));
        if (snap.votingOpen) {
          votingOpenedCycleRef.current = nextCycle;
        }
        setVotingTimeLeft(snap.votingTimeLeft ?? 30);
        const nextVotes = snap.votes ?? {};
        votesRef.current = nextVotes;
        setVotes(nextVotes);
        setVotesRevealed(Boolean(snap.votesRevealed));
        setSkipSkillUsed(Boolean(snap.skipSkillUsed));
        setSkippedSubjectId(snap.skippedSubjectId ?? null);
        setSabotageUsed(Boolean(snap.sabotageUsed));
        if (Array.isArray(snap.messages)) {
          setMessages(snap.messages);
        }

        setSubjects(() => {
          const next = createInitialSubjects(false);
          for (const id of snap.activeSeats!) {
            if (next[id]) {
              next[id] = { ...next[id], isLit: true, status: 'ONLINE' };
            }
          }
          return next;
        });
        setIntroTimeline({
          elapsed: INTRO_DURATION_SECONDS,
          doorOpenProgress: 1,
          litCount: snap.activeSeats.length,
          subtitleVisible: false,
          completed: true,
        });
        dismissRoleReveal();
        setMatchInProgressInRoom(false);
        setIsAutoReconnecting(false);

        const restoredScene: SceneMode =
          snap.sceneMode && snap.sceneMode !== 'lobby' && snap.sceneMode !== 'intro'
            ? snap.sceneMode
            : 'main';
        sceneModeRef.current = restoredScene;
        setSceneMode(restoredScene);
      });

      channel.on('broadcast', { event: 'lobby:move' }, ({ payload }) => {
        const { subjectId, transform } = payload as {
          subjectId: SubjectId;
          transform: LobbyTransform;
        };
        if (subjectId && transform) {
          remoteLobbyTransformsRef.current[subjectId] = transform;
        }
      });

      channel.on('broadcast', { event: 'lobby:chat' }, ({ payload }) => {
        const msg = payload as LobbyChatMessage;
        if (!msg?.id || !msg?.text) return;
        setLobbyChatMessages((prev) => [...prev.slice(-39), msg]);
        pushLobbyBubble(msg.senderId, msg.text);
        audioEngine.playMessagePing(false);
      });

      channel.on('broadcast', { event: 'lobby:emote' }, ({ payload }) => {
        const { subjectId, label } = payload as { subjectId: SubjectId; label: string };
        if (!subjectId || !label) return;
        pushLobbyBubble(subjectId, label);
        audioEngine.playEmotePing();
      });

      channel.on('broadcast', { event: 'lobby:color' }, ({ payload }) => {
        const { clientId: senderClientId, subjectId, colorId } = payload as {
          clientId?: string;
          subjectId?: SubjectId;
          colorId?: CharacterColorId;
        };
        if (!colorId || !isValidCharacterColorId(colorId)) return;
        setLobbyPlayers((prev) =>
          prev.map((p) =>
            (senderClientId && p.clientId === senderClientId) ||
            (subjectId && p.subjectId === subjectId)
              ? { ...p, colorId }
              : p
          )
        );
        if (subjectId) {
          setColorsBySubject((prev) => ({ ...prev, [subjectId]: colorId }));
        }
      });

      channel.on('broadcast', { event: 'room:kick' }, ({ payload }) => {
        const { targetClientId } = payload as { targetClientId?: string };
        if (!targetClientId) return;
        if (targetClientId === clientId) {
          leaveRoom();
          setLobbyError('Kamu telah dikeluarkan (kick) oleh Host dari room.');
        }
      });

      channel.on('broadcast', { event: 'game:start' }, ({ payload }) => {
        const {
          gameMode: syncedGameMode,
          caseId,
          caseData,
          seats,
          shuffledOrder,
          chosenSaboteurs,
          chosenJoker,
          rosterNicknames,
          rosterColors,
          seatByClientId,
          turnTimerPreset: syncedTimerPreset,
          enableRoleRevealAnim: syncedRoleRevealAnim,
        } = payload as {
          gameMode?: GameMode;
          caseId: string;
          caseData?: WordPairCase;
          seats: SubjectId[];
          shuffledOrder?: SubjectId[];
          chosenSaboteurs: SubjectId[];
          chosenJoker?: SubjectId | null;
          rosterNicknames?: Partial<Record<SubjectId, string>>;
          rosterColors?: Partial<Record<SubjectId, CharacterColorId>>;
          seatByClientId?: Record<string, SubjectId>;
          turnTimerPreset?: TurnTimerPreset;
          enableRoleRevealAnim?: boolean;
        };
        if (typeof syncedRoleRevealAnim === 'boolean') {
          enableRoleRevealAnimRef.current = syncedRoleRevealAnim;
          setEnableRoleRevealAnim(syncedRoleRevealAnim);
        }
        const nextMode: GameMode = syncedGameMode === 'hunt' ? 'hunt' : 'alibi';
        setGameMode(nextMode);
        const resolvedCase =
          caseData && typeof caseData.crewWord === 'string' && typeof caseData.saboteurWord === 'string'
            ? caseData
            : getWordPairById(caseId);
        applyStartMatch(
          resolvedCase,
          seats,
          shuffledOrder && shuffledOrder.length > 0 ? shuffledOrder : seats,
          chosenSaboteurs,
          chosenJoker ?? null,
          rosterNicknames,
          nextMode === 'hunt',
          seatByClientId,
          syncedTimerPreset,
          rosterColors
        );
      });

      channel.on('broadcast', { event: 'game:next_round' }, ({ payload }) => {
        const {
          gameMode: syncedGameMode,
          caseId,
          caseData,
          seats,
          shuffledOrder,
          chosenSaboteurs,
          chosenJoker,
          rosterNicknames,
          rosterColors,
          seatByClientId,
          turnTimerPreset: syncedTimerPreset,
          enableRoleRevealAnim: syncedRoleRevealAnim,
        } = payload as {
          gameMode?: GameMode;
          caseId: string;
          caseData?: WordPairCase;
          seats: SubjectId[];
          shuffledOrder?: SubjectId[];
          chosenSaboteurs: SubjectId[];
          chosenJoker?: SubjectId | null;
          rosterNicknames?: Partial<Record<SubjectId, string>>;
          rosterColors?: Partial<Record<SubjectId, CharacterColorId>>;
          seatByClientId?: Record<string, SubjectId>;
          turnTimerPreset?: TurnTimerPreset;
          enableRoleRevealAnim?: boolean;
        };
        if (typeof syncedRoleRevealAnim === 'boolean') {
          enableRoleRevealAnimRef.current = syncedRoleRevealAnim;
          setEnableRoleRevealAnim(syncedRoleRevealAnim);
        }
        if (syncedGameMode === 'hunt' || syncedGameMode === 'alibi') {
          setGameMode(syncedGameMode);
        }
        const resolvedCase =
          caseData && typeof caseData.crewWord === 'string' && typeof caseData.saboteurWord === 'string'
            ? caseData
            : getWordPairById(caseId);
        applyStartMatch(
          resolvedCase,
          seats,
          shuffledOrder && shuffledOrder.length > 0 ? shuffledOrder : seats,
          chosenSaboteurs,
          chosenJoker ?? null,
          rosterNicknames,
          true,
          seatByClientId,
          syncedTimerPreset,
          rosterColors
        );
      });

      channel.on('broadcast', { event: 'room:status' }, ({ payload }) => {
        const { inProgress } = payload as { inProgress?: boolean };
        if (sceneModeRef.current === 'lobby') {
          setMatchInProgressInRoom(Boolean(inProgress));
        }
      });

      channel.on('broadcast', { event: 'game:return_lobby' }, () => {
        setMatchInProgressInRoom(false);
        applyReturnToRoomLobby();
      });

      // Mid-game match events: IGNORE for late-joiners waiting in Lobby so they stay cleanly in Lobby until Next Round!
      channel.on('broadcast', { event: 'turn:change' }, ({ payload }) => {
        if (sceneModeRef.current === 'lobby') {
          setMatchInProgressInRoom(true);
          return;
        }
        const turnPayload = payload as TurnChangePayload;
        applyTurnState(turnPayload, turnPayload.votingReady);
      });

      channel.on('broadcast', { event: 'saboteur:sabotage' }, ({ payload }) => {
        if (sceneModeRef.current === 'lobby') {
          setMatchInProgressInRoom(true);
          return;
        }
        const { fakeLogText } = payload as { fakeLogText: string };
        applySabotageGlitch(fakeLogText);
      });

      channel.on('broadcast', { event: 'saboteur:skip' }, ({ payload }) => {
        if (sceneModeRef.current === 'lobby') {
          setMatchInProgressInRoom(true);
          return;
        }
        const { targetId } = payload as { targetId: SubjectId };
        setSkipSkillUsed(true);
        setSkippedSubjectId(targetId);
      });

      channel.on('broadcast', { event: 'cycle:vote_tied' }, () => {
        if (sceneModeRef.current === 'lobby') {
          setMatchInProgressInRoom(true);
          return;
        }
        applyVoteTiedCutscene();
      });

      channel.on('broadcast', { event: 'cycle:new_word' }, ({ payload }) => {
        if (sceneModeRef.current === 'lobby') {
          setMatchInProgressInRoom(true);
          return;
        }
        const { caseId, caseData } = payload as {
          caseId: string;
          caseData?: WordPairCase;
        };
        if (!caseId && !caseData) return;
        const nextWordPair =
          caseData && typeof caseData.crewWord === 'string' && typeof caseData.saboteurWord === 'string'
            ? caseData
            : getWordPairById(caseId);
        recordUsedScenarioTokens(nextWordPair);
        activeCaseRef.current = nextWordPair;
        setActiveCase(nextWordPair);
        setWordRevealPulseId((n) => n + 1);
      });

      channel.on('broadcast', { event: 'cycle:wrong_vote' }, ({ payload }) => {
        if (sceneModeRef.current === 'lobby') {
          setMatchInProgressInRoom(true);
          return;
        }
        const { votedOutId, nextEliminated, wasSaboteur, leadsToSaboteurWin } = payload as {
          votedOutId: SubjectId;
          nextEliminated: SubjectId[];
          wasSaboteur?: boolean;
          leadsToSaboteurWin?: boolean;
        };
        applyWrongVoteCutscene(
          votedOutId,
          nextEliminated,
          Boolean(wasSaboteur),
          Boolean(leadsToSaboteurWin)
        );
      });

      channel.on('broadcast', { event: 'cycle:midnight_kill' }, ({ payload }) => {
        if (sceneModeRef.current === 'lobby') {
          setMatchInProgressInRoom(true);
          return;
        }
        const { votedOutId, nextEliminated, wasSaboteur } = payload as {
          votedOutId: SubjectId;
          nextEliminated: SubjectId[];
          wasSaboteur?: boolean;
        };
        applyEnterMidnightKill(votedOutId, nextEliminated, Boolean(wasSaboteur));
      });

      channel.on('broadcast', { event: 'saboteur:kill' }, ({ payload }) => {
        if (sceneModeRef.current === 'lobby') {
          setMatchInProgressInRoom(true);
          return;
        }
        const { victimId } = payload as { victimId: SubjectId | null };
        applySaboteurKillResult(victimId ?? null);
      });

      channel.on('broadcast', { event: 'scene:main' }, () => {
        if (sceneModeRef.current === 'lobby') {
          setMatchInProgressInRoom(true);
          return;
        }
        applyMainView();
      });

      channel.on('broadcast', { event: 'scene:flag' }, ({ payload }) => {
        if (sceneModeRef.current === 'lobby') {
          setMatchInProgressInRoom(true);
          return;
        }
        const { targetSubjectId, flaggedBy } = payload as {
          targetSubjectId: SubjectId;
          flaggedBy?: SubjectId;
        };
        applyEmergencySpotlight(targetSubjectId, flaggedBy);
      });

      channel.on('broadcast', { event: 'scene:reveal' }, ({ payload }) => {
        if (sceneModeRef.current === 'lobby') {
          setMatchInProgressInRoom(true);
          return;
        }
        const { outcome } = payload as { outcome: EndingOutcome };
        applyEndingReveal(outcome);
      });

      channel.on('broadcast', { event: 'vote:request_reveal' }, ({ payload }) => {
        if (!isHostRef.current || sceneModeRef.current === 'lobby') return;
        const { targetOverride, forceImmediate } = (payload ?? {}) as {
          targetOverride?: SubjectId;
          forceImmediate?: boolean;
        };
        resolveAndBroadcastEnding(targetOverride, Boolean(forceImmediate));
      });

      channel.on('broadcast', { event: 'subject:typing' }, ({ payload }) => {
        if (sceneModeRef.current === 'lobby') return;
        const { subjectId, isTyping } = payload as {
          subjectId: SubjectId;
          isTyping: boolean;
        };
        setSubjects((prev) => ({
          ...prev,
          [subjectId]: {
            ...prev[subjectId],
            isTyping,
            status: isTyping ? 'TRANSMITTING' : 'ONLINE',
          },
        }));
      });

      channel.on('broadcast', { event: 'chat:message' }, ({ payload }) => {
        if (sceneModeRef.current === 'lobby') {
          setMatchInProgressInRoom(true);
          return;
        }
        const msg = payload as ChatMessage;
        appendMessage(msg);
      });

      channel.on('broadcast', { event: 'vote:open' }, ({ payload }) => {
        if (sceneModeRef.current === 'lobby') {
          setMatchInProgressInRoom(true);
          return;
        }
        const { open, votingTimeLeft: syncedTime } = payload as {
          open: boolean;
          votingTimeLeft?: number;
        };
        if (open) {
          if (sceneModeRef.current !== 'main' && sceneModeRef.current !== 'emergency') {
            return;
          }
          // If voting session for this cycle is already active, NEVER wipe votes/timer!
          // Simply ensure the modal is visible if not already open.
          if (votingOpenedCycleRef.current === cycleRef.current) {
            votingSessionActiveRef.current = true;
            setVotingSessionActive(true);
            if (!votingOpenRef.current) {
              votingOpenRef.current = true;
              setVotingOpen(true);
            }
            return;
          }
          votingOpenedCycleRef.current = cycleRef.current;
          votingSessionActiveRef.current = true;
          votingOpenRef.current = true;
          setVotingSessionActive(true);
          setVotingOpen(true);
          votesRef.current = {};
          setVotes({});
          setVotesRevealed(false);
          setVotingCountdown(null);
          setVotingTimeLeft(syncedTime ?? 30);
          setResolveCountdown(null);
          hasResolvedVoteRef.current = false;
          voteRevealBroadcastedRef.current = false;
        }
        // NOTE: Closing VotingPanel (open === false) is strictly LOCAL per player so one
        // player peeking at chat never force-closes VotingPanel for everyone else!
      });

      channel.on('broadcast', { event: 'vote:cast' }, ({ payload }) => {
        if (sceneModeRef.current === 'lobby') return;
        const { voterId, voterClientId, targetId } = payload as {
          voterId: SubjectId;
          voterClientId?: string;
          targetId: SubjectId;
        };
        // Resolve canonical voter seat from Host's locked clientId map so no seat collision can overwrite another player's vote!
        const canonicalVoter =
          (voterClientId && lockedSeatByClientIdRef.current[voterClientId]) || voterId;
        if (!canonicalVoter || !targetId) return;
        // Never allow another client's broadcast to overwrite our own local vote!
        const mySeat = lockedSeatByClientIdRef.current[clientId] ?? localSubjectIdRef.current;
        if (voterClientId && voterClientId !== clientId && canonicalVoter === mySeat) {
          return;
        }
        // Ignore self-votes or votes for/by eliminated seats
        if (
          canonicalVoter === targetId ||
          eliminatedRef.current.includes(canonicalVoter) ||
          eliminatedRef.current.includes(targetId)
        ) {
          return;
        }
        setVotes((prev) => {
          const next = { ...prev, [canonicalVoter]: targetId };
          votesRef.current = next;
          return next;
        });
      });

      channel.on('broadcast', { event: 'vote:reveal_tally' }, () => {
        if (sceneModeRef.current === 'lobby') return;
        setVotesRevealed(true);
      });

      channel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            clientId,
            tabId,
            nickname: displayNick,
            joinedAt,
            colorId: localColorIdRef.current,
          } satisfies PresencePayload);
          channelRef.current = channel;
          setRoomCode(cleanCode);
          saveActiveRoomSession({
            roomCode: cleanCode,
            nickname: displayNick,
            isCreator,
          });
          setIsJoining(false);
          setIsAutoReconnecting(false);

          // Ask active match (if any) whether we are a reconnecting seat (<15s) or a new late-joiner
          void channel.send({
            type: 'broadcast',
            event: 'match:rejoin_request',
            payload: { requesterClientId: clientId },
          });
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setLobbyError(
            'Gagal terhubung ke Supabase Realtime. Periksa konfigurasi .env Anda.'
          );
          setIsJoining(false);
          setIsAutoReconnecting(false);
        }
      });
    },
    [
      appendMessage,
      applyEmergencySpotlight,
      applyEndingReveal,
      applyEnterMidnightKill,
      applyMainView,
      applyReturnToRoomLobby,
      applySabotageGlitch,
      applySaboteurKillResult,
      applyStartMatch,
      applyTurnState,
      applyVoteTiedCutscene,
      applyWrongVoteCutscene,
      clientId,
      leaveRoom,
      pushLobbyBubble,
      resolveAndBroadcastEnding,
    ]
  );

  // Host kicks any non-host player (or Dev bot) out of the room
  const kickPlayer = useCallback(
    (targetClientId: string) => {
      if (!isHostRef.current || !targetClientId || targetClientId === clientId) return;
      const target = lobbyPlayersRef.current.find((p) => p.clientId === targetClientId);
      if (!target) return;

      if (target.isSimulated) {
        devBotsRef.current = devBotsRef.current.filter((b) => b.clientId !== targetClientId);
        const remaining = lobbyPlayersRef.current.filter((p) => p.clientId !== targetClientId);
        lobbyPlayersRef.current = remaining;
        setLobbyPlayers(remaining);
        return;
      }

      broadcastEvent('room:kick', { targetClientId });
      const remaining = lobbyPlayersRef.current.filter((p) => p.clientId !== targetClientId);
      lobbyPlayersRef.current = remaining;
      setLobbyPlayers(remaining);
    },
    [broadcastEvent, clientId]
  );

  const createRoom = useCallback(
    async (nickname: string) => {
      audioEngine.unlock();
      const code = generateRoomCode();
      await connectToRoom(code, nickname, true);
    },
    [connectToRoom]
  );

  const joinRoom = useCallback(
    async (code: string, nickname: string) => {
      audioEngine.unlock();
      await connectToRoom(code, nickname, false);
    },
    [connectToRoom]
  );

  // Auto-reconnect into the last active room on browser refresh / PWA reload
  const hasAutoReconnectedRef = useRef(false);
  useEffect(() => {
    if (hasAutoReconnectedRef.current) return;
    hasAutoReconnectedRef.current = true;
    const saved = loadSavedRoomSession();
    if (saved) {
      void connectToRoom(saved.roomCode, saved.nickname, saved.isCreator);
    } else {
      setIsAutoReconnecting(false);
    }
  }, [connectToRoom]);

  // Cleanly untrack presence on page unload/refresh so stale socket clears immediately
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (channelRef.current) {
        void channelRef.current.untrack();
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);
    };
  }, []);

  useEffect(() => {
    return () => {
      clearSoloTimers();
      if (killAnnouncementTimeoutRef.current) {
        window.clearTimeout(killAnnouncementTimeoutRef.current);
      }
      if (cinematicTimeoutRef.current) {
        window.clearTimeout(cinematicTimeoutRef.current);
      }
      if (revealDelayTimeoutRef.current) {
        window.clearTimeout(revealDelayTimeoutRef.current);
      }
      audioEngine.stopEmergencyLoop();
      audioEngine.stopMidnightHeartbeat();
      audioEngine.stopAmbience();
      if (channelRef.current && supabase) {
        void supabase.removeChannel(channelRef.current);
      }
    };
  }, [clearSoloTimers]);

  const startProtocol = useCallback((skipIntro = false) => {
    if (!isHost) return;
    const currentPlayers = lobbyPlayersRef.current;
    if (currentPlayers.length < MIN_PLAYERS) {
      setLobbyError(`Minimal ${MIN_PLAYERS} pemain untuk memulai game.`);
      return;
    }

    setLobbyError(null);
    audioEngine.unlock();

    const seats: SubjectId[] = currentPlayers.map((p) => p.subjectId);

    const rosterNicknames: Partial<Record<SubjectId, string>> = {};
    const rosterColors: Partial<Record<SubjectId, CharacterColorId>> = {};
    const seatByClientId: Record<string, SubjectId> = {};
    for (const p of currentPlayers) {
      seatByClientId[p.clientId] = p.subjectId;
      const clean = p.nickname.trim();
      if (clean) rosterNicknames[p.subjectId] = clean;
      if (p.colorId) rosterColors[p.subjectId] = p.colorId;
    }

    const chosenCase = pickNextSessionCase(selectedCategory);
    const saboteurCount = getSaboteurCount(seats.length);
    const mySeat = currentPlayers.find((p) => p.clientId === clientId)?.subjectId ?? localSubjectId;

    let chosenSaboteurs = shuffleSubjects(seats).slice(0, saboteurCount);
    let chosenJoker: SubjectId | null = null;

    if (devForcedRole === 'SABOTEUR') {
      const others = shuffleSubjects(seats.filter((id) => id !== mySeat));
      chosenSaboteurs = [mySeat, ...others.slice(0, Math.max(0, saboteurCount - 1))];
    } else if (devForcedRole === 'CREW') {
      const others = shuffleSubjects(seats.filter((id) => id !== mySeat));
      chosenSaboteurs = others.slice(0, Math.min(saboteurCount, others.length));
    } else if (devForcedRole === 'JOKER') {
      const others = shuffleSubjects(seats.filter((id) => id !== mySeat));
      chosenSaboteurs = others.slice(0, Math.min(saboteurCount, others.length));
      chosenJoker = mySeat;
    }

    if (!chosenJoker && enableJokerRole && seats.length >= 4) {
      const nonSaboteur = seats.filter(
        (id) => !chosenSaboteurs.includes(id) && (devForcedRole !== 'CREW' || id !== mySeat)
      );
      chosenJoker = nonSaboteur[Math.floor(Math.random() * nonSaboteur.length)] ?? null;
    }

    const shuffledOrder = shuffleTurnOrderFair(seats, chosenSaboteurs);

    const effectiveSkipIntro = skipIntro || gameMode === 'hunt';

    applyStartMatch(
      chosenCase,
      seats,
      shuffledOrder,
      chosenSaboteurs,
      chosenJoker,
      rosterNicknames,
      effectiveSkipIntro,
      seatByClientId,
      turnTimerPreset,
      rosterColors
    );
    broadcastEvent(effectiveSkipIntro ? 'game:next_round' : 'game:start', {
      gameMode,
      caseId: chosenCase.id,
      caseData: chosenCase,
      seats,
      shuffledOrder,
      chosenSaboteurs,
      chosenJoker,
      rosterNicknames,
      rosterColors,
      seatByClientId,
      turnTimerPreset,
      enableRoleRevealAnim,
    });
  }, [
    applyStartMatch,
    broadcastEvent,
    clientId,
    devForcedRole,
    enableJokerRole,
    enableRoleRevealAnim,
    gameMode,
    isHost,
    localSubjectId,
    pickNextSessionCase,
    selectedCategory,
    turnTimerPreset,
  ]);

  // Host starts a brand-new round directly from Ending Reveal without returning to Lobby
  const startNextRound = useCallback(() => {
    if (!isHost) return;
    const currentPlayers = lobbyPlayersRef.current;
    if (currentPlayers.length < MIN_PLAYERS) {
      setLobbyError(`Minimal ${MIN_PLAYERS} pemain untuk memulai ronde baru.`);
      return;
    }

    setLobbyError(null);
    audioEngine.unlock();
    audioEngine.playUiConfirm();

    const seats: SubjectId[] = currentPlayers.map((p) => p.subjectId);

    const rosterNicknames: Partial<Record<SubjectId, string>> = {
      ...nicknamesBySubjectRef.current,
    };
    const rosterColors: Partial<Record<SubjectId, CharacterColorId>> = {
      ...colorsBySubjectRef.current,
    };
    const seatByClientId: Record<string, SubjectId> = {};
    for (const p of currentPlayers) {
      seatByClientId[p.clientId] = p.subjectId;
      const clean = p.nickname.trim();
      if (clean) rosterNicknames[p.subjectId] = clean;
      if (p.colorId) rosterColors[p.subjectId] = p.colorId;
    }

    const chosenCase = pickNextSessionCase(
      selectedCategory,
      activeCaseRef.current.id
    );

    const saboteurCount = getSaboteurCount(seats.length);
    const mySeat = currentPlayers.find((p) => p.clientId === clientId)?.subjectId ?? localSubjectId;

    let chosenSaboteurs = shuffleSubjects(seats).slice(0, saboteurCount);
    let chosenJoker: SubjectId | null = null;

    if (devForcedRole === 'SABOTEUR') {
      const others = shuffleSubjects(seats.filter((id) => id !== mySeat));
      chosenSaboteurs = [mySeat, ...others.slice(0, Math.max(0, saboteurCount - 1))];
    } else if (devForcedRole === 'CREW') {
      const others = shuffleSubjects(seats.filter((id) => id !== mySeat));
      chosenSaboteurs = others.slice(0, Math.min(saboteurCount, others.length));
    } else if (devForcedRole === 'JOKER') {
      const others = shuffleSubjects(seats.filter((id) => id !== mySeat));
      chosenSaboteurs = others.slice(0, Math.min(saboteurCount, others.length));
      chosenJoker = mySeat;
    }

    if (!chosenJoker && enableJokerRole && seats.length >= 4) {
      const nonSaboteur = seats.filter(
        (id) => !chosenSaboteurs.includes(id) && (devForcedRole !== 'CREW' || id !== mySeat)
      );
      chosenJoker = nonSaboteur[Math.floor(Math.random() * nonSaboteur.length)] ?? null;
    }

    const shuffledOrder = shuffleTurnOrderFair(seats, chosenSaboteurs);

    applyStartMatch(
      chosenCase,
      seats,
      shuffledOrder,
      chosenSaboteurs,
      chosenJoker,
      rosterNicknames,
      true,
      seatByClientId,
      turnTimerPreset,
      rosterColors
    );
    broadcastEvent('game:next_round', {
      gameMode,
      caseId: chosenCase.id,
      caseData: chosenCase,
      seats,
      shuffledOrder,
      chosenSaboteurs,
      chosenJoker,
      rosterNicknames,
      rosterColors,
      seatByClientId,
      turnTimerPreset,
      enableRoleRevealAnim,
    });
  }, [applyStartMatch, broadcastEvent, enableJokerRole, enableRoleRevealAnim, gameMode, isHost, selectedCategory, turnTimerPreset]);

  const triggerReplayIntro = useCallback(() => {
    audioEngine.unlock();
    if (isHost) {
      startProtocol();
    }
  }, [isHost, startProtocol]);

  const triggerMainView = useCallback(() => {
    applyMainView();
    broadcastEvent('scene:main', { triggeredBy: localSubjectId });
  }, [applyMainView, broadcastEvent, localSubjectId]);

  const triggerEmergencySpotlight = useCallback(
    (target: SubjectId = 'SUBJECT-C') => {
      audioEngine.unlock();
      applyEmergencySpotlight(target, localSubjectId);
      broadcastEvent('scene:flag', {
        targetSubjectId: target,
        flaggedBy: localSubjectId,
      });

      // In offline solo demo mode, let a simulated subject react naturally to being FLAGGED
      if (connectionMode === 'offline') {
        const flaggedPlayer = lobbyPlayersRef.current.find((p) => p.subjectId === target);
        const responder =
          flaggedPlayer?.isSimulated && !eliminatedRef.current.includes(target)
            ? target
            : lobbyPlayersRef.current.find(
                (p) =>
                  p.isSimulated &&
                  !eliminatedRef.current.includes(p.subjectId) &&
                  p.subjectId !== localSubjectId
              )?.subjectId;

        if (responder) {
          const timer = window.setTimeout(async () => {
            if (sceneModeRef.current !== 'emergency') return;
            const pair = activeCaseRef.current;
            const assignedWord =
              saboteurSubjectIdsRef.current.includes(responder)
                ? pair.saboteurWord
                : pair.crewWord;
            const promptText =
              pair.prompts[(cycleRef.current - 1) % pair.prompts.length] ?? pair.prompts[0];

            const reply = await generateParasiteReply({
              botSubjectId: responder,
              assignedWord,
              wordPair: pair,
              currentPrompt: promptText,
              cycle: cycleRef.current,
              recentMessages: messagesRef.current,
              context:
                responder === target
                  ? { type: 'flagged-self', flaggedBy: localSubjectId }
                  : { type: 'flagged-other', targetId: target, flaggedBy: localSubjectId },
            });

            if (sceneModeRef.current !== 'emergency') return;
            appendMessage({
              id: `solo-flag-reply-${responder}-${Date.now()}`,
              sender: responder,
              text: reply,
              timestamp: formatElapsedTime(
                (performance.now() - sessionStartRef.current) / 1000
              ),
            });
          }, 1500);
          soloSimTimerRef.current.push(timer);
        }
      }
    },
    [appendMessage, applyEmergencySpotlight, broadcastEvent, connectionMode, localSubjectId]
  );

  const triggerRevealGlitch = useCallback(
    (target?: SubjectId) => {
      audioEngine.unlock();
      if (isHostRef.current) {
        resolveAndBroadcastEnding(target, true);
      } else {
        broadcastEvent('vote:request_reveal', {
          targetOverride: target,
          forceImmediate: true,
        });
      }
    },
    [broadcastEvent, resolveAndBroadcastEnding]
  );

  const triggerSabotageLog = useCallback(() => {
    if (sabotageUsed || isSpectator) return;
    audioEngine.unlock();
    setSabotageUsed(true);
    const fakeLogText =
      '[SYSTEM GLITCH] Interferensi sinyal terdeteksi di ruang lounge — layar terdistorsi sesaat.';
    applySabotageGlitch(fakeLogText);
    broadcastEvent('saboteur:sabotage', { fakeLogText });
  }, [applySabotageGlitch, broadcastEvent, isSpectator, sabotageUsed]);

  // Round-2 Saboteur-only 1x SIGNAL JAM (SKIP TURN) — supports SELF-SKIP!
  const triggerSignalJam = useCallback(
    (targetId: SubjectId) => {
      if (
        localRole !== 'SABOTEUR' ||
        isSpectator ||
        skipSkillUsed ||
        turnRound !== 2 ||
        votingReady
      ) {
        return;
      }
      audioEngine.unlock();
      setSkipSkillUsed(true);
      setSkippedSubjectId(targetId);
      broadcastEvent('saboteur:skip', { targetId });
    },
    [broadcastEvent, isSpectator, localRole, skipSkillUsed, turnRound, votingReady]
  );

  // Eligible living targets whose Round-2 turn hasn't finished yet (including SELF-SKIP)
  const eligibleSkipTargets = useMemo<SubjectId[]>(() => {
    if (turnRound !== 2 || votingReady || sceneMode !== 'main') return [];
    const aliveOrdered = turnOrder.filter((id) => !eliminatedSubjectIds.includes(id));
    const currentIndexInRound2 = Math.max(0, totalTurnsCompleted - aliveOrdered.length);
    return aliveOrdered.slice(currentIndexInRound2);
  }, [eliminatedSubjectIds, sceneMode, totalTurnsCompleted, turnOrder, turnRound, votingReady]);

  const sendLobbyChat = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      audioEngine.unlock();
      audioEngine.playMessagePing(false);

      const msg: LobbyChatMessage = {
        id: `lobby-chat-${localSubjectId}-${Date.now()}`,
        senderId: localSubjectId,
        senderName: getNicknameForSubject(localSubjectId),
        text: trimmed.slice(0, 140),
      };

      setLobbyChatMessages((prev) => [...prev.slice(-39), msg]);
      pushLobbyBubble(localSubjectId, msg.text);
      broadcastEvent('lobby:chat', msg as unknown as Record<string, unknown>);
    },
    [broadcastEvent, getNicknameForSubject, localSubjectId, pushLobbyBubble]
  );

  const sendLobbyEmote = useCallback(
    (label: string) => {
      const clean = label.trim();
      if (!clean) return;
      audioEngine.unlock();
      audioEngine.playEmotePing();
      pushLobbyBubble(localSubjectId, clean);

      // Also pulse the neon ring under the local character in 3D!
      const now = performance.now();
      const nextTransform: LobbyTransform = {
        ...localLobbyTransformRef.current,
        emoteAt: now,
      };
      localLobbyTransformRef.current = nextTransform;
      broadcastEvent('lobby:move', { subjectId: localSubjectId, transform: nextTransform });
      broadcastEvent('lobby:emote', { subjectId: localSubjectId, label: clean });
    },
    [broadcastEvent, localSubjectId, pushLobbyBubble]
  );

  const sendPlayerMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      if (
        isSpectator ||
        activeTurnRef.current !== localSubjectId ||
        jammedSubjectId === localSubjectId
      ) {
        return;
      }

      const msg: ChatMessage = {
        id: `${localSubjectId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: localSubjectId,
        text: trimmed,
        timestamp: formatElapsedTime((performance.now() - sessionStartRef.current) / 1000),
      };

      appendMessage(msg);
      broadcastEvent('chat:message', msg as unknown as Record<string, unknown>);

      setSubjects((prev) => ({
        ...prev,
        [localSubjectId]: { ...prev[localSubjectId], isTyping: false, status: 'ONLINE' },
      }));
      broadcastEvent('subject:typing', { subjectId: localSubjectId, isTyping: false });
      advanceTurnAndBroadcast();
    },
    [advanceTurnAndBroadcast, appendMessage, broadcastEvent, isSpectator, localSubjectId]
  );

  const setPlayerTyping = useCallback(
    (isTyping: boolean) => {
      if ((isSpectator || activeTurnRef.current !== localSubjectId) && isTyping) return;
      setSubjects((prev) => {
        if (prev[localSubjectId].isTyping === isTyping) return prev;
        return {
          ...prev,
          [localSubjectId]: {
            ...prev[localSubjectId],
            isTyping,
            status: isTyping ? 'TRANSMITTING' : 'ONLINE',
          },
        };
      });

      if (typingBroadcastTimeoutRef.current) {
        window.clearTimeout(typingBroadcastTimeoutRef.current);
      }
      broadcastEvent('subject:typing', { subjectId: localSubjectId, isTyping });

      if (isTyping) {
        typingBroadcastTimeoutRef.current = window.setTimeout(() => {
          broadcastEvent('subject:typing', {
            subjectId: localSubjectId,
            isTyping: false,
          });
        }, 4000);
      }
    },
    [broadcastEvent, isSpectator, localSubjectId]
  );

  const toggleVotingPanel = useCallback(
    (open: boolean) => {
      if (!open) {
        // Closing VotingPanel to peek at chat is strictly LOCAL — never force-close other players' panels!
        votingOpenRef.current = false;
        setVotingOpen(false);
        return;
      }

      // If voting for this cycle has already started, simply re-open the modal locally WITHOUT resetting votes or timer!
      if (votingOpenedCycleRef.current === cycleRef.current) {
        votingSessionActiveRef.current = true;
        votingOpenRef.current = true;
        setVotingSessionActive(true);
        setVotingOpen(true);
        return;
      }

      // First time starting voting session for this cycle
      votingOpenedCycleRef.current = cycleRef.current;
      votingSessionActiveRef.current = true;
      votingOpenRef.current = true;
      setVotingSessionActive(true);
      setVotingOpen(true);
      votesRef.current = {};
      setVotes({});
      setVotesRevealed(false);
      setVotingCountdown(null);
      setVotingTimeLeft(30);
      setResolveCountdown(null);
      hasResolvedVoteRef.current = false;
      voteRevealBroadcastedRef.current = false;
      broadcastEvent('vote:open', {
        open: true,
        triggeredBy: localSubjectId,
        votingTimeLeft: 30,
      });
    },
    [broadcastEvent, localSubjectId]
  );

  const castVote = useCallback(
    (targetId: SubjectId) => {
      const mySeat = lockedSeatByClientIdRef.current[clientId] ?? localSubjectId;
      if (
        isSpectator ||
        targetId === mySeat ||
        eliminatedRef.current.includes(mySeat) ||
        eliminatedRef.current.includes(targetId) ||
        effectiveVotesRevealed
      ) {
        return;
      }
      // Once locked for this voting round, keep the player's confirmed choice immutable
      if (votesRef.current[mySeat]) return;

      setVotes((prev) => {
        if (prev[mySeat]) return prev;
        const next = { ...prev, [mySeat]: targetId };
        votesRef.current = next;
        return next;
      });
      broadcastEvent('vote:cast', {
        voterId: mySeat,
        voterClientId: clientId,
        targetId,
      });

      // Let any simulated bots (Offline mode OR Dev Sandbox bots) cast their votes automatically!
      if (isHostRef.current) {
        const simVoters = lobbyPlayersRef.current.filter(
          (p) =>
            p.isSimulated &&
            !eliminatedRef.current.includes(p.subjectId) &&
            !votesRef.current[p.subjectId]
        );
        const livingPool = activeSeatsRef.current.filter(
          (id) => !eliminatedRef.current.includes(id)
        );
        simVoters.forEach((sim, idx) => {
          const timer = window.setTimeout(() => {
            const candidates = livingPool.filter((id) => id !== sim.subjectId);
            const pick =
              candidates[Math.floor(Math.random() * candidates.length)] ?? targetId;
            setVotes((prev) => {
              if (prev[sim.subjectId]) return prev;
              const next = { ...prev, [sim.subjectId]: pick };
              votesRef.current = next;
              return next;
            });
            broadcastEvent('vote:cast', {
              voterId: sim.subjectId,
              voterClientId: sim.clientId,
              targetId: pick,
            });
          }, 450 + idx * 250);
          soloSimTimerRef.current.push(timer);
        });
      }
    },
    [broadcastEvent, clientId, connectionMode, effectiveVotesRevealed, isSpectator, localSubjectId]
  );

  const finalizeVotingAndReveal = useCallback(() => {
    if (revealPendingRef.current) return;
    audioEngine.unlock();

    const triggerResolution = () => {
      if (isHostRef.current) {
        resolveAndBroadcastEnding(undefined, false);
      } else {
        broadcastEvent('vote:request_reveal', { forceImmediate: false });
      }
    };

    if (!votesRevealed && !allAliveVoted) {
      setVotesRevealed(true);
      broadcastEvent('vote:reveal_tally', {});
      revealPendingRef.current = true;
      revealDelayTimeoutRef.current = window.setTimeout(() => {
        revealPendingRef.current = false;
        triggerResolution();
      }, 1300);
      return;
    }

    triggerResolution();
  }, [allAliveVoted, broadcastEvent, resolveAndBroadcastEnding, votesRevealed]);

  const newProtocolPlayAgain = useCallback(() => {
    applyReturnToRoomLobby();
    broadcastEvent('game:return_lobby', { triggeredBy: localSubjectId });
  }, [applyReturnToRoomLobby, broadcastEvent, localSubjectId]);

  // Scene 1: 10.5s Opening Cutscene Timeline
  useEffect(() => {
    if (sceneMode !== 'intro') return;

    introStartRef.current = performance.now();
    let rafId = 0;
    let doorSfxPlayed = false;
    let lastLitSoundCount = 0;

    const tick = (now: number) => {
      const elapsed = (now - introStartRef.current) / 1000;
      const doorOpenProgress = Math.min(1, Math.max(0, (elapsed - 1.0) / 2.2));

      if (!doorSfxPlayed && elapsed >= 1.0) {
        doorSfxPlayed = true;
        audioEngine.playBlastDoorHydraulics('open');
      }

      const totalSeatsToLight = Math.max(1, activeSeatsRef.current.length);
      const stepSec = 3.4 / totalSeatsToLight;

      let litCount = 0;
      if (elapsed >= 4.0) {
        litCount = Math.min(totalSeatsToLight, Math.floor((elapsed - 4.0) / stepSec) + 1);
      }

      if (litCount > lastLitSoundCount) {
        audioEngine.playChairPowerUp(Math.min(litCount - 1, 7));
        lastLitSoundCount = litCount;
      }

      const subtitleVisible = elapsed >= 4.5 && elapsed <= 10.1;
      const completed = elapsed >= INTRO_DURATION_SECONDS;

      setIntroTimeline({
        elapsed,
        doorOpenProgress,
        litCount,
        subtitleVisible,
        completed,
      });

      setSubjects((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const cfg of SUBJECT_CONFIGS) {
          const activeIdx = activeSeatsRef.current.indexOf(cfg.id);
          const shouldBeLit = activeIdx !== -1 && activeIdx < litCount;
          if (next[cfg.id].isLit !== shouldBeLit) {
            changed = true;
            next[cfg.id] = {
              ...next[cfg.id],
              isLit: shouldBeLit,
              status: shouldBeLit ? 'ONLINE' : 'STANDBY',
            };
          }
        }
        return changed ? next : prev;
      });

      if (completed) {
        setSceneMode('main');
        if (pendingRoleRevealRef.current) {
          triggerRoleRevealSplash();
        }
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [sceneMode, introRunId]);

  // Turn countdown timer (paused during Role Reveal splash & while a Signal Jam skip executes)
  useEffect(() => {
    if (
      sceneMode !== 'main' ||
      roleRevealVisible ||
      votingReady ||
      !activeTurnSubjectId ||
      jammedSubjectId
    ) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setTurnTimer((prev) => {
        if (prev <= 1) {
          if (isHostRef.current && activeTurnRef.current) {
            advanceTurnAndBroadcast(activeTurnRef.current);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [
    activeTurnSubjectId,
    advanceTurnAndBroadcast,
    jammedSubjectId,
    roleRevealVisible,
    sceneMode,
    votingReady,
  ]);

  // Execute SIGNAL JAM automatically when turnOrder reaches skippedSubjectId in Round 2
  useEffect(() => {
    if (
      sceneMode !== 'main' ||
      turnRound !== 2 ||
      votingReady ||
      !skippedSubjectId ||
      activeTurnSubjectId !== skippedSubjectId
    ) {
      return;
    }

    const turnKey = `${cycle}-${totalTurnsCompleted}-${skippedSubjectId}`;
    if (jamProcessedForTurnRef.current === turnKey) return;
    jamProcessedForTurnRef.current = turnKey;

    const jammedId = skippedSubjectId;
    setJammedSubjectId(jammedId);
    audioEngine.playSignalJamError();

    // Brief glitch pulse across viewport
    setSabotageGlitchActive(true);
    if (sabotageGlitchTimeoutRef.current) {
      window.clearTimeout(sabotageGlitchTimeoutRef.current);
    }
    sabotageGlitchTimeoutRef.current = window.setTimeout(() => {
      setSabotageGlitchActive(false);
    }, 1300);

    appendMessage({
      id: `signal-jam-${jammedId}-${Date.now()}`,
      sender: 'SYSTEM',
      text: `[SIGNAL JAMMED] Koneksi ${getNicknameForSubject(jammedId)} terputus — giliran dilewati.`,
      timestamp: formatElapsedTime((performance.now() - sessionStartRef.current) / 1000),
      isAlert: true,
    });

    // Hold ~2.5s so 3D camera pans to their chair & red LED flashes, then advance turn
    signalJamTimeoutRef.current = window.setTimeout(() => {
      setJammedSubjectId(null);
      setSkippedSubjectId(null);
      if (isHostRef.current && sceneModeRef.current === 'main') {
        advanceTurnAndBroadcast();
      }
    }, 2500);

    return () => {
      if (signalJamTimeoutRef.current) {
        window.clearTimeout(signalJamTimeoutRef.current);
      }
    };
  }, [
    activeTurnSubjectId,
    advanceTurnAndBroadcast,
    appendMessage,
    cycle,
    sceneMode,
    skippedSubjectId,
    totalTurnsCompleted,
    turnRound,
    votingReady,
  ]);

  // Auto-open VotingPanel after 4s countdown when Round 2 finishes (Host broadcasts vote:open)
  useEffect(() => {
    if (
      sceneMode !== 'main' ||
      turnRound < 2 ||
      !votingReady ||
      votingOpen ||
      votingCountdown === null
    ) {
      return;
    }

    if (votingCountdown <= 0) {
      setVotingCountdown(null);
      if (
        isHostRef.current &&
        !votingOpenRef.current &&
        votingOpenedCycleRef.current !== cycleRef.current
      ) {
        votingOpenedCycleRef.current = cycleRef.current;
        votingSessionActiveRef.current = true;
        votingOpenRef.current = true;
        audioEngine.playUiConfirm();
        votesRef.current = {};
        setVotes({});
        setVotesRevealed(false);
        setVotingSessionActive(true);
        setVotingOpen(true);
        setVotingTimeLeft(30);
        setResolveCountdown(null);
        hasResolvedVoteRef.current = false;
        voteRevealBroadcastedRef.current = false;
        broadcastEvent('vote:open', {
          open: true,
          triggeredBy: localSubjectId,
          votingTimeLeft: 30,
        });
      } else if (!isHostRef.current) {
        // Fallback for non-Host clients in case Host's `vote:open` broadcast was missed/delayed
        const fallbackTimer = window.setTimeout(() => {
          if (
            sceneModeRef.current === 'main' &&
            votingReadyRef.current &&
            !votingOpenRef.current &&
            votingOpenedCycleRef.current !== cycleRef.current
          ) {
            votingOpenedCycleRef.current = cycleRef.current;
            votingSessionActiveRef.current = true;
            votingOpenRef.current = true;
            audioEngine.playUiConfirm();
            votesRef.current = {};
            setVotes({});
            setVotesRevealed(false);
            setVotingSessionActive(true);
            setVotingOpen(true);
            setVotingTimeLeft(30);
            setResolveCountdown(null);
            hasResolvedVoteRef.current = false;
            voteRevealBroadcastedRef.current = false;
          }
        }, 1400);
        return () => window.clearTimeout(fallbackTimer);
      }
      return;
    }

    const timer = window.setTimeout(() => {
      setVotingCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [broadcastEvent, localSubjectId, sceneMode, votingCountdown, votingOpen, votingReady]);

  // 30-second automatic voting countdown timer (keeps ticking even if player temporarily minimizes modal to read chat)
  useEffect(() => {
    if (
      !(votingSessionActive || votingOpen) ||
      effectiveVotesRevealed ||
      (sceneMode !== 'main' && sceneMode !== 'emergency')
    ) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setVotingTimeLeft((prev) => {
        if (prev <= 1) {
          if (isHostRef.current && !voteRevealBroadcastedRef.current) {
            voteRevealBroadcastedRef.current = true;
            setVotesRevealed(true);
            broadcastEvent('vote:reveal_tally', {});
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [broadcastEvent, effectiveVotesRevealed, sceneMode, votingOpen, votingSessionActive]);

  // Auto-Reveal broadcast & Auto-Resolve 3.5s after REVEALED (guarded by hasResolvedVoteRef)
  useEffect(() => {
    if (
      !(votingSessionActive || votingOpen) ||
      !effectiveVotesRevealed ||
      (sceneMode !== 'main' && sceneMode !== 'emergency')
    ) {
      return;
    }

    if (isHostRef.current && !voteRevealBroadcastedRef.current) {
      voteRevealBroadcastedRef.current = true;
      setVotesRevealed(true);
      broadcastEvent('vote:reveal_tally', {});
    }

    // Visual 3 -> 2 -> 1 countdown for all clients while tallies are displayed
    setResolveCountdown(3);
    const countdownInterval = window.setInterval(() => {
      setResolveCountdown((prev) => (prev !== null && prev > 1 ? prev - 1 : prev));
    }, 1000);

    // Host automatically resolves & broadcasts outcome after 3.5s (strictly once per Cycle)
    if (isHostRef.current && !hasResolvedVoteRef.current) {
      if (autoResolveTimeoutRef.current) {
        window.clearTimeout(autoResolveTimeoutRef.current);
      }
      autoResolveTimeoutRef.current = window.setTimeout(() => {
        autoResolveTimeoutRef.current = null;
        if (hasResolvedVoteRef.current) return;
        hasResolvedVoteRef.current = true;
        resolveAndBroadcastEnding(undefined, false);
      }, 3500);
    }

    return () => {
      window.clearInterval(countdownInterval);
      if (autoResolveTimeoutRef.current) {
        window.clearTimeout(autoResolveTimeoutRef.current);
        autoResolveTimeoutRef.current = null;
      }
    };
  }, [broadcastEvent, effectiveVotesRevealed, resolveAndBroadcastEnding, sceneMode, votingOpen, votingSessionActive]);

  // MIDNIGHT_KILL 15s countdown timer (if Impostor doesn't kill, skip peacefully — NO random auto-kill!)
  useEffect(() => {
    if (sceneMode !== 'midnight_kill' || killAnnouncement) return;

    const intervalId = window.setInterval(() => {
      setKillTimer((prev) => {
        if (prev <= 1) {
          if (isHostRef.current && !killResolvedRef.current) {
            executeSaboteurKill(null);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [executeSaboteurKill, killAnnouncement, sceneMode]);

  // Simulated Bots in MIDNIGHT_KILL (Offline OR Dev Sandbox): if all living Saboteurs are bots, auto-pick a Crew target
  useEffect(() => {
    if (sceneMode !== 'midnight_kill' || !isHostRef.current || killAnnouncement) {
      return;
    }
    const livingSaboteurs = saboteurSubjectIds.filter(
      (id) => !eliminatedSubjectIds.includes(id)
    );
    const allSimulated =
      livingSaboteurs.length > 0 &&
      livingSaboteurs.every(
        (id) => lobbyPlayers.find((p) => p.subjectId === id)?.isSimulated
      );
    if (!allSimulated) return;

    const timer = window.setTimeout(() => {
      if (sceneModeRef.current !== 'midnight_kill' || killResolvedRef.current) return;
      const livingCrew = activeSeatsRef.current.filter(
        (id) =>
          !eliminatedRef.current.includes(id) &&
          !saboteurSubjectIdsRef.current.includes(id)
      );
      const victim = livingCrew[Math.floor(Math.random() * livingCrew.length)];
      if (victim) {
        executeSaboteurKill(victim);
      }
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [
    connectionMode,
    eliminatedSubjectIds,
    executeSaboteurKill,
    killAnnouncement,
    lobbyPlayers,
    saboteurSubjectIds,
    sceneMode,
  ]);

  // Simulated Bots during discussion turns (waits for Role Reveal to finish + natural human pacing)
  useEffect(() => {
    if (
      sceneMode !== 'main' ||
      roleRevealVisible ||
      votingReady ||
      !activeTurnSubjectId ||
      jammedSubjectId === activeTurnSubjectId ||
      skippedSubjectId === activeTurnSubjectId ||
      !isHostRef.current
    ) {
      return;
    }

    const turnOccupant = lobbyPlayers.find((p) => p.subjectId === activeTurnSubjectId);
    if (!turnOccupant?.isSimulated) return;

    const thinkDelayMs = 2600 + Math.floor(Math.random() * 1400);
    const thinkTimer = window.setTimeout(async () => {
      if (sceneModeRef.current !== 'main' || activeTurnRef.current !== activeTurnSubjectId) return;
      const pair = activeCaseRef.current;
      const assignedWord =
        saboteurSubjectIdsRef.current.includes(activeTurnSubjectId)
          ? pair.saboteurWord
          : pair.crewWord;
      const promptText =
        pair.prompts[(cycleRef.current - 1) % pair.prompts.length] ?? pair.prompts[0];

      const reply = await generateParasiteReply({
        botSubjectId: activeTurnSubjectId,
        assignedWord,
        wordPair: pair,
        currentPrompt: promptText,
        cycle: cycleRef.current,
        recentMessages: messagesRef.current,
        context: { type: 'chat' },
      });
      if (sceneModeRef.current !== 'main' || activeTurnRef.current !== activeTurnSubjectId) return;

      setSubjects((prev) => ({
        ...prev,
        [activeTurnSubjectId]: {
          ...prev[activeTurnSubjectId],
          isTyping: true,
          status: 'TRANSMITTING',
        },
      }));

      const typeDelayMs = Math.min(3500, Math.max(1400, computeHumanTypingDurationMs(reply)));
      const typeTimer = window.setTimeout(() => {
        if (sceneModeRef.current !== 'main' || activeTurnRef.current !== activeTurnSubjectId) return;
        setSubjects((prev) => ({
          ...prev,
          [activeTurnSubjectId]: {
            ...prev[activeTurnSubjectId],
            isTyping: false,
            status: 'ONLINE',
          },
        }));
        const botMsg: ChatMessage = {
          id: `solo-sim-${activeTurnSubjectId}-${Date.now()}`,
          sender: activeTurnSubjectId,
          text: reply,
          timestamp: formatElapsedTime(
            (performance.now() - sessionStartRef.current) / 1000
          ),
        };
        appendMessage(botMsg);
        broadcastEvent('chat:message', botMsg as unknown as Record<string, unknown>);
        advanceTurnAndBroadcast();
      }, typeDelayMs);

      soloSimTimerRef.current.push(typeTimer);
    }, thinkDelayMs);

    soloSimTimerRef.current.push(thinkTimer);
    return () => clearSoloTimers();
  }, [
    activeTurnSubjectId,
    advanceTurnAndBroadcast,
    appendMessage,
    broadcastEvent,
    clearSoloTimers,
    connectionMode,
    jammedSubjectId,
    lobbyPlayers,
    roleRevealVisible,
    sceneMode,
    skippedSubjectId,
    votingReady,
  ]);

  const typingSubjects = useMemo(
    () =>
      SUBJECT_IDS.filter(
        (id) => id !== localSubjectId && subjects[id]?.isTyping
      ),
    [localSubjectId, subjects]
  );

  // Ambient sound mode ('rooftop' vs 'penthouse') is managed smoothly via crossfade in App.tsx

  // Emergency Spotlight Alarm + Accelerating Heartbeat
  useEffect(() => {
    if (sceneMode === 'emergency') {
      audioEngine.startEmergencyLoop();
      return () => audioEngine.stopEmergencyLoop();
    }
    audioEngine.stopEmergencyLoop();
  }, [sceneMode]);

  // Midnight Kill Blackout Slow Heartbeat
  useEffect(() => {
    if (sceneMode === 'midnight_kill' && !killAnnouncement) {
      audioEngine.startMidnightHeartbeat();
      return () => audioEngine.stopMidnightHeartbeat();
    }
    audioEngine.stopMidnightHeartbeat();
  }, [killAnnouncement, sceneMode]);

  // Occasional mechanical typing tick
  useEffect(() => {
    if (sceneMode !== 'main' || typingSubjects.length === 0) return;

    let timerId = 0;
    const scheduleTick = () => {
      audioEngine.playTypingTick();
      const nextDelay = 280 + Math.floor(Math.random() * 340);
      timerId = window.setTimeout(scheduleTick, nextDelay);
    };

    timerId = window.setTimeout(scheduleTick, 180);
    return () => window.clearTimeout(timerId);
  }, [sceneMode, typingSubjects.length]);

  // Dev Sandbox: Add up to 11 simulated bots (max 12 players total including Dev)
  const devAddBots = useCallback((count: number) => {
    const current = lobbyPlayersRef.current;
    const usedSeats = new Set<SubjectId>(current.map((p) => p.subjectId));
    const usedColors = new Set<CharacterColorId>(
      current
        .map((p) => p.colorId)
        .filter((c): c is CharacterColorId => Boolean(c))
    );
    const existingBotNumbers = new Set(
      current
        .filter((p) => p.isSimulated)
        .map((p) => p.nickname)
    );

    const added: LobbyPlayer[] = [];
    let botNum = 1;
    for (let i = 0; i < count; i++) {
      if (current.length + added.length >= SUBJECT_IDS.length) break;
      const freeSeat = SUBJECT_IDS.find((id) => !usedSeats.has(id));
      if (!freeSeat) break;
      usedSeats.add(freeSeat);

      while (existingBotNumbers.has(`BOT-${String(botNum).padStart(2, '0')}`)) {
        botNum += 1;
      }
      const botName = `BOT-${String(botNum).padStart(2, '0')}`;
      existingBotNumbers.add(botName);

      const botColor = pickFirstAvailableColor(usedColors, DEFAULT_SLOT_COLORS[freeSeat]);
      usedColors.add(botColor);

      added.push({
        clientId: `dev-bot-${Date.now()}-${botNum}-${Math.random().toString(36).slice(2, 5)}`,
        nickname: botName,
        subjectId: freeSeat,
        colorId: botColor,
        isHost: false,
        joinedAt: Date.now() + botNum,
        isSimulated: true,
      });
      botNum += 1;
    }

    if (added.length === 0) return;
    devBotsRef.current = [...devBotsRef.current, ...added];
    const nextPlayers = [...current, ...added];
    lobbyPlayersRef.current = nextPlayers;
    setLobbyPlayers(nextPlayers);
    setNicknamesBySubject((prev) => {
      const next = { ...prev };
      for (const b of added) {
        next[b.subjectId] = b.nickname;
      }
      return next;
    });
  }, []);

  const devClearBots = useCallback(() => {
    devBotsRef.current = [];
    const humansOnly = lobbyPlayersRef.current.filter((p) => !p.isSimulated);
    lobbyPlayersRef.current = humansOnly;
    setLobbyPlayers(humansOnly);
  }, []);

  const devTriggerScenario = useCallback(
    (
      action:
        | 'open_voting'
        | 'auto_vote_bots'
        | 'dismiss_reveal'
        | 'sabotage_glitch'
        | 'midnight_kill'
        | 'wrong_vote'
        | 'crew_win'
        | 'impostor_win'
        | 'joker_win'
        | 'skip_turn'
        | 'toggle_ghost'
        | 'next_round'
        | 'return_lobby'
    ) => {
      audioEngine.unlock();
      const scenario = activeCaseRef.current;
      const alive = activeSeatsRef.current.filter(
        (id) => !eliminatedRef.current.includes(id)
      );

      if (action === 'dismiss_reveal') {
        dismissRoleReveal();
        return;
      }

      if (action === 'sabotage_glitch') {
        const fakeText = `[DEV GLITCH] Anomali jaringan disimulasikan oleh Owner Dev Console.`;
        applySabotageGlitch(fakeText);
        broadcastEvent('saboteur:sabotage', { fakeLogText: fakeText });
        return;
      }

      if (action === 'next_round') {
        startNextRound();
        return;
      }

      if (action === 'return_lobby') {
        newProtocolPlayAgain();
        return;
      }

      if (action === 'auto_vote_bots') {
        setVotingReady(true);
        toggleVotingPanel(true);
        const simAlive = alive.filter((id) =>
          lobbyPlayersRef.current.find((p) => p.subjectId === id)?.isSimulated
        );
        if (simAlive.length === 0) return;
        setVotes((prev) => {
          const next = { ...prev };
          for (const voter of simAlive) {
            if (next[voter]) continue;
            const candidates = alive.filter((id) => id !== voter);
            if (candidates.length === 0) continue;
            const picked = candidates[Math.floor(Math.random() * candidates.length)];
            next[voter] = picked;
            broadcastEvent('vote:cast', { voterId: voter, targetId: picked });
          }
          votesRef.current = next;
          return next;
        });
        return;
      }

      if (action === 'open_voting') {
        setVotingReady(true);
        toggleVotingPanel(true);
        return;
      }

      if (action === 'skip_turn') {
        advanceTurnAndBroadcast();
        return;
      }

      if (action === 'midnight_kill') {
        applyEnterMidnightKill(null, eliminatedRef.current, false);
        broadcastEvent('cycle:midnight_kill', {
          votedOutId: null,
          nextEliminated: eliminatedRef.current,
          wasSaboteur: false,
        });
        return;
      }

      if (action === 'wrong_vote') {
        const crewCandidate =
          alive.find((id) => !saboteurSubjectIdsRef.current.includes(id) && id !== localSubjectId) ??
          alive[0];
        if (!crewCandidate) return;
        const nextElim = eliminatedRef.current.includes(crewCandidate)
          ? eliminatedRef.current
          : [...eliminatedRef.current, crewCandidate];
        applyWrongVoteCutscene(crewCandidate, nextElim, false, false);
        broadcastEvent('cycle:wrong_vote', {
          votedOutId: crewCandidate,
          nextEliminated: nextElim,
          wasSaboteur: false,
          leadsToSaboteurWin: false,
        });
        return;
      }

      if (action === 'toggle_ghost') {
        const currentlyElim = eliminatedRef.current.includes(localSubjectId);
        const nextElim = currentlyElim
          ? eliminatedRef.current.filter((id) => id !== localSubjectId)
          : [...eliminatedRef.current, localSubjectId];
        eliminatedRef.current = nextElim;
        setEliminatedSubjectIds(nextElim);
        return;
      }

      if (action === 'crew_win' || action === 'impostor_win' || action === 'joker_win') {
        const winner =
          action === 'crew_win'
            ? 'CREW'
            : action === 'joker_win'
              ? 'JOKER'
              : 'SABOTEUR';
        const outcome: EndingOutcome = {
          winner,
          accusedSubjectId:
            winner === 'CREW'
              ? saboteurSubjectIdsRef.current[0] ?? localSubjectId
              : winner === 'JOKER'
                ? jokerSubjectIdRef.current ?? localSubjectId
                : alive.find((id) => !saboteurSubjectIdsRef.current.includes(id)) ?? localSubjectId,
          actualSaboteurIds: saboteurSubjectIdsRef.current,
          actualJokerId:
            winner === 'JOKER' ? jokerSubjectIdRef.current ?? localSubjectId : jokerSubjectIdRef.current,
          isCorrect: winner === 'CREW',
          voteSummary: '(Dev Sandbox Test)',
          crewWord: scenario.crewWord,
          saboteurWord: scenario.saboteurWord,
        };
        applyEndingReveal(outcome);
        broadcastEvent('scene:reveal', { outcome });
      }
    },
    [
      advanceTurnAndBroadcast,
      applyEndingReveal,
      applyEnterMidnightKill,
      applySabotageGlitch,
      applyWrongVoteCutscene,
      broadcastEvent,
      dismissRoleReveal,
      localSubjectId,
      newProtocolPlayAgain,
      startNextRound,
      toggleVotingPanel,
    ]
  );

  return {
    // Audio
    isAudioMuted,
    toggleAudioMute,

    // Connection & Lobby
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
    getDisplayName,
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

    // Interactive 3D Lobby Free-Roam Transforms & Waiting Room Chat/Emotes (eliminated Ghosts stay seated invisibly)
    isInLobbyFreeRoam: sceneMode === 'lobby' && roomCode !== null,
    isGhostFreeRoam: false,
    localLobbyTransformRef,
    remoteLobbyTransformsRef,
    updateLocalLobbyTransform,
    lobbyChatMessages,
    lobbyBubbles,
    sendLobbyChat,
    sendLobbyEmote,

    // Secret Word Pair, Multi-Cycle & Elimination
    activeCase,
    localRole,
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
    killAnnouncement,
    cinematicEvent,
    roleRevealVisible,
    dismissRoleReveal,
    wordRevealPulseId,
    executeSaboteurKill,
    sabotageUsed,
    sabotageGlitchActive,
    triggerSabotageLog,
    skipSkillUsed,
    skippedSubjectId,
    jammedSubjectId,
    eligibleSkipTargets,
    triggerSignalJam,

    // Turn-Based Interrogation
    gameMode,
    setGameMode,
    turnOrder,
    activeTurnSubjectId,
    turnTimer,
    turnRound,
    votingReady,

    // Scene & Simulation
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

    // Voting
    votingOpen,
    votingCountdown,
    votingTimeLeft,
    resolveCountdown,
    votes,
    votesRevealed: effectiveVotesRevealed,
    toggleVotingPanel,
    castVote,
    finalizeVotingAndReveal,

    // Owner-Only Dev Sandbox Tools
    devForcedRole,
    setDevForcedRole,
    devBotCount: lobbyPlayers.filter((p) => p.isSimulated).length,
    devAddBots,
    devClearBots,
    devTriggerScenario,
  };
}
