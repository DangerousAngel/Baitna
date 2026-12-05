import { useState } from 'react';
import { Check, Copy, Crown, Keyboard, MicOff, Pause, Radio, Volume2, X } from 'lucide-react';
import { BaitnaLogo } from '@/components/BaitnaLogo';
import { VoiceBar } from '@/components/VoiceBar';
import { useGameStore } from '@/game/store';
import { useRoomStore } from '@/game/multiplayer/roomStore';
import { useVoiceStore } from '@/game/voice/voiceStore';
import type { HomeSession, Resident } from '@/game/residents';

interface HudProps {
  session: HomeSession;
  onToggleMute: () => void;
  onStartMic: () => void;
}

export function Hud({ session, onToggleMute, onStartMic }: HudProps) {
  const prompt = useGameStore((state) => state.prompt);
  const notice = useGameStore((state) => state.notice);
  const setMenu = useGameStore((state) => state.setMenu);
  const setNotice = useGameStore((state) => state.setNotice);
  const members = useRoomStore((state) => state.members);
  const currentFloor = useGameStore((state) => state.currentFloor);
  const [copied, setCopied] = useState(false);

  const displayedMembers: Resident[] =
    members.length > 0
      ? members
      : [
          {
            slot: session.slot,
            name: session.name,
            gender: session.gender,
            isAdmin: session.isAdmin,
            look: session.look,
          },
        ];

  const copyHomeKey = async () => {
    try {
      await navigator.clipboard.writeText(session.homeKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="pointer-events-none absolute inset-0 select-none">
      <div className="absolute left-4 top-4 flex max-w-[70vw] flex-col gap-2 sm:left-6 sm:top-6">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex w-fit items-center gap-2 rounded-full bg-stone-900/75 px-3.5 py-1.5 text-stone-50 shadow-lg backdrop-blur">
            <BaitnaLogo className="h-5 w-5" />
            <span className="text-sm font-semibold tracking-wide">Baitna</span>
            {session.isAdmin && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                <Radio className="h-2.5 w-2.5 animate-pulse" />
                Host
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={copyHomeKey}
            title="Copy Home Key to share"
            className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-amber-100/95 px-3 py-1.5 text-xs font-semibold text-stone-900 shadow-lg backdrop-blur transition hover:bg-amber-200"
          >
            <span className="text-stone-600">Key:</span>
            <span className="font-mono font-bold tracking-wider">{session.homeKey}</span>
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden />
            ) : (
              <Copy className="h-3.5 w-3.5 text-stone-600" aria-hidden />
            )}
          </button>

          <span className="rounded-full bg-stone-900/70 px-3 py-1.5 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur">
            {currentFloor === 2 ? 'Floor 2 • Al-Mafraj' : 'Floor 1 • Ground'}
          </span>
        </div>

        <ul className="flex flex-wrap gap-1.5" aria-label="Residents">
          {displayedMembers.map((resident) => (
            <RosterChip
              key={resident.slot}
              resident={resident}
              isYou={resident.slot === session.slot}
            />
          ))}
        </ul>
      </div>

      <div className="pointer-events-auto absolute right-4 top-4 sm:right-6 sm:top-6">
        <button
          type="button"
          onClick={() => setMenu('pause')}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-900/70 text-stone-50 shadow-lg backdrop-blur transition hover:bg-stone-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-200"
          aria-label="Open pause menu"
        >
          <Pause className="h-4 w-4" aria-hidden />
        </button>
      </div>

      {notice && (
        <div className="pointer-events-auto absolute left-1/2 top-4 flex w-[min(90vw,28rem)] -translate-x-1/2 items-start gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-stone-800 shadow-lg sm:top-6">
          <span className="flex-1">{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="rounded p-0.5 text-stone-600 transition hover:text-stone-900"
            aria-label="Dismiss notice"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      )}

      <div className="absolute inset-x-0 bottom-24 flex justify-center px-4">
        <div
          className={`rounded-full bg-stone-900/80 px-5 py-2.5 text-sm font-medium text-stone-50 shadow-xl backdrop-blur transition-all duration-300 ${
            prompt ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
          }`}
          role="status"
          aria-live="polite"
        >
          {prompt ?? ' '}
        </div>
      </div>

      <VoiceBar
        slot={session.slot}
        onToggleMute={onToggleMute}
        onStartMic={onStartMic}
      />

      <div className="absolute bottom-4 left-4 hidden items-center gap-2 rounded-lg bg-white/70 px-3 py-1.5 text-xs text-stone-700 shadow backdrop-blur sm:flex sm:left-6">
        <Keyboard className="h-3.5 w-3.5" aria-hidden />
        WASD to move, Space to jump, drag to orbit, scroll to zoom, E to sit, M to mute, Esc for menu
      </div>
    </div>
  );
}

interface RosterChipProps {
  resident: Resident;
  isYou: boolean;
}

function RosterChip({ resident, isYou }: RosterChipProps) {
  const peer = useVoiceStore((state) => state.peers[resident.slot]);
  const localSpeaking = useVoiceStore((state) => state.localSpeaking);
  const micMuted = useVoiceStore((state) => state.micMuted);

  const isSpeaking = isYou ? localSpeaking : peer?.speaking;
  const isMuted = isYou ? micMuted : peer?.muted;
  const inRange = isYou ? true : peer?.inRange;

  return (
    <li
      className={`flex items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-1 text-xs font-medium text-stone-800 shadow backdrop-blur transition ${
        isSpeaking ? 'ring-2 ring-emerald-500' : ''
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${isSpeaking ? 'bg-emerald-500 animate-pulse' : 'bg-emerald-500'}`}
        aria-hidden
      />
      {resident.isAdmin && <Crown className="h-3 w-3 text-amber-600" aria-label="Admin" />}
      <span>{resident.name}</span>
      {isYou && <span className="text-stone-500">(you)</span>}

      <span className="flex items-center">
        {isMuted ? (
          <MicOff className="h-3 w-3 text-stone-400" aria-label="Muted" />
        ) : !isYou && inRange ? (
          <Volume2 className="h-3 w-3 text-emerald-600" aria-label="In range" />
        ) : null}
      </span>
    </li>
  );
}
