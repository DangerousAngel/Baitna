import { useEffect, useRef, useCallback } from 'react';
import { VoiceManager } from '@/services/voiceManager';
import type { VoiceSignalMessage } from '@/services/voiceTypes';
import type { RoomLink } from '@/services/roomChannel';
import { useRoomStore } from '@/game/multiplayer/roomStore';
import type { RefObject } from 'react';

export function useProximityVoice(
  slot: number,
  linkRef: RefObject<RoomLink | null>,
) {
  const managerRef = useRef<VoiceManager | null>(null);

  // Initialize VoiceManager once
  if (!managerRef.current) {
    managerRef.current = new VoiceManager();
  }

  // Handle incoming voice signal
  const handleVoiceSignal = useCallback((msg: VoiceSignalMessage) => {
    managerRef.current?.handleSignal(msg);
  }, []);

  // Sync VoiceManager with link send function
  useEffect(() => {
    const manager = managerRef.current;
    if (!manager) return;

    manager.init(slot, (msg: VoiceSignalMessage) => {
      linkRef.current?.sendVoiceSignal(msg);
    });

    return () => {
      manager.dispose();
    };
  }, [slot, linkRef]);

  // Sync online peers with WebRTC connections
  useEffect(() => {
    const unsubscribe = useRoomStore.subscribe((state) => {
      managerRef.current?.syncOnlinePeers(state.online);
    });
    // Initial sync
    managerRef.current?.syncOnlinePeers(useRoomStore.getState().online);

    return () => unsubscribe();
  }, []);

  // Keyboard shortcut: 'M' to toggle mute
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (event.code === 'KeyM') {
        event.preventDefault();
        managerRef.current?.toggleMute();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleMute = useCallback(() => {
    managerRef.current?.toggleMute();
  }, []);

  const startMicrophone = useCallback(async () => {
    return managerRef.current?.startMicrophone() ?? false;
  }, []);

  const setSlot = useCallback((nextSlot: number) => {
    managerRef.current?.setMySlot(nextSlot);
  }, []);

  const updateSpatialAudio = useCallback(
    (localX: number, localY: number, localZ: number, remotePositions: Map<number, { x: number; y: number; z: number }>) => {
      managerRef.current?.updateSpatialAudio(localX, localY, localZ, remotePositions);
    },
    [],
  );

  return {
    voiceManager: managerRef,
    handleVoiceSignal,
    toggleMute,
    startMicrophone,
    setSlot,
    updateSpatialAudio,
  };
}
