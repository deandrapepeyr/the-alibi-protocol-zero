import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { audioEngine } from '../../lib/audioEngine';
import { supabase } from '../../lib/supabase';
import { LobbyPlayer, PlayerRole, SubjectId } from '../../types/game';
import { HUNT_TASK_STATIONS } from './mapConfig';

export interface HuntBody {
  id: string;
  victimId: SubjectId;
  x: number;
  z: number;
}

export interface HuntActiveSabotage {
  type: 'lights' | 'reactor';
  startedAt: number;
  timeLeft: number; // used for reactor countdown (35s)
}

export interface HuntMeetingMessage {
  id: string;
  senderId: SubjectId | 'SYSTEM';
  senderName: string;
  text: string;
}

export interface HuntMeetingState {
  callerId: SubjectId;
  reason: 'body' | 'emergency';
  victimId?: SubjectId;
  timeLeft: number;
  votes: Partial<Record<SubjectId, SubjectId | 'SKIP'>>;
  resolvedResult: {
    ejectedId: SubjectId | null;
    wasImpostor: boolean;
    reasonText: string;
  } | null;
}

export interface HuntGameOver {
  winner: 'CREW' | 'IMPOSTOR';
  reason: string;
  impostorIds: SubjectId[];
}

interface UseHuntGameParams {
  roomCode: string | null;
  players: LobbyPlayer[];
  localSubjectId: SubjectId;
  localRole: PlayerRole;
  saboteurIds: SubjectId[];
  isHost: boolean;
  getDisplayName: (id: SubjectId) => string;
}

const KILL_COOLDOWN_SEC = 40;
const SABOTAGE_COOLDOWN_SEC = 30;
const REACTOR_MELTDOWN_SEC = 35;
const MEETING_DURATION_SEC = 45;

export function useHuntGame({
  roomCode,
  players,
  localSubjectId,
  localRole,
  saboteurIds,
  isHost,
  getDisplayName,
}: UseHuntGameParams) {
  const channelRef = useRef<RealtimeChannel | null>(null);
  const [deadIds, setDeadIds] = useState<SubjectId[]>([]);
  const [bodies, setBodies] = useState<HuntBody[]>([]);
  const [completedTasksByPlayer, setCompletedTasksByPlayer] = useState<
    Record<string, string[]>
  >({});
  const [killCooldown, setKillCooldown] = useState<number>(KILL_COOLDOWN_SEC);
  const [sabotageCooldown, setSabotageCooldown] = useState<number>(15);
  const [emergencyUsed, setEmergencyUsed] = useState<boolean>(false);
  const [activeSabotage, setActiveSabotage] = useState<HuntActiveSabotage | null>(null);
  const [meeting, setMeeting] = useState<HuntMeetingState | null>(null);
  const [meetingMessages, setMeetingMessages] = useState<HuntMeetingMessage[]>([]);
  const [gameOver, setGameOver] = useState<HuntGameOver | null>(null);
  const [bannerText, setBannerText] = useState<string | null>(null);
  const [teleportResetNonce, setTeleportResetNonce] = useState<number>(0);
  const [ventingPlayers, setVentingPlayers] = useState<Partial<Record<SubjectId, string>>>({});

  const deadIdsRef = useRef(deadIds);
  const meetingRef = useRef(meeting);
  const gameOverRef = useRef(gameOver);
  const hasResolvedMeetingRef = useRef(false);

  useEffect(() => {
    deadIdsRef.current = deadIds;
  }, [deadIds]);
  useEffect(() => {
    meetingRef.current = meeting;
  }, [meeting]);
  useEffect(() => {
    gameOverRef.current = gameOver;
  }, [gameOver]);

  const showBanner = useCallback((msg: string, durationMs = 2600) => {
    setBannerText(msg);
    window.setTimeout(() => {
      setBannerText((prev) => (prev === msg ? null : prev));
    }, durationMs);
  }, []);

  const broadcast = useCallback((event: string, payload: Record<string, unknown>) => {
    if (!channelRef.current) return;
    void channelRef.current.send({
      type: 'broadcast',
      event,
      payload,
    });
  }, []);

  const allPlayerIds = useMemo(() => players.map((p) => p.subjectId), [players]);
  const crewIds = useMemo(
    () => allPlayerIds.filter((id) => !saboteurIds.includes(id)),
    [allPlayerIds, saboteurIds]
  );

  const totalCrewTasksRequired = Math.max(1, crewIds.length * HUNT_TASK_STATIONS.length);
  const totalCrewTasksCompleted = useMemo(() => {
    let sum = 0;
    for (const cid of crewIds) {
      sum += (completedTasksByPlayer[cid] ?? []).length;
    }
    return sum;
  }, [completedTasksByPlayer, crewIds]);

  const taskProgressPercent = Math.min(
    100,
    Math.round((totalCrewTasksCompleted / totalCrewTasksRequired) * 100)
  );

  const localCompletedTaskIds = completedTasksByPlayer[localSubjectId] ?? [];
  const isLocalDead = deadIds.includes(localSubjectId);

  const evaluateWinCondition = useCallback(
    (nextDeadIds: SubjectId[], nextTasksMap?: Record<string, string[]>) => {
      if (gameOverRef.current) return;

      // 1. Check Crew task victory
      if (nextTasksMap) {
        let doneCount = 0;
        for (const cid of crewIds) {
          doneCount += (nextTasksMap[cid] ?? []).length;
        }
        if (doneCount >= totalCrewTasksRequired) {
          const outcome: HuntGameOver = {
            winner: 'CREW',
            reason: 'Seluruh task stasiun berhasil diselesaikan Crew!',
            impostorIds: saboteurIds,
          };
          setGameOver(outcome);
          audioEngine.playRevealSting(true);
          if (isHost) {
            broadcast('hunt:game_over', outcome as unknown as Record<string, unknown>);
          }
          return;
        }
      }

      const aliveImpostors = saboteurIds.filter(
        (id) => allPlayerIds.includes(id) && !nextDeadIds.includes(id)
      );
      const aliveCrew = crewIds.filter((id) => !nextDeadIds.includes(id));

      // 2. All Impostors eliminated -> Crew wins
      if (saboteurIds.length > 0 && aliveImpostors.length === 0) {
        const outcome: HuntGameOver = {
          winner: 'CREW',
          reason: 'Semua Impostor berhasil dikeluarkan lewat voting!',
          impostorIds: saboteurIds,
        };
        setGameOver(outcome);
        audioEngine.playRevealSting(true);
        if (isHost) {
          broadcast('hunt:game_over', outcome as unknown as Record<string, unknown>);
        }
        return;
      }

      // 3. Impostors >= Crew -> Impostor wins
      if (aliveImpostors.length > 0 && aliveImpostors.length >= aliveCrew.length) {
        const outcome: HuntGameOver = {
          winner: 'IMPOSTOR',
          reason: 'Jumlah Impostor sudah menyamai Crew yang tersisa!',
          impostorIds: saboteurIds,
        };
        setGameOver(outcome);
        audioEngine.playRevealSting(false);
        if (isHost) {
          broadcast('hunt:game_over', outcome as unknown as Record<string, unknown>);
        }
      }
    },
    [allPlayerIds, broadcast, crewIds, isHost, saboteurIds, totalCrewTasksRequired]
  );

  // Connect dedicated Hunt Realtime channel (completely isolated from Alibi channel!)
  useEffect(() => {
    if (!supabase || !roomCode) return;

    const channel = supabase.channel(`alibi-hunt-${roomCode}`, {
      config: { broadcast: { self: false } },
    });

    channel.on('broadcast', { event: 'hunt:task_done' }, ({ payload }) => {
      const { subjectId, taskId } = payload as { subjectId: SubjectId; taskId: string };
      if (!subjectId || !taskId) return;
      setCompletedTasksByPlayer((prev) => {
        const cur = prev[subjectId] ?? [];
        if (cur.includes(taskId)) return prev;
        const next = { ...prev, [subjectId]: [...cur, taskId] };
        evaluateWinCondition(deadIdsRef.current, next);
        return next;
      });
    });

    channel.on('broadcast', { event: 'hunt:kill' }, ({ payload }) => {
      const { victimId, x, z } = payload as {
        killerId: SubjectId;
        victimId: SubjectId;
        x: number;
        z: number;
      };
      if (!victimId) return;
      setDeadIds((prev) => {
        if (prev.includes(victimId)) return prev;
        const next = [...prev, victimId];
        evaluateWinCondition(next);
        return next;
      });
      setBodies((prev) => [
        ...prev.filter((b) => b.victimId !== victimId),
        { id: `body-${victimId}-${Date.now()}`, victimId, x, z },
      ]);
      if (victimId === localSubjectId) {
        audioEngine.playKillImpact();
        showBanner('KAMU DIELIMINASI! Sekarang kamu Ghost — lanjutkan task-mu!', 4000);
      }
    });

    channel.on('broadcast', { event: 'hunt:sabotage' }, ({ payload }) => {
      const { type } = payload as { type: 'lights' | 'reactor' };
      audioEngine.playSignalJamError();
      setActiveSabotage({
        type,
        startedAt: Date.now(),
        timeLeft: REACTOR_MELTDOWN_SEC,
      });
      showBanner(
        type === 'lights'
          ? '⚡ SABOTASE LISTRIK! Perbaiki di Power Core!'
          : '☢️ SABOTASE SERVER! Perbaiki di Server Room dalam 35 detik!',
        3500
      );
    });

    channel.on('broadcast', { event: 'hunt:sabotage_fix' }, () => {
      audioEngine.playUiConfirm();
      setActiveSabotage(null);
      showBanner('✓ Sabotase berhasil diperbaiki!', 2400);
    });

    channel.on('broadcast', { event: 'hunt:meeting_start' }, ({ payload }) => {
      const { callerId, reason, victimId } = payload as {
        callerId: SubjectId;
        reason: 'body' | 'emergency';
        victimId?: SubjectId;
      };
      audioEngine.playSignalJamError();
      hasResolvedMeetingRef.current = false;
      setBodies([]);
      setActiveSabotage(null);
      setVentingPlayers({});
      setTeleportResetNonce((n) => n + 1);
      setMeeting({
        callerId,
        reason,
        victimId,
        timeLeft: MEETING_DURATION_SEC,
        votes: {},
        resolvedResult: null,
      });
      setMeetingMessages([
        {
          id: `sys-meet-${Date.now()}`,
          senderId: 'SYSTEM',
          senderName: 'SYSTEM',
          text:
            reason === 'body' && victimId
              ? `${getDisplayName(callerId)} melaporkan jasad ${getDisplayName(victimId)}!`
              : `${getDisplayName(callerId)} menekan tombol EMERGENCY MEETING!`,
        },
      ]);
    });

    channel.on('broadcast', { event: 'hunt:meeting_chat' }, ({ payload }) => {
      const msg = payload as unknown as HuntMeetingMessage;
      if (!msg?.id) return;
      setMeetingMessages((prev) =>
        prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
      );
      audioEngine.playMessagePing(false);
    });

    channel.on('broadcast', { event: 'hunt:vote' }, ({ payload }) => {
      const { voterId, target } = payload as {
        voterId: SubjectId;
        target: SubjectId | 'SKIP';
      };
      if (!voterId || !target) return;
      setMeeting((prev) =>
        prev && !prev.resolvedResult
          ? { ...prev, votes: { ...prev.votes, [voterId]: target } }
          : prev
      );
    });

    channel.on('broadcast', { event: 'hunt:vote_result' }, ({ payload }) => {
      const { ejectedId, wasImpostor, reasonText } = payload as {
        ejectedId: SubjectId | null;
        wasImpostor: boolean;
        reasonText: string;
      };
      if (ejectedId) {
        audioEngine.playWrongVoteImpact();
      } else {
        audioEngine.playUiConfirm();
      }
      setMeeting((prev) =>
        prev
          ? { ...prev, resolvedResult: { ejectedId, wasImpostor, reasonText } }
          : prev
      );
      if (ejectedId) {
        setDeadIds((prev) => {
          const next = prev.includes(ejectedId) ? prev : [...prev, ejectedId];
          window.setTimeout(() => evaluateWinCondition(next), 3400);
          return next;
        });
      }
      window.setTimeout(() => {
        setMeeting(null);
        setKillCooldown(KILL_COOLDOWN_SEC);
        setSabotageCooldown(15);
      }, 3600);
    });

    channel.on('broadcast', { event: 'hunt:vent_state' }, ({ payload }) => {
      const { subjectId, ventId } = payload as {
        subjectId: SubjectId;
        ventId: string | null;
      };
      if (!subjectId) return;
      setVentingPlayers((prev) => {
        const next = { ...prev };
        if (ventId) {
          next[subjectId] = ventId;
        } else {
          delete next[subjectId];
        }
        return next;
      });
    });

    channel.on('broadcast', { event: 'hunt:game_over' }, ({ payload }) => {
      const outcome = payload as unknown as HuntGameOver;
      if (!outcome?.winner) return;
      setGameOver(outcome);
      if (outcome.winner === 'CREW') audioEngine.playRevealSting(true);
      else audioEngine.playRevealSting(false);
    });

    channel.subscribe();
    channelRef.current = channel;

    return () => {
      void supabase?.removeChannel(channel);
      if (channelRef.current === channel) {
        channelRef.current = null;
      }
    };
  }, [evaluateWinCondition, getDisplayName, localSubjectId, roomCode, showBanner]);

  // 1-second tick for cooldowns, reactor meltdown countdown, and meeting timer
  useEffect(() => {
    if (gameOver) return;
    const interval = window.setInterval(() => {
      if (!meetingRef.current) {
        setKillCooldown((c) => Math.max(0, c - 1));
        setSabotageCooldown((c) => Math.max(0, c - 1));

        setActiveSabotage((prev) => {
          if (!prev || prev.type !== 'reactor') return prev;
          const nextLeft = prev.timeLeft - 1;
          if (nextLeft <= 0) {
            if (isHost && !gameOverRef.current) {
              const outcome: HuntGameOver = {
                winner: 'IMPOSTOR',
                reason: 'Server Meltdown gagal diperbaiki tepat waktu!',
                impostorIds: saboteurIds,
              };
              setGameOver(outcome);
              audioEngine.playRevealSting(false);
              broadcast('hunt:game_over', outcome as unknown as Record<string, unknown>);
            }
            return null;
          }
          return { ...prev, timeLeft: nextLeft };
        });
      } else if (!meetingRef.current.resolvedResult) {
        setMeeting((prev) =>
          prev && !prev.resolvedResult
            ? { ...prev, timeLeft: Math.max(0, prev.timeLeft - 1) }
            : prev
        );
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [broadcast, gameOver, isHost, saboteurIds]);

  // Host auto-resolves meeting vote when all alive players vote OR timer reaches 0
  useEffect(() => {
    if (!isHost || !meeting || meeting.resolvedResult || hasResolvedMeetingRef.current) {
      return;
    }
    const aliveIds = allPlayerIds.filter((id) => !deadIds.includes(id));
    const lockedCount = aliveIds.filter((id) => Boolean(meeting.votes[id])).length;
    const allVoted = aliveIds.length > 0 && lockedCount >= aliveIds.length;

    if (!allVoted && meeting.timeLeft > 0) return;

    hasResolvedMeetingRef.current = true;

    const counts: Record<string, number> = {};
    for (const id of aliveIds) {
      const choice = meeting.votes[id];
      if (choice) {
        counts[choice] = (counts[choice] ?? 0) + 1;
      }
    }

    let maxVotes = 0;
    for (const v of Object.values(counts)) {
      if (v > maxVotes) maxVotes = v;
    }
    const topChoices = Object.entries(counts)
      .filter(([, v]) => v === maxVotes && maxVotes > 0)
      .map(([k]) => k);

    let ejectedId: SubjectId | null = null;
    let wasImpostor = false;
    let reasonText = 'Voting seri atau Skip — tidak ada yang dikeluarkan.';

    if (topChoices.length === 1 && topChoices[0] !== 'SKIP') {
      ejectedId = topChoices[0] as SubjectId;
      wasImpostor = saboteurIds.includes(ejectedId);
      reasonText = wasImpostor
        ? `${getDisplayName(ejectedId)} adalah IMPOSTOR!`
        : `${getDisplayName(ejectedId)} BUKAN Impostor.`;
    }

    const resultPayload = { ejectedId, wasImpostor, reasonText };
    if (ejectedId) audioEngine.playWrongVoteImpact();
    else audioEngine.playUiConfirm();

    setMeeting((prev) =>
      prev ? { ...prev, resolvedResult: resultPayload } : prev
    );
    broadcast('hunt:vote_result', resultPayload);

    if (ejectedId) {
      const nextDead = deadIds.includes(ejectedId) ? deadIds : [...deadIds, ejectedId];
      setDeadIds(nextDead);
      window.setTimeout(() => evaluateWinCondition(nextDead), 3400);
    }

    window.setTimeout(() => {
      setMeeting(null);
      setKillCooldown(KILL_COOLDOWN_SEC);
      setSabotageCooldown(15);
    }, 3600);
  }, [
    allPlayerIds,
    broadcast,
    deadIds,
    evaluateWinCondition,
    getDisplayName,
    isHost,
    meeting,
    saboteurIds,
  ]);

  /* ================= PLAYER ACTIONS ================= */

  const completeTask = useCallback(
    (taskId: string) => {
      if (localRole === 'SABOTEUR') return;
      audioEngine.playParkourSummitWin();
      setCompletedTasksByPlayer((prev) => {
        const cur = prev[localSubjectId] ?? [];
        if (cur.includes(taskId)) return prev;
        const next = { ...prev, [localSubjectId]: [...cur, taskId] };
        evaluateWinCondition(deadIdsRef.current, next);
        return next;
      });
      broadcast('hunt:task_done', { subjectId: localSubjectId, taskId });
      showBanner('✓ Task selesai! Progress stasiun bertambah.', 2000);
    },
    [broadcast, evaluateWinCondition, localRole, localSubjectId, showBanner]
  );

  const performKill = useCallback(
    (victimId: SubjectId, x: number, z: number) => {
      if (localRole !== 'SABOTEUR' || isLocalDead || killCooldown > 0 || meeting) return;
      if (deadIds.includes(victimId) || saboteurIds.includes(victimId)) return;
      audioEngine.playKillImpact();
      setKillCooldown(KILL_COOLDOWN_SEC);
      const nextDead = [...deadIds, victimId];
      setDeadIds(nextDead);
      setBodies((prev) => [
        ...prev.filter((b) => b.victimId !== victimId),
        { id: `body-${victimId}-${Date.now()}`, victimId, x, z },
      ]);
      broadcast('hunt:kill', { killerId: localSubjectId, victimId, x, z });
      evaluateWinCondition(nextDead);
    },
    [
      broadcast,
      deadIds,
      evaluateWinCondition,
      isLocalDead,
      killCooldown,
      localRole,
      localSubjectId,
      meeting,
      saboteurIds,
    ]
  );

  const triggerSabotage = useCallback(
    (type: 'lights' | 'reactor') => {
      if (localRole !== 'SABOTEUR' || activeSabotage || sabotageCooldown > 0 || meeting) return;
      audioEngine.playSignalJamError();
      setSabotageCooldown(SABOTAGE_COOLDOWN_SEC);
      setActiveSabotage({
        type,
        startedAt: Date.now(),
        timeLeft: REACTOR_MELTDOWN_SEC,
      });
      broadcast('hunt:sabotage', { type });
      showBanner(
        type === 'lights'
          ? '⚡ Sabotase Listrik diaktifkan!'
          : '☢️ Sabotase Server diaktifkan (35s)!',
        2600
      );
    },
    [activeSabotage, broadcast, localRole, meeting, sabotageCooldown, showBanner]
  );

  const fixActiveSabotage = useCallback(() => {
    if (!activeSabotage || isLocalDead) return;
    audioEngine.playUiConfirm();
    setActiveSabotage(null);
    broadcast('hunt:sabotage_fix', { fixerId: localSubjectId });
    showBanner('✓ Sabotase berhasil diperbaiki!', 2400);
  }, [activeSabotage, broadcast, isLocalDead, localSubjectId, showBanner]);

  const callMeeting = useCallback(
    (reason: 'body' | 'emergency', victimId?: SubjectId) => {
      if (isLocalDead || meeting) return;
      if (reason === 'emergency') {
        if (emergencyUsed || activeSabotage) return;
        setEmergencyUsed(true);
      }
      audioEngine.playSignalJamError();
      hasResolvedMeetingRef.current = false;
      setBodies([]);
      setActiveSabotage(null);
      setVentingPlayers({});
      setTeleportResetNonce((n) => n + 1);
      setMeeting({
        callerId: localSubjectId,
        reason,
        victimId,
        timeLeft: MEETING_DURATION_SEC,
        votes: {},
        resolvedResult: null,
      });
      setMeetingMessages([
        {
          id: `sys-meet-${Date.now()}`,
          senderId: 'SYSTEM',
          senderName: 'SYSTEM',
          text:
            reason === 'body' && victimId
              ? `${getDisplayName(localSubjectId)} melaporkan jasad ${getDisplayName(victimId)}!`
              : `${getDisplayName(localSubjectId)} menekan tombol EMERGENCY MEETING!`,
        },
      ]);
      broadcast('hunt:meeting_start', {
        callerId: localSubjectId,
        reason,
        victimId,
      });
    },
    [
      activeSabotage,
      broadcast,
      emergencyUsed,
      getDisplayName,
      isLocalDead,
      localSubjectId,
      meeting,
    ]
  );

  const sendMeetingChat = useCallback(
    (rawText: string) => {
      const text = rawText.trim();
      if (!text || !meeting || isLocalDead) return;
      const msg: HuntMeetingMessage = {
        id: `mchat-${localSubjectId}-${Date.now()}`,
        senderId: localSubjectId,
        senderName: getDisplayName(localSubjectId),
        text,
      };
      setMeetingMessages((prev) => [...prev, msg]);
      broadcast('hunt:meeting_chat', msg as unknown as Record<string, unknown>);
      audioEngine.playUiClick();
    },
    [broadcast, getDisplayName, isLocalDead, localSubjectId, meeting]
  );

  const castMeetingVote = useCallback(
    (target: SubjectId | 'SKIP') => {
      if (!meeting || meeting.resolvedResult || isLocalDead) return;
      if (meeting.votes[localSubjectId]) return;
      audioEngine.playUiConfirm();
      setMeeting((prev) =>
        prev && !prev.resolvedResult
          ? { ...prev, votes: { ...prev.votes, [localSubjectId]: target } }
          : prev
      );
      broadcast('hunt:vote', { voterId: localSubjectId, target });
    },
    [broadcast, isLocalDead, localSubjectId, meeting]
  );

  const setLocalVentState = useCallback(
    (ventId: string | null) => {
      if (localRole !== 'SABOTEUR' || isLocalDead || meeting) return;
      setVentingPlayers((prev) => {
        const next = { ...prev };
        if (ventId) {
          next[localSubjectId] = ventId;
        } else {
          delete next[localSubjectId];
        }
        return next;
      });
      broadcast('hunt:vent_state', { subjectId: localSubjectId, ventId });
    },
    [broadcast, isLocalDead, localRole, localSubjectId, meeting]
  );

  const localVentId = ventingPlayers[localSubjectId] ?? null;

  return {
    deadIds,
    isLocalDead,
    bodies,
    ventingPlayers,
    localVentId,
    localCompletedTaskIds,
    taskProgressPercent,
    totalCrewTasksCompleted,
    totalCrewTasksRequired,
    killCooldown,
    sabotageCooldown,
    emergencyUsed,
    activeSabotage,
    meeting,
    meetingMessages,
    gameOver,
    bannerText,
    teleportResetNonce,
    completeTask,
    performKill,
    triggerSabotage,
    fixActiveSabotage,
    callMeeting,
    sendMeetingChat,
    castMeetingVote,
    setLocalVentState,
  };
}
