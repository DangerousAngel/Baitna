import { create } from 'zustand';
import type { RemoteVoicePeer } from '@/services/voiceTypes';

export const MAX_VOICE_DISTANCE = 2.0; // 2 meters
export const MIN_VOICE_DISTANCE = 0.5; // full volume inside 0.5m

interface VoiceStore {
  micEnabled: boolean;
  micMuted: boolean;
  micPermission: 'prompt' | 'granted' | 'denied' | 'unsupported';
  audioUnlocked: boolean;
  localSpeaking: boolean;
  localLevel: number;
  peers: Record<number, RemoteVoicePeer>;

  setMicEnabled: (enabled: boolean) => void;
  setMicMuted: (muted: boolean) => void;
  setMicPermission: (status: 'prompt' | 'granted' | 'denied' | 'unsupported') => void;
  setAudioUnlocked: (unlocked: boolean) => void;
  setLocalSpeaking: (speaking: boolean, level: number) => void;
  updatePeer: (slot: number, patch: Partial<RemoteVoicePeer>) => void;
  removePeer: (slot: number) => void;
  resetPeers: () => void;
}

export const useVoiceStore = create<VoiceStore>((set) => ({
  micEnabled: false,
  micMuted: false,
  micPermission: 'prompt',
  audioUnlocked: false,
  localSpeaking: false,
  localLevel: 0,
  peers: {},

  setMicEnabled: (enabled) => set({ micEnabled: enabled }),
  setMicMuted: (muted) => set({ micMuted: muted }),
  setMicPermission: (micPermission) => set({ micPermission }),
  setAudioUnlocked: (audioUnlocked) => set({ audioUnlocked }),
  setLocalSpeaking: (localSpeaking, localLevel) => set({ localSpeaking, localLevel }),

  updatePeer: (slot, patch) =>
    set((state) => {
      const existing = state.peers[slot] ?? {
        slot,
        muted: false,
        speaking: false,
        distance: 999,
        volume: 0,
        inRange: false,
        connectionState: 'new',
      };
      return {
        peers: {
          ...state.peers,
          [slot]: { ...existing, ...patch },
        },
      };
    }),

  removePeer: (slot) =>
    set((state) => {
      const next = { ...state.peers };
      delete next[slot];
      return { peers: next };
    }),

  resetPeers: () => set({ peers: {} }),
}));
