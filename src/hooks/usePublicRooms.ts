import { useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { WordCategory } from '../config/cases';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { SceneMode } from '../types/game';

export interface PublicRoomInfo {
  roomCode: string;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  category: WordCategory;
  updatedAt: number;
}

interface UsePublicRoomsOptions {
  roomCode: string | null;
  sceneMode: SceneMode;
  isHost: boolean;
  isPublicRoom: boolean;
  hostName: string;
  playerCount: number;
  selectedCategory: WordCategory;
}

const PUBLIC_ROOMS_CHANNEL = 'alibi-public-rooms-v1';

/**
 * Lightweight Supabase Realtime Presence directory for Public Rooms (zero DB tables required!).
 * - Connects ONLY while browsing the Home screen (!roomCode) OR while hosting a Public Room in Lobby.
 * - Automatically disconnects & unlists the room the instant the match starts or Host leaves/closes tab!
 */
export function usePublicRooms({
  roomCode,
  sceneMode,
  isHost,
  isPublicRoom,
  hostName,
  playerCount,
  selectedCategory,
}: UsePublicRoomsOptions): PublicRoomInfo[] {
  const [publicRooms, setPublicRooms] = useState<PublicRoomInfo[]>([]);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const subscribedRef = useRef(false);

  const shouldBrowse = !roomCode && sceneMode === 'lobby';
  const shouldPublish =
    Boolean(roomCode) && sceneMode === 'lobby' && isHost && isPublicRoom;
  const shouldConnect = isSupabaseConfigured && Boolean(supabase) && (shouldBrowse || shouldPublish);

  const publishPayloadRef = useRef<PublicRoomInfo | null>(null);
  publishPayloadRef.current = shouldPublish && roomCode
    ? {
        roomCode,
        hostName: hostName.trim() || 'Host',
        playerCount: Math.max(1, playerCount),
        maxPlayers: 12,
        category: selectedCategory,
        updatedAt: Date.now(),
      }
    : null;

  useEffect(() => {
    if (!shouldConnect || !supabase) {
      setPublicRooms([]);
      return;
    }

    const client = supabase;
    subscribedRef.current = false;

    const channel = client.channel(PUBLIC_ROOMS_CHANNEL, {
      config: {
        presence: {
          key: shouldPublish && roomCode ? `room-${roomCode}` : `browser-${Math.random().toString(36).slice(2, 9)}`,
        },
      },
    });

    const syncRooms = () => {
      const state = channel.presenceState<PublicRoomInfo>();
      const byCode = new Map<string, PublicRoomInfo>();

      for (const entries of Object.values(state)) {
        for (const entry of entries) {
          if (!entry?.roomCode || typeof entry.playerCount !== 'number') continue;
          if (entry.playerCount >= (entry.maxPlayers || 12)) continue;
          const existing = byCode.get(entry.roomCode);
          if (!existing || entry.updatedAt > existing.updatedAt) {
            byCode.set(entry.roomCode, entry);
          }
        }
      }

      const sorted = Array.from(byCode.values()).sort(
        (a, b) => b.playerCount - a.playerCount || b.updatedAt - a.updatedAt
      );
      setPublicRooms(sorted);
    };

    channel.on('presence', { event: 'sync' }, syncRooms);

    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        subscribedRef.current = true;
        channelRef.current = channel;
        if (publishPayloadRef.current) {
          await channel.track(publishPayloadRef.current);
        }
      }
    });

    return () => {
      subscribedRef.current = false;
      channelRef.current = null;
      void client.removeChannel(channel);
    };
    // Reconnect only when switching between browsing / publishing / disconnected
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldConnect, shouldPublish, roomCode]);

  // Keep published room metadata (playerCount, hostName, category) live-updated
  useEffect(() => {
    if (!subscribedRef.current || !channelRef.current) return;
    if (shouldPublish && publishPayloadRef.current) {
      void channelRef.current.track(publishPayloadRef.current);
    }
  }, [hostName, playerCount, selectedCategory, shouldPublish]);

  return publicRooms;
}
