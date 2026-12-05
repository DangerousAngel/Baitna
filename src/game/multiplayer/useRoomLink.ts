import { useEffect, useRef, type RefObject } from 'react';
import { useRoomStore } from '@/game/multiplayer/roomStore';
import type { HomeSession } from '@/game/residents';
import { joinRoom, type PoseMessage, type RoomLink } from '@/services/roomChannel';
import type { VoiceSignalMessage } from '@/services/voiceTypes';

export type PoseBook = Map<number, PoseMessage>;

export function useRoomLink(
  session: HomeSession,
  poses: PoseBook,
  callbacks: {
    onVoiceSignal?: (signal: VoiceSignalMessage) => void;
    onAssignedSlot?: (slot: number) => void;
    onServerClosed?: (reason: string) => void;
  },
): RefObject<RoomLink | null> {
  const linkRef = useRef<RoomLink | null>(null);
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    const link = joinRoom(session, {
      onPresence: (members) => {
        const slots = new Set(members.map((m) => m.slot));
        for (const posedSlot of [...poses.keys()]) {
          if (!slots.has(posedSlot)) poses.delete(posedSlot);
        }
        useRoomStore.getState().setMembers(members);
      },
      onPose: (pose) => poses.set(pose.slot, pose),
      onVoiceSignal: (signal) => {
        callbacksRef.current.onVoiceSignal?.(signal);
      },
      onAssignedSlot: (slot) => {
        callbacksRef.current.onAssignedSlot?.(slot);
      },
      onServerClosed: (reason) => {
        callbacksRef.current.onServerClosed?.(reason);
      },
    });
    linkRef.current = link;

    return () => {
      link.close();
      linkRef.current = null;
      poses.clear();
      useRoomStore.getState().clearRoom();
    };
  }, [session, poses]);

  return linkRef;
}
