import { FormEvent, useEffect, useRef, useState } from 'react';
import { Check, MessageCircle, Palette, Send, Smile, X } from 'lucide-react';
import {
  CHARACTER_COLORS,
  CharacterColorId,
  getCharacterColorPreset,
} from '../../config/characterColors';
import { audioEngine } from '../../lib/audioEngine';
import { LobbyChatMessage, LobbyPlayer, SubjectId } from '../../types/game';

interface LobbyWaitingDockProps {
  visible: boolean;
  localSubjectId: SubjectId;
  localColorId: CharacterColorId;
  lobbyPlayers: LobbyPlayer[];
  getSubjectColorId: (id: SubjectId) => CharacterColorId;
  onSelectColor: (colorId: CharacterColorId) => void;
  messages: LobbyChatMessage[];
  onSendChat: (text: string) => void;
  onSendEmote: (label: string) => void;
}

const QUICK_EMOTES = [
  '👋 Halo!',
  '😂 Wkwk',
  '👀 Sus...',
  '🔥 Gas!',
  '💀 Panik',
  '⚡ Ready!',
];

/**
 * Compact, zero-clutter Waiting Room Dock on the right edge of the Rooftop Lobby:
 * - Quick Emote Picker (pops 3D bubble above your character's head!)
 * - Toggleable Mini Lobby Chat with unread badge (also pops 3D speech bubble!)
 */
export function LobbyWaitingDock({
  visible,
  localSubjectId,
  localColorId,
  lobbyPlayers,
  getSubjectColorId,
  onSelectColor,
  messages,
  onSendChat,
  onSendEmote,
}: LobbyWaitingDockProps) {
  const [colorOpen, setColorOpen] = useState(false);
  const [emoteOpen, setEmoteOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [seenCount, setSeenCount] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatOpen) {
      setSeenCount(messages.length);
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }
  }, [chatOpen, messages.length]);

  useEffect(() => {
    if (!visible) {
      setColorOpen(false);
      setEmoteOpen(false);
      setChatOpen(false);
    }
  }, [visible]);

  if (!visible) return null;

  const localPreset = getCharacterColorPreset(localColorId, localSubjectId);
  const takenByOtherMap = new Map<CharacterColorId, string>();
  for (const p of lobbyPlayers) {
    if (p.subjectId !== localSubjectId && p.colorId) {
      takenByOtherMap.set(p.colorId, p.nickname);
    }
  }

  const unreadCount = chatOpen ? 0 : Math.max(0, messages.length - seenCount);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSendChat(draft);
    setDraft('');
  };

  return (
    <div className="fixed top-14 right-3 sm:top-16 sm:right-4 z-40 flex items-start gap-2 font-sans">
      {/* Live 16-Color Suit Picker Popover (changes your 3D character immediately!) */}
      {colorOpen && (
        <div className="w-[235px] sm:w-[260px] rounded-2xl bg-neutral-950/82 backdrop-blur-2xl border border-white/12 shadow-2xl p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-amber-300" />
              <span className="text-[11px] font-semibold text-white">
                Pilih Warna ({CHARACTER_COLORS.length})
              </span>
            </div>
            <span
              className="text-[10px] font-bold uppercase tracking-wide"
              style={{ color: localPreset.swatch }}
            >
              {localPreset.name}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {CHARACTER_COLORS.map((preset) => {
              const isSelected = preset.id === localColorId;
              const takenBy = takenByOtherMap.get(preset.id);
              const isTaken = Boolean(takenBy);
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isTaken}
                  title={isTaken ? `Dipakai oleh ${takenBy}` : preset.name}
                  onClick={() => {
                    if (isTaken) return;
                    audioEngine.playUiConfirm();
                    onSelectColor(preset.id);
                  }}
                  className={`group flex flex-col items-center gap-1 p-1.5 rounded-xl border transition-all ${
                    isSelected
                      ? 'border-white/70 bg-white/[0.14] shadow-lg'
                      : isTaken
                        ? 'border-white/[0.05] bg-white/[0.02] opacity-35 cursor-not-allowed'
                        : 'border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.12] hover:border-white/30 cursor-pointer'
                  }`}
                >
                  <span
                    className="relative w-7 h-7 rounded-full flex items-center justify-center border border-white/25 shadow-inner"
                    style={{
                      background: `radial-gradient(circle at 35% 30%, ${preset.trim}, ${preset.hood} 68%, ${preset.coatBack})`,
                    }}
                  >
                    {isSelected ? (
                      <Check className="w-3.5 h-3.5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]" />
                    ) : isTaken ? (
                      <span className="text-[9px] font-bold text-white drop-shadow">
                        {takenBy?.charAt(0).toUpperCase()}
                      </span>
                    ) : null}
                  </span>
                  <span className="text-[9px] font-medium text-neutral-200 truncate max-w-full leading-none">
                    {preset.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Expandable Quick Emote Picker */}
      {emoteOpen && (
        <div className="w-44 rounded-2xl bg-neutral-950/75 backdrop-blur-2xl border border-white/12 shadow-2xl p-2 grid grid-cols-2 gap-1.5">
          {QUICK_EMOTES.map((label) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                onSendEmote(label);
                setEmoteOpen(false);
              }}
              className="px-2 py-1.5 rounded-xl text-[11px] font-medium text-neutral-100 bg-white/[0.05] hover:bg-amber-400/20 hover:text-amber-100 border border-white/[0.08] transition-colors cursor-pointer text-center"
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Expandable Compact Lobby Chat Popover */}
      {chatOpen && (
        <div className="w-[245px] sm:w-[300px] rounded-2xl bg-neutral-950/75 backdrop-blur-2xl border border-white/12 shadow-2xl overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-3 py-2 border-b border-white/10">
            <span className="text-[11px] font-semibold text-neutral-200">
              Lobby Chat
            </span>
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                setChatOpen(false);
              }}
              aria-label="Tutup Lobby Chat"
              className="w-6 h-6 rounded-full flex items-center justify-center bg-white/[0.06] text-neutral-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div
            ref={scrollRef}
            className="terminal-scroll h-36 sm:h-44 overflow-y-auto px-3 py-2 space-y-2"
          >
            {messages.length === 0 ? (
              <p className="text-[11px] text-neutral-500 italic text-center py-6">
                Sapa teman-temanmu sambil nunggu...
              </p>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="space-y-0.5">
                  <span
                    className="text-[10px] font-semibold block"
                    style={{ color: getCharacterColorPreset(getSubjectColorId(m.senderId), m.senderId).swatch }}
                  >
                    {m.senderName}
                    {m.senderId === localSubjectId ? ' (You)' : ''}
                  </span>
                  <p className="text-xs text-neutral-100 leading-snug break-words">
                    {m.text}
                  </p>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-2 border-t border-white/10 flex items-center gap-1.5"
          >
            <input
              type="text"
              maxLength={140}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ketik pesan..."
              className="min-w-0 flex-1 px-3 py-1.5 rounded-full text-xs bg-white/[0.07] border border-white/10 text-white placeholder-neutral-400 focus:outline-none focus:border-amber-300/50"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Kirim chat lobby"
              className="w-7 h-7 rounded-full flex items-center justify-center bg-white text-neutral-950 hover:bg-neutral-200 disabled:opacity-35 shrink-0 cursor-pointer"
            >
              <Send className="w-3 h-3" />
            </button>
          </form>
        </div>
      )}

      {/* Compact Right-Edge Circular Dock Buttons */}
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => {
            audioEngine.playUiClick();
            setEmoteOpen(false);
            setChatOpen(false);
            setColorOpen((prev) => !prev);
          }}
          title="Pilih Warna Karakter"
          aria-label="Pilih Warna Karakter"
          className={`relative w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center backdrop-blur-2xl border shadow-xl transition-all cursor-pointer ${
            colorOpen
              ? 'bg-amber-400/25 border-amber-300/50 text-amber-100'
              : 'bg-neutral-950/50 border-white/12 text-neutral-200 hover:bg-white/15 hover:text-white'
          }`}
        >
          <Palette className="w-4 h-4" />
          <span
            className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border border-neutral-950 shadow"
            style={{ backgroundColor: localPreset.swatch }}
          />
        </button>

        <button
          type="button"
          onClick={() => {
            audioEngine.playUiClick();
            setColorOpen(false);
            setChatOpen(false);
            setEmoteOpen((prev) => !prev);
          }}
          title="Quick Emote"
          aria-label="Quick Emote"
          className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center backdrop-blur-2xl border shadow-xl transition-all cursor-pointer ${
            emoteOpen
              ? 'bg-amber-400/25 border-amber-300/50 text-amber-100'
              : 'bg-neutral-950/50 border-white/12 text-neutral-200 hover:bg-white/15 hover:text-white'
          }`}
        >
          <Smile className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            audioEngine.playUiClick();
            setColorOpen(false);
            setEmoteOpen(false);
            setChatOpen((prev) => !prev);
          }}
          title="Lobby Chat"
          aria-label="Lobby Chat"
          className={`relative w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center backdrop-blur-2xl border shadow-xl transition-all cursor-pointer ${
            chatOpen
              ? 'bg-amber-400/25 border-amber-300/50 text-amber-100'
              : 'bg-neutral-950/50 border-white/12 text-neutral-200 hover:bg-white/15 hover:text-white'
          }`}
        >
          <MessageCircle className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-[9px] font-bold text-white flex items-center justify-center shadow">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
