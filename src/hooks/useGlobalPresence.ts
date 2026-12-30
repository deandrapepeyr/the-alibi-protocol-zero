import { useEffect, useRef, useState } from 'react';
import { RealtimeChannel } from '@supabase/supabase-js';
import { getSessionClientId, isSupabaseConfigured, supabase } from '../lib/supabase';
import { SceneMode } from '../types/game';

export interface OnlinePlayerInfo {
  clientId: string;
  nickname: string;
  roomCode: string | null;
  status: 'Home' | 'Lobby' | 'In-Game';
  device: 'Mobile' | 'Desktop';
  joinedAt: number;
}

interface UseGlobalPresenceParams {
  nickname: string;
  roomCode: string | null;
  sceneMode: SceneMode;
  isAdminAuthorized: boolean;
}

const GLOBAL_PRESENCE_CHANNEL = 'alibi-global-presence';

function detectDevice(): 'Mobile' | 'Desktop' {
  if (typeof window === 'undefined') return 'Desktop';
  return window.matchMedia?.('(pointer: coarse)').matches ? 'Mobile' : 'Desktop';
}

/**
 * Tracks every visitor's live online status via Supabase Realtime Presence.
 * Regular clients only broadcast their lightweight heartbeat; only the
 * PIN-verified Owner reads the full online roster in the Admin Monitor.
 */
export function useGlobalPresence({
  nickname,
  roomCode,
  sceneMode,
  isAdminAuthorized,
}: UseGlobalPresenceParams) {
  const [onlinePlayers, setOnlinePlayers] = useState<OnlinePlayerInfo[]>([]);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const joinedAtRef = useRef<number>(Date.now());
  const clientIdRef = useRef<string>(getSessionClientId());
  const deviceRef = useRef<'Mobile' | 'Desktop'>(detectDevice());
  const isAdminRef = useRef(isAdminAuthorized);

  const status: 'Home' | 'Lobby' | 'In-Game' =
    !roomCode ? 'Home' : sceneMode === 'lobby' ? 'Lobby' : 'In-Game';

  const latestPayloadRef = useRef<OnlinePlayerInfo>({
    clientId: clientIdRef.current,
    nickname: nickname || 'Guest',
    roomCode,
    status,
    device: deviceRef.current,
    joinedAt: joinedAtRef.current,
  });

  useEffect(() => {
    isAdminRef.current = isAdminAuthorized;
    // Immediately sync current state when admin unlocks
    if (isAdminAuthorized && channelRef.current) {
      const state = channelRef.current.presenceState<OnlinePlayerInfo>();
      const list: OnlinePlayerInfo[] = [];
      Object.values(state).forEach((entries) => {
        if (entries && entries.length > 0) {
          list.push(entries[0]);
        }
      });
      list.sort((a, b) => b.joinedAt - a.joinedAt);
      setOnlinePlayers(list);
    }
  }, [isAdminAuthorized]);

  // Connect once to global presence channel (or expose local session when offline)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      if (isAdminAuthorized) {
        setOnlinePlayers([latestPayloadRef.current]);
      }
      return;
    }

    const channel = supabase.channel(GLOBAL_PRESENCE_CHANNEL, {
      config: {
        presence: { key: clientIdRef.current },
      },
    });

    channel.on('presence', { event: 'sync' }, () => {
      if (!isAdminRef.current) return;
      const state = channel.presenceState<OnlinePlayerInfo>();
      const list: OnlinePlayerInfo[] = [];
      Object.values(state).forEach((entries) => {
        if (entries && entries.length > 0) {
          list.push(entries[0]);
        }
      });
      list.sort((a, b) => b.joinedAt - a.joinedAt);
      setOnlinePlayers(list);
    });

    channel.subscribe(async (subStatus) => {
      if (subStatus === 'SUBSCRIBED') {
        channelRef.current = channel;
        await channel.track(latestPayloadRef.current);
      }
    });

    return () => {
      channelRef.current = null;
      void supabase?.removeChannel(channel);
    };
  }, [isAdminAuthorized]);

  // Re-track whenever player's nickname, roomCode, or status changes
  useEffect(() => {
    const nextPayload: OnlinePlayerInfo = {
      clientId: clientIdRef.current,
      nickname: nickname.trim() || 'Guest',
      roomCode,
      status,
      device: deviceRef.current,
      joinedAt: joinedAtRef.current,
    };
    latestPayloadRef.current = nextPayload;

    if (!isSupabaseConfigured || !supabase) {
      if (isAdminRef.current) {
        setOnlinePlayers([nextPayload]);
      }
      return;
    }

    if (channelRef.current) {
      void channelRef.current.track(nextPayload);
    }
  }, [nickname, roomCode, status]);

  return {
    onlinePlayers,
    localClientId: clientIdRef.current,
  };
}
