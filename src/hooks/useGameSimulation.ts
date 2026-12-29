import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AMBIENT_SCRIPTED_LINES,
  INITIAL_CHAT_MESSAGES,
  INTRO_DURATION_SECONDS,
  SUBJECT_CONFIGS,
} from '../config/subjects';
import {
  ChatMessage,
  IntroTimelineState,
  SceneMode,
  SubjectId,
  SubjectRuntimeState,
} from '../types/game';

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
      bpm: cfg.isAnomalyTarget ? null : 68 + cfg.seatIndex * 4,
      status: allLit ? 'ONLINE' : 'STANDBY',
    };
  }
  return map;
}

export function useGameSimulation() {
  const [sceneMode, setSceneMode] = useState<SceneMode>('intro');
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
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_CHAT_MESSAGES);
  const [activeSpeaker, setActiveSpeaker] = useState<SubjectId | null>(null);

  const introStartRef = useRef<number>(performance.now());
  const sessionStartRef = useRef<number>(performance.now());
  const ambientIndexRef = useRef<number>(0);

  // Replay Intro (Scene 1)
  const triggerReplayIntro = useCallback(() => {
    introStartRef.current = performance.now();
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
    setActiveSpeaker(null);
  }, []);

  const triggerMainView = useCallback(() => {
    setSceneMode('main');
    setIntroTimeline({
      elapsed: INTRO_DURATION_SECONDS,
      doorOpenProgress: 1,
      litCount: 5,
      subtitleVisible: false,
      completed: true,
    });
    setSubjects((prev) => {
      const next = { ...prev };
      for (const cfg of SUBJECT_CONFIGS) {
        next[cfg.id] = {
          ...next[cfg.id],
          isLit: true,
          status: next[cfg.id].isTyping ? 'TRANSMITTING' : 'ONLINE',
        };
      }
      return next;
    });
  }, []);

  const triggerEmergencySpotlight = useCallback(() => {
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
          isLit: true,
          isTyping: cfg.id === 'SUBJECT-C',
          status: cfg.id === 'SUBJECT-C' ? 'ANOMALY' : 'ONLINE',
        };
      }
      return next;
    });
    setActiveSpeaker('SUBJECT-C');
    setMessages((prev) => [
      ...prev,
      {
        id: `alert-${Date.now()}`,
        sender: 'SYSTEM',
        text: 'PERINGATAN DARURAT: FLUKTUASI BIOMETRIK TERDETEKSI PADA SUBJECT-C.',
        timestamp: formatElapsedTime((performance.now() - sessionStartRef.current) / 1000),
        isAlert: true,
      },
    ]);
  }, []);

  const triggerRevealGlitch = useCallback(() => {
    setSceneMode('reveal');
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
          isLit: true,
          isTyping: cfg.id === 'SUBJECT-C',
          status: cfg.id === 'SUBJECT-C' ? 'ANOMALY' : 'ONLINE',
        };
      }
      return next;
    });
    setActiveSpeaker('SUBJECT-C');
    setMessages((prev) => [
      ...prev,
      {
        id: `reveal-${Date.now()}`,
        sender: 'SYSTEM',
        text: 'ANOMALI TERKONFIRMASI // SUBJECT-C: 0 BPM // PARASITE PROTOCOL BREACH.',
        timestamp: formatElapsedTime((performance.now() - sessionStartRef.current) / 1000),
        isAlert: true,
      },
    ]);
  }, []);

  // Scene 1: 10.5s Opening Cutscene Timeline
  useEffect(() => {
    if (sceneMode !== 'intro') return;

    introStartRef.current = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = (now - introStartRef.current) / 1000;

      // 1.0s -> 3.2s: Heavy steel blast door slides open
      const doorOpenProgress = Math.min(1, Math.max(0, (elapsed - 1.0) / 2.2));

      // 4.0s -> 7.2s: Chair indicator lights & holograms turn on one by one (5 seats)
      let litCount = 0;
      if (elapsed >= 4.0) {
        litCount = Math.min(5, Math.floor((elapsed - 4.0) / 0.65) + 1);
      }

      // 4.8s -> 9.8s: Cinematic subtitle displayed
      const subtitleVisible = elapsed >= 4.8 && elapsed <= 10.0;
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
          const shouldBeLit = cfg.seatIndex < litCount;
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
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [sceneMode, introRunId]);

  // Ambient typing indicator + simulated terminal messages in Main View
  useEffect(() => {
    if (sceneMode !== 'main') return;

    let typingTimer: number | undefined;
    let messageTimer: number | undefined;

    const scheduleNext = () => {
      const delayMs = 3200 + Math.random() * 2600;
      typingTimer = window.setTimeout(() => {
        const line =
          AMBIENT_SCRIPTED_LINES[ambientIndexRef.current % AMBIENT_SCRIPTED_LINES.length];
        ambientIndexRef.current += 1;

        // Turn on typing indicator light for this subject
        setActiveSpeaker(line.sender);
        setSubjects((prev) => ({
          ...prev,
          [line.sender]: {
            ...prev[line.sender],
            isTyping: true,
            status: 'TRANSMITTING',
          },
        }));

        // After ~2.4s of blinking, deliver message and turn off typing indicator
        messageTimer = window.setTimeout(() => {
          setMessages((prev) => [
            ...prev.slice(-18),
            {
              id: `sim-${Date.now()}`,
              sender: line.sender,
              text: line.text,
              timestamp: formatElapsedTime(
                (performance.now() - sessionStartRef.current) / 1000
              ),
            },
          ]);
          setSubjects((prev) => ({
            ...prev,
            [line.sender]: {
              ...prev[line.sender],
              isTyping: false,
              status: 'ONLINE',
            },
          }));
          setActiveSpeaker(null);
          scheduleNext();
        }, 2400);
      }, delayMs);
    };

    scheduleNext();

    return () => {
      if (typingTimer) clearTimeout(typingTimer);
      if (messageTimer) clearTimeout(messageTimer);
    };
  }, [sceneMode]);

  const sendPlayerMessage = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setMessages((prev) => [
      ...prev.slice(-18),
      {
        id: `player-${Date.now()}`,
        sender: 'SUBJECT-A',
        text: trimmed,
        timestamp: formatElapsedTime((performance.now() - sessionStartRef.current) / 1000),
      },
    ]);
  }, []);

  const setPlayerTyping = useCallback((isTyping: boolean) => {
    setSubjects((prev) => {
      if (prev['SUBJECT-A'].isTyping === isTyping) return prev;
      return {
        ...prev,
        'SUBJECT-A': {
          ...prev['SUBJECT-A'],
          isTyping,
          status: isTyping ? 'TRANSMITTING' : 'ONLINE',
        },
      };
    });
  }, []);

  return {
    sceneMode,
    introTimeline,
    subjects,
    messages,
    activeSpeaker,
    triggerReplayIntro,
    triggerMainView,
    triggerEmergencySpotlight,
    triggerRevealGlitch,
    sendPlayerMessage,
    setPlayerTyping,
  };
}
