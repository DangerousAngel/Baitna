import { Mic, MicOff, Volume2, Users, AlertCircle } from 'lucide-react';
import { useRoomStore } from '@/game/multiplayer/roomStore';
import { useVoiceStore, MAX_VOICE_DISTANCE } from '@/game/voice/voiceStore';

interface VoiceBarProps {
  slot: number;
  onToggleMute: () => void;
  onStartMic: () => void;
}

export function VoiceBar({ slot, onToggleMute, onStartMic }: VoiceBarProps) {
  const micEnabled = useVoiceStore((state) => state.micEnabled);
  const micMuted = useVoiceStore((state) => state.micMuted);
  const micPermission = useVoiceStore((state) => state.micPermission);
  const localSpeaking = useVoiceStore((state) => state.localSpeaking);
  const audioUnlocked = useVoiceStore((state) => state.audioUnlocked);
  const peers = useVoiceStore((state) => state.peers);
  const members = useRoomStore((state) => state.members);

  const activePeers = Object.values(peers);
  const inRangePeers = activePeers.filter((p) => p.inRange && p.slot !== slot);

  const getNearbySummary = () => {
    if (inRangePeers.length === 1) {
      const resident = members.find((r) => r.slot === inRangePeers[0].slot);
      return `Near ${resident?.name ?? 'Player'} (${inRangePeers[0].distance}m) — Voice active`;
    }
    if (inRangePeers.length > 1) {
      return `${inRangePeers.length} players within 2m — Voice active`;
    }
    if (activePeers.length > 0) {
      const closest = [...activePeers].sort((a, b) => a.distance - b.distance)[0];
      if (closest && closest.distance < 99) {
        return `Closest player is ${closest.distance}m away (get within ${MAX_VOICE_DISTANCE}m to talk)`;
      }
      return `Move within ${MAX_VOICE_DISTANCE}m of other players to hear them`;
    }
    return `Proximity voice call ready (${MAX_VOICE_DISTANCE}m range)`;
  };

  const handleMicClick = () => {
    if (!micEnabled) {
      onStartMic();
    } else {
      onToggleMute();
    }
  };

  return (
    <div className="pointer-events-auto absolute bottom-4 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2">
      {!audioUnlocked && (
        <button
          type="button"
          onClick={handleMicClick}
          className="animate-pulse rounded-full bg-amber-500/90 px-4 py-1 text-xs font-semibold text-stone-950 shadow-md backdrop-blur transition hover:bg-amber-400"
        >
          Click to enable game audio & voice
        </button>
      )}

      <div className="flex w-[min(94vw,34rem)] items-center justify-between gap-3 rounded-full bg-stone-900/90 px-3 py-2 text-stone-100 shadow-2xl ring-1 ring-white/10 backdrop-blur-md sm:px-4">
        {/* Left: Mic toggle button & status */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleMicClick}
            aria-label={
              !micEnabled
                ? 'Enable Microphone'
                : micMuted
                  ? 'Unmute Microphone'
                  : 'Mute Microphone'
            }
            className={`group relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 ${
              !micEnabled
                ? 'bg-amber-600/90 hover:bg-amber-500 text-white shadow'
                : micMuted
                  ? 'bg-red-500/80 hover:bg-red-400 text-white'
                  : localSpeaking
                    ? 'bg-emerald-500 text-white ring-4 ring-emerald-400/50 shadow-lg shadow-emerald-500/30'
                    : 'bg-emerald-600/90 hover:bg-emerald-500 text-white'
            }`}
          >
            {!micEnabled ? (
              <MicOff className="h-4 w-4" aria-hidden />
            ) : micMuted ? (
              <MicOff className="h-4 w-4" aria-hidden />
            ) : (
              <Mic className="h-4 w-4" aria-hidden />
            )}
          </button>

          <div className="flex flex-col text-left">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              {!micEnabled ? (
                <span className="text-amber-300">Voice Call Disabled</span>
              ) : micMuted ? (
                <span className="text-rose-300">Mic Muted</span>
              ) : localSpeaking ? (
                <span className="text-emerald-400 animate-pulse">Talking...</span>
              ) : (
                <span className="text-emerald-300">Mic Live</span>
              )}
              <span className="hidden rounded bg-white/10 px-1.5 py-0.2 text-[10px] text-stone-400 sm:inline">
                Press [M]
              </span>
            </div>
            <span className="text-[11px] text-stone-400">
              {!micEnabled
                ? micPermission === 'denied'
                  ? 'Allow mic in browser settings'
                  : 'Click mic to join call'
                : micMuted
                  ? 'Click to unmute'
                  : 'Speaking to nearby'}
            </span>
          </div>
        </div>

        {/* Right: Proximity range status */}
        <div className="flex items-center gap-2 rounded-full bg-white/5 px-3 py-1.5 text-xs text-stone-300 border border-white/5">
          {inRangePeers.length > 0 ? (
            <Volume2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden />
          ) : (
            <Users className="h-3.5 w-3.5 text-stone-400 shrink-0" aria-hidden />
          )}
          <span className="truncate max-w-[13rem] sm:max-w-[18rem] text-[11px] font-medium text-stone-200">
            {getNearbySummary()}
          </span>
        </div>
      </div>

      {micPermission === 'denied' && (
        <div className="flex items-center gap-2 rounded-lg bg-red-950/80 px-3 py-1 text-xs text-red-200 border border-red-800 backdrop-blur">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>Microphone access was blocked. Please allow microphone in your browser to speak.</span>
        </div>
      )}
    </div>
  );
}
