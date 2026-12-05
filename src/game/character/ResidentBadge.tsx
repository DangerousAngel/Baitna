import { Html } from '@react-three/drei';
import { Crown, MicOff, Volume2 } from 'lucide-react';
import { useRoomStore } from '@/game/multiplayer/roomStore';
import { useVoiceStore, MAX_VOICE_DISTANCE } from '@/game/voice/voiceStore';
import type { Resident } from '@/game/residents';

export function ResidentBadge({ resident }: { resident: Resident }) {
  const online = useRoomStore((state) => state.online.includes(resident.slot));
  const peer = useVoiceStore((state) => state.peers[resident.slot]);
  const isLocalSpeaking = useVoiceStore((state) => state.localSpeaking);
  const isLocalMuted = useVoiceStore((state) => state.micMuted);

  if (!online) return null;

  const isRemote = Boolean(peer);
  const inRange = peer?.inRange ?? false;
  const isSpeaking = isRemote ? peer?.speaking : isLocalSpeaking;
  const isMuted = isRemote ? peer?.muted : isLocalMuted;
  const distance = peer?.distance ?? 0;

  return (
    <Html
      center={false}
      zIndexRange={[20, 0]}
      style={{
        pointerEvents: 'none',
        overflow: 'visible',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          position: 'relative',
          transform: 'translate(-50%, -100%)',
          width: 'max-content',
          gap: '4px',
          paddingBottom: '6px',
        }}
      >
        {/* Proximity / Voice Status Banner */}
        {isRemote && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '2px 8px',
              borderRadius: '9999px',
              fontSize: '10px',
              fontWeight: 600,
              letterSpacing: '0.02em',
              transition: 'all 200ms ease',
              background: inRange
                ? isSpeaking
                  ? 'rgba(34, 197, 94, 0.95)'
                  : 'rgba(28, 25, 23, 0.85)'
                : 'rgba(28, 25, 23, 0.5)',
              color: inRange ? '#ffffff' : 'rgba(255, 255, 255, 0.65)',
              boxShadow: isSpeaking
                ? '0 0 12px rgba(34, 197, 94, 0.6)'
                : '0 2px 4px rgba(0,0,0,0.2)',
            }}
          >
            {isMuted ? (
              <>
                <MicOff style={{ width: 10, height: 10 }} />
                <span>Muted</span>
              </>
            ) : inRange ? (
              <>
                <Volume2
                  style={{
                    width: 11,
                    height: 11,
                    color: isSpeaking ? '#ffffff' : '#4ade80',
                  }}
                />
                <span>{isSpeaking ? 'Talking...' : 'In 2m Range'}</span>
              </>
            ) : (
              <span>
                {distance < 99 ? `${distance}m (Too far)` : `> ${MAX_VOICE_DISTANCE}m`}
              </span>
            )}
          </div>
        )}

        {/* Resident name pill with speaking ring */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            whiteSpace: 'nowrap',
            borderRadius: '9999px',
            background: isSpeaking ? 'rgba(20, 83, 45, 0.95)' : 'rgba(28, 25, 23, 0.9)',
            border: isSpeaking ? '1.5px solid #4ade80' : '1px solid rgba(255,255,255,0.15)',
            color: '#fafaf9',
            padding: '3px 10px',
            fontSize: '12px',
            fontWeight: 600,
            boxShadow: isSpeaking
              ? '0 0 14px rgba(74, 222, 128, 0.5)'
              : '0 2px 6px rgba(0,0,0,0.25)',
            transition: 'all 150ms ease',
          }}
        >
          {isSpeaking && (
            <span
              style={{
                display: 'inline-block',
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: '#4ade80',
                boxShadow: '0 0 6px #4ade80',
              }}
            />
          )}
          {resident.isAdmin && (
            <Crown
              style={{ width: 11, height: 11, color: '#fbbf24' }}
              aria-label="Admin"
            />
          )}
          <span>{resident.name}</span>
        </div>
      </div>
    </Html>
  );
}
